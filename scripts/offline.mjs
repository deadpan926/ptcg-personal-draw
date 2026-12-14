import { readFile, writeFile } from 'node:fs/promises'

// The app uses only one entry script and one stylesheet. Keep local card files external.
const html = await readFile('dist/index.html', 'utf8')
const script = html.match(/<script [^>]*src="\/(assets\/[^"]+\.js)"[^>]*><\/script>/)
const style = html.match(/<link [^>]*href="\/(assets\/[^"]+\.css)"[^>]*>/)
if (!script || !style) throw new Error('未找到离线页面所需的脚本或样式。')

const [js, css] = await Promise.all([
  readFile('dist/' + script[1], 'utf8'),
  readFile('dist/' + style[1], 'utf8'),
])
const offline = html
  .replace(script[0], '')
  .replace(style[0], () => '<style>' + css + '</style>')
  .replace('</body>', () => '<script type="module">' + js.replace(/<\/script/gi, '<\\/script') + '</script></body>')
await writeFile('dist/离线开包.html', offline)
