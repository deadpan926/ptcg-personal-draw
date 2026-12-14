import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { localProduct } from '../src/datasetAdapter'
import { demo, drawBatch, initialSave } from '../src/pack'
import { ConfirmBatch, BatchReveal, BatchResults } from '../src/Inventory'
import '../src/styles.css'
import '../src/inventory.css'
import '../src/album.css'

// Only in the Vite test page. The fixture never reads or writes a player's save.
const pack = localProduct?.pack ?? demo
const start = { ...initialSave, packs: 13, wishes: [pack.plain[0].id] }

function Fixture() {
  const [save, setSave] = useState(start)
  const [stage, setStage] = useState('confirm')
  return <main>
    <p>交互测试 · 剩余 {save.packs} 包 · 已开 {save.opens} 包 · 获得 {Object.values(save.collection).reduce((a,b) => a+b,0)} 张</p>
    {stage === 'confirm' && <ConfirmBatch pack={pack} available={save.packs} cancel={() => setStage('end')}
      confirm={() => {setSave(drawBatch(pack,save,() => 0));setStage('reveal')}}/>}
    {stage === 'reveal' && save.batch && <BatchReveal pack={pack} batch={save.batch} finish={() => setStage('results')}/>}
    {stage === 'results' && <BatchResults pack={pack} save={save} inspect={() => {}} close={() => setStage('end')}
      viewCollection={() => setStage('end')} replay={() => setStage('reveal')} more={() => setStage('confirm')}/>}
  </main>
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><Fixture/></React.StrictMode>)
