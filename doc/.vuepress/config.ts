import { readFileSync } from 'node:fs'
import { viteBundler } from '@vuepress/bundler-vite'
import { slimsearchPlugin } from '@vuepress/plugin-slimsearch'
import { defaultTheme } from '@vuepress/theme-default'
import { defineUserConfig, type Plugin } from 'vuepress'

import { injectChangelogs, readLingyunPackageVersions } from './plugins/injectChangelogs'

const versions = readLingyunPackageVersions()
const lingyunVersion = versions.ui || (
  JSON.parse(
    readFileSync(new URL('../../src/uni_modules/lingyun-ui/package.json', import.meta.url), 'utf8'),
  ).version as string
)

/** 手册里的版本占位在编译时换成各包 package.json，不在文档里手写。 */
const lingyunVersionPlugin: Plugin = {
  name: 'lingyun-version',
  extendsMarkdown: (md) => {
    md.core.ruler.before('normalize', 'lingyun-version', (state) => {
      state.src = state.src
        .replaceAll('{{ lingyunVersion }}', lingyunVersion)
        .replaceAll('{{ uiVersion }}', versions.ui || lingyunVersion)
        .replaceAll('{{ chartsVersion }}', versions.charts || '')
        .replaceAll('{{ pageVersion }}', versions.page || '')
    })
  },
  // frontmatter 在 markdown-it 之前抽出，首页版本走这里注入
  extendsPage: (page) => {
    if (page.path !== '/' && page.path !== '/index.html') return
    page.frontmatter.uiVersion = versions.ui || lingyunVersion
    page.frontmatter.chartsVersion = versions.charts || ''
    page.frontmatter.pageVersion = versions.page || ''
  },
}

/**
 * 文档里的 `<!-- demo-source: 相对仓库根的文件路径 -->` 在构建 / dev 时读取源码，
 * 展开成可折叠的代码块：文档里不用手贴代码，改了源码文档自动跟着变。
 */
const REPO_ROOT = new URL('../../', import.meta.url)
const SOURCE_LANG: Record<string, string> = {
  vue: 'vue',
  ts: 'typescript',
  js: 'javascript',
  json: 'json',
  scss: 'scss',
  css: 'css',
  md: 'md',
}

function buildDemoSource(relativePath: string): string {
  try {
    if (!/^(src|design|doc)\//.test(relativePath)) throw new Error('outside repo')
    const raw = readFileSync(new URL(relativePath, REPO_ROOT), 'utf8')
    const content = raw.replace(/\r\n/g, '\n').replace(/\s+$/, '')
    const longestRun = Math.max(2, ...(content.match(/`+/g) || []).map((run) => run.length))
    const fence = '`'.repeat(longestRun + 1)
    const ext = relativePath.split('.').pop() || ''
    const lang = SOURCE_LANG[ext] || 'text'
    const lines = content ? content.split('\n').length : 0
    return [
      '<details class="demo-source">',
      `<summary>查看演示源码 · <code>${relativePath}</code>（${lines} 行）</summary>`,
      '',
      `${fence}${lang}`,
      content,
      fence,
      '',
      '</details>',
    ].join('\n')
  } catch {
    return `> ⚠️ 演示源码读取失败：\`${relativePath}\``
  }
}

const demoSourcePlugin: Plugin = {
  name: 'lingyun-demo-source',
  extendsMarkdown: (md) => {
    md.core.ruler.before('normalize', 'lingyun-demo-source', (state) => {
      state.src = state.src.replace(
        /<!--\s*demo-source:\s*([^\s>]+)\s*-->/g,
        (_match: string, file: string) => buildDemoSource(String(file)),
      )
    })
  },
}

const guideSidebar = [
  {
    text: '接入',
    children: [
      { text: '接入', link: '/guide/start.html' },
      { text: '屏幕', link: '/guide/screen.html' },
      { text: '反馈', link: '/guide/feedback.html' },
      { text: '分栏页面（列表 + 详情）', link: '/guide/split-pages.html' },
    ],
  },
]

const changelogSidebar = [
  {
    text: '更新记录',
    children: [
      { text: '总览', link: '/changelog/' },
      {
        text: versions.ui ? `组件 ${versions.ui}` : '组件',
        link: '/changelog/ui.html',
      },
      {
        text: versions.charts ? `图表 ${versions.charts}` : '图表',
        link: '/changelog/charts.html',
      },
      {
        text: versions.page ? `页面 ${versions.page}` : '页面',
        link: '/changelog/page.html',
      },
    ],
  },
]

const pageSidebar = [
  {
    text: '标准页面',
    children: [
      { text: '页面扩展', link: '/page/' },
      { text: '登录', link: '/page/login.html' },
      { text: '404', link: '/page/404.html' },
      { text: '点单加购', link: '/page/order-goods.html' },
      { text: '订货单列表', link: '/page/purchase-order-list.html' },
      { text: '订货单详情', link: '/page/purchase-order-detail.html' },
      { text: '订货单列表与详情', link: '/page/purchase-order-split.html' },
      { text: '记录列表 Demo', link: '/page/records.html' },
      { text: '纯列表 Demo', link: '/page/plain-list.html' },
      { text: '列表与详情 Demo', link: '/page/list-detail.html' },
    ],
  },
]

const chartSidebar = [
  {
    text: '图表',
    children: [
      { text: '图表', link: '/charts/' },
      { text: '柱状图', link: '/charts/column.html' },
      { text: '堆积图', link: '/charts/stack.html' },
      { text: '条状图', link: '/charts/bar.html' },
      { text: '折线图', link: '/charts/line.html' },
      { text: '曲线图', link: '/charts/curve.html' },
      { text: '区域图', link: '/charts/area.html' },
      { text: '饼图', link: '/charts/pie.html' },
      { text: '圆环图', link: '/charts/ring.html' },
      { text: '玫瑰图', link: '/charts/rose.html' },
      { text: '漏斗图', link: '/charts/funnel.html' },
      { text: '雷达图', link: '/charts/radar.html' },
      { text: '仪表盘', link: '/charts/gauge.html' },
      { text: '圆弧进度', link: '/charts/arcbar.html' },
      { text: '山峰图', link: '/charts/mount.html' },
      { text: '混合图', link: '/charts/mix.html' },
      { text: '散点图', link: '/charts/scatter.html' },
      { text: '气泡图', link: '/charts/bubble.html' },
      { text: 'K 线图', link: '/charts/candle.html' },
      { text: '词云图', link: '/charts/word.html' },
      { text: '地图', link: '/charts/map.html' },
      { text: '时间轴折线', link: '/charts/tline.html' },
      { text: '时间轴区域', link: '/charts/tarea.html' },
    ],
  },
]

const componentSidebar = [
  {
    text: '组件',
    children: [{ text: '目录', link: '/components/' }],
  },
  {
    text: '页面与导航',
    children: [
      { text: '页面壳', link: '/components/app-page.html' },
      { text: '分栏布局', link: '/components/split-layout.html' },
      { text: '窄屏', link: '/components/mobile.html' },
      { text: '平板与电脑', link: '/components/pc.html' },
      { text: '宽屏目录', link: '/components/page-nav.html' },
      { text: '顶栏', link: '/components/toolbars.html' },
      { text: '底部工具栏', link: '/components/bottom-toolbar.html' },
      { text: '主题切换', link: '/components/theme-action.html' },
      { text: '底栏', link: '/components/tabbars.html' },
      { text: '顶部 Tabs', link: '/components/tabs.html' },
      { text: '搜索栏', link: '/components/search-bar.html' },
      { text: '侧栏浮层', link: '/components/sidebar.html' },
    ],
  },
  {
    text: '基础控件',
    children: [
      { text: '布局', link: '/components/layout.html' },
      { text: '按钮', link: '/components/button.html' },
      { text: '图标', link: '/components/icon.html' },
      { text: '复制', link: '/components/copy.html' },
      { text: '保存为图片', link: '/components/save-image.html' },
      { text: '扫码', link: '/components/scan.html' },
      { text: '二维码', link: '/components/qrcode.html' },
      { text: '条码', link: '/components/barcode.html' },
      { text: '角标', link: '/components/badge.html' },
      { text: '分段控件', link: '/components/segmented-control.html' },
      { text: '标签', link: '/components/tag.html' },
      { text: '筛选胶囊', link: '/components/chip.html' },
      { text: '文本', link: '/components/text.html' },
      { text: 'Markdown', link: '/components/markdown.html' },
      { text: '日期显示', link: '/components/date-text.html' },
      { text: '日历', link: '/components/calendar.html' },
      { text: '位置选择', link: '/components/location-picker.html' },
      { text: '可搜索选择', link: '/components/combobox.html' },
      { text: '标签输入', link: '/components/token-field.html' },
      { text: '金额显示', link: '/components/amount-text.html' },
      { text: '图片', link: '/components/image.html' },
      { text: '图片轮播', link: '/components/swiper.html' },
      { text: '头像', link: '/components/avatar.html' },
      { text: '分页点', link: '/components/page-control.html' },
    ],
  },
  {
    text: '表单',
    children: [
      { text: '输入框', link: '/components/text-field.html' },
      { text: '图片上传', link: '/components/image-upload.html' },
      { text: '文件上传', link: '/components/file-upload.html' },
      { text: '手写签名', link: '/components/signature.html' },
      { text: '表单', link: '/components/form.html' },
      { text: '表单分组', link: '/components/form-group.html' },
      { text: '表单行', link: '/components/form-item.html' },
      { text: '开关', link: '/components/switch.html' },
      { text: '步进器', link: '/components/stepper.html' },
      { text: '日期切换器', link: '/components/date-switcher.html' },
      { text: '复选框', link: '/components/checkbox.html' },
      { text: '单选', link: '/components/radio.html' },
      { text: '单选组', link: '/components/radio-group.html' },
      { text: '多选列表', link: '/components/data-checkbox.html' },
      { text: '单选列表', link: '/components/data-radio.html' },
      { text: '滑条', link: '/components/slider.html' },
      { text: '评分', link: '/components/rating.html' },
      { text: '选择器', link: '/components/picker.html' },
      { text: '日期选择器', link: '/components/date-picker.html' },
      { text: '级联选择', link: '/components/data-picker.html' },
    ],
  },
  {
    text: '列表与内容',
    children: [
      { text: '列表', link: '/components/list.html' },
      { text: '列表行', link: '/components/list-item.html' },
      { text: '折叠明细', link: '/components/fold-list.html' },
      { text: '分组标题', link: '/components/group-header.html' },
      { text: '分组卡片', link: '/components/section.html' },
      { text: '折叠分组', link: '/components/accordion.html' },
      { text: '横幅', link: '/components/banner.html' },
      { text: '步骤条', link: '/components/steps.html' },
      { text: '时间线', link: '/components/timeline.html' },
      { text: '加载更多', link: '/components/load-more.html' },
      { text: '分页', link: '/components/pagination.html' },
      { text: '表格', link: '/components/table.html' },
      { text: '滑动容器', link: '/components/swipe-action.html' },
      { text: '滑动行', link: '/components/swipe-action-item.html' },
      { text: '空状态', link: '/components/empty.html' },
      { text: '骨架屏', link: '/components/skeleton.html' },
      { text: '下拉刷新', link: '/components/refresh.html' },
      { text: '宫格', link: '/components/grid.html' },
      { text: '索引列表', link: '/components/indexed-list.html' },
    ],
  },
  {
    text: '反馈',
    children: [
      { text: '加载转圈', link: '/components/activity-indicator.html' },
      { text: '进度', link: '/components/progress.html' },
      { text: '轻提示', link: '/components/toast.html' },
      { text: '通知条', link: '/components/notice-bar.html' },
      { text: '加载遮罩', link: '/components/hud.html' },
      { text: '反馈宿主', link: '/components/feedback-host.html' },
    ],
  },
  {
    text: '浮层',
    children: [
      { text: '弹窗', link: '/components/alert.html' },
      { text: '轻提示气泡', link: '/components/tooltip.html' },
      { text: '底部面板', link: '/components/sheets.html' },
      { text: '操作列表', link: '/components/action-sheet.html' },
      { text: '分享面板', link: '/components/activity-view.html' },
      { text: '气泡', link: '/components/popover.html' },
      { text: '菜单', link: '/components/menu.html' },
      { text: '上下文菜单', link: '/components/context-menu.html' },
      { text: '悬浮按钮', link: '/components/fab.html' },
      { text: '商品导航', link: '/components/goods-nav.html' },
    ],
  },
]

export default defineUserConfig({
  lang: 'zh-CN',
  title: '凌云UI 使用手册',
  description: '组件用法与示例',
  bundler: viteBundler({
    viteOptions: {
      build: {
        // 订货单页内嵌多份演示源码，压缩后约 840KB，超过默认 500KB 提示线
        chunkSizeWarningLimit: 1200,
        rolldownOptions: {
          checks: {
            // 关掉构建结束时的插件耗时统计
            pluginTimings: false,
          },
        },
      },
      css: {
        preprocessorOptions: {
          scss: {
            // 与 vite.config.ts 一致：手册站会编译 lingyun-ui 的 @import / mix()，先静默弃用噪声
            silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'if-function', 'legacy-js-api'],
          },
        },
      },
    },
  }),
  theme: defaultTheme({
    repo: 'qiudeteng/lingyun-ui-uniapp',
    repoLabel: 'GitHub',
    sidebarDepth: 0,
    navbar: [
      { text: '接入', link: '/guide/start.html', activeMatch: '^/guide/' },
      { text: '组件', link: '/components/', activeMatch: '^/components/' },
      { text: '图表', link: '/charts/', activeMatch: '^/charts/' },
      { text: '页面', link: '/page/', activeMatch: '^/page/' },
      {
        text: '更新记录',
        children: [
          { text: '总览', link: '/changelog/' },
          {
            text: versions.ui ? `组件 ${versions.ui}` : '组件',
            link: '/changelog/ui.html',
          },
          {
            text: versions.charts ? `图表 ${versions.charts}` : '图表',
            link: '/changelog/charts.html',
          },
          {
            text: versions.page ? `页面包 ${versions.page}` : '页面包',
            link: '/changelog/page.html',
          },
        ],
      },
    ],
    sidebar: {
      '/guide/': guideSidebar,
      '/charts/': chartSidebar,
      '/components/': componentSidebar,
      '/page/': pageSidebar,
      '/changelog/': changelogSidebar,
    },
  }),
  plugins: [
    lingyunVersionPlugin,
    demoSourcePlugin,
    injectChangelogs(),
    slimsearchPlugin({
      indexContent: true,
    }),
  ],
})
