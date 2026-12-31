<template>
  <span>
    <a-button icon="printer" :disabled="!rows.length" @click="open">无价送货单</a-button>
    <a-modal title="无价送货单" :visible="visible" width="92%" :mask-closable="false"
      :style="{top:'4vh'}" destroy-on-close @cancel="close">
      <div class="paper-options">
        <a-select :value="preset" style="width:200px" @change="change">
          <a-select-option value="half">连续纸 241 × 140 mm</a-select-option>
          <a-select-option value="third">连续纸 241 × 93 mm</a-select-option>
          <a-select-option value="a4">普通 A4</a-select-option>
        </a-select>
        <label v-for="(label,key) in labels" :key="key">{{ label }}
          <a-input-number v-model="settings[key]" :precision="key==='rows'||key==='copies'?0:1"
            :disabled="settings.paper==='a4'?['width','height'].includes(key):key==='copies'" />
        </label>
      </div>
      <a-alert v-if="error" type="error" show-icon :message="error" />
      <p v-else>三联或四联无碳复写纸只走一份。驱动请选相同纸型、无边距、缩放 100%，关闭页眉页脚。</p>
      <iframe v-if="preview" ref="sheet" :key="revision" title="送货单预览" class="delivery-sheet"
        sandbox="allow-same-origin allow-modals" :srcdoc="preview.html" @load="check" />
      <template slot="footer">
        <span v-if="preview">共 {{ preview.pages }} 页　</span>
        <a-button @click="close">关闭</a-button>
        <a-button type="primary" icon="printer" :disabled="!ready" @click="print">打印</a-button>
      </template>
    </a-modal>
  </span>
</template>
<script>
import { defaults, render, checkFit } from './layout'
import { fromSaleOut } from './adapter'

export default {
  name: 'DeliveryPrintButton',
  props: {
    bill: {type: Object, required: true},
    company: {type: Object, required: true},
    rows: {type: Array, required: true}
  },
  data () {
    return {visible: false, settings: {...defaults}, ready: false, error: '', preview: null, revision: 0,
      preset: 'half', labels: {width:'宽 mm',height:'高 mm',rows:'每页行数',line:'行高 mm',font:'字号',x:'右移 mm',y:'下移 mm',copies:'份数'}}
  },
  watch: {
    settings: {deep: true, handler () { if (this.visible) this.draw() }},
    bill: 'close', rows: 'close', company: 'close'
  },
  methods: {
    change (preset) {
      this.preset = preset
      const a4 = preset === 'a4'
      this.settings = {...defaults, paper: a4 ? 'a4' : 'continuous', width: a4 ? 210 : 241,
        height: a4 ? 297 : preset === 'third' ? 93 : 140, rows: a4 ? 25 : preset === 'third' ? 4 : 10,
        line: preset === 'third' ? 6 : 7}
    },
    open () {
      this.visible = true
      this.draw()
    },
    close () {
      this.visible = this.ready = false
      this.preview = null
    },
    draw () {
      this.revision++
      this.ready = false
      this.error = ''
      try { this.preview = render(fromSaleOut(this.bill, this.rows, this.company), this.settings) }
      catch (e) { this.error = e.message; this.preview = null }
    },
    check (event) {
      if (!this.visible || !this.preview || event.target !== this.$refs.sheet) return
      try { checkFit(event.target.contentDocument, this.settings); this.ready = true }
      catch (e) { this.ready = false; this.error = e.message }
    },
    print () {
      if (!this.ready || !this.$refs.sheet) return
      try {
        const current = render(fromSaleOut(this.bill, this.rows, this.company), this.settings)
        if (current.html !== this.preview.html) throw Error('单据发生变化，请重新打开预览')
        checkFit(this.$refs.sheet.contentDocument, this.settings)
        const win = this.$refs.sheet.contentWindow
        win.focus()
        win.print()
      } catch (e) { this.error = e.message; this.ready = false }
    }
  }
}
</script>
<style scoped>
.paper-options { display:flex; flex-wrap:wrap; align-items:center; gap:10px; margin-bottom:12px }
.delivery-sheet { width:100%; height:58vh; border:1px solid #ddd }
</style>
