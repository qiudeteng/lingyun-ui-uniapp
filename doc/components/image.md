# lingyun-image

图片。支持圆角、圆形、懒加载和失败占位。

## 示例

```vue
<lingyun-image src="/static/a.jpg" shape="rounded" size="md" mode="cover" lazy />
<lingyun-image src="/static/a.jpg" shape="circle" size="lg" />
<lingyun-image src="/static/a.jpg" width="100%" :height="180" />
```

## 属性

| 属性 | 说明 | 默认值 |
| --- | --- | --- |
| `src` | 地址 | — |
| `mode` | 裁切方式，同 `image` 的 mode | — |
| `size` | 预设尺寸：`sm` / `md` / `lg` | — |
| `width / height` | 自定义宽高 | — |
| `shape` | `rounded` 等。`square` 直角，`circle` 圆形 | rounded |
| `radius` | 圆角：`none` / `sm` / `md` / `lg` / `xl` / `2xl`，或像素。仅 `rounded` 生效 | 2xl（26px） |
| `circle` | 圆形 | false |
| `lazy / lazyLoad` | 懒加载。小程序不走观察器，进页面就预拉，避免一直停在占位 | — |

小程序上的网络图会下载到用户目录（最多 120 个文件），同一地址再次显示时直接用本地文件。包内路径、临时文件和 data URL 不缓存。
| `errorSrc / errorText` | 失败时的图或文字 | — |
| `preview` | 点击预览 | — |
| `previewUrls` | 预览列表 | — |

## 演示源码

文档不重复贴代码：构建时直接从仓库读取源码展开（点开折叠块即可查看完整代码）。

<!-- demo-source: src/pages/demo/images.vue -->
