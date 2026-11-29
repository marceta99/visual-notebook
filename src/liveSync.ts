import type { Editor, TLRecord, TLStoreSnapshot } from 'tldraw'

/**
 * Pulls external edits of board.json (agent scripts) into the open page.
 * Only document records that are new or changed are put; nothing is deleted, so the user's unsaved edits survive.
 */
export function liveSync(editor: Editor, key: string): () => void {
  const hot = import.meta.hot
  if (!hot) return () => {}
  const onChanged = async (data: { key: string }) => {
    if (data.key !== key) return
    const snap: TLStoreSnapshot | null = await fetch(`/__board/${key}`).then((r) => r.json())
    if (!snap || editor.isDisposed) return
    const changed = Object.values(snap.store as Record<string, TLRecord>).filter((rec) => {
      if (!editor.store.has(rec.id)) return true
      return JSON.stringify(editor.store.get(rec.id)) !== JSON.stringify(rec)
    })
    // Same scope as the autosave: document records only (skip user/instance records).
    const docs = changed.filter((rec) => editor.store.schema.types[rec.typeName].scope === 'document')
    if (docs.length) editor.store.mergeRemoteChanges(() => editor.store.put(docs))
  }
  hot.on('board:changed', onChanged)
  return () => hot.off?.('board:changed', onChanged)
}
