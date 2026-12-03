# lingyun-list

分组列表容器。行用 `lingyun-list-item`。

## 示例

```vue
<lingyun-list header="账户" header-type="extraProminent" footer="说明文字">
  <lingyun-list-item title="姓名" detail="齐成" />
  <lingyun-list-item title="通知" accessory="toggle" v-model:switch-checked="on" />
</lingyun-list>
```

整页纯列表（HIG Plain）：不要分组卡片，行直接铺满页面宽度。

```vue
<lingyun-list plain>
  <lingyun-list-item title="张伟 · 鲜花礼盒" note="11-10 14:30 · 微信支付" />
<lingyun-list-item title="备注" :note="['加急', '不要葱']" />
</lingyun-list>
```

## 属性

| 属性 | 说明 | 默认值 |
| --- | --- | --- |
| `header` | 组标题 | — |
| `headerType` | 标题样式，如 `extraProminent` | — |
| `headerAction` | 标题右侧操作文字 | — |
| `footer` | 组底部说明 | — |
| `inset` | 左右内缩成卡片 | — |
| `plain` | 全宽平铺：无卡片底色 / 圆角，强制忽略 `inset` | `false` |

`lingyun-list-item` 的 `note` / `subtitle` 可以是字符串或字符串数组。字符串仍是一行副标题。数组一行一条，行高按条数写死（标题 24 + 每行 22 + 上下留白），长列表不用测量换行。有副标题时左侧图仍用 42。

## 演示源码

文档不重复贴代码：构建时直接从仓库读取源码展开（点开折叠块即可查看完整代码）。

<!-- demo-source: src/pages/demo/lists.vue -->
