import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { contents: "export * from './src/pack'; export * from './src/prices'; export * from './src/albumModel'; export * from './src/backup'", resolveDir: process.cwd() },
  write: false, bundle: true, format: 'esm',
})
const { makePack, productCode, initialSave, draw, drawBatch, inventory, parsePrice, unitPrice, readSave,
  progress, albumCards, encodeBackup, decodeBackup, demo } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const cards = JSON.parse(readFileSync('local-data/CSV10.5C.json','utf8')).map(c => ({
  ...c, id: productCode + '-' + c.sourceId + '-' + c.rarity,
  rarity: c.sourceId === '22787' ? 'U★★' : c.rarity,
}))
const pack = makePack(productCode, '黑雷奔流', cards)
const seed = () => {
  let n = 1024
  return () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 2 ** 32)
}
for (const size of [1, 8, 10, 11, 13, 60, 500]) {
  const start = { ...draw(pack, initialSave, () => 0), packs: size, prices: { C: 12 } }
  let single = start
  const random = seed()
  const opened = Math.min(size, 10)
  const hands = []
  for (let i = 0; i < opened; i++) {
    single = draw(pack, single, random)
    hands.push(single.last)
  }
  const batchRandom = seed()
  const saved = drawBatch(pack, start, batchRandom)
  const { batch, ...result } = saved
  assert.deepEqual(result, single)
  assert.deepEqual(batch.hands, hands)
  assert.equal(batch.packs, opened)
  assert.equal(result.packs, size - opened)
  assert.equal(Object.values(batch.counts).reduce((a,b) => a+b, 0), opened * 5)
  for (const [id, qty] of Object.entries(batch.counts)) {
    assert.equal(qty, result.collection[id] - (start.collection[id] ?? 0))
  }
  assert.equal(start.packs, size)
  if (!result.packs) assert.throws(() => drawBatch(pack, saved))
  else {
    const nextSize = Math.min(result.packs, 10)
    for (let i = 0; i < nextSize; i++) single = draw(pack, single, random)
    const { batch: nextBatch, ...next } = drawBatch(pack, saved, batchRandom)
    assert.equal(nextBatch.packs, nextSize)
    assert.deepEqual(next, single)
  }
}
assert.equal(cards.filter(c => unitPrice(c, {})).length, 83)
const variants = cards.filter(c => c.number === '032/086')
const [normal, ball, master] = variants
const counts = { [normal.id]: 2, [ball.id]: 3, [master.id]: 1 }
const value = inventory(variants, counts, {})
assert.equal(value.count, 6)
assert.equal(value.unpriced, 3)
assert.equal(value.total, 2 * 671 + 1931)
assert.equal(inventory([ball], counts, {}).display, '待估价')
assert.equal(inventory(variants, counts, { 'C★': 25 }).total, value.total + 75)
assert.equal(inventory(variants, counts, { 'C★': 25, [ball.id]: 0 }).total, value.total)
assert.equal(inventory(variants, counts, { 'C':100, [normal.id]:125 }).total, value.total - 2 * (671-125))
assert.equal(parsePrice('2.05'),205)
for (const text of ['', '-1', 'NaN', '1.001']) assert.equal(parsePrice(text), null)
const {prices, wishes, ...legacy} = initialSave
globalThis.localStorage = {getItem: () => JSON.stringify(legacy)}
assert.deepEqual(readSave(pack).prices, {})
assert.deepEqual(readSave(pack).wishes, [])
const sample = { ...initialSave, collection: { [normal.id]: 3, [master.id]: 1 }, wishes:[ball.id] }
assert.deepEqual(progress(pack, sample), {numbers:174, collected:1, versions:334, owned:2})
assert.deepEqual(albumCards(pack,sample,'只看缺卡').filter(c => c.number === normal.number), [ball])
assert.deepEqual(albumCards(pack,sample,'心愿单'), [ball])
assert.deepEqual(albumCards(pack,sample,'全图鉴').filter(c => c.number === normal.number), variants)
const target = draw(pack, initialSave, () => 0).last[4].id
const saved = drawBatch(pack, { ...initialSave, packs:13, wishes:[target], prices:{C:30} }, () => 0)
assert.equal(saved.batch.hands.flat().filter(p => p.wished).length, 1)
assert.deepEqual(saved.collection, drawBatch(pack,{...initialSave,packs:13}, () => 0).collection)
const backup = encodeBackup(pack, saved)
assert.deepEqual(decodeBackup(pack, backup), saved)
const summaryOnly = JSON.parse(backup)
delete summaryOnly.save.batch.hands
assert.deepEqual(decodeBackup(pack, JSON.stringify(summaryOnly)), summaryOnly.save)
summaryOnly.save.batch.counts[target]++
assert.throws(() => decodeBackup(pack, JSON.stringify(summaryOnly)))
assert.throws(() => decodeBackup(demo, backup))
assert.throws(() => decodeBackup(pack, '{'))
for (const corrupt of [
  b => b.version++, b => b.save.opens++, b => b.save.prices.C = -1,
  b => b.save.batch.hands.pop(), b => b.save.wishes.push('missing'),
  b => b.save.firstAt = {}, b => b.save.last[0].id = 'unknown',
]) {
  const data = JSON.parse(backup)
  corrupt(data)
  assert.throws(() => decodeBackup(pack, JSON.stringify(data)))
}
for (const series of [demo, pack]) {
  for (const s of [initialSave, draw(series,initialSave), drawBatch(series,initialSave)]) {
    assert.deepEqual(decodeBackup(series,encodeBackup(series,s)), s)
  }
}
console.log('OK: v0.2 album, wish hits, legacy defaults, save round trips and malformed backups')
const adapter = await build({
  entryPoints:['src/datasetAdapter.ts'], bundle:true, write:false, format:'esm',
  define:{'import.meta.env.MODE':'"pages"','import.meta.glob':'emptyGlob'},
  banner:{js:'const emptyGlob = () => ({})'},
})
const { localProduct, importDatasetFolder, prepareProduct } = await import('data:text/javascript;base64,' +
  Buffer.from(adapter.outputFiles[0].contents).toString('base64'))
assert.equal(localProduct,null)
const compact = {name:'CSV10.5C.json', webkitRelativePath:'dist-personal/CSV10.5C.json',
  text:async () => readFileSync('local-data/CSV10.5C.json','utf8')}
const images = cards.map(({ imagePath }) => Object.assign(new Blob(['test']), {
  webkitRelativePath:'dist-personal/'+imagePath, name:imagePath.split('/').pop(),
}))
const fromPages = prepareProduct(await importDatasetFolder([compact,...images]))
assert.equal(fromPages.imageCount,334)
assert.deepEqual(fromPages.pack.cards.map(c => c.id),cards.map(c => c.id))
assert.deepEqual(decodeBackup(fromPages.pack,backup),saved)
fromPages.release()
console.log('OK: Pages starts without data, imports 334 versions and accepts the matching personal save')
console.log('OK: 1/8/10/11/13/60/500 packs, ten-pack cap, replay order, consecutive batches, save compatibility, 83 prices, distinct finishes, quantities, edits and unknowns')
