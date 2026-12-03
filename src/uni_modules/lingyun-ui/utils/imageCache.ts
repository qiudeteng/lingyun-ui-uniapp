/**
 * 小程序图片本地缓存。
 * 网络图下载到用户目录，同一地址命中缓存后不再 downloadFile。
 * 包内路径、临时文件和 data URL 原样返回。
 */

const INDEX_KEY = 'lingyun_image_cache_v1'
const DIR_NAME = 'lingyun-image-cache'
const MAX_FILES = 120

interface CacheRecord {
  path: string
  at: number
}

type CacheIndex = Record<string, CacheRecord>

const inflight = new Map<string, Promise<string>>()
let indexCache: CacheIndex | null = null

function userDir(): string {
  const env = (uni as { env?: { USER_DATA_PATH?: string } }).env
  return env && env.USER_DATA_PATH ? env.USER_DATA_PATH : ''
}

function isRemote(src: string): boolean {
  return /^https?:\/\//i.test(src)
}

function hashUrl(url: string): string {
  let a = 2166136261
  let b = 5381
  for (let i = 0; i < url.length; i += 1) {
    const code = url.charCodeAt(i)
    a = Math.imul(a ^ code, 16777619) >>> 0
    b = (((b << 5) + b) ^ code) >>> 0
  }
  return a.toString(16) + b.toString(16)
}

function extOf(url: string): string {
  const path = url.split('?')[0].split('#')[0]
  const matched = /\.(png|jpe?g|gif|webp|bmp)$/i.exec(path)
  if (!matched) return 'img'
  const ext = matched[1].toLowerCase()
  return ext === 'jpeg' ? 'jpg' : ext
}

function loadIndex(): CacheIndex {
  if (indexCache) return indexCache
  try {
    const raw = uni.getStorageSync(INDEX_KEY) as CacheIndex | ''
    indexCache = raw && typeof raw === 'object' ? raw : {}
  } catch {
    indexCache = {}
  }
  return indexCache
}

function saveIndex(): void {
  if (!indexCache) return
  try {
    uni.setStorageSync(INDEX_KEY, indexCache)
  } catch {
    /* 索引写失败时本次仍可用内存里的结果 */
  }
}

function fileExists(path: string): boolean {
  try {
    uni.getFileSystemManager().accessSync(path)
    return true
  } catch {
    return false
  }
}

function ensureDir(dir: string): void {
  const fs = uni.getFileSystemManager()
  try {
    fs.accessSync(dir)
  } catch {
    fs.mkdirSync(dir, true)
  }
}

function cachedPath(url: string): string {
  const map = loadIndex()
  const record = map[url]
  if (!record || !record.path) return ''
  if (fileExists(record.path)) return record.path
  delete map[url]
  saveIndex()
  return ''
}

function remember(url: string, path: string): void {
  const map = loadIndex()
  map[url] = { path, at: Date.now() }
  const entries = Object.entries(map).sort((left, right) => left[1].at - right[1].at)
  const fs = uni.getFileSystemManager()
  while (entries.length > MAX_FILES) {
    const oldest = entries.shift()
    if (!oldest) break
    delete map[oldest[0]]
    const used = Object.values(map).some((item) => item.path === oldest[1].path)
    if (!used) {
      try {
        fs.unlinkSync(oldest[1].path)
      } catch {
        /* 文件已经不在 */
      }
    }
  }
  saveIndex()
}

function downloadToCache(url: string): Promise<string> {
  const root = userDir()
  if (!root) return Promise.resolve(url)
  const dir = `${root}/${DIR_NAME}`
  ensureDir(dir)
  const dest = `${dir}/${hashUrl(url)}.${extOf(url)}`
  return new Promise((resolve, reject) => {
    uni.downloadFile({
      url,
      success: (res) => {
        const temp = res.tempFilePath
        if (!temp || (res.statusCode && res.statusCode !== 200)) {
          reject(res)
          return
        }
        const fs = uni.getFileSystemManager()
        try {
          fs.unlinkSync(dest)
        } catch {
          /* 目标还不存在 */
        }
        fs.saveFile({
          tempFilePath: temp,
          filePath: dest,
          success: () => {
            remember(url, dest)
            resolve(dest)
          },
          fail: () => {
            resolve(temp)
          },
        })
      },
      fail: (err) => {
        reject(err)
      },
    })
  })
}

function resolveOnMp(src: string): Promise<string> {
  if (!isRemote(src) || !userDir()) return Promise.resolve(src)
  const hit = cachedPath(src)
  if (hit) return Promise.resolve(hit)
  const pending = inflight.get(src)
  if (pending) return pending
  const task = downloadToCache(src).finally(() => {
    inflight.delete(src)
  })
  inflight.set(src, task)
  return task
}

/** 微信小程序返回本地路径；其它端返回原地址 */
export function resolveLingyunImageSrc(src: string): Promise<string> {
  let task: Promise<string> | null = null
  // #ifdef MP-WEIXIN
  task = resolveOnMp(src)
  // #endif
  return task || Promise.resolve(src)
}
