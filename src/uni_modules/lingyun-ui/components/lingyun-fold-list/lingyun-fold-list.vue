<template>
  <view v-if="rows.length" class="lingyun-fold-list" :class="{ 'lingyun-fold-list--plain': plain }">
    <view v-if="folded" class="lingyun-fold-list__preview">
      <view class="lingyun-fold-list__thumbs">
        <view v-for="row in previewRows" :key="row.key" class="lingyun-fold-list__thumb">
          <lingyun-image
            v-if="row.icon"
            :src="row.icon"
            width="100%"
            height="100%"
            :radius="12"
            mode="aspectFill"
          />
          <view v-else class="lingyun-fold-list__thumb-empty" />
        </view>
        <view v-if="overflow > 0" class="lingyun-fold-list__more">
          <text class="lingyun-fold-list__more-text">+{{ overflow }}</text>
        </view>
      </view>
    </view>

    <view v-else class="lingyun-fold-list__rows">
      <view
        v-for="(row, index) in rows"
        :key="row.key"
        class="lingyun-fold-list__row"
        hover-class="lingyun-fold-list__row--hover"
        @click="onRowClick(index)"
      >
        <view
          v-if="index > 0"
          class="lingyun-fold-list__line"
          :class="{ 'lingyun-fold-list__line--inset': !!row.icon }"
        />
        <view v-if="row.icon" class="lingyun-fold-list__thumb">
          <lingyun-image
            :src="row.icon"
            width="100%"
            height="100%"
            :radius="12"
            mode="aspectFill"
          />
        </view>
        <view class="lingyun-fold-list__main">
          <text v-if="row.title" class="lingyun-fold-list__title">{{ row.title }}</text>
          <text
            v-for="(line, lineIndex) in row.subtitles"
            :key="lineIndex"
            class="lingyun-fold-list__subtitle"
          >{{ line }}</text>
          <view v-if="row.price || row.originalPrice" class="lingyun-fold-list__prices">
            <text v-if="row.price" class="lingyun-fold-list__price">{{ row.price }}</text>
            <text v-if="row.originalPrice" class="lingyun-fold-list__original">{{ row.originalPrice }}</text>
          </view>
        </view>
        <text v-if="row.quantity" class="lingyun-fold-list__qty">{{ row.quantity }}</text>
      </view>
    </view>

    <view
      v-if="canExpand"
      :id="toggleId"
      class="lingyun-fold-list__toggle"
      hover-class="lingyun-fold-list__toggle--hover"
      @click="onToggle"
    >
      <view class="lingyun-fold-list__line lingyun-fold-list__line--full" />
      <text class="lingyun-fold-list__toggle-text">{{ open ? collapseText : expandText }}</text>
      <lingyun-icon :type="open ? 'up' : 'down'" :size="14" color="primary" />
    </view>

    <!-- #ifdef MP-WEIXIN -->
    <root-portal>
    <!-- #endif -->
    <!-- #ifndef MP-WEIXIN -->
    <teleport to="body">
    <!-- #endif -->
      <view
        v-if="showFloat"
        class="lingyun-fold-list__float"
        :class="themeClass"
        hover-class="lingyun-fold-list__float--hover"
        @click="onToggle"
      >
        <text class="lingyun-fold-list__float-text">{{ collapseText }}</text>
        <lingyun-icon type="up" :size="14" color="primary" />
      </view>
    <!-- #ifndef MP-WEIXIN -->
    </teleport>
    <!-- #endif -->
    <!-- #ifdef MP-WEIXIN -->
    </root-portal>
    <!-- #endif -->
  </view>
</template>

<script setup lang="ts">
  import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
  import { useLingyunTheme } from '../../utils/theme'

  defineOptions({ name: 'LingyunFoldList' })

  const props = withDefaults(
    defineProps<{
      /** 列表数据。字段名由下面的 *Field 指定 */
      items?: Record<string, unknown>[]
      /** 标题字段 */
      titleField?: string
      /** 图标 / 缩略图字段，值为图片地址 */
      iconField?: string
      /** 副标题字段。字符串一行；数组一项一行。字符串里的换行也会拆开 */
      subtitleField?: string
      /** 现价字段。空则不显示价格 */
      priceField?: string
      /** 原价字段。有值时在现价后划线显示 */
      originalPriceField?: string
      /** 数量字段。有值时右侧显示 ×n */
      quantityField?: string
      /** 价格前缀 */
      currency?: string
      /** 超过这么多条时收起，收起态只露出这么多张缩略图 */
      collapseAfter?: number
      /** 能否点「查看详情」展开。关掉后只按 collapseAfter 收起，没有展开按钮 */
      expandable?: boolean
      /** 不自带卡片底色、圆角和左右外边距，嵌进已有卡片时用 */
      plain?: boolean
      /** 展开文案 */
      expandText?: string
      /** 收起文案 */
      collapseText?: string
      /** 受控展开。不传则组件自己记状态，超过 collapseAfter 时默认收起 */
      expanded?: boolean
    }>(),
    {
      items: () => [],
      titleField: 'title',
      iconField: 'icon',
      subtitleField: 'subtitle',
      priceField: 'price',
      originalPriceField: 'originalPrice',
      quantityField: 'quantity',
      currency: '¥',
      collapseAfter: 3,
      expandable: true,
      plain: false,
      expandText: '查看详情',
      collapseText: '收起详情',
    },
  )

  const emit = defineEmits<{
    'update:expanded': [value: boolean]
    'item-click': [payload: { index: number; item: Record<string, unknown> }]
  }>()

  interface FoldRow {
    key: string
    title: string
    icon: string
    subtitles: string[]
    price: string
    originalPrice: string
    quantity: string
  }

  const innerOpen = ref(false)

  watch(
    () => props.expanded,
    (value) => {
      if (typeof value === 'boolean') innerOpen.value = value
    },
    { immediate: true },
  )

  const limit = computed((): number => {
    const count = Math.floor(Number(props.collapseAfter))
    return count > 0 ? count : 3
  })

  function readField(item: Record<string, unknown>, field: string): unknown {
    const key = field.trim()
    if (!key) return undefined
    return item[key]
  }

  function readText(value: unknown): string {
    if (Array.isArray(value)) {
      return value
        .map((part) => (part == null ? '' : String(part).trim()))
        .filter((part) => part.length > 0)
        .join(' ')
    }
    if (value == null) return ''
    return String(value).trim()
  }

  function readLines(value: unknown): string[] {
    if (Array.isArray(value)) {
      return value
        .map((part) => (part == null ? '' : String(part).trim()))
        .filter((part) => part.length > 0)
    }
    if (value == null) return []
    return String(value)
      .split(/\r?\n/)
      .map((part) => part.trim())
      .filter((part) => part.length > 0)
  }

  function readMoney(value: unknown): string {
    if (value == null || value === '') return ''
    const amount = typeof value === 'number' ? value : Number(String(value).replace(/[,，]/g, ''))
    if (!Number.isFinite(amount)) return ''
    return `${props.currency}${amount.toFixed(2)}`
  }

  function readQuantity(value: unknown): string {
    if (value == null || value === '') return ''
    const count = typeof value === 'number' ? value : Number(value)
    if (!Number.isFinite(count)) return ''
    return `×${count}`
  }

  const rows = computed((): FoldRow[] => {
    const source = Array.isArray(props.items) ? props.items : []
    const list: FoldRow[] = []
    source.forEach((item, index) => {
      if (!item || typeof item !== 'object') return
      list.push({
        key: `fold-${index}`,
        title: readText(readField(item, props.titleField)),
        icon: readText(readField(item, props.iconField)),
        subtitles: readLines(readField(item, props.subtitleField)),
        price: readMoney(readField(item, props.priceField)),
        originalPrice: readMoney(readField(item, props.originalPriceField)),
        quantity: readQuantity(readField(item, props.quantityField)),
      })
    })
    return list
  })

  const canFold = computed(() => rows.value.length > limit.value)
  const canExpand = computed(() => props.expandable && canFold.value)
  const open = computed(() => {
    if (!canFold.value) return true
    if (!props.expandable) return false
    return innerOpen.value
  })
  const folded = computed(() => canFold.value && !open.value)
  const previewRows = computed(() => rows.value.slice(0, limit.value))
  const overflow = computed(() => Math.max(0, rows.value.length - previewRows.value.length))

  function onToggle(): void {
    if (!canExpand.value) return
    const next = !innerOpen.value
    innerOpen.value = next
    emit('update:expanded', next)
  }

  function onRowClick(index: number): void {
    const item = props.items?.[index]
    if (!item) return
    emit('item-click', { index, item })
  }

  const instance = getCurrentInstance()
  const toggleId = `lingyun-fold-toggle-${instance?.uid ?? 0}`
  /** 底部收起按钮是否在滚动区域里。先当作在，量完再决定要不要悬浮 */
  const toggleInView = ref(true)
  const showFloat = computed(() => canExpand.value && open.value && !toggleInView.value)
  const themeClass = computed(() => {
    try {
      return useLingyunTheme().rootClass || 'theme-light'
    } catch {
      return 'theme-light'
    }
  })

  interface NodeRect {
    top?: number
    bottom?: number
    left?: number
    width?: number
    height?: number
  }

  let listening = false
  let timer: ReturnType<typeof setInterval> | null = null

  function applyVisibility(top: number, bottom: number, width: number, portTop: number, portBottom: number): void {
    if (width <= 0) {
      toggleInView.value = true
      return
    }
    toggleInView.value = bottom > portTop + 0.5 && top < portBottom - 0.5
  }

  function portOf(el: Element): { top: number; bottom: number } {
    let node: Element | null = el.parentElement
    while (node && node !== document.body && node !== document.documentElement) {
      const oy = window.getComputedStyle(node).overflowY
      if ((oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight + 1) {
        const rect = node.getBoundingClientRect()
        return { top: rect.top, bottom: rect.bottom }
      }
      node = node.parentElement
    }
    return { top: 0, bottom: window.innerHeight }
  }

  function measureDom(): void {
    const el = document.getElementById(toggleId)
    if (!el) return
    const rect = el.getBoundingClientRect()
    const port = portOf(el)
    applyVisibility(rect.top, rect.bottom, rect.width, port.top, port.bottom)
  }

  function pickPort(box: NodeRect, list: NodeRect[]): { top: number; bottom: number } {
    const center = (box.left ?? 0) + (box.width ?? 0) / 2
    let best: NodeRect | null = null
    list.forEach((item) => {
      if (!item?.width) return
      const left = item.left ?? 0
      const right = left + item.width
      if (center < left || center > right) return
      if (!best || item.width < (best.width ?? 0)) best = item
    })
    if (!best) {
      const info = uni.getWindowInfo()
      return { top: 0, bottom: info.windowHeight || 0 }
    }
    const top = best.top ?? 0
    return { top, bottom: top + (best.height ?? 0) }
  }

  function measureQuery(): void {
    const proxy = instance?.proxy
    if (!proxy) return
    uni
      .createSelectorQuery()
      .in(proxy as never)
      .select(`#${toggleId}`)
      .boundingClientRect()
      .exec((res) => {
        const box = (res && res[0]) as NodeRect | null
        if (!box?.width) {
          toggleInView.value = true
          return
        }
        uni
          .createSelectorQuery()
          .selectAll('scroll-view')
          .boundingClientRect()
          .exec((nodes) => {
            const raw = nodes && nodes[0]
            const list = (Array.isArray(raw) ? raw : raw ? [raw] : []) as NodeRect[]
            const port = pickPort(box, list)
            applyVisibility(box.top ?? 0, box.bottom ?? 0, box.width ?? 0, port.top, port.bottom)
          })
      })
  }

  function measure(): void {
    if (typeof document !== 'undefined') {
      measureDom()
      return
    }
    measureQuery()
  }

  function startWatch(): void {
    measure()
    if (typeof document !== 'undefined') {
      if (!listening) {
        window.addEventListener('scroll', measure, { passive: true, capture: true })
        window.addEventListener('resize', measure)
        listening = true
      }
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => measure())
      return
    }
    if (timer != null) return
    timer = setInterval(() => measure(), 120)
  }

  function stopWatch(): void {
    if (listening && typeof window !== 'undefined') {
      window.removeEventListener('scroll', measure, true)
      window.removeEventListener('resize', measure)
      listening = false
    }
    if (timer != null) {
      clearInterval(timer)
      timer = null
    }
  }

  function syncWatch(): void {
    if (!(canExpand.value && open.value)) {
      stopWatch()
      toggleInView.value = true
      return
    }
    startWatch()
  }

  watch([canExpand, open, rows], () => {
    void nextTick(() => syncWatch())
  })

  onMounted(() => {
    void nextTick(() => syncWatch())
  })

  onBeforeUnmount(() => {
    stopWatch()
  })
</script>

<style lang="scss">
  @import '../../styles/variables.scss';
  @import '../../styles/setting/_glass.scss';

  .lingyun-fold-list {
    margin: 0 16px;
    border-radius: 26px;
    overflow: hidden;
    background: var(--lingyun-bg-grouped-secondary, #ffffff);
  }

  .lingyun-fold-list--plain {
    margin: 0;
    border-radius: 0;
    background: transparent;
  }

  .lingyun-fold-list__row--hover {
    background: var(--lingyun-fill-tertiary, rgba(120, 120, 128, 0.12));
  }

  .lingyun-fold-list__preview {
    padding: 14px 16px 12px;
  }

  .lingyun-fold-list__thumbs {
    display: flex;
    flex-direction: row;
    align-items: center;
  }

  .lingyun-fold-list__thumb {
    width: 52px;
    height: 52px;
    margin-right: 8px;
    border-radius: 12px;
    overflow: hidden;
    flex-shrink: 0;
  }

  .lingyun-fold-list__thumbs .lingyun-fold-list__thumb:last-child {
    margin-right: 0;
  }

  .lingyun-fold-list__thumb-empty {
    width: 52px;
    height: 52px;
    border-radius: 12px;
    background: var(--lingyun-fill-tertiary, rgba(120, 120, 128, 0.12));
  }

  .lingyun-fold-list__more {
    width: 32px;
    height: 32px;
    margin-left: 4px;
    border-radius: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    background: var(--lingyun-fill-tertiary, rgba(120, 120, 128, 0.16));
  }

  .lingyun-fold-list__more-text {
    font-size: 15px;
    font-weight: 600;
    line-height: 20px;
    color: var(--lingyun-label-secondary, #8e8e93);
  }

  .lingyun-fold-list__row {
    position: relative;
    display: flex;
    flex-direction: row;
    align-items: center;
    padding: 12px 16px;
  }

  .lingyun-fold-list__main {
    flex: 1;
    min-width: 0;
    padding-top: 1px;
  }

  .lingyun-fold-list__title {
    display: block;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 17px;
    font-weight: 400;
    line-height: 22px;
    color: var(--lingyun-label, #1c1c1e);
  }

  .lingyun-fold-list__subtitle {
    display: block;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    margin-top: 2px;
    font-size: 13px;
    font-weight: 400;
    line-height: 18px;
    color: var(--lingyun-label-secondary, #8e8e93);
  }

  .lingyun-fold-list__prices {
    display: flex;
    flex-direction: row;
    align-items: baseline;
    margin-top: 4px;
  }

  .lingyun-fold-list__price {
    font-size: 17px;
    font-weight: 600;
    line-height: 22px;
    color: var(--lingyun-label, #1c1c1e);
  }

  .lingyun-fold-list__original {
    margin-left: 6px;
    font-size: 13px;
    font-weight: 400;
    line-height: 18px;
    color: var(--lingyun-label-secondary, #8e8e93);
    text-decoration: line-through;
  }

  .lingyun-fold-list__qty {
    align-self: center;
    flex-shrink: 0;
    margin-left: 12px;
    font-size: 15px;
    font-weight: 400;
    line-height: 20px;
    color: var(--lingyun-label-secondary, #8e8e93);
  }

  .lingyun-fold-list__line {
    position: absolute;
    left: 16px;
    right: 0;
    top: 0;
    height: 1px;
    transform: scaleY(0.5);
    transform-origin: 0 0;
    background: var(--lingyun-separator, rgba(60, 60, 67, 0.29));
  }

  .lingyun-fold-list__line--inset {
    left: 80px;
  }

  .lingyun-fold-list__line--full {
    left: 16px;
    right: 16px;
  }

  .lingyun-fold-list__toggle {
    position: relative;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    padding: 12px 16px 14px;
  }

  .lingyun-fold-list__toggle--hover {
    background: var(--lingyun-fill-tertiary, rgba(120, 120, 128, 0.12));
  }

  .lingyun-fold-list__toggle-text {
    margin-right: 4px;
    font-size: 15px;
    font-weight: 400;
    line-height: 20px;
    color: var(--lingyun-primary, #0088ff);
  }

  .lingyun-fold-list__float {
    position: fixed;
    z-index: 80;
    right: calc(12px + env(safe-area-inset-right));
    top: 50%;
    transform: translateY(-50%);
    display: flex;
    flex-direction: row;
    align-items: center;
    padding: 10px 14px;
    @include lingyun-glass-control;
  }

  .lingyun-fold-list__float-text {
    margin-right: 4px;
    font-size: 15px;
    font-weight: 400;
    line-height: 20px;
    color: var(--lingyun-primary, #0088ff);
    white-space: nowrap;
  }

  .lingyun-fold-list__float--hover {
    box-shadow:
      var(--lingyun-glass-control-lens, #{$lingyun-glass-control-lens}),
      0 0 0 0.5px var(--lingyun-glass-control-ring, #{$lingyun-glass-control-ring}),
      0 8px 20px rgba(0, 0, 0, 0.16);
  }
</style>
