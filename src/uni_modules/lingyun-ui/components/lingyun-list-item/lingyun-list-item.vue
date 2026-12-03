<template>
  <view
    class="lingyun-list-item"
    :class="rootClass"
    :style="rowStyle"
    :hover-class="hoverClass"
    :hover-start-time="0"
    :hover-stay-time="70"
    @click="onClick"
  >
    <!-- 真机/小程序不用 :last-child::after：用顶部分割线（非首行），对齐 uni-list -->
    <!-- 滑动藏线用 class，勿 v-if 反复挂卸载（iOS 易残留错线） -->
    <view
      v-if="!isFirstChild && !hideDivider"
      class="lingyun-list-item__divider"
      :class="[dividerLeadingClass, { 'lingyun-list-item__divider--hidden': dividerHiddenBySwipe }]"
    />
    <view class="lingyun-list-item__row">
      <view v-if="showLeading" class="lingyun-list-item__leading" :class="leadingSizeClass">
        <slot name="icon">
          <lingyun-image
            v-if="thumb"
            :src="thumb"
            mode="aspectFill"
            :width="thumbBox"
            :height="thumbBox"
            :radius="thumbRadius"
          />
        </slot>
      </view>

      <view v-if="!isSlider" class="lingyun-list-item__body">
        <slot>
          <text v-if="title" class="lingyun-list-item__title">{{ title }}</text>
          <!-- 字符串：一个文本节点。数组：一行一个节点，不在这里拆句或测换行 -->
          <text v-if="noteText" class="lingyun-list-item__note">{{ noteText }}</text>
          <template v-else>
            <text
              v-for="(line, index) in noteList"
              :key="index"
              class="lingyun-list-item__note"
            >{{ line }}</text>
          </template>
        </slot>
      </view>

      <view v-if="isSlider" class="lingyun-list-item__slider-wrap" @click.stop>
        <lingyun-slider
          flush
          min-glyph="☼"
          max-glyph="☀"
          :model-value="innerSliderValue"
          :min="sliderMin"
          :max="sliderMax"
          :step="sliderStep"
          :disabled="disabled"
          @changing="onSliderChanging"
          @change="onSliderChange"
        />
      </view>

      <!-- disclosure / detail / #extra：不 stop，点箭头也要触发行跳转；stepper / toggle 各自 stop -->
      <view v-if="showTrailing" class="lingyun-list-item__extra">
        <slot name="extra">
          <text v-if="detail" class="lingyun-list-item__detail">{{ detail }}</text>
          <text v-if="resolvedAccessory === 'popup'" class="lingyun-list-item__popup">{{ popupLabel }}</text>
          <view v-if="resolvedAccessory === 'stepper'" class="lingyun-list-item__stepper" @click.stop>
            <view
              class="lingyun-list-item__step"
              :class="{ 'lingyun-list-item__step--disabled': stepperAtMin }"
              hover-class="lingyun-list-item__step--hover"
              :hover-start-time="20"
              :hover-stay-time="70"
              @click.stop="onStep(-1)"
            >
              <text class="lingyun-list-item__step-mark">−</text>
            </view>
            <view class="lingyun-list-item__step-div" />
            <view
              class="lingyun-list-item__step"
              :class="{ 'lingyun-list-item__step--disabled': stepperAtMax }"
              hover-class="lingyun-list-item__step--hover"
              :hover-start-time="20"
              :hover-stay-time="70"
              @click.stop="onStep(1)"
            >
              <text class="lingyun-list-item__step-mark">+</text>
            </view>
          </view>
          <view v-if="resolvedAccessory === 'toggle'" class="lingyun-list-item__toggle" @click.stop>
            <switch
              class="lingyun-list-item__switch"
              :checked="!!switchChecked"
              :disabled="disabled"
              :color="switchColor"
              @change="onSwitchChange"
            />
          </view>
        </slot>
        <!-- disclosure 箭头放在 #extra 之后：自定义右侧内容时也保留可点击提示 -->
        <lingyun-icon
          v-if="resolvedAccessory === 'disclosure'"
          class="lingyun-list-item__chevron"
          type="right"
          :size="18"
          color="var(--lingyun-system-gray3, #c7c7cc)"
        />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, inject, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue'
import type { PropType } from 'vue'
import { useLingyunTheme } from '../../utils/theme'

type SwipeSurface = {
  hideDivider?: boolean
  hideDividerFromPrev?: boolean
}

type ListItemEdge = {
  setEdge: (edge: { first: boolean; last: boolean; round: boolean }) => void
}

type ListHost = {
  $options?: { name?: string }
  $parent?: ListHost | null
  firstChildAppend?: boolean
  registerListItem?: (item: ListItemEdge) => void
  unregisterListItem?: (item: ListItemEdge) => void
}

type SwitchChangeEvent = { detail?: { value?: unknown } }

/**
 * lingyun-list-item
 * @description 对齐 Apple iOS 27 UI Kit Lists 行（Sketch Grouped）+ HIG。内容层标准材质。
 * @see https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/f/085FCFF1-16ED-4956-8035-009960D451C1#Inspect
 * @see https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/f/3B6E0BA0-E073-4B74-988A-B36E8EF2F5FE#Inspect
 * @see design/LISTS.md
 *
 * @property {String} title 主文 Title（Body 17/22）
 * @property {String} detail 右侧 Detail（Secondary Label）
 * @property {String|Array} note 下方 Subtitle。字符串为一行；数组为一行一条
 * @property {String|Array} subtitle note 的别名，传法与 note 相同
 * @property {String} thumb 左侧缩略图；有值时作为 #icon 默认内容
 * @property {String} thumbSize = [auto|base|lg] 左侧图规格；默认 auto：有 Subtitle 用 lg 42×42，否则 base 30×30
 * @property {String} accessory = [none|disclosure|popup|stepper|toggle|slider]
 * @property {String} role = [default|destructive]
 * @property {Boolean} clickable
 * @property {Boolean} disabled
 * @property {Boolean} hideDivider 隐藏顶部分割线（首行 / 添加行）
 * @property {Boolean} switchChecked
 * @property {Number} stepperValue / stepperMin / stepperMax / stepperStep
 * @property {Number} sliderValue / sliderMin / sliderMax / sliderStep
 * @event {Function} click / switchChange / stepperChange / sliderChange
 */
defineOptions({
  name: 'LingyunListItem',
})

const props = defineProps({
  title: { type: String, default: '' },
  detail: { type: String, default: '' },
  note: { type: [String, Array] as PropType<string | string[]>, default: '' },
  subtitle: { type: [String, Array] as PropType<string | string[]>, default: '' },
  thumb: { type: String, default: '' },
  thumbSize: { type: String, default: 'auto' },
  accessory: { type: String, default: 'none' },
  role: { type: String, default: 'default' },
  clickable: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  hideDivider: { type: Boolean, default: false },
  switchChecked: { type: Boolean, default: false },
  stepperValue: { type: Number, default: 0 },
  stepperMin: { type: Number, default: 0 },
  stepperMax: { type: Number, default: 10 },
  stepperStep: { type: Number, default: 1 },
  sliderValue: { type: Number, default: 50 },
  sliderMin: { type: Number, default: 0 },
  sliderMax: { type: Number, default: 100 },
  sliderStep: { type: Number, default: 1 },
  popupLabel: { type: String, default: 'Pop-up button' },
})

const emit = defineEmits(['click', 'switchChange', 'update:switchChecked', 'stepperChange', 'update:stepperValue', 'sliderChange', 'update:sliderValue'])

/** 是否嵌在 lingyun-swipe-action-item 内（常量，非手势状态） */
const lingyunSwipeHost = inject<boolean>('lingyunSwipeHost', false)
/** 滑动表面状态：hideDivider / hideDividerFromPrev 为 true 时藏顶部分割线。一对一，不挂整表 */
const lingyunSwipeSurface = inject<SwipeSurface | null>('lingyunSwipeSurface', null)

const instance = getCurrentInstance()
const slots = useSlots()

const isFirstChild = ref(false)
const isLastChild = ref(false)
const roundEdge = ref(false)
const sliderDragging = ref(false)
const innerSliderValue = ref(50)
const listBound = ref(false)

/** 本行在滑 / 上一行在滑（借走本行顶线当对方底边） */
const dividerHiddenBySwipe = computed((): boolean => {
  const s = lingyunSwipeSurface as SwipeSurface | null
  if (!s) return false
  return !!(s.hideDivider || s.hideDividerFromPrev)
})

const isDestructive = computed(() => {
  return props.role === 'destructive'
})

const resolvedAccessory = computed(() => {
  const allowed = ['none', 'disclosure', 'popup', 'stepper', 'toggle', 'slider']
  return allowed.includes(props.accessory) ? props.accessory : 'none'
})

const isSlider = computed(() => {
  return resolvedAccessory.value === 'slider'
})

/**
 * 副标题原样引用，不复制、不去空。
 * 字符串走单节点；数组一行一条，行数已知，长列表不用测量换行。
 * note 为空串或空数组时改用 subtitle。
 */
const noteSource = computed((): string | string[] => {
  const note = props.note
  if (Array.isArray(note) ? note.length > 0 : !!note) return note
  const subtitle = props.subtitle
  if (Array.isArray(subtitle) ? subtitle.length > 0 : !!subtitle) return subtitle
  return ''
})
const noteText = computed((): string => {
  return typeof noteSource.value === 'string' ? noteSource.value : ''
})
const noteList = computed((): string[] => {
  return Array.isArray(noteSource.value) ? noteSource.value : []
})
const hasNote = computed((): boolean => {
  return !!noteText.value || noteList.value.length > 0
})
/**
 * 单行副标题沿用 68px。多行按条数给死高度：
 * 标题 24 + 每行副标题 22（20 行高 + 2 间距）+ 与 68 行相同的 22 上下留白。
 */
const rowStyle = computed((): Record<string, string> | undefined => {
  const count = noteList.value.length
  if (count <= 1) return undefined
  return { height: `${46 + 22 * count}px` }
})

const showLeading = computed(() => {
  return !!(props.thumb || slots.icon)
})

const resolvedThumbSize = computed(() => {
  if (props.thumbSize === 'lg' || props.thumbSize === 'base') {
    return props.thumbSize
  }
  /* auto：有 Subtitle（note/subtitle）→ 大图 42；否则小图 30 */
  return hasNote.value ? 'lg' : 'base'
})

const leadingSizeClass = computed(() => {
  return resolvedThumbSize.value === 'lg'
    ? 'lingyun-list-item__leading--lg'
    : 'lingyun-list-item__leading--base'
})

/** 与 Sketch List Image 一致：lg 42 / base 30 */
const thumbBox = computed((): number => {
  return resolvedThumbSize.value === 'lg' ? 42 : 30
})

/** lg 圆角 10，base 圆角 7 */
const thumbRadius = computed((): number => {
  return resolvedThumbSize.value === 'lg' ? 10 : 7
})

const dividerLeadingClass = computed(() => {
  if (!showLeading.value) return ''
  return resolvedThumbSize.value === 'lg'
    ? 'lingyun-list-item__divider--leading-lg'
    : 'lingyun-list-item__divider--leading'
})

const showTrailing = computed(() => {
  if (isSlider.value || isDestructive.value) return false
  if (slots.extra) return true
  if (props.detail) return true
  return ['disclosure', 'popup', 'stepper', 'toggle'].includes(resolvedAccessory.value)
})

const isInteractive = computed(() => {
  if (props.disabled) return false
  if (isDestructive.value) return true
  if (props.clickable) return true
  return resolvedAccessory.value === 'disclosure' || resolvedAccessory.value === 'popup'
})

const hoverClass = computed(() => {
  /* 滑动行不做按压高亮：微信横向拖动不取消 hover，松手时灰底消失会被看成胶囊闪烁 */
  if (lingyunSwipeHost) return ''
  return isInteractive.value ? 'lingyun-list-item--hover' : ''
})

const themeClass = computed(() => {
  try {
    return useLingyunTheme().rootClass || 'theme-light'
  } catch {
    return 'theme-light'
  }
})

const rootClass = computed(() => {
  return [
    themeClass.value,
    isDestructive.value ? 'lingyun-list-item--destructive' : '',
    props.disabled ? 'lingyun-list-item--disabled' : '',
    isSlider.value ? 'lingyun-list-item--slider' : '',
    hasNote.value ? 'lingyun-list-item--tall' : '',
    showLeading.value ? 'lingyun-list-item--leading' : '',
    showLeading.value && resolvedThumbSize.value === 'lg' ? 'lingyun-list-item--leading-lg' : '',
    roundEdge.value && isFirstChild.value ? 'lingyun-list-item--edge-first' : '',
    roundEdge.value && isLastChild.value ? 'lingyun-list-item--edge-last' : '',
  ]
    .filter(Boolean)
    .join(' ')
})

const stepperAtMin = computed(() => {
  return props.stepperValue <= props.stepperMin
})

const stepperAtMax = computed(() => {
  return props.stepperValue >= props.stepperMax
})

const switchColor = computed(() => {
  return '#34c759'
})

/**
 * 沿 $parent 找到最近的 LingyunList，只登记一次首行。
 * 对齐 uni-list getForm：不 inject 列表实例，父级数据变化不会带动每一行更新。
 */
function getList(): ListHost | null {
  /*
   * uni-app 的 $parent 是另一层代理，读不到挂在列表实例上的方法。
   * 先走内部父链；有的端父链会断，再用 $parent 兜底。
   */
  type InternalNode = {
    type?: { name?: string; __name?: string }
    proxy?: ListHost | null
    parent?: InternalNode | null
  }
  let current = (instance?.parent as unknown as InternalNode | null) ?? null
  while (current) {
    const name = current.type?.name || current.type?.__name
    if (name === 'LingyunList' && current.proxy) return current.proxy
    current = current.parent || null
  }
  let parent = (instance?.proxy?.$parent as unknown as ListHost | null) ?? null
  while (parent) {
    if (parent.$options && parent.$options.name === 'LingyunList') return parent
    parent = parent.$parent || null
  }
  return null
}

function markFirstChild(): void {
  const list = getList()
  if (!list) return
  listBound.value = true
  if (!list.firstChildAppend) {
    list.firstChildAppend = true
    isFirstChild.value = true
  }
}

const edgeHandle: ListItemEdge = {
  setEdge(edge) {
    isFirstChild.value = edge.first
    isLastChild.value = edge.last
    roundEdge.value = edge.round
  },
}

function bindListEdges(): void {
  const list = getList()
  if (!list?.registerListItem) return
  list.registerListItem(edgeHandle)
  listBound.value = true
}

function onClick(): void {
  if (!isInteractive.value) return
  emit('click')
}

function onSwitchChange(e: Event): void {
  const detail = (e as unknown as SwitchChangeEvent).detail
  const checked = !!(detail && detail.value)
  emit('update:switchChecked', checked)
  emit('switchChange', detail || { value: checked })
}

function onStep(dir: number): void {
  if (props.disabled) return
  const next = props.stepperValue + dir * props.stepperStep
  const clamped = Math.min(props.stepperMax, Math.max(props.stepperMin, next))
  if (clamped === props.stepperValue) return
  emit('update:stepperValue', clamped)
  emit('stepperChange', clamped)
}

function onSliderChanging(value: unknown): void {
  const next = Number(value)
  if (!Number.isFinite(next)) return
  sliderDragging.value = true
  emit('update:sliderValue', next)
}

function onSliderChange(value: unknown): void {
  const next = Number(value)
  if (!Number.isFinite(next)) return
  sliderDragging.value = false
  innerSliderValue.value = next
  emit('update:sliderValue', next)
  emit('sliderChange', next)
}

watch(
  () => props.sliderValue,
  (v: number) => {
    if (sliderDragging.value) return
    const next = Number(v)
    if (!Number.isFinite(next)) return
    if (next === innerSliderValue.value) return
    innerSliderValue.value = next
  },
  { immediate: true },
)

markFirstChild()

onMounted(() => {
  bindListEdges()
  if (listBound.value) return
  markFirstChild()
  if (!listBound.value) {
    /* 独立使用：无父级列表时不画顶部分割线 */
    isFirstChild.value = true
  }
})

onBeforeUnmount(() => {
  getList()?.unregisterListItem?.(edgeHandle)
})
</script>

<style lang="scss" scoped>
@import '../../styles/variables.scss';

/* iOS 27 kit：Regular 52pt、Tall 68pt；左右 16pt；不再用 44pt 行高 */
$ly-row-h: 52px;
$ly-row-h-tall: 68px;
$ly-row-pad-x: 16px;

.lingyun-list-item {
  position: relative;
  box-sizing: border-box;
  height: $ly-row-h;
  background-color: transparent;
  transition: background-color 0.15s ease-out;

  &--hover {
    background-color: var(--lingyun-fill-tertiary, #{$lingyun-fill-tertiary});
    transition: background-color 0s;
  }

  /*
   * 分组卡片的 26px 圆角在外层。微信 overflow 裁不到子组件，
   * 首尾行按压灰底会从圆角里戳出直角。圆角画在行自己身上，灰底跟着裁。
   */
  &--edge-first {
    border-top-left-radius: 26px;
    border-top-right-radius: 26px;
  }

  &--edge-last {
    border-bottom-left-radius: 26px;
    border-bottom-right-radius: 26px;
  }

  &--disabled {
    opacity: 0.4;
    pointer-events: none;
  }

  &--destructive {
    height: $ly-row-h;
  }

  &--tall {
    height: $ly-row-h-tall;
  }

  &--destructive &__title {
    width: 100%;
    text-align: center;
    color: var(--lingyun-error, #{$lingyun-error});
  }

  &__divider {
    position: absolute;
    left: $ly-row-pad-x;
    right: 0;
    top: 0;
    z-index: 1;
    height: 1px;
    transform: scaleY(0.5);
    transform-origin: 0 0;
    background-color: var(--lingyun-separator, #{$lingyun-separator});
    pointer-events: none;
  }

  /* 滑动藏线：保留节点，只藏视觉，避免 iOS v-if 挂卸载残留 */
  &__divider--hidden {
    opacity: 0;
  }

  /* pad 16 + icon 30 + gap 16 */
  &__divider--leading {
    left: 62px;
  }

  /* pad 16 + icon 42 + gap 16 */
  &__divider--leading-lg {
    left: 74px;
  }

  &__row {
    display: flex;
    flex-direction: row;
    align-items: center;
    height: 100%;
    padding: 0 $ly-row-pad-x;
    box-sizing: border-box;
  }

  /* Sketch List Image：base 30 / lg 42（Header · Image Light） */
  &__leading {
    flex-shrink: 0;
    margin-right: 16px;
    overflow: hidden;
    box-sizing: border-box;

    &--base {
      width: 30px;
      height: 30px;
      border-radius: 7px;
    }

    &--lg {
      width: 42px;
      height: 42px;
      border-radius: 10px;
    }
  }

  &__body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    /* Sketch Title+Subtitle Stack gap 为 0；弱端行高偏紧，略增至 2 改善可读 */
    gap: 2px;
  }

  &__title {
    font-size: 17px;
    font-weight: 400;
    /* Sketch 17/22；mp text + overflow 会裁 descender（g/y），行高略放宽 */
    line-height: 24px;
    letter-spacing: -0.43px;
    color: var(--lingyun-label, #{$lingyun-label});
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  /* Sketch Lists/Light/Rows/Large · Subtitle：15/18 · Secondary Label */
  &__note {
    font-size: 15px;
    font-weight: 400;
    /* 同上：弱端略放宽，避免 g/y 被裁 */
    line-height: 20px;
    letter-spacing: 0;
    color: var(--lingyun-label-secondary, #{$lingyun-label-secondary});
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__extra {
    flex-shrink: 0;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: flex-end;
    margin-left: 8px;
    height: 100%;
  }

  &__detail {
    font-size: 15px;
    font-weight: 400;
    line-height: 20px;
    letter-spacing: -0.23px;
    color: var(--lingyun-label-secondary, #{$lingyun-label-secondary});
  }

  &__chevron {
    margin-left: 6px;
    flex-shrink: 0;
  }

  &__popup {
    font-size: 15px;
    font-weight: 400;
    line-height: 20px;
    color: var(--lingyun-label-secondary, #{$lingyun-label-secondary});
  }

  &__stepper {
    display: flex;
    flex-direction: row;
    align-items: stretch;
    height: 29px;
    border-radius: 8px;
    overflow: hidden;
    background-color: var(--lingyun-fill-tertiary, #{$lingyun-fill-tertiary});
  }

  &__step {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 29px;
  }

  &__step--hover {
    background-color: var(--lingyun-fill, #{$lingyun-fill});
  }

  &__step--disabled {
    opacity: 0.35;
  }

  &__step-mark {
    font-size: 16px;
    line-height: 1;
    color: var(--lingyun-label, #{$lingyun-label});
  }

  &__step-div {
    width: 1px;
    margin: 5px 0;
    background-color: var(--lingyun-separator, #{$lingyun-separator});
  }

  &__slider-wrap {
    flex: 1;
    min-width: 0;
  }

  &__toggle {
    display: flex;
    flex-shrink: 0;
    align-items: center;
  }

  &__switch {
    margin: 0;
    flex-shrink: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lingyun-list-item,
  .lingyun-list-item--hover {
    transition: none;
  }
}
</style>
