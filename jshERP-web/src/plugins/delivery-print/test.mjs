import assert from 'node:assert/strict'
import { fromSaleOut } from './adapter.js'
import { render, dimensions, capital } from './layout.js'
const bill = {id:5, type:'出库', subType:'销售', number:'XS01', organName:'测试门店', debt:'9999', remark:'报价'}
const row = {headerId:5, name:'<img src=x onerror=alert(1)>', unit:'箱', operNumber:'0.10', unitPrice:9999, remark:'报价'}
const data = fromSaleOut(bill,[row,{...row,operNumber:'0.20'},{...row,unit:'袋',operNumber:'3'}],{companyName:'配送部'})
assert.doesNotMatch(JSON.stringify(data), /9999|报价|unitPrice|remark/)
const paper = render(data,{rows:2,copies:4})
assert.equal(paper.pages,2)
assert.match(paper.html,/0.3箱、3袋/)
assert.match(paper.html,/&lt;img/)
assert.doesNotMatch(paper.html,/<img|欠款|单价|9999|报价/)
assert.equal(render(data,{paper:'a4',copies:3}).pages,3)
assert.equal(capital('10001.05'),'壹万零壹元零伍分')
assert.throws(()=>fromSaleOut(bill,[{...row,headerId:6}],{}))
assert.throws(()=>fromSaleOut(bill,[{...row,operNumber:'NaN'}],{}))
assert.throws(()=>fromSaleOut({...bill,type:'入库'},[row],{}))
assert.throws(()=>dimensions({x:10}))
assert.throws(()=>dimensions({face:'arbitrary CSS'}))
assert.throws(()=>render({...data,template:'priced'},{}))
console.log('PASS delivery-print: whitelist, escaping, decimals, units, page count, header mismatch and bounds')
