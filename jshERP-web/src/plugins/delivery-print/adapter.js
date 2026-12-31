// Copy only printable fields. Never forward the original rows or free text remarks.
export function fromSaleOut (bill, rows, company) {
  if (!bill || !bill.id || !bill.number || bill.type !== '出库' || bill.subType !== '销售') {
    throw Error('请选择销售出库单')
  }
  if (!Array.isArray(rows) || !rows.length || rows.length > 500) throw Error('明细应为 1 至 500 行')
  const items = rows.map(row => {
    if (!row || !row.name || !row.unit || (row.headerId != null && String(row.headerId) !== String(bill.id))) {
      throw Error('商品明细不完整或不属于当前单据')
    }
    const quantity = String(row.operNumber)
    if (!/^\d{1,18}(?:\.\d{1,6})?$/.test(quantity) || !/[1-9]/.test(quantity)) throw Error('商品数量无效')
    return {barCode:row.barCode, materialName:row.name, standard:row.standard, model:row.model,
      color:row.color, sku:row.sku, unit:row.unit, quantity}
  })
  const {companyName,companyContacts,companyTel,companyAddress} = company
  return {template:'plain', notes:[{
    number:bill.number, operTime:bill.operTimeStr || bill.operTime || '',
    company:{companyName:companyName || '',companyContacts,companyTel,companyAddress},
    customer:{customerName:bill.organName || ''}, creatorName:bill.userName || bill.creatorName || '',
    containsPrice:false, items
  }]}
}
