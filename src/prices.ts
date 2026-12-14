import type { Card } from './data'
import { productCode } from './pack'
import type { Pull } from './pack'

// 2026-12-14 snapshot. US cents for ungraded copies. A missing quote is not zero.
// https://pikaqian.com/sets/csv10.5c
const pika: Record<string, number> = {
  '004-C★★': 99,
  '026-R': 100,
  '032-C': 100,
  '032-C★★': 288,
  '038-C★★': 1488,
  '039-U★★': 1488,
  '087-AR': 302,
  '088-AR': 225,
  '091-AR': 404,
  '092-AR': 499,
  '095-AR': 299,
  '096-AR': 325,
  '097-AR': 499,
  '098-AR': 653,
  '099-AR': 225,
  '100-AR': 799,
  '101-AR': 448,
  '102-AR': 199,
  '103-AR': 325,
  '104-AR': 100,
  '106-AR': 499,
  '107-AR': 352,
  '109-AR': 1023,
  '110-AR': 700,
  '111-AR': 100,
  '112-AR': 290,
  '113-AR': 635,
  '115-AR': 100,
  '116-AR': 1099,
  '119-AR': 175,
  '120-AR': 100,
  '121-AR': 100,
  '122-AR': 499,
  '123-AR': 584,
  '124-AR': 499,
  '127-AR': 100,
  '129-AR': 406,
  '130-AR': 499,
  '131-AR': 325,
  '132-AR': 100,
  '133-AR': 100,
  '134-AR': 472,
  '135-AR': 499,
  '137-AR': 99,
  '139-AR': 299,
  '141-AR': 99,
  '145-AR': 100,
  '146-AR': 100,
  '148-AR': 646,
  '150-AR': 100,
  '152-AR': 175,
  '153-AR': 1000,
  '154-AR': 640,
  '156-AR': 900,
  '157-AR': 499,
  '158-AR': 612,
  '159-SR': 99,
  '160-SR': 99,
  '161-SR': 162,
  '162-SR': 233,
  '163-SR': 99,
  '164-SR': 99,
  '167-SAR': 1825,
  '168-SAR': 1702,
  '169-SAR': 4023,
  '170-SAR': 1015,
  '171-SAR': 1157,
  '172-SAR': 1799,
  '173-SAR': 7396,
  '174-BWR': 10630,
}
// https://www.pricecharting.com/console/pokemon-chinese-csv105c (only gaps)
const chart: Record<string, number> = {
  '003-RR': 100,
  '037-RR': 149,
  '048-C': 155,
  '083-U': 169,
  '089-AR': 878,
  '093-AR': 99,
  '094-AR': 199,
  '105-AR': 100,
  '108-AR': 1,
  '118-AR': 249,
  '126-AR': 890,
  '144-AR': 225,
  '165-SR': 700,
}

export const quoteDate = '2026-12-14'
export const yuanPerUsd = 6.7057
export type Prices = Record<string, number>
export type Price = { cents: number, source: string }

export function money(cents: number) {
  return '¥' + (cents / 100).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})
}

export function parsePrice(input: string) {
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(input.trim())) return null
  return Math.round(Number(input) * 100)
}

export function unitPrice(card: Card, prices: Prices): Price | undefined {
  if (prices[card.id] != null) return { cents: prices[card.id], source: '自定单价' }
  const key = card.number.split('/')[0] + '-' + card.rarity
  if (card.id.startsWith(productCode + '-')) {
    const usd = pika[key] ?? chart[key]
    if (usd != null) return { cents: Math.round(usd * yuanPerUsd), source: pika[key] != null ? 'PikaQian' : 'PriceCharting' }
  }
  const fallback = prices[card.rarity]
  if (fallback != null) return { cents: fallback, source: '档位补价' }
}

export function inventory(cards: Card[], counts: Record<string, number>, prices: Prices) {
  let total = 0, unpriced = 0, count = 0
  const rows = cards.filter(card => counts[card.id] > 0).map(card => {
    const qty = counts[card.id]
    const price = unitPrice(card, prices)
    const subtotal = price ? qty * price.cents : undefined
    if (subtotal == null) unpriced += qty
    else total += subtotal
    count += qty
    return { card, qty, price, subtotal }
  }).sort((a,b) => (b.subtotal ?? -1) - (a.subtotal ?? -1))
  const display = count && unpriced === count ? '待估价' : money(total)
  return { total, unpriced, count, rows, display }
}
export type Inventory = ReturnType<typeof inventory>

export function handInventory(cards: Card[], hand: Pull[], prices: Prices) {
  const counts: Record<string, number> = {}
  for (const { id } of hand) counts[id] = (counts[id] ?? 0) + 1
  return inventory(cards, counts, prices)
}
