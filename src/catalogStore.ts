import type { Catalog } from './datasetAdapter'
import { productCode } from './pack'

// IndexedDB persists the selected data, not the browser's temporary blob URLs.
// Replacing the entry in one transaction keeps the prior set if quota is exceeded.
function access(action: 'read' | 'clear' | Catalog) {
  return new Promise<Catalog | undefined>((resolve, reject) => {
    const request = indexedDB.open('ptcg-lab-art', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('sets')
    request.onerror = () => reject(request.error)
    let blocked = false
    request.onblocked = () => {
      blocked = true
      reject(new Error('卡图存储被占用'))
    }
    request.onsuccess = () => {
      const db = request.result
      try {
        if (blocked) return
        const tx = db.transaction('sets', action === 'read' ? 'readonly' : 'readwrite')
        const store = tx.objectStore('sets')
        const read = action === 'read' ? store.get(productCode) : null
        if (action === 'clear') store.delete(productCode)
        else if (action !== 'read') store.put(action, productCode)
        tx.oncomplete = () => resolve(read?.result)
        tx.onabort = () => reject(tx.error)
      } catch (err) {
        reject(err)
      } finally {
        db.close()
      }
    }
  })
}

export const restoreCatalog = () => access('read')
export const rememberCatalog = (catalog: Catalog) => access(catalog)
export const clearCatalog = () => access('clear')
