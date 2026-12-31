// All dimensions are millimetres. Printed data is escaped and only a fixed CSS vocabulary is allowed.
export const defaults = {
  paper:'continuous', copies:1, width:241, height:140, left:8, right:8, top:5, bottom:5,
  x:0, y:0, rows:10, line:7, font:10, face:'宋体', rules:true
}
export const templates = {plain:'无价送货单',priced:'带价送货单',balance:'应收送货单'}
export function dimensions (input) {
  const d = Object.assign({},defaults,input)
  if (d.paper === 'a4') { d.width=210; d.height=297 }
  if (d.paper === 'continuous') d.copies=1
  if (!['a4','continuous'].includes(d.paper) || !['宋体','黑体','微软雅黑'].includes(d.face)) throw Error('纸型或字体无效')
  const bounds = {width:[160,380],height:[88,420],left:[0,40],right:[0,40],top:[0,40],bottom:[0,40],
    x:[-20,20],y:[-20,20],rows:[1,50],copies:[1,4],font:[8,12],line:[5,15]}
  for (const [k,[min,max]] of Object.entries(bounds)) {
    if (!Number.isFinite(d[k]) || d[k]<min || d[k]>max || (['copies','rows'].includes(k) && !Number.isInteger(d[k]))) throw Error('纸张或行数参数超出范围')
  }
  if (d.left+d.x<0 || d.right-d.x<0 || d.top+d.y<0 || d.bottom-d.y<0) throw Error('偏移超出页边距，请先增大边距')
  d.inner=d.width-d.left-d.right
  if (d.inner<150 || d.line<d.font*0.39+0.6) throw Error('可用纸宽不足或行高太小')
  d.max=Math.floor((d.height-d.top-d.bottom-57)/d.line)
  if (d.rows>d.max) throw Error('当前纸张最多排 '+Math.max(0,d.max)+' 行，请减少行数或减小边距')
  return d
}

const escape = s => String(s == null ? '' : s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function chunk (value,n) {
  const parts=['']
  let used=0
  for (const ch of Array.from(String(value == null ? '' : value))) {
    const cost=ch.charCodeAt(0)<128 ? 0.62 : 1.05
    if (used+cost>n || ch==='\n') { parts.push(''); used=0 }
    if (ch!=='\n') { parts[parts.length-1]+=ch; used+=cost }
  }
  return parts
}
export function capital (value) {
  const m=/^(-?)(\d{1,20})(?:\.(\d{1,6}))?$/.exec(String(value))
  if (!m) throw Error('合计金额无效')
  const fraction=(m[3]||'').padEnd(3,'0')
  const cents=(BigInt(m[2]+fraction.slice(0,2))+BigInt(fraction[2]>='5'?1:0)).toString().padStart(3,'0')
  const whole=cents.slice(0,-2), f=cents.slice(-2)
  const nums='零壹贰叁肆伍陆柒捌玖'
  let out='', gap=false, group=false
  for (let i=0;i<whole.length;i++) {
    const pos=whole.length-i-1, digit=Number(whole[i])
    if (digit) {
      if (gap && out) out+='零'
      out+=nums[digit]+['','拾','佰','仟'][pos%4]
      group=true
      gap=false
    } else gap=true
    if (pos%4===0) {
      if (group) out+=['','万','亿','兆','京','垓'][pos/4]
      group=false
    }
  }
  const minus=m[1] && (out || f!=='00') ? '负' : ''
  return minus+(out||'零')+'元'+(f==='00'?'整':(f[0]!=='0'?nums[f[0]]+'角':(out?'零':''))+(f[1]!=='0'?nums[f[1]]+'分':''))
}

function totals (items) {
  const sums=new Map()
  for (const item of items) {
    const unit=item.unit || '未标单位'
    const match=/^(-?)(\d+)(?:\.(\d{1,6}))?$/.exec(String(item.quantity))
    if (!match) throw Error('商品数量无效，请核对原单')
    const q=BigInt(match[1]+match[2]+(match[3]||'').padEnd(6,'0'))
    sums.set(unit,(sums.get(unit)||BigInt(0))+q)
  }
  return Array.from(sums,([u,q])=>{
    const digits=q.toString().replace('-','').padStart(7,'0')
    const fraction=digits.slice(-6).replace(/0+$/,'')
    return (q<BigInt(0)?'-':'')+digits.slice(0,-6)+(fraction?'.'+fraction:'')+u
  }).join('、')
}
function pagesFor (note,d,priced) {
  const headings=priced ? ['序号','商品条码','商品名称','规格 / 属性','单位','数量','单价','金额','备注'] : ['序号','商品条码','商品名称','规格 / 属性','单位','数量']
  const widths=priced ? [5,14,21,15,6,9,10,11,9] : [6,19,32,24,8,11]
  const rows=[]
  note.items.forEach((item,index)=>{
    const fields=[index+1,item.barCode,item.materialName,[item.standard,item.model,item.color,item.sku].filter(Boolean).join(' '),item.unit,item.quantity]
    if (priced) fields.push(item.price,item.amount,item.remark)
    const cells=fields.map((cell,i)=>chunk(cell,Math.floor((d.inner*widths[i]/100-2.2)/(d.font*0.353))))
    if ([0,5].concat(priced?[6,7]:[]).some(i=>cells[i].length!==1)) throw Error('数值过长，请减小字号或增加纸宽')
    const count=Math.max(...cells.map(parts=>parts.length))
    for (let n=0;n<count;n++) {
      const row=cells.map(parts=>parts[n] || '')
      if (n) row[0]='续'
      rows.push(row)
    }
  })
  if (!rows.length) throw Error('没有商品明细')
  const pages=[]
  for (let start=0;start<rows.length;start+=d.rows) pages.push(rows.slice(start,start+d.rows))
  return {pages,headings,widths}
}
function styles (d) {
  return `@page{size:${d.width}mm ${d.height}mm;margin:0}
    *{box-sizing:border-box}body{margin:0;color:#111;background:#eef1f5;font-family:"${d.face}","SimSun",serif}
    .sheet{background:white;position:relative;width:${d.width}mm;height:${d.height-0.2}mm;margin:4mm auto;break-after:page;padding:${d.top+d.y}mm 0 0 ${d.left+d.x}mm}
    .sheet:last-child{break-after:auto}.content{width:${d.inner}mm;font-size:${d.font}pt}
    .line,td,th{white-space:nowrap;overflow:hidden}.line{height:5mm;line-height:5mm}
    .title{text-align:center;font-size:14pt;font-weight:bold;height:7mm;line-height:7mm}
    .meta,.foot{font-size:${Math.min(10,d.font)}pt}
    table{width:100%;border-collapse:collapse;table-layout:fixed;margin:1mm 0}
    th,td{font-weight:normal;border:${d.rules?'0.22mm solid #222':'none'};padding:0 0.6mm;height:${d.line}mm}
    th{height:6mm;font-weight:bold;border-bottom:.3mm solid #222}
    td:nth-child(1),td:nth-child(5){text-align:center}td:nth-child(6),td:nth-child(7),td:nth-child(8){text-align:right}
    .sign{display:flex;justify-content:space-between;border-top:0.2mm solid #666;padding-top:1mm;height:7mm;line-height:5mm}
    .warn{outline:2px solid #d64545}
    @media print{body{background:white}.sheet{margin:0}.warn{outline:none}}`
}
const line = (s,kind='')=>'<div class="line '+kind+'">'+escape(s)+'</div>'
export function render (batch,input) {
  const d=dimensions(input)
  const priced=batch.template!=='plain'
  const copies=d.copies
  const sheets=[]
  for (const note of batch.notes) {
    if (priced!==!!note.containsPrice || (priced && !note.amounts)) throw Error('送货单模板已变化，请重新预览')
    const {pages,headings,widths}=pagesFor(note,d,priced)
    const co=note.company, cu=note.customer
    for (let copy=1;copy<=copies;copy++) pages.forEach((rows,i)=>{
      const last=i===pages.length-1
      const footer=[]
      if (last) {
        footer.push('合计数量  '+totals(note.items)+(priced ? '　商品合计 '+note.amounts.subtotal+'　优惠 '+note.amounts.discount+'　其他费用 '+note.amounts.extra : ''))
        if (priced) {
          const a=note.amounts
          footer.push('应收 '+a.total+' 元　大写 '+capital(a.total)+'　订金 '+a.deposit+'　实收 '+a.received)
          if (batch.template==='balance') footer.push('本单开单欠款 '+a.billDebt+' 元　该客户当前应收余额 '+a.outstanding+' 元（含本单）')
          if (note.headerRemark) footer.push('备注  '+note.headerRemark)
        }
      } else footer.push('接下页　全单合计见末页')
      let body=''
      for (let n=0;n<d.rows;n++) body+='<tr>'+widths.map((w,j)=>'<td>'+escape(rows[n]?rows[n][j]:'')+'</td>').join('')+'</tr>'
      const mark=copies===1?'':'　第'+copy+'份'
      const header=line(co.companyName+'　销售送货单','title')+
        line([co.companyAddress,co.companyContacts,co.companyTel].filter(Boolean).join('　'))+
        line('单号 '+note.number+'　开单 '+note.operTime+'　页码 '+(i+1)+' / '+pages.length+mark)+
        line('客户 '+(cu.customerName||'')+'　收货人 '+(cu.contact||'')+'　电话 '+(cu.phone||''))+
        line('地址 '+(cu.address||''))
      sheets.push('<section class="sheet"><div class="content"><div class="meta">'+header+'</div><table><colgroup>'+
        widths.map(w=>'<col style="width:'+w+'%">').join('')+'</colgroup><thead><tr>'+headings.map(h=>'<th>'+h+'</th>').join('')+
        '</tr></thead><tbody>'+body+'</tbody></table><div class="foot">'+footer.map(s=>line(s)).join('')+
        '<div class="sign line"><span>开单人 '+escape(note.creatorName)+'</span><span>送货人 __________</span><span>客户签收 ______________</span></div></div></div></section>')
    })
  }
  if (!sheets.length || sheets.length>120) throw Error('请分批打印，每批最多 120 页')
  return {pages:sheets.length, html:'<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>销售送货单</title><style>'+styles(d)+'</style></head><body>'+sheets.join('')+'</body></html>'}
}
export function checkFit (doc,input) {
  const d=dimensions(input)
  if (!doc || !doc.querySelector('.sheet')) throw Error('预览尚未完成')
  const cells=Array.from(doc.querySelectorAll('td, th, .line, .content'))
  const overflow=cells.filter(el=>el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1)
  for (const el of doc.querySelectorAll('.sheet')) {
    if (el.querySelector('.content').getBoundingClientRect().height > (d.height-d.top-d.bottom)*96/25.4) overflow.push(el)
  }
  overflow.forEach(el=>el.classList.add('warn'))
  if (overflow.length) throw Error('红框内容超出纸张，请调小字号、减少行数或增大纸张后再打印')
}
