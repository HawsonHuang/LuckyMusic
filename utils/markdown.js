/**
 * 轻量 Markdown → HTML 转换器
 * 适配微信小程序 rich-text 组件，内联样式注入
 */
const S = {
  p: 'margin:0 0 8rpx;line-height:1.7;',
  h1: 'margin:16rpx 0 10rpx;font-size:36rpx;font-weight:700;color:#ffe8ad;line-height:1.3;',
  h2: 'margin:14rpx 0 8rpx;font-size:32rpx;font-weight:700;color:#ffd878;line-height:1.3;',
  h3: 'margin:12rpx 0 6rpx;font-size:28rpx;font-weight:600;color:#f0c978;line-height:1.3;',
  h4: 'margin:10rpx 0 6rpx;font-size:26rpx;font-weight:600;color:#f0c978;line-height:1.3;',
  strong: 'font-weight:700;color:#ffe8ad;',
  em: 'font-style:italic;color:#d4d8f0;',
  code: 'font-family:monospace;font-size:24rpx;background:rgba(0,0,0,0.25);padding:2rpx 8rpx;border-radius:6rpx;color:#f0c978;',
  pre: 'margin:10rpx 0;padding:16rpx;background:rgba(0,0,0,0.25);border-radius:10rpx;border-left:4rpx solid rgba(240,201,120,0.4);overflow-x:auto;',
  li: 'margin:4rpx 0;line-height:1.6;',
  ul: 'margin:6rpx 0;padding-left:24rpx;',
  hr: 'margin:16rpx 0;border:none;border-top:1rpx solid rgba(255,255,255,0.08);'
}

function tag(name, inner, extra) {
  const style = S[name] || ''
  const attrs = style ? ' style="' + style + '"' : ''
  return '<' + name + attrs + (extra || '') + '>' + inner + '</' + name + '>'
}

function parse(md) {
  if (!md) return ''

  let html = md
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  // 代码块 ``` ... ```
  html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) =>
    tag('pre', tag('code', code.trim().replace(/\n/g, '<br/>')))
  )

  // 行内代码 `code`
  html = html.replace(/`([^`]+)`/g, (_, c) => tag('code', c))

  // 标题
  html = html.replace(/^#### (.+)$/gm, (_, t) => tag('h4', t))
  html = html.replace(/^### (.+)$/gm, (_, t) => tag('h3', t))
  html = html.replace(/^## (.+)$/gm, (_, t) => tag('h2', t))
  html = html.replace(/^# (.+)$/gm, (_, t) => tag('h1', t))

  // 加粗 **text**
  html = html.replace(/\*\*(.+?)\*\*/g, (_, t) => tag('strong', t))

  // 斜体 *text*
  html = html.replace(/\*(.+?)\*/g, (_, t) => tag('em', t))

  // 无序列表项
  html = html.replace(/^[\-*] (.+)$/gm, (_, t) => tag('li', t))
  // 有序列表项
  html = html.replace(/^\d+\. (.+)$/gm, (_, t) => tag('li', t))

  // 包裹相邻 <li> 为 <ul>
  html = html.replace(/((?:<li[^>]*>.*<\/li>\n?)+)/g, (_, list) => tag('ul', list))

  // 水平线
  html = html.replace(/^---$/gm, '<hr style="' + S.hr + '"/>')

  // 段落
  html = html.replace(/\n\n+/g, '</p><p>')
  html = '<p style="' + S.p + '">' + html + '</p>'

  // 清理：块级元素不应被 <p> 包裹
  const blocks = ['h1', 'h2', 'h3', 'h4', 'ul', 'pre', 'hr']
  blocks.forEach(t => {
    html = html.replace(new RegExp('<p[^>]*>(\\s*<' + t + '>)', 'g'), '$1')
    html = html.replace(new RegExp('(<\\/' + t + '>\\s*)<\\/p>', 'g'), '$1')
  })

  // 清理空 <p>
  html = html.replace(/<p[^>]*><\/p>/g, '')

  // 单换行 → <br/>
  html = html.replace(/\n/g, '<br/>')

  return html
}

module.exports = { parse }
