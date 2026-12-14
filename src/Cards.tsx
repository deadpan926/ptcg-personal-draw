import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { ArrowRight, Check, ChevronsRight, Compass, Heart, RotateCcw, Sparkles, X } from 'lucide-react'
import type { Card } from './data'
import { isFoil, plainCount, productCode, priceFor, type Pack, type Pull } from './pack'
import { IonField, tearDuration, type TearPoint } from './IonField'
import { CardBack } from './CardBack'
import type { Inventory } from './prices'
import { imageBase, pages } from './site'

export function Modal({ label, children, close, stage = false }: {
  label: string, children: ReactNode, close: () => void, stage?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return <dialog ref={ref} aria-label={label} className={stage ? 'theater' : 'popup'}
    onCancel={e => { e.preventDefault(); close() }}
    onClick={e => { if (e.target === ref.current) close() }}>
    <div className="dialog-body">
      <button className="close" onClick={close} aria-label="关闭"><X /></button>
      {children}
    </div>
  </dialog>
}

export function finish(rarity: string) {
  return rarity.endsWith('★★') ? '大师球闪' : rarity.endsWith('★') ? '精灵球闪' : ''
}

export function tint(rarity: string) {
  const colors: Record<string, string> = {
    BWR: '#ffd278', SAR: '#efaeff', SR: '#ffc384', AR: '#99aaff', RR: '#67e2ef',
  }
  return { '--tone': colors[rarity] ?? (rarity.endsWith('★★') ? '#d5a0ff' : rarity.endsWith('★') ? '#81f6df' : '#acc6e5') } as CSSProperties
}

function tilt(event: PointerEvent<HTMLElement>) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const el = event.currentTarget
  const rect = el.getBoundingClientRect()
  const x = (event.clientX - rect.left) / rect.width
  const y = (event.clientY - rect.top) / rect.height
  el.style.setProperty('--rx', (0.5 - y) * 15 + 'deg')
  el.style.setProperty('--ry', (x - 0.5) * 19 + 'deg')
  el.style.setProperty('--px', x * 100 + '%')
  el.style.setProperty('--py', y * 100 + '%')
}

function resetTilt(event: PointerEvent<HTMLElement>) {
  for (const key of ['--rx', '--ry', '--px', '--py']) event.currentTarget.style.removeProperty(key)
}

export function Face({ card, preview = false, lazy = false }: { card: Card, preview?: boolean, lazy?: boolean }) {
  const [failed, setFailed] = useState('')
  const showImage = card.image && card.image !== failed
  if (preview && !showImage) return <CardBack/>
  return <span className={'face' + (isFoil(card) ? ' foil' : '')} style={tint(card.rarity)}
    onPointerMove={tilt} onPointerLeave={resetTilt} onPointerCancel={resetTilt}>
    {showImage ? <img src={card.image} loading={lazy ? 'lazy' : 'eager'} alt={card.name} onError={() => setFailed(card.image!)} />
      : <span className="text-face">
          <small>{card.number}</small><strong>{card.name}</strong>
          <b>{card.rarity}</b><small>{card.id.startsWith('demo-') ? '演示卡' : card.type + ' · 文字卡'}</small>
        </span>}
  </span>
}

export function Wrapper({ pack }: { pack: Pack }) {
  const [failed, setFailed] = useState(false)
  if (!pages && pack.code === productCode && !failed) {
    return <span className="wrapper pack-art" aria-hidden="true">
      <img src={imageBase + "img/534/cover.png"} alt="" draggable={false} onError={() => setFailed(true)}/>
    </span>
  }
  return <span className={'wrapper ' + (pack.code === 'demo' ? '' : 'thunder')} aria-hidden="true">
    <span className="seal"/>
    <span className="wrap-print">
      <small>PACK LAB　✦　{pack.code === 'demo' ? 'DEMO' : pack.code}</small>
      <span className="crest"><Compass strokeWidth={0.75}/></span>
      <strong>{pack.name}</strong>
      <small>补充包　/　{plainCount + 1} 张装</small>
    </span>
    <span className="seal bottom"/>
  </span>
}

function pointAt(el: HTMLElement, clientX: number, clientY: number) {
  const rect = el.getBoundingClientRect()
  const clamp = (n: number) => Math.max(0, Math.min(1, n))
  return { x: clamp((clientX - rect.left) / rect.width), y: .065 + .13 * clamp((clientY - rect.top) / rect.height) }
}

export function InspectPack({ pack, tear, disabled }: {
  pack: Pack, tear: (point: TearPoint) => void, disabled?: boolean
}) {
  const touch = useRef<{x: number, y: number} | null>(null)
  const dragged = useRef(false)
  function follow(e: PointerEvent<HTMLButtonElement>) {
    const el = e.currentTarget
    if (touch.current && Math.hypot(e.clientX - touch.current.x, e.clientY - touch.current.y) > 9) dragged.current = true
    const { x, y } = pointAt(el, e.clientX, e.clientY)
    el.style.setProperty('--aim', x * 100 + '%')
    el.style.setProperty('--seam', y * 100 + '%')
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    el.style.setProperty('--turn', (x - .5) * 38 + 'deg')
    el.style.setProperty('--pitch', (.13 - y) * 200 + 'deg')
    el.style.setProperty('--shine', (y - .065) / .13 * 100 + '%')
  }
  return <button className="inspect-pack" aria-label="点击撕开卡包" disabled={disabled}
    onPointerMove={follow} onPointerDown={e => {
      dragged.current = false
      touch.current = {x: e.clientX, y: e.clientY}
      follow(e)
    }}
    onPointerUp={() => { touch.current = null }}
    onPointerCancel={() => { touch.current = null }}
    onPointerLeave={e => e.currentTarget.removeAttribute('style')}
    onClick={e => {
      if (!e.detail || !dragged.current) tear(e.detail ? pointAt(e.currentTarget, e.clientX, e.clientY) : {x:.5, y:.1})
    }}>
    <span className="pack-plane"><Wrapper pack={pack}/><i className="aim-line"/></span>
  </button>
}

export function CardTile({ card, count, fresh, inspect, wish, lazy }: {
  card: Card, count: number, fresh?: boolean, inspect: (card: Card) => void, wish?: boolean, lazy?: boolean
}) {
  return <button className={'tile' + (!count ? ' missing' : '')} style={tint(card.rarity)} onClick={() => inspect(card)}>
    <Face card={card} lazy={lazy}/>
    {wish && <span className="wish-pin" aria-label="心愿卡"><Heart size={16} fill="currentColor"/></span>}
    <span className="tile-label"><b>{card.name}</b><em>{card.rarity}</em></span>
    <small>{card.number}　{count ? '×' + count : '未获得'}</small>
    {finish(card.rarity) && <span className="finish">{finish(card.rarity)}</span>}
    {fresh && <span className="new">{wish ? '心愿达成' : '首次获得'}</span>}
  </button>
}

function Unseal({ pack, reveal, point }: { pack: Pack, reveal: () => void, point: TearPoint }) {
  const edge = Array.from({ length: 29 }, (_, i) =>
    (i / 28 * 100) + '% ' + (point.y * 100 + Math.sin(i * 2.43) * .58) + '%').join(',')
  return <button className="unseal" aria-label="跳过撕封，查看第一张" onClick={reveal}
    style={{ '--edge': edge, '--origin': point.x * 100 + '%', '--seam': point.y * 100 + '%' } as CSSProperties}>
    <span className="emerging"><CardBack/></span>
    <span className="pouch"><Wrapper pack={pack}/></span>
    <span className="attached left-seal"><span className="strip"><Wrapper pack={pack}/></span></span>
    <span className="attached right-seal"><span className="strip"><Wrapper pack={pack}/></span></span>
    <span className="loose left-seal"><span className="strip"><Wrapper pack={pack}/></span></span>
    <span className="loose right-seal"><span className="strip"><Wrapper pack={pack}/></span></span>
    <IonField mode="tear" point={point}/>
  </button>
}

export type Result = { card: Card, fresh: Pull['fresh'], wished?: boolean }

function firstFrame() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : -1
}

export function Opening({ pack, cards, collection, close, inspect, again, point, opens, handValue }: {
  handValue?: Inventory
  pack: Pack, cards: Result[], collection: Record<string, number>, close: () => void,
  inspect: (card: Card) => void, again?: () => void, point: TearPoint, opens: number
}) {
  const [position, setPosition] = useState(firstFrame)
  const next = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (position !== -1) {
      next.current?.focus({ preventScroll: true })
      return
    }
    const timer = window.setTimeout(() => setPosition(0), tearDuration)
    return () => window.clearTimeout(timer)
  }, [position])
  const current = cards[position]
  const summary = position >= cards.length
  const final = position === cards.length - 1
  const advance = () => setPosition(position + 1)
  return <Modal label="开包结果" stage close={close}>
    <div className="show" style={tint(current?.card.rarity ?? '')}>
      <div className="kicker">{pack.name}　 /　{summary ? '本包收获' : position < 0 ? '正在拆封' : (position + 1) + '　/　' + cards.length}</div>
      {position < 0 && <Unseal pack={pack} reveal={advance} point={point}/>}
      {current && <>
        <div className={'spot' + (final ? ' flash' : '')} key={position}>
          <IonField mode={final ? 'foil' : 'card'}/>
          {final && <span className="shockwave" aria-hidden="true"/>}
          <button className="flip" onClick={advance} aria-label={final ? '查看本包收获' : '揭开下一张'}>
            <CardBack/><span className="front"><Face card={current.card}/></span>
          </button>
        </div>
        <div className="announcement" aria-live="polite" key={'label-' + position}>
          <h2>{current.card.name} <em>{current.card.rarity}</em></h2>
          <p>{final && (finish(current.card.rarity) || '闪卡') + '　·　'}{current.wished ? '心愿达成' : current.fresh ? '首次获得' : '重复获得'}　·　{current.card.number}</p>
          {final && current.fresh && pack.code === productCode && <small>第 {opens} 包首获　·　累计 {priceFor(opens)}</small>}
        </div>
        <button ref={next} className="primary" onClick={advance}>
          {final ? '查看本包收获' : '下一张'}<ArrowRight size={18}/>
        </button>
      </>}
      {!summary && <button className="link skip" onClick={() => setPosition(cards.length)}>全部揭晓 <ChevronsRight size={16}/></button>}
      {summary && <>
        <h2 className="summary-title">新增 {cards.filter(item => item.fresh).length} 种收藏</h2>
        {cards.some(c => c.wished) && <p className="wish-hit">心愿达成 · {cards.filter(c => c.wished).map(c => c.card.name).join('、')}</p>}
        <div className="results">{cards.map(({ card, fresh, wished }, index) =>
          <CardTile key={index} card={card} count={collection[card.id]} fresh={fresh} wish={wished} inspect={inspect}/>)}</div>
        <p className="saved"><Check size={16}/> 已存入我的收藏{pack.code === productCode && '　·　累计 ' + priceFor(opens)}</p>
        {handValue && <p className="hand-value">本包估值 {handValue.display}{!!handValue.unpriced && '　·　' + handValue.unpriced + ' 张未计价'}</p>}
        <div className="actions">
          <button className="ghost" onClick={() => setPosition(firstFrame())}><RotateCcw size={16}/>重播</button>
          <button className="primary" ref={next} onClick={again ?? close}><Sparkles size={17}/>{again ? '再开一包' : '完成'}</button>
          {again && <button className="link" onClick={close}>完成</button>}
        </div>
      </>}
    </div>
  </Modal>
}
