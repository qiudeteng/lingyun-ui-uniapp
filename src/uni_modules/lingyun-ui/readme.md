# 凌云UI

凌云UI 组件库（`uni_modules` 单包多组件）。当前版本 **1.0.90**，变更见 [`changelog.md`](./changelog.md)。

📖 [使用手册](https://lingyun.xinyicanyin.com/)（组件用法、属性、示例；右侧手机框实时预览）

📦 [仓库](https://github.com/qiudeteng/lingyun-ui-uniapp)
🐛 欢迎反馈：使用中遇到问题或有建议，请在 [仓库 Issues](https://github.com/qiudeteng/lingyun-ui-uniapp/issues) 提交，也欢迎 PR 共同完善。

**UI 风格强制：Apple Liquid Glass** → 仓库 [`design/UI_SPEC.md`](../../../design/UI_SPEC.md)  
**主题色强制：System Colors** → [`design/COLORS.md`](../../../design/COLORS.md) · [Sketch](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/color-variables?g=System%2520Colors)  
**外观**：浅色 / 暗黑 / 跟随系统，业务侧用 `useThemeStore()`（`src/stores/theme.ts`）。工具栏内置主题钮用 `setLingyunThemeSwitchVisible(true)` 开启。

页面直接写 `lingyun-*` 标签，走 easycom，不必逐个 `import`。

## 接入

`createApp` 里先挂 Pinia，再挂本包。Toast / HUD，以及 H5 宽屏侧栏，都从这里注册。

```ts
import { createSSRApp } from 'vue'
import { createPinia } from 'pinia'
import { lingyunUi } from '@/uni_modules/lingyun-ui'

export function createApp() {
  const app = createSSRApp(App)
  app.use(createPinia())
  app.use(lingyunUi)
  return { app }
}
```

业务页用 `lingyun-app-page` 当壳（自定义顶栏、滚动玻璃、反馈宿主）。含输入框的页面保持默认页面级滚动，见 [`design/TEXTFIELDS.md`](../../../design/TEXTFIELDS.md) §5。

```vue
<lingyun-app-page title="Home" :show-back="false">
  <!-- 正文 -->
</lingyun-app-page>
```

命令式反馈（无需 import，页面须在 `lingyun-app-page` 内）：

```ts
uni.showLingyunToast({ text: 'Saved', type: 'success' })
uni.showLingyunHud('Loading…')
uni.hideLingyunHud()
const { confirm } = await uni.showLingyunAlert({ title: '删除？', showCancel: true })
```

## 宽屏

窗口宽度 **≥ 690** 时，页面左侧停靠导航。未配置全局 tabs 时完整目录宽 **220**；配置 tabs 后（iPad / PC）收窄为 **84** 通高窄栏，图标在上、文字在下。整列铺满左侧区域（无外边距、无圆角、无侧边线），底色与内容卡片相同的 grouped 背景，叠加固定的顶栏同款 tint（浅色 `#fff`×0.42 / 暗黑 ×0.14，不随滚动变化），滚动后与顶栏玻璃同亮度；侧栏下方没有滚动内容，不做 blur。`.lingyun-page-safe-left` 保留兼容。全局 tabs 支持 `children` 二级菜单，二级项还可再带 `children`：二级是分组卡片标题，三级是卡片按钮，只有二级菜单时渲染无标题卡片。PC（≥1200）在窄栏右侧再增加 **220** 内联菜单列，点击一级 Tab 直接换列、点菜单项进入，不再弹层；当前一级 Tab 没有子项时菜单列收起、只让出 84；tabs 与子项支持 `iconSrc` / `activeIconSrc` 图片图标。平板（690–1199）点击父项用 `lingyun-menu` 弹出（分组标题分隔）；底部 / Duo 点击父项进入固定工作台页（`workspaceUrl?tab=<key>`）。手机仍用底部 Tab。折叠屏展开（如 OPPO Find 692、717×781）走 iPad/PC 窄栏；手机竖屏仍是单栏。顶栏和内容区跟随 `--lingyun-page-nav-width`，不会压住导航。后台菜单树可直接用 `applyLingyunPageFromMenus` / `buildLingyunPageFromMenus` 换成一级 Tab、目录分组与工作台分组，二级 / 三级图片图标一并保留。

| 端 | 行为 |
|----|------|
| H5 | `app.use(lingyunUi)` 把侧栏挂到 `body`，只创建一次。换页不闪，滚动位置保持 |
| 微信小程序 | 侧栏常驻，右侧像 Tab 一样切换已登记组件，不增加页面栈 |

关掉某一页：`<lingyun-app-page :show-nav="false">`。Sheet / 带 Grabber 的页不显示这列。

后台菜单要在宽屏右侧直接加载，先用 `registerLingyunPageView` 登记路径，并在业务工程的 `app-page-view-outlet.vue` 静态导入组件；微信不支持从服务端 URL 动态加载组件。

默认目录来自业务工程 `src/router/pageNav.ts`（与首页列表共用）。要换目录，传 `nav-sections`。

```vue
<lingyun-app-page title="订单" :nav-sections="sections" />
```

## 一级导航（数据驱动）

一次配置，窄屏渲染底部玻璃 Tab，宽屏渲染左侧停靠导航。默认按窗口宽度 **690** 切换；手机横屏达到 690 也走侧栏。

```ts
import { setLingyunPageConfig } from '@/uni_modules/lingyun-ui'

setLingyunPageConfig({
  tabs: [
    { key: 'home', text: '首页', icon: 'home', url: '/pages/index/index' },
    { key: 'orders', text: '订单', icon: 'list', url: '/pages/orders/orders', badge: 3 },
  ],
  sidebarTitle: '主导航',
  pages: {
    '/pages/login/login': { hideTabbar: true, hideNav: true },
  },
})
```

- 选中态从当前路由推导；详情页可用 `match` 归入某个 Tab。
- 窄屏由首页 / 目录宿主页页内切换一级 Tab，页面栈不增长；H5 地址保持为宿主路由的 `?tab=<key>`，刷新或从子页返回按这个 key 恢复。微信宽屏优先走常驻宿主切换，不增加页面栈。从其他页面直接进入工作台时仍走一次路由。
- 优先级：组件 props > `pages[path]` 页面覆盖 > `layout` > 宽度自动规则。可用 `nav-mode`、`show-tabbar`、`show-nav` 覆盖。
- 页面壳默认不接管底部 Tab：只有一级 Tab 根页或工作台页渲染底部 Tab，并写入 `--lingyun-app-page-inset-bottom`；子页/详情页/首页默认没有 Tab，也不留底部空间。其他页面需要 Tab 请自行使用 `lingyun-tabbars`。页面不要再手写 `padding-bottom`，否则设 `:auto-bottom-inset="false"`。
- 带商品底栏 / 底部搜索条的页面请配置 `pages[path].hideTabbar = true`。
- 小程序 Tab 指向内嵌视图时仍须静态登记，见上面的 `registerLingyunPageView`。

## iPhone Duo

- 设备识别：`lingyun.formFactor === 'duo'`，姿态见 `lingyun.duoPose`（外屏/内屏、横竖、半折）。
- 接入宿主已有型号判断：

```ts
import { configureLingyunLayout } from '@/uni_modules/lingyun-ui'

configureLingyunLayout({
  getFormFactor: () => yourFormFactor(),
  getDuoPose: () => yourDuoPose(),
})
```

- P1 支持内屏竖屏：顶部 `lingyun-duo-toolbar`（84 高；Leading 48、标题 17/22 左对齐、右侧 164×48 玻璃工具组、最右预留 134）+ 底部 Duo Tab（95 高）；半折时屏幕中心显示 40px 横向折痕安全带。页面用 `duo-tools` 插槽放 1~3 个 36×36 工具项。
- P2 支持外屏竖屏 / 外屏横屏 / 内屏横屏：右侧 `lingyun-duo-rail`（84 宽，工具组、仅图标 Tab、可选搜索；外屏横屏自动用「…」溢出）。页面用 `duo-tools` 插槽放工具按钮，监听 `duo-search` / `duo-overflow`。独立页隐藏 Tab / 搜索，只在摄像头 / 状态栏下方显示返回；搜索需配置 `tabbar.search = true`。
- P3 支持内屏横屏折叠/半折 Split View：顶部 84 高 Duo Toolbar、右侧 84 返回列、左主栏 + 40 折痕带 + 右详情栏；Tab 隐藏。页面用 `split-primary` / `split-detail` 插槽，右侧返回触发 `back`。
- H5 与微信小程序都进入 Duo 分支；宿主可用 `setLingyunDuoSupported(false)` 关闭。

## 上传鉴权

上传类组件不读取宿主的 token。需要带 `Authorization` 时，宿主启动时注入：

```ts
import { configureLingyunUpload } from '@/uni_modules/lingyun-ui'

configureLingyunUpload({ getAuthorization: () => formatToken(getToken()) })
```

## 屏幕

当前窗口档、操作系统、折叠状态和硬件类型见使用手册 [屏幕](../../../doc/guide/screen.md)。模板里可写 `lingyun.os == 'ios'`，脚本里 `import { lingyun } from '@/uni_modules/lingyun-ui'`。

窄屏和宽屏分成两个组件。窗口宽度小于 **690** 显示 `lingyun-mobile`，达到 **690** 的平板和电脑显示 `lingyun-pc`。

```vue
<lingyun-mobile>
  <lingyun-section title="手机上的内容" />
</lingyun-mobile>
<lingyun-pc>
  <lingyun-section title="平板和电脑上的内容" />
</lingyun-pc>
```

## 布局

24 分栏用 `lingyun-row` 和 `lingyun-col`，参数对齐 Element Plus Layout。说明见使用手册 [布局](../../../doc/components/layout.md)。

```vue
<lingyun-row :gutter="12">
  <lingyun-col :span="16"><view>16</view></lingyun-col>
  <lingyun-col :span="8"><view>8</view></lingyun-col>
</lingyun-row>
```

## 硬规则

1. **所有 `lingyun-*` 组件只放在本包下**，路径固定为 `components/<组件名>/<组件名>.vue`。
2. **禁止**再建无关的 `src/uni_modules/lingyun-xxx` 包。例外：图表 `lingyun-ui-charts`，标准页面 `lingyun-ui-page`。
3. **禁止**把 `lingyun-*` 放到 `src/components/`。
4. 目录与文件名必须一致，便于 easycom 自动扫描。
5. **样式扩展统一走 `styles/`**；控件层必须使用 `$lingyun-glass-*`，禁止组件内私造第二套模糊参数。选型见 `styles/README.md` 与 `design/UI_SPEC.md` §6.2：
   - 透底控件 / Toolbar / **一切浮层面板（Alert / Sheet / Toast / HUD / Action Sheet…）** → `@include lingyun-glass-surface`（+ 全端 blur；见 UI_SPEC §6.2-A.1）
   - 仅极端无遮罩实霜浮层 → `@include lingyun-glass-regular`
6. **尺寸一律 `px`**（Sketch **1pt = 1px**）。❌ 禁止 `rpx`。
7. **必须兼容微信小程序（`mp-weixin`）**：样式须通过 WXSS 编译（禁止通用选择器 `*` 等）；不得只在 H5 验证。见仓库 `.cursor/rules/mp-weixin-compat.mdc` 与 `AGENTS.md`。
8. 每个组件交付前对照 `design/UI_SPEC.md` §8 自检清单（含 §6.2）。
9. **不引入第三方 npm 扩展**：组件运行时只依赖 Vue / uni-app / Pinia 等宿主框架；QR / 条码 / Markdown 等能力已移植到组件内。新增移植的 MIT 代码需在 `THIRD_PARTY_NOTICES.md` 登记来源与许可。

## 目录

```
lingyun-ui/
├── package.json          # 1.0.90
├── readme.md
├── changelog.md
├── index.ts              # app.use(lingyunUi)
├── utils/feedback.ts     # uni.showLingyunToast / Hud / Alert
├── styles/               # variables、theme、Liquid Glass mixin
└── components/
    ├── lingyun-app-page/ # 页面壳；宽屏时为左侧导航留位
    ├── lingyun-split-layout/ # 列表 + 详情分栏布局（左列表 / 右详情，窄屏只显示左栏）
    ├── lingyun-split-toolbar/ # 分栏页统一浮动顶栏（固定展示样式，页面只传业务配置）
    ├── lingyun-copy/     # 复制触发器（文字 / 图标 · 剪贴板）
    ├── lingyun-save-image/ # 保存为图片（H5 元素 / 整页截图；小程序 canvas 导出）
    ├── lingyun-mobile/   # 窄屏才显示
    ├── lingyun-pc/       # 平板和电脑才显示
    ├── lingyun-row/      # 24 分栏的行
    ├── lingyun-col/      # 24 分栏的列
    ├── lingyun-page-nav/ # 宽屏目录。H5 挂载见 mountLingyunPageNav.ts
    ├── lingyun-toolbars/
    ├── lingyun-fab/
    ├── lingyun-goods-nav/
    ├── lingyun-bottom-toolbar/ # 底部玻璃栏（对齐购物车胶囊定位，内容由插槽自排）
    ├── lingyun-table/    # 小程序滚动同步见 table-sync.wxs；筛选类型与匹配见 table-filter.ts
    ├── lingyun-table-filter/ # 表格列的排序与筛选面板（窄屏 Sheet / 宽屏 Popover），由 lingyun-table 内部打开
    ├── lingyun-table-filter-form/ # 筛选面板的表单内容，由 lingyun-table-filter 使用
    ├── lingyun-grid/
    ├── lingyun-grid-item/
    ├── lingyun-indexed-list/
    └── lingyun-*/        # 其余组件：目录名 = 文件名
```

新增组件：在 `components/` 下建 `lingyun-<name>/lingyun-<name>.vue`，样式走 `styles/`，并更新本文件与 `changelog.md`。

## 示例

```vue
<lingyun-button variant="glass" size="large" text="Continue" @click="onSubmit" />
<lingyun-button variant="borderedProminent" text="Save" />
<lingyun-button variant="glass" role="destructive" text="Delete" />

<lingyun-fab
  :content="[
    { icon: 'compose', text: '新建' },
    { icon: 'camera', text: '拍照' },
  ]"
  @trigger="onFab"
/>

<lingyun-goods-nav
  :options="[
    { icon: 'shop', text: '店铺' },
    { icon: 'cart', text: '购物车', info: 2 },
  ]"
  :button-group="[{ text: '加入购物车' }, { text: '立即购买' }]"
  @button-click="onBuy"
/>

<lingyun-grid :column="4" @change="onGrid">
  <lingyun-grid-item :index="0" icon="shop" text="店铺" />
  <lingyun-grid-item :index="1" icon="cart" text="购物车" :info="2" />
</lingyun-grid>

<lingyun-grid
  background="transparent"
  :icon-size="40"
  :items="[{ icon: 'image', text: '相册', link: '/pages/demo/images' }]"
/>

<lingyun-indexed-list
  :options="[{ letter: 'A', data: ['阿坝', '安庆'] }, { letter: 'B', data: ['北京'] }]"
  @click="onIndex"
/>

<lingyun-toolbars title="Title" @back="onBack" />
<lingyun-toolbars
  title="Title"
  :segments="[
    { key: 'all', text: '全部' },
    { key: 'active', text: '进行中' },
    { key: 'done', text: '已完成' },
  ]"
  segment-control="tabs"
  segment-value="all"
/>
<lingyun-toolbars placement="sheet" title="Title" @close="onClose" />
<lingyun-toolbars title-style="large" title="Title" />

<lingyun-sheets v-model:show="open" title="Sheet" detent="medium">
  <view>内容</view>
</lingyun-sheets>

<!-- 点遮罩是否关闭：maskClosable，默认 true；false 时点遮罩抖动 + 短震动，仍可用关闭钮 / 下滑收起 -->
<lingyun-sheets v-model:show="locked" title="必选" :mask-closable="false">
  <view>点遮罩不关闭</view>
</lingyun-sheets>

<!-- 顶栏右侧内置按钮（蓝色 Prominent）：icon + 最多 2 个字；只传 trailing-icon 时显示为圆钮 -->
<lingyun-sheets v-model:show="detail" title="详情" trailing-icon="upload" trailing-text="分享" @trailing="onShare">
  <view>内容</view>
</lingyun-sheets>

<!-- 宽屏居中卡片尺寸（≥690 生效）：width / height，px；0 用默认上限 936×770 -->
<lingyun-sheets v-model:show="form" title="筛选" :width="520" :height="420">
  <view>宽屏小卡片</view>
</lingyun-sheets>

<!-- 底部日期切换条：date / week / month / year / range；fixed 默认固定底部；modes 控制模式菜单，showModeSwitch=false 隐藏模式钮 -->
<lingyun-date-switcher v-model="date" mode="week" :modes="['date', 'week', 'month', 'year', 'range']" @change="onDateChange" />

<lingyun-action-sheet
  v-model:show="asOpen"
  title="Select an option"
  :actions="[{ text: 'Edit' }, { text: 'Delete', role: 'destructive' }]"
  @action="onAction"
/>

<lingyun-activity-view
  v-model:show="shareOpen"
  detent="half"
  title="Title"
  :contacts="[{ name: 'Ashley Kamin', badge: 'chat' }]"
  :apps="[{ name: 'Messages', icon: 'chat', color: '#34c759' }]"
  :groups="[{ actions: [{ text: 'Copy', icon: 'paperclip' }] }]"
  @select="onShare"
/>

<lingyun-alert
  v-model:show="visible"
  title="A Short Title Is Best"
  message="A message should be a short, complete sentence."
  :actions="[
    { text: 'Secondary', role: 'cancel' },
    { text: 'Primary', primary: true },
  ]"
  @action="onAction"
/>

<lingyun-sidebar v-model:show="open" v-model:current="key" title="Library" :sections="sections" />

<lingyun-form-item name="name" label="姓名">
  <lingyun-text-field v-model="form.name" placeholder="请输入" />
</lingyun-form-item>
<lingyun-text-field v-model="name" label="Name" placeholder="Placeholder" clearable />
<lingyun-text-field v-model="pwd" label="Password" secure />

<lingyun-image-upload
  v-model="uploadUrls"
  mode="edit"
  :max-count="3"
  :crop-aspect="1"
  :upload-fn="uploadFile"
/>

<lingyun-file-upload
  v-model="uploadFiles"
  :max-count="5"
  accept="pdf,docx,xlsx,zip"
  :upload-fn="uploadFile"
/>

<lingyun-signature
  v-model="signature"
  tip="签收时可让收件人手写确认"
  @confirm="onSignatureConfirm"
/>

<lingyun-steps
  v-model="step"
  :items="[
    { key: 'order', title: '提交订单' },
    { key: 'produce', title: '门店制作' },
    { key: 'deliver', title: '骑手配送' },
  ]"
  clickable
/>

<lingyun-timeline
  :items="[
    { key: 'create', title: '订单已提交', time: '10:24', status: 'success' },
    { key: 'make', title: '门店制作中', time: '10:40', status: 'active' },
    { key: 'deliver', title: '等待骑手取货', time: '预计 11:10' },
  ]"
/>

<lingyun-rating v-model="rating" allow-half show-value value-suffix=" / 5" />

<lingyun-calendar v-model="date" show-lunar :marks="calendarMarks" />

<lingyun-load-more :status="loadStatus" auto @load="onLoadMore" />

<lingyun-pagination v-model="page" :total="126" :page-size="10" />

<lingyun-scan @success="onScanSuccess" @error="onScanError" />

<lingyun-qrcode :value="orderUrl" :size="180" @ready="onQrcodeReady" />

<lingyun-barcode value="LY-0001" format="CODE128" :module-width="2" @ready="onBarcodeReady" />

<lingyun-location-picker v-model="location" @change="onLocationChange" />

<lingyun-tooltip text="轻量说明">
  <lingyun-button variant="glass" size="small" text="说明" />
</lingyun-tooltip>

<lingyun-notice-bar type="info" text="今日 18:00 前下单，可安排当日配送。" closable />

<lingyun-accordion v-model="openKey" :items="accordionItems" />

<lingyun-banner
  image="https://images.unsplash.com/..."
  title="秋日限定"
  description="门店现做，数量有限"
  action-text="去看看"
  overlay="bottom"
  closable
/>

<lingyun-combobox v-model="store" label="配送门店" :items="stores" clearable />

<lingyun-token-field v-model="tags" label="商品标签" :suggestions="tagSuggestions" :max="5" show-count />

<lingyun-group-header title="组件" />
<lingyun-group-header title="Header" type="extraProminent" action="Action" @action="onAction" />

<lingyun-list header="Header" header-type="extraProminent" footer="Footer">
  <lingyun-list-item title="Title" note="Subtitle" />
  <lingyun-list-item title="Title" detail="Detail" accessory="disclosure" />
  <lingyun-list-item title="Title" accessory="toggle" v-model:switch-checked="on" />
</lingyun-list>

<!-- 全宽平铺（HIG Plain）：整页列表不要分组卡片 -->
<lingyun-list plain>
  <lingyun-list-item title="Title" note="Subtitle" />
</lingyun-list>

<!-- 超过 3 条收成缩略图，展开后看价格和数量。字段名按数据映射 -->
<lingyun-fold-list
  :items="cakes"
  title-field="name"
  icon-field="cover"
  subtitle-field="spec"
  price-field="salePrice"
  original-price-field="listPrice"
  quantity-field="count"
/>

<lingyun-swipe-action>
  <lingyun-swipe-action-item
    :right-options="[
      { text: 'Flag', role: 'orange' },
      { text: 'Delete', role: 'destructive' },
    ]"
    @click="onSwipe"
  >
    <lingyun-list-item title="Inbox" detail="12" accessory="disclosure" />
  </lingyun-swipe-action-item>
</lingyun-swipe-action>

<lingyun-swiper
  v-model:current="current"
  :images="images"
  :ratio="0.75"
  autoplay
  :interval="5000"
/>

<lingyun-tabbars
  v-model="current"
  :items="[
    { key: 'home', text: 'Home', icon: '⌂' },
    { key: 'search', role: 'search' },
  ]"
/>
<lingyun-tabs
  v-model="tab"
  :items="[
    { key: 'all', text: 'All' },
    { key: 'pending', text: 'Pending', badge: 3 },
    { key: 'done', text: 'Done' },
  ]"
/>
<lingyun-search-bar v-model="query" placeholder="Search" @confirm="onSearch" />
<lingyun-segmented-control v-model="current" :items="['Day', 'Week', 'Month', 'Year']" />

<lingyun-badge text="247" />
<lingyun-badge color="green" text="3" />
<lingyun-badge dot />
<lingyun-activity-indicator size="large" />
<lingyun-progress :percent="40" show-info />
<lingyun-empty variant="plain" title="No Notes" description="Start by adding a note." />

<lingyun-section title="Variant" hint="Sketch Style">
  <view class="lingyun-section-row">
    <lingyun-button variant="glass" text="Glass" />
  </view>
</lingyun-section>
```

## Markdown

`lingyun-markdown` 组件内自带 Markdown 解析器，把源文本解析成原生节点，不使用 `v-html` / `rich-text`，也不依赖任何第三方 npm 扩展；列表 / 引用在解析阶段拍平成缩进行，微信小程序不依赖递归组件。

```vue
<lingyun-markdown
  :content="article"
  :font-size="15"
  :line-height="24"
  @link-click="onLink"
  @image-click="onImage"
/>
```

| 属性 | 说明 | 默认 |
|------|------|------|
| `content` | Markdown 源文本 | '' |
| `emptyText` | 空内容文案 | 暂无内容 |
| `fontSize` / `lineHeight` | 正文字号 / 行高，px | 15 / 24 |
| `breaks` | 单个换行是否当 `<br>` | false |
| `selectable` | 是否允许长按选择文本 | false |
| `highlight` | 代码块是否启用内置语法高亮 | true |

| 事件 | 说明 |
|------|------|
| `link-click` | 点击链接，`{ href, title, text }` |
| `image-click` | 点击图片，`{ src, alt, title, href }` |

支持标题、段落、粗体 / 斜体 / 删除线、行内代码、围栏代码块（语言标签 + 内置语法高亮）、链接、图片、有序 / 无序列表（嵌套、任务列表）、引用、表格（对齐）和分割线。代码高亮支持 ts / js / json / html / vue / css / bash / sql / php / rust / swift 等常用语言，未知语言保持单色；原始 HTML 不执行（`<br>` 转成换行）。链接 / 图片不自动跳转，由页面决定。详见 [`doc/components/markdown.md`](../../../doc/components/markdown.md) 与 [`design/MARKDOWN.md`](../../../design/MARKDOWN.md)。

## 规范

按钮：[`design/BUTTONS.md`](../../../design/BUTTONS.md) · [Sketch Buttons](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/symbols?g=Buttons)

Tab Bars：[`design/TABBARS.md`](../../../design/TABBARS.md) · [Sketch Tab Bars](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/symbols?g=Tab%2520Bars)

Search Bar：[`design/SEARCHBARS.md`](../../../design/SEARCHBARS.md) · [Sketch Search Selected](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/f/C46C53EC-096C-448D-94FC-AB949829C87E#Inspect)

Lists：[`design/LISTS.md`](../../../design/LISTS.md) · [Sketch Lists · Grouped](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/f/085FCFF1-16ED-4956-8035-009960D451C1#Inspect)

Swipe Actions：[`design/SWIPE_ACTIONS.md`](../../../design/SWIPE_ACTIONS.md) · [Sketch Rows with Swipe Actions](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/symbols?g=Lists%252FLight%252FRows%2520with%2520Swipe%2520Actions)

Toolbars：[`design/TOOLBARS.md`](../../../design/TOOLBARS.md) · [Sketch Toolbars/Light/iPhone](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/symbols?g=Toolbars%252FLight%252FiPhone)

Sheets：[`design/SHEETS.md`](../../../design/SHEETS.md) · [Sketch Sheets/Light/iPhone](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/symbols?g=Sheets%252FLight%252FiPhone) · [Sheets/Dark/iPhone](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/symbols?g=Sheets%252FDark%252FiPhone)

Text Fields：[`design/TEXTFIELDS.md`](../../../design/TEXTFIELDS.md) · [Sketch Text Field Light](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/f/39D95D27-DDDF-4750-8ECE-18FF32FEC086#Inspect) · [Text Field Dark](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/f/CEBB1E12-74F7-4BF8-949D-3696FCFF4351#Inspect)

Markdown：[`design/MARKDOWN.md`](../../../design/MARKDOWN.md)

Alerts：[`design/ALERTS.md`](../../../design/ALERTS.md) · [Sketch Alerts/Light](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/symbols?g=Alerts%252FLight) · [Alerts/Dark](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/symbols?g=Alerts%252FDark)

Badges：[`design/BADGES.md`](../../../design/BADGES.md) · [Sketch App Icons / Badge](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/f/4FE3C0D6-2F3E-4203-A201-C708AFA8AC55#Inspect)

Segmented Controls：[`design/SEGMENTED_CONTROLS.md`](../../../design/SEGMENTED_CONTROLS.md) · [Sketch Segmented Controls](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/symbols?g=Segmented%2520Controls) · [Dark/Large](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/symbols?g=Segmented%2520Controls%252FDark%252FLarge)

Sidebar：[`design/SIDEBARS.md`](../../../design/SIDEBARS.md)

Charts（独立包）：[`lingyun-ui-charts/readme.md`](../lingyun-ui-charts/readme.md) · [`design/CHARTS.md`](../../../design/CHARTS.md)

Goods Nav：[`design/GOODS_NAV.md`](../../../design/GOODS_NAV.md)

Grid：[`design/GRID.md`](../../../design/GRID.md)

Indexed List：[`design/INDEXED_LIST.md`](../../../design/INDEXED_LIST.md)
