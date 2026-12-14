import { useEffect, useState, type CSSProperties } from 'react'
import { ChevronRight, ChevronsRight, Layers, RotateCcw, Wallet } from 'lucide-react'
import type { Card } from './data'
import { CardTile, Face, Modal, finish, tint } from './Cards'
import { batchLimit, batchSize, demo, isFoil, plainCount, priceFor, rarities, type Batch, type Pack, type Save } from './pack'
import { inventory, money, parsePrice, quoteDate, unitPrice, yuanPerUsd, type Inventory, type Prices } from './prices'

type Edit = (key: string, cents: number | null) => boolean
type Inspect = (card: Card) => void

export function ValueLink({ value, open }: {value: Inventory, open: () => void}) {
  return <button className="value-link" onClick={open} aria-haspopup="dialog">
    <Wallet size={18}/><span>{value.unpriced ? '已估价小计' : '卡牌估值'} <b>{value.display}</b></span>
    <small>{value.unpriced ? value.unpriced + ' 张待估' : '查看明细'}</small><ChevronRight size={15}/>
  </button>
}

function PriceEditor({ label, amount, save }: {
  label: string, amount?: number, save: (value: number | null) => boolean
}) {
  const [text, setText] = useState(amount != null ? (amount / 100).toFixed(2) : '')
  const [notice, setNotice] = useState('')
  return <form className="price-edit" onSubmit={e => {
    e.preventDefault()
    const cents = parsePrice(text)
    if (cents == null) { setNotice('请填写非负金额，最多两位小数'); return }
    setNotice(save(cents) ? '已保存' : '未能保存')
  }}>
    <div>
      <label>¥<input type="text" inputMode="decimal" placeholder="输入单价" aria-label={label}
        value={text} onChange={e => {setText(e.target.value); setNotice('')}}/></label>
      <button className="ghost" type="submit">保存</button>
      {amount != null && <button className="link" type="button" onClick={() => {
        if (save(null)) { setText(''); setNotice('已清除') }
        else setNotice('未能保存')
      }}>清除</button>}
    </div>
    {notice && <small role="status">{notice}</small>}
  </form>
}

export function CardQuote({ card, save, edit }: {card: Card, save: Save, edit: Edit}) {
  const price = unitPrice(card, save.prices)
  return <div className="quote">
    <strong>{price ? money(price.cents) + ' / 张' : '暂无单价'}</strong>
    {price && !!save.collection[card.id] && <span>持有估值 {money(price.cents * save.collection[card.id])}</span>}
    <small>{price ? price.source + (['PikaQian', 'PriceCharting'].includes(price.source) ? ' · 海外未评级参考价 · ' + quoteDate : '') : '填写这张卡的单价后计入估值'}</small>
    <PriceEditor label="自定单价" amount={save.prices[card.id]} save={n => edit(card.id, n)}/>
  </div>
}

export function InventoryDialog({ value, prices, inspect, edit, close }: {
  value: Inventory, prices: Prices, inspect: Inspect, edit: Edit, close: () => void
}) {
  const [mode, setMode] = useState(0)
  const tiers = rarities.filter(r => prices[r] != null || value.rows.some(row => row.card.rarity === r && !row.price))
  return <Modal label="卡牌估值" close={close}>
    <section className="portfolio">
      <div className="kicker">我的收藏　/　卡牌估值</div>
      <h2>{value.unpriced ? '已估价小计' : '卡牌总估值'} <strong>{value.display}</strong></h2>
      <p>共 {value.count} 张 · 已估 {value.count - value.unpriced} 张 · 未计价 {value.unpriced} 张</p>
      <div className="scope">{['全部明细', '待估价', '按档补价'].map((text, idx) =>
        <button key={text} aria-pressed={mode === idx} onClick={() => setMode(idx)}>{text}</button>)}</div>
      {mode === 2 && <p>仅补齐该档缺价的卡。单卡自定价优先，清除后恢复原来的计价方式。</p>}
      <div className="price-scroll" key={mode}>
        {mode === 2 ? <>
          {tiers.map(r => <div key={r} className="tier-row" style={tint(r)}>
            <span><em>{r}</em> {finish(r)}</span>
            <PriceEditor label={r + ' 补价'} amount={prices[r]} save={n => edit(r, n)}/>
          </div>)}
          {!tiers.length && <p>当前没有需要补价的档位。</p>}
        </> : <>
          {!value.count && <p>开包后，持有的每张卡都会显示在这里。</p>}
          {!!value.count && mode === 1 && !value.unpriced && <p>所有卡牌都有单价了。</p>}
          {value.rows.filter(row => !mode || !row.price).map(({card, price, qty, subtotal}) =>
            <button className="value-row" key={card.id} style={tint(card.rarity)} onClick={() => inspect(card)}>
              <Face card={card}/>
              <span><b>{card.name}</b><small>{card.number} · {card.rarity} {finish(card.rarity)}</small>
                <small>{price ? price.source : '点击补价'}</small></span>
              <span>{subtotal != null ? money(subtotal) : '待估价'}<small>{price && money(price.cents) + ' × '}{qty} 张</small></span>
            </button>)}
        </>}
      </div>
      <p className="sources">{quoteDate} 海外未评级参考价，非国内实时成交价。
        <a href="https://pikaqian.com/sets/csv10.5c" target="_blank" rel="noreferrer">PikaQian</a> · <a href="https://www.pricecharting.com/console/pokemon-chinese-csv105c" target="_blank" rel="noreferrer">PriceCharting</a> · 1 美元 ≈ {yuanPerUsd} 元。缺价不计入小计。</p>
    </section>
  </Modal>
}

export function ConfirmBatch({ pack, available, cancel, confirm }: {
  pack: Pack, available: number, cancel: () => void, confirm: () => void
}) {
  const count = batchSize(available)
  return <Modal label="批量开启" close={cancel}>
    <section className="confirm-batch">
      <div className="kicker"><Layers size={16}/>{pack.name}</div>
      <h2>开启{available === count ? '全部' : ''} {count} 包？</h2>
      <p>共 {count * (plainCount + 1)} 张卡，含 {count} 张闪卡。每次最多 {batchLimit} 包，开完剩余 {available - count} 包。</p>
      {pack !== demo && <p>本次模拟花费 <b>{priceFor(count)}</b></p>}
      <div className="actions"><button className="ghost" onClick={cancel}>取消</button>
        <button className="primary" onClick={confirm}>确认开启 {count} 包</button></div>
    </section>
  </Modal>
}

// The animation only reads the committed hands. Skipping and replaying never draw cards.
export function BatchReveal({ pack, batch, finish: done }: { pack: Pack, batch: Batch, finish: () => void }) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [index, setIndex] = useState(0)
  const hand = batch.hands[index]
  const delay = batch.packs > 5 ? 150 : 205
  useEffect(() => {
    if (reduced || !hand) { done(); return }
    const timer = window.setTimeout(() => setIndex(i => i + 1), delay * (hand.length - 1) + 720)
    return () => window.clearTimeout(timer)
  }, [hand, delay, done, reduced])
  if (reduced || !hand) return null
  return <Modal label="批量开包动画" stage close={done}>
    <button type="button" className="show deal-stage" onClick={done} aria-label="跳过动画，查看汇总">
      <span className="kicker">{pack.name}　/　批量开启</span>
      <span className="deal-number" aria-live="polite">第 {index + 1} / {batch.packs} 包</span>
      <span className="deal-track"><i style={{width: (index + 1) / batch.packs * 100 + '%'}}/></span>
      <span className="deal-fan" key={index}>
        {hand.map((pull, i) => {
          const card = pack.index.get(pull.id)
          if (!card) return null
          const offset = i - (hand.length - 1) / 2
          return <span className={'dealt' + (isFoil(card) ? ' hit' : '')} key={i} style={{
            ...tint(card.rarity), '--slot': offset, '--drop': offset ** 2, '--wait': delay * i + 'ms'
          } as CSSProperties}>
            <Face card={card}/>
            <em>{pull.wished ? '♥ 心愿达成' : card.rarity + ' ' + finish(card.rarity)}</em>
          </span>
        })}
      </span>
      <span className="deal-skip">点击任意位置跳过动画 <ChevronsRight size={17}/></span>
    </button>
  </Modal>
}

export function BatchResults({ pack, save, inspect, close, viewCollection, replay, more }: {
  pack: Pack, save: Save, inspect: Inspect, close: () => void, viewCollection: () => void,
  replay: () => void, more: () => void
}) {
  const [mode, setMode] = useState(0)
  const batch = save.batch!
  const value = inventory(pack.cards, batch.counts, save.prices)
  const fresh = (card: Card) => save.firstAt[card.id] > save.opens - batch.packs
  const added = value.rows.filter(row => fresh(row.card)).length
  const hits = new Set(batch.hands?.flat().filter(pull => pull.wished).map(pull => pull.id))
  const rows = value.rows.filter(({card}) => mode === 0 || (mode === 1 ? isFoil(card) : fresh(card)))
    .sort((a,b) => Number(hits.has(b.card.id)) - Number(hits.has(a.card.id)) ||
      rarities.indexOf(a.card.rarity) - rarities.indexOf(b.card.rarity))
  return <Modal label="批量开包结果" close={close}>
    <section className="batch-results">
      <div className="kicker">{pack.name}　/　已存入收藏</div>
      <h2>已开启 {batch.packs} 包 · 新增 {added} 种</h2>
      <p>共 {value.count} 张 · 闪卡 {batch.packs} 张 · 重复 {value.count - added} 张</p>
      {hits.size > 0 && <p className="wish-hit">♥ 达成 {hits.size} 个心愿</p>}
      {pack !== demo && <div className="batch-cost">
        <span>模拟花费 <b>{priceFor(batch.packs)}</b></span>
        <span>本批估值 <b>{value.display}</b></span>
        {!!value.unpriced && <small>{value.unpriced} 张未计价</small>}
      </div>}
      <div className="scope">{['全部', '闪卡', '首次获得'].map((name,i) =>
        <button key={name} aria-pressed={mode === i} onClick={() => setMode(i)}>{name}</button>)}</div>
      <div className="batch-grid" key={mode}>
        {rows.map(({card,qty,subtotal}) => <div key={card.id}>
          <CardTile card={card} count={qty} fresh={fresh(card)} wish={hits.has(card.id)} inspect={inspect}/>
          {pack !== demo && <small>{subtotal == null ? '待估价' : '小计 ' + money(subtotal)}</small>}
        </div>)}
        {!rows.length && <p>本批没有新卡。</p>}
      </div>
      <div className="actions">
        {batch.hands?.length > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
          <button className="link" onClick={replay}><RotateCcw size={15}/>重播</button>}
        <button className="ghost" onClick={viewCollection}>我的收藏</button>
        {save.packs > 0 && <button className="ghost" onClick={more}>再开 {batchSize(save.packs)} 包</button>}
        <button className="primary" onClick={close}>完成</button></div>
    </section>
  </Modal>
}
