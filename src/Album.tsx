import { useState } from 'react'
import { BookOpen, Heart, Search } from 'lucide-react'
import { albumCards, progress, scopes, type Scope } from './albumModel'
import { CardTile, finish } from './Cards'
import { demo, rarities, type Pack, type Save } from './pack'
import type { Card } from './data'

type Props = { pack: Pack, save: Save }

export function Progress({ pack, save }: Props) {
  const p = progress(pack, save)
  const completed = save.wishes.filter(id => save.collection[id]).length
  return <div className="album-progress">
    {[[p.collected, p.numbers], [p.owned, p.versions], [completed, save.wishes.length]].map(([have, total], i) =>
      <div key={i}>
        <span>{i === 2 && <Heart size={15}/>} {['收集编号','收集版本','心愿达成'][i]} <b>{have} <small>/ {total}</small></b></span>
        <div className="meter"><i style={{width: (total ? 100 * have / total : 0) + '%'}}/></div>
      </div>)}
  </div>
}

export function Album({ pack, save, inspect, open }: Props & {inspect: (card: Card) => void, open: () => void}) {
  const [scope, setScope] = useState<Scope>('已拥有')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const cards = albumCards(pack, save, scope)
  const visible = cards.filter(card => (!filter || card.rarity === filter || finish(card.rarity) === filter) &&
    [card.name, card.number, card.set, pack.code, finish(card.rarity)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const empty = scope === '心愿单' ? '在图鉴里点开想要的版本，就能加入心愿单。'
    : scope === '只看缺卡' ? '这个系列的所有版本都集齐了！' : '还没有入手卡牌，先开一包吧。'
  const goOpen = scope === '已拥有' || scope === '最近入手'
  return <div className="album">
    <div className="toolbar">
      <div className="scope">
        {scopes.map(s => <button key={s} aria-pressed={s === scope} onClick={() => setScope(s)}>{s}</button>)}
      </div>
      <label><Search size={18}/><input type="search" aria-label="搜索收藏" value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索卡名、编号或系列"/></label>
      <select aria-label="稀有度" value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="">所有稀有度</option>
        {pack !== demo && <optgroup label="按纹样">
          <option value="大师球闪">大师球闪</option><option value="精灵球闪">精灵球闪</option>
        </optgroup>}
        <optgroup label="按稀有度">
          {rarities.filter(r => pack.cards.some(c => c.rarity === r)).map(r => <option key={r} value={r}>{r} {finish(r)}</option>)}
        </optgroup>
      </select>
    </div>
    <p className="album-hint" aria-live="polite">{visible.length} 个版本　·　点开卡牌可查看大图和设置心愿</p>
    <div className="grid">{visible.map(card =>
      <CardTile key={card.id} card={card} count={save.collection[card.id] ?? 0} wish={save.wishes.includes(card.id)} inspect={inspect} lazy/>)}</div>
    {!visible.length && <div className="empty"><BookOpen size={32}/>
      {cards.length ? '没有符合筛选条件的卡牌' : empty}
      {cards.length ? <button className="ghost" onClick={() => {setQuery(''); setFilter('')}}>清空筛选</button>
        : <button className="ghost" onClick={() => {
          if (goOpen) return open()
          setScope('全图鉴'); setFilter(''); setQuery('')
        }}>{goOpen ? '去开包' : '查看全图鉴'}</button>}
    </div>}
  </div>
}
