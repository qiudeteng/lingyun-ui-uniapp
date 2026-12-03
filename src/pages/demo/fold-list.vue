<template>
  <lingyun-app-page title="Fold List">
    <view class="page">
      <view class="hero">
        <text class="hero__title">Fold List</text>
        <text class="hero__desc">超过 3 条收成缩略图，点「查看详情」展开价格和数量</text>
      </view>

      <view class="sample">
        <lingyun-section title="商品明细" hint="字段名用 title-field / icon-field / subtitle-field 映射" />
        <lingyun-fold-list
          :items="cakes"
          title-field="name"
          icon-field="cover"
          subtitle-field="spec"
          price-field="salePrice"
          original-price-field="listPrice"
          quantity-field="count"
        />
      </view>

      <view class="sample">
        <lingyun-section title="不超过 3 条" hint="始终展开，没有收起按钮" />
        <lingyun-fold-list :items="shortList" />
      </view>

      <view class="sample">
        <lingyun-section title="只折叠" hint="collapse-after 决定收起条数。expandable 关掉后不能点开" />
        <lingyun-fold-list
          :items="cakes"
          :collapse-after="1"
          :expandable="false"
          title-field="name"
          icon-field="cover"
          subtitle-field="spec"
          price-field="salePrice"
          original-price-field="listPrice"
          quantity-field="count"
        />
      </view>
    </view>
  </lingyun-app-page>
</template>

<script setup lang="ts">
  const cakes = [
    {
      name: '八喜经典冰淇淋蛋糕',
      cover: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=160&h=160&fit=crop&q=80',
      spec: ['6 寸', '上层草莓 / 下层巧克力'],
      salePrice: 168,
      listPrice: 198,
      count: 1,
    },
    {
      name: '提拉米苏',
      cover: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=160&h=160&fit=crop&q=80',
      spec: ['盒装', '冷藏'],
      salePrice: 58,
      count: 1,
    },
    {
      name: '芒果慕斯蛋糕',
      cover: 'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=160&h=160&fit=crop&q=80',
      spec: ['6 寸', '新鲜芒果'],
      salePrice: 178,
      count: 1,
    },
    {
      name: '草莓芝士蛋糕',
      cover: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=160&h=160&fit=crop&q=80',
      spec: ['8 寸', '低糖'],
      salePrice: 218,
      count: 2,
    },
  ]

  const shortList = [
    {
      title: '奶油纸杯蛋糕',
      icon: 'https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=160&h=160&fit=crop&q=80',
      subtitle: '4 只 · 当日',
      price: 36,
      quantity: 1,
    },
    {
      title: '柠檬塔',
      icon: 'https://images.unsplash.com/photo-1519915028121-7d3463d20b13?w=160&h=160&fit=crop&q=80',
      subtitle: '单份 · 冷藏',
      price: 28,
      quantity: 1,
    },
  ]
</script>

<style lang="scss">
  .page {
    padding: 0 0 40px;
    box-sizing: border-box;
    min-height: 100%;
    background: var(--lingyun-bg-grouped-primary, #f2f2f7);
  }

  .hero {
    padding: 24px 20px 8px;
  }

  .hero__title {
    display: block;
    font-size: 24px;
    font-weight: 700;
    color: var(--lingyun-label, #1c1c1e);
  }

  .hero__desc {
    display: block;
    margin-top: 6px;
    font-size: 13px;
    line-height: 18px;
    color: var(--lingyun-label-secondary, #6a6a6a);
  }

  .sample {
    margin-bottom: 8px;
  }

  .sample .lingyun-fold-list {
    margin-top: 16px;
  }
</style>
