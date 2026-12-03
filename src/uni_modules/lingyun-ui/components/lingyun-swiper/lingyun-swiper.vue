<template>
  <view class="lingyun-swiper" :style="rootStyle">
    <view class="lingyun-swiper__ratio">
      <swiper
        class="lingyun-swiper__swiper"
        :current="currentSafe"
        :autoplay="autoplay"
        :interval="interval"
        :duration="duration"
        :circular="circular"
        :indicator-dots="indicator"
        :indicator-color="indicatorColor"
        :indicator-active-color="indicatorActiveColor"
        @change="onSwiperChange"
      >
        <swiper-item
          v-for="(image, index) in images"
          :key="index"
          class="lingyun-swiper__item"
        >
          <image
            class="lingyun-swiper__image"
            :style="imageStyle"
            :src="image"
            :mode="mode"
            :lazy-load="lazyLoad"
            @click="onImageClick(index, image)"
          />
        </swiper-item>
      </swiper>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { type PropType } from 'vue'

/**
 * lingyun-swiper
 * @description 图片轮播。基于内置 swiper，支持左右滑动、自动轮播、循环、比例与懒加载；
 * 默认不显示圆点，业务可用 #indicator 或外部缩略图作为指示器（配合 v-model:current）。
 * @see design/SWIPER.md
 *
 * @property {Array} images 图片地址数组
 * @property {Number} current 当前下标，支持 v-model:current
 * @property {Boolean} autoplay 自动轮播（默认 false）
 * @property {Number} interval 自动轮播间隔 ms（默认 4000）
 * @property {Number} duration 切换动画时长 ms（默认 300）
 * @property {Boolean} circular 循环（默认 true）
 * @property {Number} ratio 高 / 宽比例（默认 0.75，即 4:3）
 * @property {String} mode 图片裁剪模式（默认 aspectFill）
 * @property {Number} radius 圆角 px（默认 0）。写在图片自身上，微信不会被外层 overflow 裁切
 * @property {String} corners 圆角范围：空为四角，top 只圆上角（贴 Sheet 顶时用）
 * @property {Boolean} indicator 显示内置圆点（默认 false）
 * @property {String} indicatorColor 圆点颜色
 * @property {String} indicatorActiveColor 选中圆点颜色
 * @property {Boolean} lazyLoad 图片懒加载（默认 true）
 * @event update:current 当前下标变化
 * @event change 轮播切换 { current, image }
 * @event click 点击图片 { current, image }
 */
defineOptions({
  name: 'LingyunSwiper',
})

const props = defineProps({
  images: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
  current: {
    type: Number,
    default: 0,
  },
  autoplay: {
    type: Boolean,
    default: false,
  },
  interval: {
    type: Number,
    default: 4000,
  },
  duration: {
    type: Number,
    default: 300,
  },
  circular: {
    type: Boolean,
    default: true,
  },
  /** 高 / 宽比例；0.75 = 4:3 */
  ratio: {
    type: Number,
    default: 0.75,
  },
  mode: {
    type: String,
    default: 'aspectFill',
  },
  radius: {
    type: Number,
    default: 0,
  },
  /** 空为四角；top 只圆上角 */
  corners: {
    type: String,
    default: '',
  },
  indicator: {
    type: Boolean,
    default: false,
  },
  indicatorColor: {
    type: String,
    default: 'rgba(255, 255, 255, 0.4)',
  },
  indicatorActiveColor: {
    type: String,
    default: '#ffffff',
  },
  lazyLoad: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['update:current', 'change', 'click'])

const radiusValue = computed((): string => {
  const radius = Math.max(0, Number(props.radius) || 0)
  if (!radius) return '0'
  if (String(props.corners || '').trim() === 'top') {
    return `${radius}px ${radius}px 0 0`
  }
  return `${radius}px`
})

const rootStyle = computed((): Record<string, string> => {
  const ratio = Number(props.ratio)
  const safeRatio = Number.isFinite(ratio) && ratio > 0 ? ratio : 0.75
  return {
    '--ly-swiper-ratio': `${safeRatio * 100}%`,
    '--ly-swiper-radius': radiusValue.value,
  }
})

/** 圆角写在 image 上。微信原生图片不被父级 overflow 裁切，只靠外层会变成直角 */
const imageStyle = computed((): Record<string, string> => {
  if (radiusValue.value === '0') return {}
  return { borderRadius: radiusValue.value }
})

const imageCount = computed((): number => {
  return Array.isArray(props.images) ? props.images.length : 0
})

const currentSafe = computed((): number => {
  const count = imageCount.value
  if (count <= 0) return 0
  const current = Math.floor(Number(props.current) || 0)
  return Math.max(0, Math.min(count - 1, current))
})

function onSwiperChange(event: { detail?: { current?: number } }): void {
  const current = Math.floor(Number(event && event.detail && event.detail.current) || 0)
  const safe = Math.max(0, Math.min(Math.max(0, imageCount.value - 1), current))
  emit('update:current', safe)
  emit('change', {
    current: safe,
    image: props.images[safe] || '',
  })
}

function onImageClick(index: number, image: string): void {
  emit('click', { current: index, image })
}
</script>

<style lang="scss">
@import '../../styles/variables.scss';

.lingyun-swiper {
  width: 100%;
}

.lingyun-swiper__ratio {
  position: relative;
  width: 100%;
  height: 0;
  padding-top: var(--ly-swiper-ratio, 75%);
  overflow: hidden;
  border-radius: var(--ly-swiper-radius, 0);
  background-color: var(--lingyun-fill-tertiary, #{$lingyun-fill-tertiary});
}

.lingyun-swiper__swiper {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
}

.lingyun-swiper__item {
  width: 100%;
  height: 100%;
}

.lingyun-swiper__image {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
