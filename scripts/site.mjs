import { copyFile, mkdir, readFile, readdir, stat } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const mode = process.argv[2]
assert(['pages','personal'].includes(mode))
const out = 'dist-' + mode + '/'
const html = await readFile(out + 'index.html', 'utf8')
const script = html.match(/src="\.\/(assets\/[^"]+\.js)"/)?.[1]
assert(script && html.includes('href="./assets/'), 'Expected relative paths')
const source = await readFile(out + script, 'utf8')
const hasCatalog = /img\/534\/\d+\.png|sourceId:"\d+"|电飞鼠/.test(source)
if (mode === 'pages') {
  assert(!hasCatalog, 'Local catalog must never ship with Pages')
  assert.deepEqual((await readdir(out)).sort(), ['assets','index.html'])
  for (const file of await readdir(out + 'assets')) {
    assert(/^index-[\w-]+\.(js|css)$/.test(file), 'Unexpected public asset: ' + file)
    assert((await stat(out + 'assets/' + file)).size < 1000000)
  }
  console.log('Pages verified: relative app assets only, no local images or catalog.')
} else {
  assert(hasCatalog, 'Missing personal catalog')
  const cards = JSON.parse(await readFile('local-data/CSV10.5C.json', 'utf8'))
  const files = new Set(['img/534/cover.png'])
  for (const {imagePath} of cards) {
    assert(/^img\/534\/\d+\.png$/.test(imagePath))
    files.add(imagePath)
  }
  const back = ['jpeg','jpg','png'].map(ext => 'img/card-back.' + ext).find(path => existsSync(path))
  if (back) files.add(back)
  await mkdir(out + 'img/534', {recursive:true})
  await copyFile('local-data/CSV10.5C.json', out + 'CSV10.5C.json')
  for (const file of files) await copyFile(file, out + file)
  console.log('Personal only: ' + cards.length + ' cards, ' + files.size + ' images included.')
}
