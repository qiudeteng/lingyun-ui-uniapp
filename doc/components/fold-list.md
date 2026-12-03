# lingyun-fold-list

传入列表数据的可折叠明细。超过 `collapseAfter`（默认 3）条时收成缩略图。`expandable` 为 true 时可以点「查看详情」展开，再点「收起详情」收回。设为 false 时只按条数折叠，没有按钮，不能点开。不超过这个数时直接展开。

展开后如果底部「收起详情」不在可视区域里，页面右侧垂直居中再悬浮一颗同样的收起按钮。底部按钮滚进可视区域后，悬浮按钮自动隐藏。

标题、图标、副标题用字段名映射，不要求数据长成固定结构。副标题是字符串时显示一行；是数组时一项一行。字符串里的换行也会拆开。

## 示例

```vue
<lingyun-fold-list
  :items="cakes"
  title-field="name"
  icon-field="cover"
  subtitle-field="spec"
  price-field="salePrice"
  original-price-field="listPrice"
  quantity-field="count"
/>
```

`cakes` 里每项示例：`{ name, cover, spec, salePrice, listPrice, count }`。`spec` 写成 `'6 寸 · 草莓'` 是一行。写成 `['6 寸', '草莓']` 是两行。没有原价就不传 `listPrice`，这一行不画划线价。

默认字段名是 `title` / `icon` / `subtitle` / `price` / `originalPrice` / `quantity`，对得上就可以不写 `*-field`。

## 属性

| 属性 | 说明 | 默认值 |
| --- | --- | --- |
| `items` | 列表数据 | `[]` |
| `titleField` | 标题字段 | `title` |
| `iconField` | 缩略图地址字段 | `icon` |
| `subtitleField` | 副标题字段。字符串一行，数组一项一行 | `subtitle` |
| `priceField` | 现价。空则不显示 | `price` |
| `originalPriceField` | 原价。有值时划线跟在现价后 | `originalPrice` |
| `quantityField` | 数量。有值时右侧显示 `×n` | `quantity` |
| `currency` | 价格前缀 | `¥` |
| `collapseAfter` | 超过这个条数就收起，收起态只露这么多张图。传 `1` 就是超过一行就折叠 | `3` |
| `expandable` | 能否点开详情。`false` 时只折叠，不显示「查看详情」 | `true` |
| `plain` | 不自带卡片底色、圆角和左右外边距，嵌进已有卡片时用 | `false` |
| `expandText` | 展开按钮文案 | `查看详情` |
| `collapseText` | 收起按钮文案 | `收起详情` |
| `expanded` | 受控展开，配合 `v-model:expanded` | — |

空列表不渲染。价格显示为两位小数。

## 演示源码

<!-- demo-source: src/pages/demo/fold-list.vue -->
