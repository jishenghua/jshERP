# 无价送货单打印扩展

面向 jshERP（华夏 ERP / 管伊佳 ERP）Vue 2 前端。打开销售出库详情，点击「无价送货单」，选择连续纸或 A4，核对内容后打印。保留原有打印入口。使用浏览器与系统打印驱动，无需外接打印服务、数据库迁移或新增接口。

## 安装与卸载

在 jshERP 源码的测试分支合入本功能提交并按原项目流程重新构建 jshERP-web。验证基线为 dd941b5f。若已有本地定制，先对照 views/bill/dialog/BillDetail.vue 的改动。卸载可撤销本功能提交并重新构建。无需修改后端。

- 在仓库根目录执行 `node jshERP-web/src/plugins/delivery-print/test.mjs`。建议使用 Node.js 18 或以上。测试只需要 Node.js。
- 复用时可独立引入 DeliveryPrintButton.vue，传入销售出库头 bill、已加载明细 rows 和系统配置 company。宿主需在登录、查看及审核权限校验完成后挂载组件，切换单据时销毁上次预览。
- 纯 JavaScript 调用示例

```js
import { fromSaleOut } from './adapter.js'
import { render, checkFit } from './layout.js'

const batch = fromSaleOut(bill, rows, company)
const paper = { width: 241, height: 140, rows: 10, line: 7 }
const preview = render(batch, paper)
frame.setAttribute('sandbox', 'allow-same-origin allow-modals')
frame.onload = () => checkFit(frame.contentDocument, paper)
frame.srcdoc = preview.html
```

请在预览加载且 checkFit 成功后，从用户点击事件中调用 frame.contentWindow.print()。默认按条码、名称、规格、属性、单位和数量排版，长名称使用续行。数量按单位合计，超界时请调整参数。多张单据可按顺序合并各自的 notes 数组，批次限 120 页。排版模块提供通用的金额大写及金额版排版能力，宿主自行进行金额权限校验，原生按钮仅使用无价白名单。

## 纸型与边界

- 三联、四联无碳复写纸按一份排版，支持 241 × 140 mm、241 × 93 mm、自定义尺寸和偏移。纸张尺寸须与驱动一致，打印窗口选 1 份、原始大小、无边距、关闭页眉页脚。A4 可在预览中排 1 至 4 份。
- 组件不调用外网，不写入单据、库存或财务表，不记录物理出纸结果。表头来自当前系统配置，不提供历史快照。页面仅渲染白名单字段，无金额、折扣、欠款、备注。商品名称、规格等基础资料仍需避免填入敏感内容。
- 使用现代 Chromium 浏览器，需要 BigInt 和 iframe.srcdoc。已用模拟数据验证分页、混合单位、特殊字符、偏移、单据不匹配及 Vue 预览。实际纸张套打、设备进纸和末联清晰度应由使用方逐机验证。

遵循仓库根目录的 Apache-2.0 许可证。
