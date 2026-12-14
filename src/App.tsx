import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { BookOpen, ChartColumnIncreasing, ChevronRight, Compass, FolderOpen, Gift, Heart, History, Layers, PackageOpen, Plus, RotateCcw, Save as SaveIcon, Sparkles, X } from 'lucide-react'
import type { Card } from './data'
import { importDatasetFolder, localProduct, prepareProduct, type ImportedProduct } from './datasetAdapter'
import { clearCatalog, rememberCatalog, restoreCatalog } from './catalogStore'
import { batchSize, demo, draw, drawBatch, initialSave, isFoil, odds, plainCount, priceFor, rarities, readSave, saveKey, type Pack, type Save } from './pack'
import { BatchResults, BatchReveal, CardQuote, ConfirmBatch, InventoryDialog, ValueLink } from './Inventory'
import { handInventory, inventory } from './prices'
import { Album, Progress } from './Album'
import { BackupDialog } from './BackupDialog'
import { Face, InspectPack, Modal, Opening, Wrapper, finish, tint, type Result } from './Cards'
import type { TearPoint } from './IonField'
import { CardBack } from './CardBack'
import { Storm } from './Storm'

const tabs = [
  { label: '开包首页', icon: PackageOpen },
  { label: '我的收藏', icon: BookOpen },
  { label: '获取卡包', icon: Gift },
]

function load(pack: Pack) {
  try { return { save: readSave(pack), error: '' } }
  catch { return { save: initialSave, error: '暂时无法读取存档，请检查浏览器的存储设置。' } }
}

export default function App() {
  const [tab, setTab] = useState(0)
  const [dataset, setDataset] = useState<ImportedProduct | null>(localProduct)
  const [pack, setPack] = useState(localProduct?.pack ?? demo)
  const [{ save, error }, setState] = useState(() => load(localProduct?.pack ?? demo))
  const [busy, setBusy] = useState(true)
  const [cacheWarning, setCacheWarning] = useState('')
  const [importError, setImportError] = useState('')
  const [toast, setToast] = useState('')
  const [selected, setSelected] = useState<Card | null>(null)
  const [opening, setOpening] = useState<Result[] | null>(null)
  const [showOdds, setShowOdds] = useState(false)
  const [stats, setStats] = useState(false)
  const [showValue, setShowValue] = useState(false)
  const [batch, setBatch] = useState<'confirm' | 'reveal' | 'results' | null>(null)
  const finishBatch = useCallback(() => setBatch('results'), [])
  const [examining, setExamining] = useState(false)
  const [tearPoint, setTearPoint] = useState<TearPoint>({x: .5, y: .1})
  const [backups, setBackups] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const claiming = useRef(false)
  const isDemo = pack === demo
  const owned = pack.cards.filter(card => save.collection[card.id] > 0)
  const value = inventory(owned, save.collection, save.prices)
  const total = value.count
  const results = save.last.flatMap(({ id, fresh, wished }) => {
    const card = pack.index.get(id)
    return card ? [{ card, fresh, wished }] : []
  })
  const chances = odds(pack, save)
  const preview = pack.cards.filter(card => card.image && (!dataset?.imageCount || card.image.startsWith('blob:')))
  const cover = (label: string, index: number) => preview.find(card => card.rarity === label) ?? preview[index]

  useEffect(() => {
    input.current?.setAttribute('webkitdirectory', '')
    let active = true
    restoreCatalog().then(cached => {
      if (!active || !cached) return
      const product = prepareProduct(cached)
      setDataset(product)
      setPack(product.pack)
      setState(load(product.pack))
    }).catch(() => {
      if (active) setCacheWarning('浏览器未能读取已保存的卡图，可继续使用本机卡表。')
    }).finally(() => {
      if (active) setBusy(false)
    })
    return () => { active = false }
  }, [])
  useEffect(() => () => dataset?.release(), [dataset])
  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(''), 3200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  function navigate(index: number) {
    setTab(index)
    window.scrollTo(0, 0)
  }

  function choose(target: Pack) {
    setPack(target)
    setState(load(target))
    setImportError('')
    navigate(0)
  }

  async function handleFolder(event: ChangeEvent<HTMLInputElement>) {
    const el = event.currentTarget
    if (!el.files?.length || busy) return
    setBusy(true)
    setImportError('')
    try {
      const catalog = await importDatasetFolder(el.files)
      const product = prepareProduct(catalog)
      try {
        await rememberCatalog(catalog)
        setCacheWarning('')
      } catch {
        setCacheWarning('浏览器无法保存这批图片，本次仍可使用。重新打开时将恢复此前的卡图设置。')
      }
      setDataset(product)
      choose(product.pack)
      setToast('黑雷奔流已载入 · 匹配 ' + product.imageCount + ' 张卡图')
    } catch (reason) {
      setImportError(reason instanceof Error ? reason.message : '读取失败，请重新选择文件夹。')
    } finally {
      setBusy(false)
      el.value = ''
    }
  }

  async function forgetImages() {
    if (!window.confirm('移除浏览器保存的卡图并恢复默认卡表？原始文件和开包存档都会保留。')) return
    setBusy(true)
    try {
      await clearCatalog()
      setDataset(localProduct)
      setCacheWarning('')
      choose(localProduct?.pack ?? demo)
      setToast('已清除浏览器保存的卡图')
    } catch {
      setImportError('卡图清除失败，请检查浏览器存储设置。')
    } finally {
      setBusy(false)
    }
  }

  function commit(next: Save) {
    try {
      localStorage.setItem(saveKey(pack), JSON.stringify(next))
      setState({ save: next, error: '' })
      return true
    } catch {
      setState({ save, error: '浏览器无法保存这次操作，余额和收藏未变。请检查可用空间后刷新。' })
      setOpening(null)
      return false
    }
  }

  function pickUp() {
    setOpening(null)
    setExamining(true)
  }

  function openPack(point: TearPoint) {
    if (!save.packs || busy || error) return
    setExamining(false)
    setTearPoint(point)
    const next = draw(pack, save)
    if (commit(next)) setOpening(next.last.map(({ id, fresh, wished }) => ({ card: pack.index.get(id)!, fresh, wished })))
  }

  function openBatch() {
    if (batch !== 'confirm' || busy || error || !save.packs) return
    const next = drawBatch(pack, save)
    setBatch(commit(next) ? 'reveal' : null)
  }

  function toggleWish(card: Card) {
    const wishes = save.wishes.includes(card.id) ? save.wishes.filter(id => id !== card.id) : [...save.wishes, card.id]
    commit({ ...save, wishes })
  }

  function editPrice(key: string, cents: number | null) {
    const prices = { ...save.prices }
    if (cents == null) delete prices[key]
    else prices[key] = cents
    return commit({ ...save, prices })
  }

  function claim() {
    if (claiming.current || error) return
    claiming.current = true
    if (commit({ ...save, packs: save.packs + 3 })) setToast(pack.name + ' × 3 已领取')
    window.setTimeout(() => { claiming.current = false }, 750)
  }

  function reset() {
    if (window.confirm('确定清空「' + pack.name + '」的收藏、心愿、余额和开包记录并恢复初始状态吗？')) {
      if (commit({ ...initialSave, prices: save.prices })) setToast(pack.name + ' 存档已重置，保留自定价格')
    }
  }

  const folderButton = <button className="ghost"
    disabled={busy} onClick={() => input.current?.click()}>
    <FolderOpen size={18}/>{busy ? '正在读取…' : dataset?.imageCount ? '更换本机卡图' : '添加本机卡图'}
  </button>
  const openButton = <button disabled={busy || !!error} className="primary"
    onClick={save.packs ? pickUp : () => navigate(2)}>
    <PackageOpen size={19}/>{!save.packs ? '获取卡包' : isDemo ? '开一包演示卡' : '开启一包'}
  </button>

  return <div className="shell">
    <input type="file" multiple hidden ref={input} onChange={handleFolder}/>
    <header><div className="head-inner">
      <button className="brand" onClick={() => navigate(0)}><Compass size={32}/>卡牌研究所</button>
      <nav>{tabs.map(({ label, icon: Icon }, index) =>
        <button key={label} onClick={() => navigate(index)} aria-current={index === tab ? 'page' : undefined}>
          <Icon size={18}/>{label}
        </button>)}</nav>
      <button className="wallet" onClick={() => navigate(2)}><Layers size={17}/>{save.packs} 包<Plus size={17}/></button>
    </div></header>
    <main>
      {(error || importError) && <div className="error" role="alert">{error || importError}
        {!error && <button onClick={() => setImportError('')} aria-label="关闭提示"><X size={18}/></button>}
      </div>}
      {cacheWarning && <div className="notice" role="status">{cacheWarning}</div>}
      {tab === 0 && <>
        <section className="hero">
          <div className="copy">
            <span className="kicker"><Sparkles size={15}/>{isDemo ? '演示卡包' : '朱 & 紫　/　' + pack.code}</span>
            <h1>{pack.name}</h1>
            <div className="pack-info">
              <p>{plainCount + 1} 张装 · {plainCount} 张平卡 · 1 张闪卡</p>
              <button className="link" aria-haspopup="dialog" onClick={() => setShowOdds(true)}>
                <ChartColumnIncreasing size={16}/>闪卡概率
              </button>
            </div>
            <div className="actions">
              {isDemo && !dataset && folderButton}
              {isDemo && dataset && <button className="ghost" disabled={busy} onClick={() => choose(dataset.pack)}>切回黑雷奔流</button>}
              {openButton}
              {save.packs > 0 && <button className="ghost" aria-haspopup="dialog" disabled={busy || !!error}
                onClick={() => setBatch('confirm')}><Layers size={18}/>{save.packs > batchSize(save.packs)
                  ? '开启 ' + batchSize(save.packs) + ' 包' : '全部开启 ×' + save.packs}</button>}
            </div>
            {isDemo && !dataset && <p className="hint">选择个人版目录或数据集根目录<br/>即可在这台设备上开启「黑雷奔流」。</p>}
            <button className="stats" aria-label="开包统计" aria-haspopup="dialog" onClick={() => setStats(true)}>
              <span><strong>{save.opens}</strong>累计开包</span>
              <span><strong>{isDemo ? total : priceFor(save.opens)}</strong>{isDemo ? '获得卡牌' : '模拟花费'}</span>
              <span><strong>{owned.length}<small> / {pack.cards.length}</small></strong>图鉴进度</span>
              <span className="stat-link">统计<ChevronRight size={15}/></span>
            </button>
          </div>
          <div className="display">
            <Storm/>
            <div className="orbit"/><div className="orbit second"/>
            <span className="satellite left">{cover('AR', 0) ? <Face card={cover('AR', 0)} preview/> : <CardBack/>}</span>
            <span className="satellite right">{cover('SAR', 1) ? <Face card={cover('SAR', 1)} preview/> : <CardBack/>}</span>
            <div className="hover-pack"><InspectPack pack={pack} disabled={busy || !!error}
              tear={point => save.packs ? openPack(point) : navigate(2)}/></div>
          </div>
        </section>
        {dataset && dataset !== localProduct && !isDemo && (dataset.skipped > 0 || dataset.imageCount < pack.cards.length) &&
          <div className="notice">已匹配 {dataset.imageCount} / {pack.cards.length} 张卡图，缺图时显示文字。跳过 {dataset.skipped} 条重复或无法识别的记录。{folderButton}</div>}
      </>}
      {tab === 1 && <section className="page">
        <span className="kicker">{pack.name}　/　{isDemo ? '演示卡' : pack.code}</span>
        <h1>我的收藏</h1>
        <div className="row collection-head">
          <p>共持有 {total} 张</p>
          <button className="link replay" disabled={busy} onClick={() => setBackups(true)}><SaveIcon size={16}/>存档管理</button>
          {save.batch && <button className="link replay" onClick={() => setBatch('results')}><Layers size={16}/>本批收获</button>}
          {results.length === plainCount + 1 && <button className="link replay" disabled={busy} onClick={() => setOpening(results)}><History size={16}/>{save.batch ? '重播最后一包' : '重播上次开包'}</button>}
        </div>
        <Progress pack={pack} save={save}/>
        {!isDemo && <ValueLink value={value} open={() => setShowValue(true)}/>}
        <Album key={pack.code} pack={pack} save={save} inspect={setSelected} open={() => navigate(0)}/>
      </section>}
      {tab === 2 && <section className="page">
        <span className="kicker">本机卡包</span><h1>获取卡包</h1>
        <div className="panels">
          <section className="panel shop">
            <Wrapper pack={pack}/>
            <div><h2>{pack.name}{isDemo && ' · 演示'}</h2>
              <p>持有 {save.packs} 包　/　已开 {save.opens} 包</p>
              {!isDemo && <p>5 张装　·　建议零售价 {priceFor(1)} / 包</p>}
              <button className="primary" onClick={claim} disabled={!!error || busy}><Gift size={17}/>免费领取 3 包</button>
              <button className="link" onClick={() => navigate(0)}>去开包 <ChevronRight size={16}/></button>
            </div>
          </section>
          <section className="panel"><h2>黑雷奔流 · 本地卡图</h2>
            <p>{localProduct
              ? '卡表已内置。把自己的卡图放到项目的 img/534 文件夹即可自动显示。也可以在下方选择一次 534 文件夹或数据集根目录，浏览器会在本机保存卡图。'
              : '选择含 CSV10.5C.json 和 img 的个人版目录，或含 ptcg_chs_infos.json 和 img 的数据集根目录。卡表和图片仅保存在当前浏览器。'}</p>
            {dataset && <p>卡表 {dataset.pack.cards.length} 条{dataset !== localProduct && <> · 已选卡图 {dataset.imageCount} 张 · 跳过 {dataset.skipped} 条</>}<br/>
              {Array.from(dataset.counts, ([key, count]) => key + ' × ' + count).join('　')}</p>}
            <div className="actions">{folderButton}
              {dataset && dataset !== localProduct && <button className="link" disabled={busy} onClick={forgetImages}>清除已选卡图</button>}
              {dataset && <button className="link" disabled={busy} onClick={() => choose(isDemo ? dataset.pack : demo)}>
                {isDemo ? '使用黑雷奔流' : '切换到演示包'} <ChevronRight size={15}/>
              </button>}
            </div>
          </section>
        </div>
        <div className="row maintenance"><span>累计重复卡碎片　{save.dust}</span><button className="link" disabled={busy} onClick={() => setBackups(true)}><SaveIcon size={15}/>存档管理</button><button className="link" onClick={reset} disabled={busy}><RotateCcw size={15}/> 重置本系列存档</button></div>
      </section>}
    </main>
    <footer>卡牌研究所　·　{isDemo ? '文字演示卡' : '本地卡表 · PTCG-CHS-Datasets'}　·　模拟抽取</footer>
    {toast && <div role="status" className="toast">{toast}</div>}
    {backups && <BackupDialog pack={pack} save={save} error={error} close={() => setBackups(false)}
      restore={next => { if (commit(next)) {setBackups(false); setToast('已恢复「' + pack.name + '」存档')} }}/> }
    {showOdds && <Modal label="闪卡概率阶梯" close={() => setShowOdds(false)}>
      <section className="odds-dialog">
        <div className="kicker">{pack.name}　/　模拟概率</div>
        <h2>闪卡概率阶梯</h2>
        <p>每包有 1 张闪卡。未抽中的档位会提高权重，直到上限。抽中后，该档回到初始权重。下一包的概率由各档权重占比决定。</p>
        {!isDemo && <div className="patterns">
          <span style={tint('C★')}>★　精灵球闪</span>
          <span style={tint('C★★')}>★★　大师球闪</span>
        </div>}
        <div className="odds">
          <div className="odd captions"><span>稀有度</span><span>连续未中</span><span>权重 / 上限</span><span>下一包</span></div>
          {chances.map(group =>
            <div className="odd" style={tint(group.rarity)} key={group.rarity}>
              <em>{group.rarity}</em>
              <span>{group.missed} 包</span>
              <div className="weight">
                <div className="meter"><i style={{width: group.weight / group.cap * 100 + '%'}}/></div>
                <small>{+group.weight.toFixed(2)} / {group.cap}</small>
              </div>
              <b>{(group.chance * 100).toFixed(2)}%</b>
            </div>)}
        </div>
      </section>
    </Modal>}
    {examining && <Modal label="查看卡包" stage close={() => setExamining(false)}>
      <div className="show examine">
        <span className="kicker">{pack.name}　/　{plainCount + 1} 张装</span>
        <InspectPack pack={pack} tear={openPack}/>
        <h2>点击卡包撕开</h2>
        <p>移动或滑动摇看卡包，撕口会跟随指针</p>
        <small>撕开消耗 1 包{!isDemo && '　·　模拟花费 ' + priceFor(1)}</small>
      </div>
    </Modal>}
    {stats && <Modal label="开包统计" close={() => setStats(false)}>
      <section className="ledger">
        <div className="kicker">{pack.name}　/　开包统计</div>
        <h2>已开 {save.opens} 包　{!isDemo && '累计 ' + priceFor(save.opens)}</h2>
        {!isDemo && <p>按 5 张装建议零售价 {priceFor(1)} / 包折算，仅模拟花费。</p>}
        <p>共获得 {total} 张卡　·　图鉴 {owned.length} / {pack.cards.length}</p>
        {!isDemo && <ValueLink value={value} open={() => setShowValue(true)}/>}
        <h3>闪卡首次获得</h3>
        <div className="milestones">
          {!owned.some(isFoil) && <p>开包后，这里会记录每张闪卡首次出现的包数{!isDemo && '和当时的累计花费'}。</p>}
          {owned.filter(isFoil).sort((a,b) => rarities.indexOf(a.rarity) - rarities.indexOf(b.rarity)).map(card =>
            <button key={card.id} style={tint(card.rarity)} onClick={() => setSelected(card)}>
              <Face card={card}/><span>{card.name}<small>{card.rarity}　{finish(card.rarity)}　{card.number}</small></span>
              <span>{!isDemo && priceFor(save.firstAt[card.id])}<small>第 {save.firstAt[card.id]} 包</small></span>
            </button>)}
        </div>
      </section>
    </Modal>}
    {batch === 'confirm' && <ConfirmBatch pack={pack} available={save.packs} cancel={() => setBatch(null)} confirm={openBatch}/>}
    {batch === 'reveal' && save.batch && <BatchReveal pack={pack} batch={save.batch} finish={finishBatch}/>}
    {batch === 'results' && save.batch && <BatchResults pack={pack} save={save} inspect={setSelected}
      replay={() => setBatch('reveal')} more={() => setBatch('confirm')}
      close={() => setBatch(null)} viewCollection={() => {setBatch(null); navigate(1)}}/>}
    {showValue && <InventoryDialog value={value} prices={save.prices} inspect={setSelected} edit={editPrice} close={() => setShowValue(false)}/>}
    {opening && <Opening key={save.opens} pack={pack} cards={opening} collection={save.collection}
      handValue={!isDemo ? handInventory(pack.cards, save.last, save.prices) : undefined}
      point={tearPoint} opens={save.opens} inspect={setSelected} close={() => setOpening(null)} again={save.packs > 0 ? pickUp : undefined}/>}
    {selected && <Modal label="卡牌详情" close={() => setSelected(null)}>
      <div className="detail" style={tint(selected.rarity)}>
        <Face card={selected}/>
        <div><h2>{selected.name} <em>{selected.rarity}</em></h2>
          <p>{selected.set}　·　{selected.number}</p>
          {finish(selected.rarity) && <span className="finish">{finish(selected.rarity)}</span>}
          <p>{selected.type}{selected.hp ? '　HP ' + selected.hp : ''}　·　持有 {save.collection[selected.id] ?? 0} 张</p>
          {save.collection[selected.id] ? <p>第 {save.firstAt[selected.id]} 包首获{!isDemo && '　·　当时累计 ' + priceFor(save.firstAt[selected.id])}</p> : <p>尚未获得这个版本</p>}
          <button className="ghost wish-toggle" disabled={busy || !!error} aria-pressed={save.wishes.includes(selected.id)}
            onClick={() => toggleWish(selected)}><Heart size={17} fill={save.wishes.includes(selected.id) ? 'currentColor' : 'none'}/>
            {save.wishes.includes(selected.id) ? '移出心愿单' : '加入心愿单'}</button>
          {!isDemo && <CardQuote card={selected} save={save} edit={editPrice}/>}
          {selected.description && <p>{selected.description}</p>}
        </div>
      </div>
    </Modal>}
  </div>
}
