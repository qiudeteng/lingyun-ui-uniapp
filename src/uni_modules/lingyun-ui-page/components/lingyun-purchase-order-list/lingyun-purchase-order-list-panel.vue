<template>
<view
  class="lingyun-purchase-order-list"
  :class="{
    'lingyun-purchase-order-list--full': full,
    'lingyun-purchase-order-list--blank': loading || !displayOrders.length,
  }"
>
  <view class="lingyun-purchase-order-list__body">
    <scroll-view
      class="lingyun-purchase-order-list__scroll"
      scroll-y
      :show-scrollbar="false"
      :lower-threshold="80"
      :upper-threshold="2"
      :scroll-into-view="scrollIntoView"
      @scroll="onScroll"
      @scrolltoupper="onScrollToUpper"
      @scrolltolower="onScrollToLower"
    >
      <view
        class="lingyun-purchase-order-list__content"
        :class="{ 'lingyun-purchase-order-list__content--full': full }"
      >
        <view id="lingyun-purchase-order-list-top" class="lingyun-purchase-order-list__anchor" />
        <view
          v-if="scrollUnderToolbar || topSpace > 0"
          class="lingyun-purchase-order-list__top-space"
          :style="topSpace > 0 ? { height: `${topSpace}px` } : undefined"
        />
        <view v-if="loading" class="lingyun-purchase-order-list__state">
          <lingyun-activity-indicator size="large" />
          <text class="lingyun-purchase-order-list__state-text">{{ loadingText }}</text>
        </view>

        <template v-else-if="displayOrders.length">
          <view
            v-for="(order, index) in displayOrders"
            :key="order.key || order.number"
            class="lingyun-purchase-order-list__card"
            :class="{ 'lingyun-purchase-order-list__card--selected': isSelected(order) }"
            hover-class="lingyun-purchase-order-list__card--hover"
            :hover-start-time="20"
            :hover-stay-time="70"
            role="button"
            @click="onPurchaseOrderClick(order, index)"
          >
            <view class="lingyun-purchase-order-list__head">
              <text class="lingyun-purchase-order-list__number">{{ order.number }}</text>
              <text
                class="lingyun-purchase-order-list__status"
                :style="{ color: listStatusMeta(order).color }"
              >{{ listStatusMeta(order).text }}</text>
              <lingyun-icon
                class="lingyun-purchase-order-list__chevron"
                type="right"
                :size="16"
                color="var(--lingyun-system-gray3, #c7c7cc)"
              />
            </view>

            <view v-if="order.items && order.items.length" class="lingyun-purchase-order-list__media">
              <view class="lingyun-purchase-order-list__thumbs">
                <view
                  v-for="item in visibleThumbs(order)"
                  :key="item.key"
                  class="lingyun-purchase-order-list__thumb"
                >
                  <lingyun-image
                    v-if="item.image"
                    :src="item.image"
                    mode="aspectFill"
                    :width="52"
                    :height="52"
                    :radius="10"
                  />
                  <text v-else class="lingyun-purchase-order-list__thumb-fallback">
                    {{ firstChar(item.name) }}
                  </text>
                </view>
                <text v-if="extraThumbCount(order)" class="lingyun-purchase-order-list__thumb-more">
                  +{{ extraThumbCount(order) }}
                </text>
              </view>
              <view class="lingyun-purchase-order-list__totals">
                <text class="lingyun-purchase-order-list__count">共 {{ orderItemsCount(order) }} 件</text>
                <text class="lingyun-purchase-order-list__total">{{ currency }}{{ formatAmount(orderTotal(order)) }}</text>
              </view>
            </view>

            <view class="lingyun-purchase-order-list__foot">
              <view class="lingyun-purchase-order-list__meta">
                <lingyun-date-text
                  v-if="order.createdAt"
                  :value="order.createdAt"
                  precision="minute"
                  type="caption1"
                  color="tertiary"
                />
                <text v-if="subOrderSummary(order)" class="lingyun-purchase-order-list__meta-text">
                  {{ subOrderSummary(order) }}
                </text>
              </view>
              <view v-if="orderActions(order).length" class="lingyun-purchase-order-list__actions">
                <view
                  v-for="(action, actionIndex) in orderActions(order)"
                  :key="action.key"
                  class="lingyun-purchase-order-list__action"
                  @click.stop="onAction(order, action)"
                >
                  <lingyun-button
                    :text="action.text"
                    :variant="actionVariantIn(action, actionIndex, orderActions(order))"
                    :role="action.role || 'normal'"
                    :disabled="action.disabled"
                    size="small"
                  />
                </view>
              </view>
            </view>
          </view>

          <view class="lingyun-purchase-order-list__load-state">
            <template v-if="loadingMore">
              <lingyun-activity-indicator size="small" />
              <text class="lingyun-purchase-order-list__load-text">{{ loadingMoreText }}</text>
            </template>
            <text v-else-if="!hasMore" class="lingyun-purchase-order-list__no-more">{{ noMoreText }}</text>
          </view>
        </template>

        <view v-else class="lingyun-purchase-order-list__state lingyun-purchase-order-list__state--empty">
          <lingyun-empty variant="plain" :title="emptyText" />
        </view>
      </view>
    </scroll-view>
  </view>
</view>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { type PropType } from 'vue'
import { useLingyunAppPageScroll } from '../../../lingyun-ui/components/lingyun-app-page/useLingyunAppPageScroll'
import type {
  LingyunPurchaseOrderDetailAction,
  LingyunPurchaseOrderDetailStatus,
} from '../lingyun-purchase-order-detail/types'
import type {
  LingyunPurchaseOrderListActionPayload,
  LingyunPurchaseOrderListFilter,
  LingyunPurchaseOrderListFilterKey,
  LingyunPurchaseOrderListFilterPayload,
  LingyunPurchaseOrderListOrder,
  LingyunPurchaseOrderListOrderPayload,
  LingyunPurchaseOrderListStatus,
} from './types'

interface ListStatusMeta {
  text: string
  color: string
}

const LIST_STATUS_META: Record<LingyunPurchaseOrderListStatus, ListStatusMeta> = {
  pendingReview: {
    text: '待审核',
    color: 'var(--lingyun-system-purple, #cb30e0)',
  },
  inProgress: {
    text: '进行中',
    color: 'var(--lingyun-system-blue, #0088ff)',
  },
  completed: {
    text: '已完成',
    color: 'var(--lingyun-system-green, #34c759)',
  },
  cancelled: {
    text: '已取消',
    color: 'var(--lingyun-system-gray, #8e8e93)',
  },
}

const DEFAULT_ACTIONS: Record<LingyunPurchaseOrderDetailStatus, LingyunPurchaseOrderDetailAction[]> = {
  pendingReview: [
    { key: 'cancel', text: '取消订货单', variant: 'bordered', role: 'destructive' },
  ],
  pendingPayment: [
    { key: 'cancel', text: '取消订货单', variant: 'bordered', role: 'destructive' },
    { key: 'pay', text: '去支付', variant: 'borderedProminent' },
  ],
  pendingShipment: [
    { key: 'remind', text: '提醒发货', variant: 'borderedProminent' },
  ],
  shipped: [
    { key: 'confirm', text: '确认收货', variant: 'borderedProminent' },
  ],
  completed: [
    { key: 'aftersale', text: '申请售后', variant: 'bordered' },
    { key: 'rebuy', text: '再来一单', variant: 'borderedProminent' },
  ],
  cancelled: [
    { key: 'rebuy', text: '再来一单', variant: 'borderedProminent' },
  ],
  refund: [
    { key: 'refundDetail', text: '退款详情', variant: 'borderedProminent' },
  ],
}

const DEFAULT_FILTERS: LingyunPurchaseOrderListFilter[] = [
  { key: 'all', text: '全部' },
  { key: 'pendingReview', text: '待审核' },
  { key: 'inProgress', text: '进行中' },
  { key: 'completed', text: '已完成' },
  { key: 'cancelled', text: '已取消' },
]

/**
 * lingyun-purchase-order-list
 * 订货单列表标准页：状态筛选 + 订货单卡片 + 商品摘要 + 金额 + 操作。
 * 数据驱动，不请求接口；筛选、点订货单、操作、加载更多抛事件。
 * @see doc/page/purchase-order-list.md
 */
defineOptions({
  name: 'LingyunPurchaseOrderListPanel',
})

const props = defineProps({
  orders: {
    type: Array as PropType<LingyunPurchaseOrderListOrder[]>,
    default: () => [],
  },
  filters: {
    type: Array as PropType<LingyunPurchaseOrderListFilter[]>,
    default: () => [],
  },
  filter: { type: String, default: 'all' },
  loading: { type: Boolean, default: false },
  loadingMore: { type: Boolean, default: false },
  hasMore: { type: Boolean, default: false },
  emptyText: { type: String, default: '暂无订货单' },
  loadingText: { type: String, default: '加载中…' },
  loadingMoreText: { type: String, default: '加载中…' },
  noMoreText: { type: String, default: '没有更多订货单' },
  title: { type: String, default: '订货单列表' },
  showToolbar: { type: Boolean, default: true },
  showBack: { type: Boolean, default: true },
  showNav: { type: Boolean, default: true },
  autoTopInset: { type: Boolean, default: true },
  /** 返回钮默认返回上一页；false 时只抛 back，由页面处理 */
  autoBack: { type: Boolean, default: true },
  /** 列表从顶栏下方穿过，滚动时顶栏呈现液态玻璃；false 用 app-page 顶栏留白 */
  scrollUnderToolbar: { type: Boolean, default: true },
  showThemeSwitch: {
    type: [Boolean, String] as PropType<boolean | string>,
    default: 'auto',
  },
  currency: { type: String, default: '¥' },
  priceDecimals: { type: Number, default: 2 },
  /** 卡片横向最多展示的商品图数量，多出的显示 +N */
  maxThumbnails: { type: Number, default: 3 },
  /** full 宽度模式：内容区不留左右留白、卡片通宽直角（对齐 lingyun-section 的 full） */
  full: { type: Boolean, default: false },
  /** 分栏选中项 key（order.key || order.number）；空串不显示选中态 */
  selectedKey: { type: String, default: '' },
  /** 分栏面板模式：顶部占位高度 px（浮层 toolbar 的高度）；0 用页面壳的 --lingyun-app-page-bar */
  topSpace: { type: Number, default: 0 },
})

const emit = defineEmits(['back', 'purchase-order-click', 'action', 'filter-change', 'update:filter', 'load-more', 'scroll'])

const reportScroll = useLingyunAppPageScroll()

const activeFilter = ref(props.filter || 'all')
const scrollIntoView = ref('')

/* 以下纯工具函数被 computed 引用，必须先声明 */

function orderListStatus(order: LingyunPurchaseOrderListOrder): LingyunPurchaseOrderListStatus {
  if (order.listStatus) return order.listStatus
  if (order.status === 'pendingReview') return 'pendingReview'
  if (order.status === 'completed') return 'completed'
  if (order.status === 'cancelled') return 'cancelled'
  return 'inProgress'
}

const resolvedFilters = computed((): LingyunPurchaseOrderListFilter[] => {
  return props.filters.length ? props.filters : DEFAULT_FILTERS
})
const thumbLimit = computed((): number => {
  const value = Number(props.maxThumbnails)
  return Number.isFinite(value) ? Math.max(1, Math.floor(value)) : 3
})
const displayOrders = computed((): LingyunPurchaseOrderListOrder[] => {
  if (!activeFilter.value || activeFilter.value === 'all') return props.orders
  return props.orders.filter(
    (order) => orderListStatus(order) === activeFilter.value,
  )
})

function onBack(): void {
  emit('back')
  if (!props.autoBack) return
  const pages =
    typeof getCurrentPages === 'function' ? getCurrentPages() : []
  if (pages.length > 1) uni.navigateBack()
}

/** 页面重新进入 / 切换筛选时回到顶部，避免恢复上一次内部滚动位置 */
function resetScroll(): void {
  reportPageScroll(0)
  scrollIntoView.value = ''
  nextTick(() => {
    scrollIntoView.value = 'lingyun-purchase-order-list-top'
  })
}

watch(() => props.filter, (value: string) => {
  activeFilter.value = value || 'all'
  resetScroll()
})

function listStatusMeta(order: LingyunPurchaseOrderListOrder): ListStatusMeta {
  const meta = LIST_STATUS_META[orderListStatus(order)]
  return {
    text: order.listStatusText || meta.text,
    color: order.listStatusColor || meta.color,
  }
}

function orderItemsCount(order: LingyunPurchaseOrderListOrder): number {
  return (order.items || []).reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0,
  )
}

function orderTotal(order: LingyunPurchaseOrderListOrder): number {
  const amounts = order.amounts
  if (!amounts) return 0
  return amounts.paid !== undefined ? amounts.paid : amounts.payable
}

function visibleThumbs(order: LingyunPurchaseOrderListOrder) {
  return (order.items || []).slice(0, thumbLimit.value)
}

function extraThumbCount(order: LingyunPurchaseOrderListOrder): number {
  return Math.max(0, (order.items || []).length - thumbLimit.value)
}

function subOrderSummary(order: LingyunPurchaseOrderListOrder): string {
  const count = order.subOrders?.length || 0
  return count > 0 ? `分 ${count} 个包裹` : ''
}

function formatAmount(amount: number | undefined): string {
  const value = Number(amount)
  if (!Number.isFinite(value)) return '0'
  const decimals = Number(props.priceDecimals)
  if (Number.isFinite(decimals) && decimals < 0) {
    return String(Number(value.toFixed(2)))
  }
  const fixed = Number.isFinite(decimals)
    ? Math.min(6, Math.max(0, Math.floor(decimals)))
    : 2
  return value.toFixed(fixed)
}

function firstChar(name: string): string {
  return (name || '').trim().slice(0, 1) || '单'
}

function orderActions(order: LingyunPurchaseOrderListOrder): LingyunPurchaseOrderDetailAction[] {
  if (Array.isArray(order.actions)) return order.actions
  return DEFAULT_ACTIONS[order.status] || []
}

function actionVariantIn(
  action: LingyunPurchaseOrderDetailAction,
  index: number,
  list: LingyunPurchaseOrderDetailAction[],
): string {
  if (action.variant) return action.variant
  return index === list.length - 1 ? 'borderedProminent' : 'bordered'
}

function onFilter(key: LingyunPurchaseOrderListFilterKey): void {
  activeFilter.value = key
  resetScroll()
  const filter = resolvedFilters.value.find((item) => item.key === key) || null
  if (filter) {
    const payload: LingyunPurchaseOrderListFilterPayload = { key, filter }
    emit('filter-change', payload)
  }
  emit('update:filter', key)
}

function onSegmentChange(payload: { value?: string | number }): void {
  const key = String(payload?.value || '')
  if (!key) return
  onFilter(key as LingyunPurchaseOrderListFilterKey)
}

function isSelected(order: LingyunPurchaseOrderListOrder): boolean {
  if (!props.selectedKey) return false
  return (order.key || order.number) === props.selectedKey
}

function onPurchaseOrderClick(order: LingyunPurchaseOrderListOrder, index: number): void {
  const payload: LingyunPurchaseOrderListOrderPayload = { order, index }
  emit('purchase-order-click', payload)
}

function onAction(order: LingyunPurchaseOrderListOrder, action: LingyunPurchaseOrderDetailAction): void {
  if (action.disabled) return
  const payload: LingyunPurchaseOrderListActionPayload = {
    key: action.key,
    action,
    order,
  }
  emit('action', payload)
}

function reportPageScroll(top: number): void {
  reportScroll(top)
}

function onScroll(event: { detail?: { scrollTop?: number } }): void {
  const top = Number(event?.detail?.scrollTop)
  if (Number.isFinite(top) && top >= 0) {
    reportPageScroll(top)
    emit('scroll', top)
  }
}

function onScrollToUpper(): void {
  reportPageScroll(0)
}

function onScrollToLower(): void {
  if (!props.loadingMore && props.hasMore) emit('load-more')
}

onMounted(() => {
  resetScroll()
})
</script>

<style lang="scss">
@import '../../../lingyun-ui/styles/variables.scss';

.lingyun-purchase-order-list {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 100%;
  box-sizing: border-box;
  background-color: var(--lingyun-bg-grouped-primary, #{$lingyun-bg-grouped-primary});
}

/*
 * full：嵌入分栏列表列（lingyun-split-layout）时，列底色由宿主提供
 * （窄屏 Primary / 宽屏 grouped-secondary），面板不再铺页面底色——否则选中行（页面底色）
 * 与列底色相同、选中态不可见，且与列表与详情 demo 的背景分层不一致。
 */
.lingyun-purchase-order-list--full {
  background-color: transparent;
}

/* 加载中、无数据时铺分组灰。否则透明面板会露出白色列底，空状态和转圈都像坐在白底上 */
.lingyun-purchase-order-list--blank,
.lingyun-purchase-order-list--full.lingyun-purchase-order-list--blank {
  background-color: var(--lingyun-bg-grouped-primary, #{$lingyun-bg-grouped-primary});
}

.lingyun-purchase-order-list--blank .lingyun-purchase-order-list__scroll {
  background-color: var(--lingyun-bg-grouped-primary, #{$lingyun-bg-grouped-primary});
}

.lingyun-purchase-order-list__top-space {
  height: calc(
    var(--lingyun-app-page-bar, 60px) + var(--lingyun-page-nav-safe-top, 0px)
  );
}

/*
 * 分栏全宽：顶栏是透明玻璃，垫在它后面的占位（含状态栏安全区）要和行间分组灰一致。
 * 占位是透明时会露出列的白色，顶栏看起来就像一块实心白底。
 */
.lingyun-purchase-order-list__content--full .lingyun-purchase-order-list__top-space {
  background-color: var(--lingyun-bg-grouped-primary, #{$lingyun-bg-grouped-primary});
}

.lingyun-purchase-order-list__body {
  flex: 1;
  min-height: 0;
  /* 小程序：flex + height:0 才能给内层 scroll-view 定高，百分比高度会被内容撑开、整页滚动 */
  height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.lingyun-purchase-order-list__scroll {
  flex: 1;
  min-height: 0;
  height: 0;
}

.lingyun-purchase-order-list__anchor {
  height: 0;
}

.lingyun-purchase-order-list__content {
  box-sizing: border-box;
  max-width: 720px;
  margin: 0 auto;
  padding: 4px 16px calc(24px + env(safe-area-inset-bottom));
}

/* full：占满所在栏宽度，不留左右留白，卡片收成列表行（对齐 lingyun-list plain） */
.lingyun-purchase-order-list__content--full {
  max-width: none;
  padding-top: 0;
  padding-left: 0;
  padding-right: 0;
  padding-bottom: env(safe-area-inset-bottom);
}

/*
 * 上下间隔用分组底色画出来。浅色下列底和卡片都是白，透明 margin 看不出缝。
 */
.lingyun-purchase-order-list__content--full .lingyun-purchase-order-list__card {
  position: relative;
  margin-top: 0;
  margin-bottom: 0;
  border-radius: 0;
  border-bottom: 12px solid var(--lingyun-bg-grouped-primary, #{$lingyun-bg-grouped-primary});
}

.lingyun-purchase-order-list__content--full .lingyun-purchase-order-list__top-space + .lingyun-purchase-order-list__card,
.lingyun-purchase-order-list__content--full .lingyun-purchase-order-list__anchor + .lingyun-purchase-order-list__card {
  border-top: 12px solid var(--lingyun-bg-grouped-primary, #{$lingyun-bg-grouped-primary});
}

/* 分栏选中态：对齐列表与详情 demo——选中卡片用页面底色（浅色 #f2f2f7 / 暗黑 #000），
   与未选中的 grouped-secondary 卡片形成对比（提高一级特异性，压过基础卡片底色） */
.lingyun-purchase-order-list__card.lingyun-purchase-order-list__card--selected {
  background-color: var(--lingyun-bg-grouped-primary, #f2f2f7);
}

.lingyun-purchase-order-list__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 80px 24px;
  box-sizing: border-box;
}

.lingyun-purchase-order-list__state--empty {
  padding-top: 64px;
}

.lingyun-purchase-order-list__state-text {
  font-size: 13px;
  line-height: 18px;
  color: var(--lingyun-label-secondary, #{$lingyun-label-secondary});
}

.lingyun-purchase-order-list__card {
  box-sizing: border-box;
  margin-bottom: 12px;
  padding: 16px;
  border-radius: 20px;
  background-color: var(--lingyun-bg-grouped-secondary, #{$lingyun-bg-grouped-secondary});
}

.lingyun-purchase-order-list__card--hover {
  opacity: 0.92;
}

.lingyun-purchase-order-list__head {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.lingyun-purchase-order-list__number {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
  color: var(--lingyun-label, #{$lingyun-label});
}

.lingyun-purchase-order-list__status {
  flex-shrink: 0;
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
}

.lingyun-purchase-order-list__chevron {
  flex-shrink: 0;
  margin-left: -4px;
}

.lingyun-purchase-order-list__media {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  margin-top: 12px;
}

.lingyun-purchase-order-list__thumbs {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.lingyun-purchase-order-list__thumb {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 10px;
  background-color: var(--lingyun-fill-secondary, #{$lingyun-fill-secondary});
}

.lingyun-purchase-order-list__thumb-fallback {
  font-size: 20px;
  font-weight: 600;
  color: var(--lingyun-label-secondary, #{$lingyun-label-secondary});
}

.lingyun-purchase-order-list__thumb-more {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  padding: 0 9px;
  flex-shrink: 0;
  border-radius: 14px;
  background-color: var(--lingyun-fill-tertiary, #{$lingyun-fill-tertiary});
  font-size: 12px;
  line-height: 28px;
  font-weight: 600;
  color: var(--lingyun-label-secondary, #{$lingyun-label-secondary});
}

.lingyun-purchase-order-list__totals {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  margin-left: auto;
}

.lingyun-purchase-order-list__count {
  font-size: 12px;
  line-height: 18px;
  color: var(--lingyun-label-secondary, #{$lingyun-label-secondary});
}

.lingyun-purchase-order-list__total {
  font-size: 17px;
  line-height: 24px;
  font-weight: 700;
  color: var(--lingyun-label, #{$lingyun-label});
}

.lingyun-purchase-order-list__foot {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 0.5px solid var(--lingyun-separator, #{$lingyun-separator});
}

.lingyun-purchase-order-list__meta {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  min-width: 0;
}

.lingyun-purchase-order-list__meta-text {
  font-size: 12px;
  line-height: 18px;
  color: var(--lingyun-label-tertiary, #{$lingyun-label-tertiary});
}

.lingyun-purchase-order-list__actions {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.lingyun-purchase-order-list__action {
  flex-shrink: 0;
}

.lingyun-purchase-order-list__load-state {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 0 8px;
}

.lingyun-purchase-order-list__load-text,
.lingyun-purchase-order-list__no-more {
  font-size: 12px;
  line-height: 18px;
  color: var(--lingyun-label-tertiary, #{$lingyun-label-tertiary});
}
</style>
