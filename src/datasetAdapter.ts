/// <reference types="vite/client" />
import type { Card } from './data'
import { makePack, productCode, rarities } from './pack'
import { imageBase, pages } from './site'

type LocalRecord = {
  sourceId: string
  name: string
  number: string
  rarity: string
  rarityCode: string
  type: string
  imagePath: string
}

export type Catalog = {
  cards: Card[]
  skipped: number
  images: Map<string, Blob>
}

function cardKey(sourceId: string, rarity: string) {
  return productCode + '-' + sourceId + '-' + rarity
}

// A public checkout without the local snapshot can still open the demo.
const snapshots = pages ? {} : import.meta.glob<LocalRecord[]>('../local-data/CSV10.5C.json', {
  eager: true, import: 'default',
})
const records = snapshots['../local-data/CSV10.5C.json']
function fromRecords(rows: LocalRecord[]) {
  return rows.map(({ sourceId, name, number, rarity, rarityCode, type, imagePath }) => ({
    name, number, rarity, rarityCode, type, imagePath,
    id: cardKey(sourceId, rarity), set: '朱&紫 · 补充包 黑雷奔流', description: '',
  }))
}
const localCards = records && fromRecords(records)

export function prepareProduct(catalog: Catalog) {
  const cards = catalog.cards.map(card => {
    // CSV10.5C 084/086: 239.png shows the M pattern. Keep the original save key.
    if (card.id === cardKey('22787', 'U') && card.number === '084/086')
      return { ...card, rarity: 'U★★' }
    return { ...card }
  })
  const pack = makePack(productCode, '黑雷奔流', cards)
  const counts = new Map<string, number>()
  const urls: string[] = []
  for (const card of cards) {
    counts.set(card.rarity, (counts.get(card.rarity) ?? 0) + 1)
    const blob = catalog.images.get(card.id)
    if (blob) {
      card.image = URL.createObjectURL(blob)
      urls.push(card.image)
    } else if (!pages && card.imagePath && /^img\/534\/\d+\.png$/.test(card.imagePath)) {
      // Project-level img/ survives Vite replacing dist/ on every build.
      card.image = imageBase + card.imagePath
    }
  }
  return {
    pack, counts, skipped: catalog.skipped, imageCount: urls.length,
    release() { urls.forEach(url => URL.revokeObjectURL(url)) },
  }
}

export const localProduct = localCards?.length
  ? prepareProduct({ cards: localCards, skipped: 0, images: new Map() })
  : null

export type ImportedProduct = ReturnType<typeof prepareProduct>

type UnknownRecord = Record<string, unknown>

function asRecord(value: unknown): UnknownRecord | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as UnknownRecord
    : undefined
}

function asString(value: unknown, fallback = '') {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : fallback
}

function normalizedPath(path: string) {
  return path.replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase()
}

export async function importDatasetFolder(selectedFiles: FileList): Promise<Catalog> {
  const files = Array.from(selectedFiles)
  const jsonFile = files.find(file => file.name.toLowerCase() === 'ptcg_chs_infos.json')
  if (!jsonFile) {
    let cards = localCards
    if (!cards?.length) {
      const compact = files.find(file => file.name === productCode + '.json')
      if (!compact) throw new Error('请选择含 CSV10.5C.json 和 img 的个人版目录，或数据集根目录。')
      try {
        const rows = JSON.parse(await compact.text())
        if (!Array.isArray(rows) || !rows.every(r => r && /^\d+$/.test(r.sourceId) &&
          ['name','number','type','rarityCode','sourceId','imagePath'].every(k => typeof r[k] === 'string') &&
          rarities.includes(r.rarity) && /^img\/534\/\d+\.png$/.test(r.imagePath))) throw new Error()
        cards = fromRecords(rows)
        if (new Set(cards.map(c => c.id)).size !== cards.length) throw new Error()
      } catch { throw new Error('个人版卡表格式不正确，原卡表已保留。') }
    }
    const filesByName = new Map<string, File>()
    for (const file of files) {
      const path = normalizedPath(file.webkitRelativePath)
      const match = path.match(/(?:^|\/)534\/(\d+\.png)$/)
      if (match) filesByName.set('img/534/' + match[1], file)
    }
    const images = new Map<string, Blob>()
    for (const card of cards) {
      const file = filesByName.get(card.imagePath)
      if (file) images.set(card.id, file)
    }
    if (!images.size) throw new Error('没有找到匹配的图片，请选择黑雷奔流的 534 文件夹。')
    return { cards, skipped: 0, images }
  }

  let root: UnknownRecord | undefined
  try {
    root = asRecord(JSON.parse(await jsonFile.text()))
  } catch {
    throw new Error('无法解析卡表，请检查 JSON 文件。')
  }
  const product = Array.isArray(root?.collections)
    ? root.collections.map(asRecord).find(item => item?.commodityCode === productCode)
    : undefined
  if (!product || !Array.isArray(product.cards) || !product.cards.length)
    throw new Error('未找到黑雷奔流补充包（CSV10.5C）的有效卡表。')

  // Resolve images relative to the selected JSON, never by basename across sets.
  const base = normalizedPath(jsonFile.webkitRelativePath).slice(0, -jsonFile.name.length)
  const images = new Map<string, File>()
  for (const file of files) {
    const path = normalizedPath(file.webkitRelativePath)
    if (path.startsWith(base + 'img/') && /\.(png|jpe?g|webp|avif)$/i.test(path))
      images.set(path.slice(base.length), file)
  }
  const cards: Card[] = []
  const imageFiles = new Map<string, File>()
  const ids = new Set<string>()
  for (const raw of product.cards) {
    const card = asRecord(raw)
    const details = asRecord(card?.details)
    const rarity = asString(details?.rarityText).trim()
    const name = asString(card?.name).trim() || asString(details?.cardName).trim()
    const sourceId = asString(card?.id).trim()
    if (!sourceId || !name || !rarities.includes(rarity)) continue
    const id = cardKey(sourceId, rarity)
    if (ids.has(id)) continue
    ids.add(id)
    const imagePath = normalizedPath(asString(card?.image))
    const file = images.get(imagePath)
    if (file) imageFiles.set(id, file)
    cards.push({
      id, name, rarity, rarityCode: asString(details?.rarity), imagePath,
      number: asString(details?.collectionNumber, '—'),
      type: asString(details?.cardTypeText, '卡牌'),
      set: [asString(product.seriesText), asString(product.name, '黑雷奔流')].join(' · '),
      description: asString(details?.ruleText, asString(details?.description)).replace(/\|/g, ' '),
    })
  }
  if (!imageFiles.size && localCards?.length)
    throw new Error('卡表已内置。所选目录没有匹配的卡图，已保留原有图片。')
  return { cards, skipped: product.cards.length - cards.length, images: imageFiles }
}
