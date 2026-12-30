// T-MSP-FOOTER-1229 · 全站统一页尾三项（Yang 12-29 14:30 直令）：
// 联系方式（仅公司对公电话）／Copyright（英文页公司名保持中文法定名）／企业服务条款链接。
// 选型说明：全站共用 js 注入——①一处维护零复制；②页面静态源码只加一行 script，
// verify.mjs 的定价链接等静态断言零触碰；③语言自动跟随 html lang / ?lang=en；
// ④?output=1 纯净输出模式直接跳过（硬验收：输出画面严禁出现页尾）。
// 只做「追加」：各页现有页尾与链接（定价/登录/我的账户/演示素材来源/许可与源码/回首页）全保留；
// 不推翻既有页尾版式——仅在页面本无页尾时创建，样式只作用于自建节点。
// 禁用项（红线）：各类登记号与账号类号码、个人电话邮箱——本文件只含公司公开对公电话。
(() => {
  'use strict'
  const root = document.documentElement
  if (root.classList.contains('is-output')) return
  const PHONE = '15994756500'
  const COMPANY = '星造娱乐传媒（深圳）有限公司'
  const isEn = () => root.lang === 'en' || new URLSearchParams(location.search).get('lang') === 'en'
  function render() {
    if (!document.body) return
    const cur = [...document.querySelectorAll('body footer')].pop()
    // 幂等保护：页尾已含三项（或被脚本重建后已补过）就不再动，避免观察器自激
    if (cur && cur.querySelector('.msp-f-terms') && cur.textContent.includes(PHONE)) return
    let f = cur
    if (!f) { f = document.createElement('footer'); f.className = 'msp-footer msp-f-created'; document.body.append(f) }
    f.querySelectorAll('.msp-f-item,.msp-f-terms').forEach(n => n.remove())
    const en = isEn()
    const contact = document.createElement('span')
    contact.className = 'msp-f-item'
    contact.textContent = (en ? 'Contact: ' : '联系方式：') + PHONE
    const copy = document.createElement('span')
    copy.className = 'msp-f-item'
    copy.textContent = 'Copyright © ' + COMPANY
    const terms = document.createElement('a')
    terms.className = 'msp-f-terms'
    terms.href = 'msp-terms.html' + (en ? '?lang=en' : '')
    terms.textContent = en ? 'Enterprise Terms' : '企业服务条款'
    f.append(contact, copy, terms)
    if (!document.getElementById('msp-footer-style')) {
      const s = document.createElement('style')
      s.id = 'msp-footer-style'
      // 只给自建页尾与自建条目定样式，不覆盖任何页面原有页尾版式（昨晚风格值零触碰）
      s.textContent = '.msp-f-created{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:baseline;padding:20px 24px;border-top:1px solid rgba(158,123,255,.28);font-size:13.5px}footer .msp-f-item,footer .msp-f-terms{margin-left:12px;white-space:nowrap}@media(max-width:760px){footer .msp-f-item,footer .msp-f-terms{white-space:normal;overflow-wrap:anywhere;max-width:100%;display:inline-block;margin:4px 6px}}'
      document.head.append(s)
    }
  }
  render()
  // 语言切换（pricing 页内动态换 lang 等）跟随重绘
  new MutationObserver(() => render()).observe(root, { attributes: true, attributeFilter: ['lang'] })
  // 页面脚本运行时重建页尾（如 roles.js）后自动补回三项；幂等保护防自激
  new MutationObserver(() => render()).observe(document.body, { childList: true, subtree: true })
})()
