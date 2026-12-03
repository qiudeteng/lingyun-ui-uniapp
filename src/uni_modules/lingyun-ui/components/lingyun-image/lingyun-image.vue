<template>
  <view
    class="lingyun-image"
    :class="rootClass"
    :style="rootStyle"
    @click="onClick"
  >
    <!-- 小程序用本地文件交给 image。其它端的定高模式才用背景图，避免加载中的直角灰底 -->
    <image
      v-if="showFileImage"
      class="lingyun-image__img"
      :class="{ 'lingyun-image__img--ready': loaded && !failed }"
      :style="imgStyle"
      :src="shownSrc"
      :mode="resolvedMode"
      :lazy-load="fileLazy"
      @load="onLoad"
      @error="onError"
    />
    <view
      v-else-if="showPaint"
      class="lingyun-image__img lingyun-image__img--ready"
      :style="paintStyle"
    />

    <view
      v-if="showPlaceholderLayer"
      class="lingyun-image__placeholder"
      :style="radiusStyle"
    >
      <slot v-if="failed" name="error">
        <text class="lingyun-image__placeholder-text">{{ errorText }}</text>
      </slot>
      <slot v-else name="placeholder">
        <view class="lingyun-image__shimmer" :style="radiusStyle" aria-hidden="true" />
      </slot>
    </view>

    <view v-if="$slots.default" class="lingyun-image__overlay">
      <slot />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue'
import type { PropType } from 'vue'
import { resolveLingyunImageSrc } from '../../utils/imageCache'

/**
 * lingyun-image
 * shape=显示形式 · size/width/height=尺寸 · radius=圆角幅度（仅 rounded）
 * @see design/IMAGES.md
 */

const MODE_ALIAS: Record<string, string> = {
  cover: 'aspectFill',
  contain: 'aspectFit',
  fill: 'scaleToFill',
}

const VALID_MODES = [
  'scaleToFill',
  'aspectFit',
  'aspectFill',
  'widthFix',
  'heightFix',
  'top',
  'bottom',
  'center',
  'left',
  'right',
  'top left',
  'top right',
  'bottom left',
  'bottom right',
] as const

type ImageMode = (typeof VALID_MODES)[number]

/** 尺寸档：控制显示宽高（px），不是圆角 */
const SIZE_PRESET: Record<string, number> = {
  xs: 32,
  sm: 48,
  md: 72,
  lg: 96,
  xl: 120,
}

/** 圆角幅度（仅 shape=rounded） */
const RADIUS_PRESET: Record<string, number> = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 26,
}

function toCssSize(v: string | number | null | undefined, fallback: string): string {
  if (v === undefined || v === null || v === '') return fallback
  if (typeof v === 'number' && Number.isFinite(v)) return `${v}px`
  const s = String(v).trim()
  if (!s) return fallback
  if (/^-?\d+(\.\d+)?$/.test(s)) return `${s}px`
  return s
}

function hasExplicitSize(v: string | number | null | undefined): boolean {
  return v !== undefined && v !== null && v !== ''
}

defineOptions({
  name: 'LingyunImage',
  // 宿主节点不带圆角。不开启时，加载中的灰底画在宿主上，小程序里是一块直角
  options: { virtualHost: true },
})

const props = defineProps({
  src: { type: String, default: '' },
  mode: { type: String, default: 'aspectFill' },
  lazy: { type: Boolean, default: true },
  lazyLoad: { type: Boolean as PropType<boolean | undefined>, default: undefined },
  /**
   * 显示尺寸档（控制宽高，非圆角）
   * xs=32 / sm=48 / md=72 / lg=96 / xl=120；也可传数字 px
   * 若同时传 width/height，以 width/height 为准
   */
  size: { type: [String, Number] as PropType<string | number>, default: '' },
  width: { type: [String, Number] as PropType<string | number>, default: '' },
  height: { type: [String, Number] as PropType<string | number>, default: '' },
  /**
   * 显示形式：square 直角 · rounded 圆角 · circle 圆形
   */
  shape: { type: String, default: 'rounded' },
  /** @deprecated 请用 shape="circle" */
  circle: { type: Boolean, default: false },
  /** 圆角幅度，仅 shape=rounded 生效；none/sm/md/lg/xl/2xl 或数字 px。默认 2xl（26） */
  radius: { type: [String, Number] as PropType<string | number>, default: '2xl' },
  errorSrc: { type: String, default: '' },
  errorText: { type: String, default: '加载失败' },
  showErrorPlaceholder: { type: Boolean, default: true },
  showLoading: { type: Boolean, default: true },
  fade: { type: Boolean, default: true },
  preview: { type: Boolean, default: false },
  previewUrls: { type: Array as PropType<string[]>, default: () => [] as string[] },
})

const emit = defineEmits(['load', 'error', 'click'])

const instance = getCurrentInstance()
const slots = useSlots()

const loaded = ref(false)
const failed = ref(false)
const useErrorSrc = ref(false)
const paintSrc = ref('')
/** 小程序实际显示的地址。网络图换成用户目录里的本地文件 */
const fileSrc = ref('')
/**
 * H5 等 IntersectionObserver 再拉取。
 * 小程序直接 true：没有原生 image 可交给 lazy-load，进页面就预拉，避免观察器不回调时一直停在占位。
 */
const inView = ref(true)
const _lazyObserver = ref<IntersectionObserver | null>(null)
let preloadSeq = 0

const resolvedShape = computed(() => {
  if (props.circle) return 'circle'
  const s = String(props.shape || 'rounded').trim().toLowerCase()
  if (s === 'square' || s === 'rect' || s === 'circle' || s === 'rounded') {
    return s === 'rect' ? 'square' : s
  }
  return 'rounded'
})

const isCircle = computed(() => {
  return resolvedShape.value === 'circle'
})

const isSquare = computed(() => {
  return resolvedShape.value === 'square'
})

const resolvedMode = computed((): ImageMode => {
  const raw = (props.mode || 'aspectFill').trim()
  const mapped = MODE_ALIAS[raw] || raw
  const modes: readonly string[] = VALID_MODES
  return modes.indexOf(mapped) >= 0 ? (mapped as ImageMode) : 'aspectFill'
})

const resolvedLazy = computed(() => {
  if (props.lazyLoad !== undefined && props.lazyLoad !== null) return !!props.lazyLoad
  return !!props.lazy
})

const sizePx = computed(() => {
  const s = props.size
  if (!hasExplicitSize(s)) return null
  if (typeof s === 'number' && Number.isFinite(s)) return Math.max(0, s)
  const key = String(s).trim().toLowerCase()
  if (Object.prototype.hasOwnProperty.call(SIZE_PRESET, key)) {
    const preset = SIZE_PRESET[key]
    if (preset != null) return preset
  }
  const n = Number(s)
  if (Number.isFinite(n)) return Math.max(0, n)
  return null
})

const radiusPx = computed(() => {
  if (isCircle.value || isSquare.value) return 0
  const r = props.radius
  if (typeof r === 'number' && Number.isFinite(r)) return Math.max(0, r)
  const key = String(r || '2xl').trim().toLowerCase()
  if (Object.prototype.hasOwnProperty.call(RADIUS_PRESET, key)) {
    const preset = RADIUS_PRESET[key]
    if (preset != null) return preset
  }
  const n = Number(r)
  if (Number.isFinite(n)) return Math.max(0, n)
  return RADIUS_PRESET['2xl']
})

const boxWidth = computed(() => {
  if (hasExplicitSize(props.width)) return toCssSize(props.width, '100%')
  if (sizePx.value !== null) return `${sizePx.value}px`
  return '100%'
})

const boxHeight = computed(() => {
  if (hasExplicitSize(props.height)) return toCssSize(props.height, 'auto')
  if (sizePx.value !== null) return `${sizePx.value}px`
  if (isCircle.value) return boxWidth.value
  if (resolvedMode.value === 'widthFix') return 'auto'
  return '100%'
})

const displaySrc = computed(() => {
  if (useErrorSrc.value && props.errorSrc) return props.errorSrc
  const s = (props.src || '').trim()
  return s
})

/** 这两种模式的高度跟着图片走，不能改成背景图 */
const useNativeImage = computed(() => {
  const mode = resolvedMode.value
  return mode === 'widthFix' || mode === 'heightFix'
})

const shownSrc = computed(() => {
  let src = displaySrc.value
  // #ifdef MP-WEIXIN
  src = fileSrc.value
  // #endif
  return src
})

const showFileImage = computed(() => {
  if (!showImage.value || !shownSrc.value) return false
  if (useNativeImage.value) return true
  let show = false
  // #ifdef MP-WEIXIN
  show = loaded.value && !failed.value
  // #endif
  return show
})

const fileLazy = computed(() => {
  let lazy = resolvedLazy.value
  // #ifdef MP-WEIXIN
  lazy = false
  // #endif
  return lazy
})

const showPaint = computed(() => {
  let paint = !useNativeImage.value && loaded.value && !failed.value && paintSrc.value !== ''
  // #ifdef MP-WEIXIN
  paint = false
  // #endif
  return paint
})

const PAINT_SIZE: Record<string, string> = {
  scaleToFill: '100% 100%',
  aspectFit: 'contain',
  aspectFill: 'cover',
  top: 'auto',
  bottom: 'auto',
  center: 'auto',
  left: 'auto',
  right: 'auto',
  'top left': 'auto',
  'top right': 'auto',
  'bottom left': 'auto',
  'bottom right': 'auto',
}

const PAINT_POSITION: Record<string, string> = {
  scaleToFill: 'center',
  aspectFit: 'center',
  aspectFill: 'center',
  top: 'center top',
  bottom: 'center bottom',
  center: 'center',
  left: 'left center',
  right: 'right center',
  'top left': 'left top',
  'top right': 'right top',
  'bottom left': 'left bottom',
  'bottom right': 'right bottom',
}

const showImage = computed(() => {
  if (!displaySrc.value) return false
  if (failed.value) return false
  /* H5 的 image 不理会 lazy-load，未进视口前不挂 src；小程序仍交给原生 lazy-load */
  if (resolvedLazy.value && !inView.value) return false
  return true
})

const showPlaceholderLayer = computed(() => {
  if (failed.value) {
    if (useErrorSrc.value && props.errorSrc) return false
    return props.showErrorPlaceholder || !!(slots && slots.error)
  }
  if (!loaded.value && props.showLoading) return true
  return false
})

const rootClass = computed(() => {
  return [
    `lingyun-image--${resolvedShape.value}`,
    props.fade ? 'lingyun-image--fade' : '',
    resolvedMode.value === 'widthFix' || resolvedMode.value === 'heightFix'
      ? 'lingyun-image--auto-size'
      : '',
  ]
})

const rootStyle = computed((): Record<string, string> => {
  const style: Record<string, string> = {
    width: boxWidth.value,
    height: boxHeight.value,
    overflow: 'hidden',
  }
  if (isCircle.value) {
    style.borderRadius = '50%'
  } else if (isSquare.value) {
    style.borderRadius = '0'
  } else {
    style.borderRadius = `${radiusPx.value}px`
  }
  return style
})

/** 圆角和裁切写在同一份行内样式里。小程序只写在 class 上时，灰底仍会撑出直角 */
const radiusStyle = computed((): Record<string, string> => {
  const style: Record<string, string> = { overflow: 'hidden' }
  if (isCircle.value) style.borderRadius = '50%'
  else if (isSquare.value) style.borderRadius = '0'
  else style.borderRadius = `${radiusPx.value}px`
  return style
})

/**
 * 微信 image 加载前会自绘一块矩形灰底，opacity 和 border-radius 都盖不住。
 * 背景设为透明，加载完成前再把节点缩到占位层下面。
 */
const imgStyle = computed((): Record<string, string> => {
  return {
    ...radiusStyle.value,
    backgroundColor: 'transparent',
  }
})

const paintStyle = computed((): Record<string, string> => {
  const mode = resolvedMode.value
  const src = paintSrc.value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  return {
    ...radiusStyle.value,
    backgroundColor: 'transparent',
    backgroundImage: src ? `url("${src}")` : 'none',
    backgroundRepeat: 'no-repeat',
    backgroundSize: PAINT_SIZE[mode] || 'cover',
    backgroundPosition: PAINT_POSITION[mode] || 'center',
  }
})

function unbindLazy(): void {
  // #ifdef H5
  const observer = _lazyObserver.value
  if (observer) {
    observer.disconnect()
    _lazyObserver.value = null
  }
  // #endif
}

function bindLazy(): void {
  // #ifndef H5
  inView.value = true
  // #endif
  // #ifdef H5
  unbindLazy()
  if (!resolvedLazy.value) {
    inView.value = true
    return
  }
  inView.value = false
  nextTick(() => {
    const el = instance?.proxy?.$el as Element | undefined
    if (!el || typeof IntersectionObserver === 'undefined') {
      inView.value = true
      return
    }
    const h5Observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        inView.value = true
        unbindLazy()
      },
      { root: null, rootMargin: '200px 0px', threshold: 0.01 },
    )
    h5Observer.observe(el)
    _lazyObserver.value = h5Observer
  })
  // #endif
}

function resetState(): void {
  preloadSeq += 1
  loaded.value = false
  failed.value = false
  useErrorSrc.value = false
  paintSrc.value = ''
  fileSrc.value = ''
}

function markLoaded(src: string, e?: unknown): void {
  paintSrc.value = src
  loaded.value = true
  failed.value = false
  emit('load', e)
}

function handleFail(e?: unknown): void {
  if (!useErrorSrc.value && props.errorSrc) {
    useErrorSrc.value = true
    loaded.value = false
    paintSrc.value = ''
    failed.value = false
    startPreload()
    return
  }
  failed.value = true
  loaded.value = false
  paintSrc.value = ''
  emit('error', e)
}

function useResolved(src: string, local: string, seq: number): void {
  if (seq !== preloadSeq) return
  fileSrc.value = local
  if (useNativeImage.value) return
  markLoaded(local || src)
}

/** 小程序先取本地缓存。未命中才下载，下载完的地址交给 image，避免背景图读不了本地文件 */
function startPreload(): void {
  if (failed.value) return
  const src = displaySrc.value
  if (!src || !inView.value) return
  if (useNativeImage.value && fileSrc.value) return
  if (!useNativeImage.value && loaded.value && (paintSrc.value || fileSrc.value)) return
  const current = ++preloadSeq
  // #ifdef MP-WEIXIN
  resolveLingyunImageSrc(src)
    .then((local) => {
      useResolved(src, local, current)
    })
    .catch((err: unknown) => {
      if (current !== preloadSeq) return
      handleFail(err)
    })
  // #endif
  // #ifndef MP-WEIXIN
  if (useNativeImage.value) return
  // #ifdef H5
  const img = new Image()
  img.onload = () => {
    if (current !== preloadSeq) return
    markLoaded(src)
  }
  img.onerror = () => {
    if (current !== preloadSeq) return
    handleFail()
  }
  img.src = src
  // #endif
  // #ifndef H5
  uni.getImageInfo({
    src,
    success: (res) => {
      if (current !== preloadSeq) return
      markLoaded(src, res)
    },
    fail: (err) => {
      if (current !== preloadSeq) return
      handleFail(err)
    },
  })
  // #endif
  // #endif
}

function onLoad(e: Event): void {
  markLoaded(fileSrc.value || displaySrc.value, e)
}

function onError(e: Event): void {
  handleFail(e)
}

function onClick(e: Event): void {
  emit('click', e)
  if (!props.preview) return
  const current = fileSrc.value || displaySrc.value
  if (!current || failed.value) return
  const urls =
    Array.isArray(props.previewUrls) && props.previewUrls.length
      ? props.previewUrls.filter((url) => Boolean(url))
      : [current]
  try {
    uni.previewImage({ urls, current })
  } catch {
    /* ignore */
  }
}

watch(
  () => props.src,
  () => {
    resetState()
    startPreload()
  },
)

watch(inView, (visible) => {
  if (visible) startPreload()
})

watch(resolvedLazy, () => {
  bindLazy()
})

onMounted(() => {
  bindLazy()
  startPreload()
})

onBeforeUnmount(() => {
  unbindLazy()
})
</script>

<style lang="scss">
@import '../../styles/variables.scss';

.lingyun-image {
  position: relative;
  box-sizing: border-box;
  /* 灰底只放在占位层。根节点一直铺 Fill Tertiary 时，图差 1px 或原生层未裁圆角，就会露出一圈灰框 */
  background-color: transparent;
  overflow: hidden;
  /* 小程序里单靠 overflow 裁不住圆角，加一层合成才会把灰底切成圆角 */
  transform: translateZ(0);
  flex-shrink: 0;
}

.lingyun-image__img {
  display: block;
  width: 100%;
  height: 100%;
  background-color: transparent;
}

.lingyun-image:not(.lingyun-image--auto-size) .lingyun-image__img {
  position: absolute;
  left: 0;
  top: 0;
}

.lingyun-image--auto-size .lingyun-image__img {
  height: auto;
}

.lingyun-image--fade .lingyun-image__img {
  opacity: 0;
}

.lingyun-image--fade .lingyun-image__img--ready {
  opacity: 1;
  transition: opacity 0.22s ease;
}

.lingyun-image__placeholder {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--lingyun-fill-tertiary, #{$lingyun-fill-tertiary});
  z-index: 1;
  overflow: hidden;
}

.lingyun-image__placeholder-text {
  font-size: 12px;
  line-height: 16px;
  color: var(--lingyun-label-tertiary, #{$lingyun-label-tertiary});
  padding: 0 8px;
  text-align: center;
}

/*
 * 骨架式扫光：高光从左到右。
 * 移动的是背景位置而不是子节点，小程序里平移的子层不受 overflow 裁切，会从组件右侧外面扫进来。
 */
.lingyun-image__shimmer {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  overflow: hidden;
  background-image: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 35%,
    rgba(255, 255, 255, 0.55) 50%,
    rgba(255, 255, 255, 0) 65%
  );
  background-size: 300% 100%;
  background-repeat: no-repeat;
  background-position: 100% 0;
  animation: lingyun-image-shimmer 1.35s ease-in-out infinite;
}

.theme-dark .lingyun-image__shimmer,
.lingyun-image.theme-dark .lingyun-image__shimmer {
  background-image: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 35%,
    rgba(255, 255, 255, 0.14) 50%,
    rgba(255, 255, 255, 0) 65%
  );
}

@keyframes lingyun-image-shimmer {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: 0 0;
  }
}

.lingyun-image__overlay {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 2;
  pointer-events: none;
}
</style>
