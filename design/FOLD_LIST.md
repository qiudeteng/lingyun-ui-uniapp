# Fold List · 可折叠明细

数据驱动的明细卡片。内容层用分组列表材质（圆角 26、`--lingyun-bg-grouped-secondary`），不是玻璃。

## 两种状态

| 条数 | 表现 |
| --- | --- |
| `≤ collapseAfter`（默认 3） | 直接展开每一行，不显示收起按钮 |
| `> collapseAfter` 且 `expandable` | 默认收起。只露出前 `collapseAfter` 张 52×52 圆角 12 的缩略图，多出来的条数写成 `+N`。底部居中主色「查看详情」和向下箭头 |
| `> collapseAfter` 且 `expandable` 为 false | 同样收起，没有「查看详情」，不能点开。例如 `collapse-after="1"` 时超过 1 条就只留 1 张图 |

展开后每一行：左侧缩略图，标题 17/22，副标题 13/18 次要色，现价 17 加粗，原价有值时在后面划线，数量在右侧垂直居中（`×n`）。副标题是字符串时一行，过长省略；是数组时一项一行。行与行之间用分割线，有图时分割线从文字起点缩进。

再点「收起详情」回到缩略图。列表很长时，底部那颗还没滚进屏幕，页面右侧垂直居中会再悬浮一颗同样的收起按钮。底部按钮进入可视区域后，悬浮按钮自动隐藏；再滚出可视区域时它重新出现。

## 字段映射

组件不认死字段名。`titleField` / `iconField` / `subtitleField` 默认 `title` / `icon` / `subtitle`。副标题传字符串是一行，传数组是多行，字符串里的换行也会拆成多行。

价格和数量是可选映射：`priceField`、`originalPriceField`、`quantityField`。字段为空就不画那一块。价格按两位小数加 `currency`（默认 `¥`）。

`expandable` 默认打开。关掉后只按 `collapseAfter` 折叠，不提供展开。`v-model:expanded` 可从外面控制。不传时，超过条数上限默认收起。
