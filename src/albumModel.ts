import type { Card } from './data'
import type { Pack, Save } from './pack'

export function numberKey(card: Card) {
  return card.number && card.number !== '—' ? card.number : card.id
}

export function progress(pack: Pack, save: Save) {
  const owned = pack.cards.filter(card => save.collection[card.id] > 0)
  return {
    numbers: new Set(pack.cards.map(numberKey)).size,
    collected: new Set(owned.map(numberKey)).size,
    versions: pack.cards.length,
    owned: owned.length,
  }
}

export const scopes = ['已拥有', '全图鉴', '只看缺卡', '心愿单', '最近入手'] as const
export type Scope = typeof scopes[number]

export function albumCards(pack: Pack, save: Save, scope: Scope) {
  if (scope === '最近入手')
    return save.recent.flatMap(id => pack.index.get(id) ?? [])
  const order = new Intl.Collator('zh-CN', { numeric: true })
  return pack.cards.filter(({id}) => {
    if (scope === '心愿单') return save.wishes.includes(id)
    if (scope === '只看缺卡') return !save.collection[id]
    if (scope === '已拥有') return save.collection[id] > 0
    return true
  }).sort((a, b) => order.compare(numberKey(a), numberKey(b))
    || a.rarity.length - b.rarity.length)
}
