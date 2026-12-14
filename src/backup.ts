import { batchLimit, isFoil, plainCount, rarities, type Pack, type Pull, type Save } from './pack'

export function encodeBackup(pack: Pack, save: Save) {
  return JSON.stringify({ format: 'ptcg-lab', version: 1, series: pack.code, save })
}

function valid(ok: unknown): asserts ok {
  if (!ok) throw new Error('备份数据不完整或与当前卡表不匹配，原存档未改动。')
}
function integer(n: unknown, min = 0, max = Number.MAX_SAFE_INTEGER) {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= min && n <= max
}
function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function decodeBackup(pack: Pack, text: string): Save {
  let data: unknown
  try { data = JSON.parse(text) }
  catch { throw new Error('无法解析文件，请选择导出的 JSON 备份。') }
  if (!record(data) || data.format !== 'ptcg-lab' || data.version !== 1)
    throw new Error('备份格式或版本不支持。')
  if (data.series !== pack.code) throw new Error('系列不一致，请切换到对应的卡包后再恢复。')
  valid(record(data.save))
  const s = data.save as unknown as Save
  const size = plainCount + 1
  valid(integer(s.opens) && integer(s.packs) && integer(s.dust) && integer(s.opens * size * 10))
  const known = (id: string) => pack.index.has(id)
  const owned = (id: string) => known(id) && s.collection[id] > 0
  valid(record(s.collection) && record(s.firstAt) && record(s.misses) && record(s.prices))
  const ids = Object.keys(s.collection)
  valid(ids.every(id => known(id) && integer(s.collection[id], 1) && integer(s.firstAt[id], 1, s.opens)))
  valid(Object.keys(s.firstAt).length === ids.length)
  valid(Object.values(s.collection).reduce((n,v) => n+v, 0) === s.opens * size)
  valid(s.dust === (s.opens * size - ids.length) * 10)
  valid(Object.entries(s.misses).every(([key,n]) => pack.foils.some(f => f.rarity === key) && integer(n, 0, s.opens)))
  valid(!s.opens || pack.foils.every(f => s.misses[f.rarity] != null))
  valid(Object.entries(s.prices).every(([key,n]) => (known(key) || rarities.includes(key)) && integer(n, 0, 999999999)))
  valid(Array.isArray(s.wishes) && s.wishes.every(known) && new Set(s.wishes).size === s.wishes.length)
  valid(Array.isArray(s.recent) && s.recent.length <= 5 && s.recent.every(owned))
  const checkHand = (hand: Pull[]) => {
    valid(Array.isArray(hand) && hand.length === size)
    hand.forEach((p,i) => {
      valid(record(p) && owned(p.id) && typeof p.fresh === 'boolean')
      valid(p.wished === undefined || (p.wished === true && p.fresh))
      valid(isFoil(pack.index.get(p.id)!) === (i === plainCount))
    })
  }
  if (s.opens) checkHand(s.last)
  else valid(Array.isArray(s.last) && !s.last.length)
  if (s.batch !== undefined) {
    const b = s.batch
    valid(record(b) && integer(b.packs,1,s.opens) && record(b.counts))
    // Older batches saved totals only and could exceed today's ten-pack limit.
    if (b.hands === undefined) {
      valid(Object.entries(b.counts).every(([id,n]) => owned(id) && integer(n,1,s.collection[id])))
      valid(Object.values(b.counts).reduce((n,v) => n+v,0) === b.packs * size)
      return s
    }
    valid(b.packs <= batchLimit)
    valid(Array.isArray(b.hands) && b.hands.length === b.packs)
    b.hands.forEach(checkHand)
    const counts: Record<string,number> = {}
    for (const {id} of b.hands.flat()) counts[id] = (counts[id] ?? 0) + 1
    valid(Object.keys(b.counts).length === Object.keys(counts).length)
    valid(Object.entries(counts).every(([id,n]) => n === b.counts[id] && n <= s.collection[id]))
    valid(b.hands[b.packs - 1].every((p,i) => p.id === s.last[i].id && p.fresh === s.last[i].fresh && p.wished === s.last[i].wished))
  }
  return s
}
