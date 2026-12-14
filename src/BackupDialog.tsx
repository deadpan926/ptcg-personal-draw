import { useRef, useState, type ChangeEvent } from 'react'
import { Download, Upload } from 'lucide-react'
import { Modal } from './Cards'
import { encodeBackup, decodeBackup } from './backup'
import type { Pack, Save } from './pack'

export function BackupDialog({ pack, save, close, restore, error }: {
  pack: Pack, save: Save, close: () => void, restore: (save: Save) => void, error: string
}) {
  const file = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Save>()
  const [message, setMessage] = useState('')
  const [reading, setReading] = useState(false)
  function download() {
    const a = document.createElement('a')
    a.download = pack.code + '-' + save.opens + '包-' + Date.now() + '.json'
    a.href = URL.createObjectURL(new Blob([encodeBackup(pack, save)], { type: 'application/json' }))
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  async function read(e: ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0]
    if (!selected) return
    e.target.value = ''
    setPending(undefined)
    setMessage('')
    setReading(true)
    try {
      if (selected.size > 2 * 1024 * 1024) throw new Error('备份文件过大，请选择本应用导出的存档。')
      setPending(decodeBackup(pack, await selected.text()))
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : '无法读取备份。')
    } finally { setReading(false) }
  }
  const summary = (s: Save) => '已开 ' + s.opens + ' 包 · 剩余 ' + s.packs + ' 包 · 收藏 ' + Object.keys(s.collection).length + ' 种 · 心愿 ' + s.wishes.length + ' 个'
  return <Modal label="存档管理" close={close}>
    <section className="backup">
      <div className="kicker">{pack.name}　/　存档管理</div>
      <h2>备份与恢复</h2>
      <p>进度保存在当前浏览器。换设备或网址时，请先导出备份。备份包含本系列开包进度、收藏、心愿和自定价格，不含卡图。</p>
      {error ? <p role="alert">{error}</p> : <p>当前　{summary(save)}</p>}
      <input ref={file} hidden type="file" accept=".json,application/json" onChange={read}/>
      <div className="actions">
        <button className="ghost" disabled={!!error} onClick={download}><Download size={16}/>导出备份</button>
        <button className="ghost" disabled={reading} onClick={() => file.current?.click()}><Upload size={16}/>{reading ? '读取中' : '选择备份'}</button>
      </div>
      {message && <p className="error" role="alert">{message}</p>}
      {pending && <div className="restore">
        <h3>将恢复「{pack.name}」</h3>
        <p>{summary(pending)}</p>
        <p>确认后将覆盖这个系列的当前存档，其他系列不受影响。</p>
        <div className="actions"><button className="ghost" onClick={() => setPending(undefined)}>取消</button>
          <button className="primary" onClick={() => restore(pending)}>确认覆盖并恢复</button></div>
      </div>}
    </section>
  </Modal>
}
