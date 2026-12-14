import { demoCards, type Card } from './data'

export const productCode = 'CSV10.5C'
// Mainland China suggested retail price for the five-card pack, in CNY.
export const packPrice = 10
export const priceFor = (opens: number) => '¥' + (opens * packPrice).toLocaleString('zh-CN')
export const plainLabels = ['C', 'U', 'R']
export const plainCount = 4

// Basic weight, step for each missed pack, cap. All values are simulated.
const weights: Record<string, [number, number, number]> = {
  BWR: [0.5, 0.30, 8], SAR: [3.5, 0.25, 12], SR: [5, 0.20, 15],
  AR: [12, 0.20, 20], RR: [16, 0.18, 25],
  'R★★': [7, 0.10, 12], 'R★': [8, 0.10, 14],
  'U★★': [9, 0.12, 16], 'U★': [11, 0.12, 18],
  'C★★': [12, 0.12, 20], 'C★': [16, 0.15, 24],
}
export const rarities = [...Object.keys(weights), ...plainLabels]
export const isFoil = (card: Card) => !plainLabels.includes(card.rarity)

export function makePack(code: string, name: string, cards: Card[]) {
  const plain = cards.filter(card => !isFoil(card))
  const foils = Object.entries(weights).map(([rarity, [base, step, cap]]) => ({
    rarity, base, step, cap, pool: cards.filter(card => card.rarity === rarity),
  })).filter(group => group.pool.length)
  if (!plain.length || !foils.length) throw new Error('卡表需要同时包含平卡和闪卡，请选择完整的黑雷奔流数据集。')
  return { code, name, cards, plain, foils, index: new Map(cards.map(card => [card.id, card])) }
}

export type Pack = ReturnType<typeof makePack>
export const demo = makePack('demo', '星光启程', demoCards)
export type Pull = { id: string, fresh: boolean, wished?: boolean }
export const batchLimit = 10
export const batchSize = (packs: number) => Math.min(batchLimit, packs)
export type Batch = { packs: number, counts: Record<string, number>, hands: Pull[][] }
export type Save = {
  packs: number
  opens: number
  dust: number
  collection: Record<string, number>
  misses: Record<string, number>
  last: Pull[]
  recent: string[]
  firstAt: Record<string, number>
  prices: Record<string, number>
  wishes: string[]
  batch?: Batch
}
export const initialSave: Save = { packs: 8, opens: 0, dust: 0, collection: {}, misses: {}, last: [], recent: [], firstAt: {}, prices: {}, wishes: [] }
export const saveKey = (pack: Pack) => 'ptcg-lab-save-v2-' + pack.code
export function readSave(pack: Pack): Save {
  const raw = localStorage.getItem(saveKey(pack))
  if (!raw) return initialSave
  const saved = JSON.parse(raw)
  if (!Number.isSafeInteger(saved?.packs) || saved.packs < 0 || !saved.collection || !saved.misses)
    throw new Error('无法读取存档')
  return { ...initialSave, ...saved }
}

export function odds(pack: Pack, save: Save) {
  const groups = pack.foils.map(group => {
    const missed = save.misses[group.rarity] ?? 0
    const weight = Math.min(group.cap, group.base + missed * group.step)
    return { ...group, missed, weight }
  })
  const total = groups.reduce((sum, item) => sum + item.weight, 0)
  return groups.map(item => ({ ...item, chance: item.weight / total }))
}

export function draw(pack: Pack, save: Save, random = Math.random): Save {
  if (!save.packs) throw new Error('卡包已用完')
  const hand: Card[] = []
  const plain = [...pack.plain]
  for (let i = 0; i < plainCount; i++) {
    if (!plain.length) plain.push(...pack.plain)
    hand.push(plain.splice(Math.floor(random() * plain.length), 1)[0])
  }
  const groups = odds(pack, save)
  let roll = random()
  const hit = groups.find(group => (roll -= group.chance) < 0) ?? groups[groups.length - 1]
  hand.push(hit.pool[Math.floor(random() * hit.pool.length)])
  const misses = { ...save.misses }
  for (const group of groups) misses[group.rarity] = group === hit ? 0 : group.missed + 1

  const collection = { ...save.collection }
  const firstAt = { ...save.firstAt }
  let dust = save.dust
  const last = hand.map(({ id }) => {
    const fresh = !collection[id]
    if (fresh) firstAt[id] = save.opens + 1
    if (!fresh) dust += 10
    collection[id] = (collection[id] ?? 0) + 1
    return fresh && save.wishes.includes(id) ? { id, fresh, wished: true } : { id, fresh }
  })
  const recent = [...new Set([...last.map(item => item.id).reverse(), ...save.recent])].slice(0, 5)
  const { batch: _previous, ...base } = save
  return { ...base, packs: save.packs - 1, opens: save.opens + 1, dust, misses, collection, last, recent, firstAt }
}

// Apply exactly the same odds and first-hit rules as sequential openings.
// Keep at most ten hands for animation and replay. The caller commits once.
export function drawBatch(pack: Pack, save: Save, random = Math.random): Save & { batch: Batch } {
  if (!Number.isSafeInteger(save.packs) || save.packs < 1) throw new Error('卡包已用完')
  const batch: Batch = { packs: batchSize(save.packs), counts: {}, hands: [] }
  let next = save
  for (let i = 0; i < batch.packs; i++) {
    next = draw(pack, next, random)
    batch.hands.push(next.last)
    for (const { id } of next.last) batch.counts[id] = (batch.counts[id] ?? 0) + 1
  }
  return { ...next, batch }
}
