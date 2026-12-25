import { useState, useEffect, useCallback } from 'react'
import { loadAllReferrals, saveReferrals, PRESETS } from '../lib/referrals.js'

const C = { surface: '#12121A', surface2: '#1A1A26', border: 'rgba(255,255,255,0.08)', accent: '#00FF88', accentBg: 'rgba(0,255,136,0.10)', text: '#fff', muted: 'rgba(255,255,255,0.45)', sub: 'rgba(255,255,255,0.65)', red: '#FF3B5C', yellow: '#FFD60A' }
const card = { background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16, marginBottom: 10 }
const input = { width: '100%', background: C.surface2, border: `1px solid ${C.border}`, borderRadius: 8, padding: '10px 12px', color: C.text, fontSize: 16, minWidth: 0 }
const button = { padding: '9px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600, border: `1px solid ${C.border}`, background: C.surface2, color: C.sub }

// Shopee affiliate terms, clause 6.2(e): content must not link to other e-commerce platforms
const otherShop = i => i.kind === 'shopping' && !/shopee/i.test(i.name)

export default function ReferralsAdmin() {
  const [items, setItems] = useState(null), [msg, setMsg] = useState(null), [busy, setBusy] = useState(false), [dirty, setDirty] = useState(false)
  const load = useCallback(async () => {
    try {
      const saved = await loadAllReferrals()
      setItems(saved.length ? saved : PRESETS); setMsg(null); setDirty(false)
    } catch (e) { setMsg({ bad: true, text: e.message }) }
  }, [])
  useEffect(() => { load() }, [load])

  const edit = (n, change) => { setItems(list => list.map((x, i) => i === n ? { ...x, ...change } : x)); setDirty(true); setMsg(null) }
  const save = async () => {
    setBusy(true)
    try {
      const saved = await saveReferrals(items), live = saved.filter(i => i.on).length
      setItems(saved.length ? saved : PRESETS); setDirty(false)
      setMsg({ text: live ? `✓ Saved. Visitors now see ${live} link${live === 1 ? '' : 's'}.` : '✓ Saved. Nothing is shown to visitors yet.' })
    } catch (e) { setMsg({ bad: true, text: e.message }) }
    setBusy(false)
  }

  if (!items) return <div style={{ ...card, color: msg ? C.red : C.muted, fontSize: 13 }}>{msg ? <>{msg.text} <button onClick={load} style={button}>Try again</button></> : 'Loading referral links…'}</div>

  return <div>
    <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.55, marginBottom: 14 }}>Paste your sign-up link from each app, switch it on, then save. If you describe what new users get, copy it from the app's current terms. Visitors see it on the landing page and at <a href="/#referrals" target="_blank" rel="noopener" style={{ color: C.accent }}>vitalstats.netlify.app/#referrals</a>.</div>
    {items.map((x, n) => <div key={n} style={card}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
        <input aria-label="Icon" value={x.icon} onChange={e => edit(n, { icon: e.target.value })} style={{ ...input, width: 52, flexShrink: 0, textAlign: 'center' }} />
        <input aria-label="Name" placeholder="App name" value={x.name} onChange={e => edit(n, { name: e.target.value })} style={{ ...input, flex: 1, fontWeight: 700 }} />
        <button aria-pressed={x.on} onClick={() => edit(n, { on: !x.on })} style={{ ...button, flexShrink: 0, minHeight: 42, ...(x.on ? { borderColor: C.accent, background: C.accentBg, color: C.accent } : {}) }}>{x.on ? '● Shown' : '○ Hidden'}</button>
      </div>
      <input aria-label={`${x.name} link`} placeholder="Your referral link (https://…)" inputMode="url" autoCapitalize="off" autoCorrect="off" value={x.url} onChange={e => edit(n, { url: e.target.value })} style={{ ...input, marginBottom: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 8 }}>
        <input aria-label={`${x.name} code`} placeholder="Referral code (optional)" autoCapitalize="off" autoCorrect="off" value={x.code} onChange={e => edit(n, { code: e.target.value })} style={input} />
        <select aria-label={`${x.name} type`} value={x.kind} onChange={e => edit(n, { kind: e.target.value })} style={input}><option value="shopping">Shopping</option><option value="investing">Investing or crypto</option><option value="other">Other</option></select>
      </div>
      <input aria-label={`${x.name} offer`} placeholder="What new users get (optional)" maxLength={160} value={x.offer} onChange={e => edit(n, { offer: e.target.value })} style={{ ...input, marginTop: 8 }} />
      {otherShop(x) && <div style={{ fontSize: 12, color: C.yellow, lineHeight: 1.5, marginTop: 10 }}>⚠️ Shopee's affiliate terms (6.2(e)) don't allow links to other shopping platforms alongside your Shopee links. Showing this could cost you your Shopee commissions.</div>}
      {x.kind === 'investing' && <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.5, marginTop: 10 }}>Shown with a "you can lose money" notice. Don't promise returns in the offer text.</div>}
      <button onClick={() => { setItems(list => list.filter((_, i) => i !== n)); setDirty(true); setMsg(null) }} style={{ background: 'none', border: 'none', color: C.muted, fontSize: 12, padding: '10px 0 0' }}>Remove {x.name || 'this link'}</button>
    </div>)}
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      <button onClick={() => { setItems(list => [...list, { name: '', kind: 'other', icon: '🔗', url: '', code: '', offer: '', on: false }]); setDirty(true); setMsg(null) }} disabled={items.length >= 20} style={{ ...button, minHeight: 44 }}>+ Add another app</button>
      <button onClick={save} disabled={busy || !dirty} style={{ ...button, minHeight: 44, border: 'none', background: C.accent, color: '#000', fontWeight: 700, opacity: busy || !dirty ? 0.45 : 1 }}>{busy ? 'Saving…' : 'Save changes'}</button>
      {msg && <span role="status" style={{ fontSize: 13, color: msg.bad ? C.red : C.accent }}>{msg.text}</span>}
    </div>
  </div>
}
