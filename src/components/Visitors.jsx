import { useState, useEffect, useCallback } from 'react'
import { loadVisits, markMine, visitorId } from '../lib/visits.js'

const C = { surface: '#12121A', surface2: '#1A1A26', border: 'rgba(255,255,255,0.08)', accent: '#00FF88', accentBg: 'rgba(0,255,136,0.10)', text: '#fff', muted: 'rgba(255,255,255,0.45)', sub: 'rgba(255,255,255,0.65)', red: '#FF3B5C' }
const card = { background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16 }
const label = { fontSize: 9, color: C.muted, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 8, fontWeight: 600 }

const dayOf = ms => new Date(ms + 8 * 3600e3).toISOString().slice(0, 10) // Malaysia day, same as the server
const when = ms => new Date(ms).toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const countryName = cc => { if (cc === '--') return 'Unknown'; try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(cc) } catch { return cc } }
const flag = cc => cc === '--' ? '🌐' : String.fromCodePoint(...[...cc].map(c => 127397 + c.charCodeAt(0)))
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`

// One row per visitor, newest first
function groupVisitors(visits) {
  const by = {}
  for (const v of visits) {
    const p = by[v.id] || (by[v.id] = { ...v, first: v.t, last: v.t, visits: 0 })
    p.visits++
    if (v.t >= p.last) Object.assign(p, { last: v.t, country: v.country, device: v.device })
    if (v.t <= p.first) Object.assign(p, { first: v.t, ref: v.ref })
  }
  return Object.values(by).sort((a, b) => b.last - a.last)
}

// "Country  3" style list, counting each visitor once
function Top({ title, people, pick, show }) {
  const n = {}
  for (const p of people) { const k = pick(p); n[k] = (n[k] || 0) + 1 }
  const rows = Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 6)
  return <div style={card}><div style={label}>{title}</div>{rows.length ? rows.map(([k, c]) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12, color: C.text, padding: '5px 0' }}><span style={{ overflowWrap: 'anywhere' }}>{show ? show(k) : k}</span><b>{c}</b></div>) : <div style={{ fontSize: 12, color: C.muted }}>Nobody yet</div>}</div>
}

export default function Visitors() {
  const [data, setData] = useState(null), [err, setErr] = useState(''), [range, setRange] = useState(30), [busy, setBusy] = useState('')
  const load = useCallback(async () => {
    try { setData(await loadVisits()); setErr('') } catch (e) { setErr(e.message === 'login' ? 'Your admin session has expired — close this page, reopen it and log in again.' : e.message) }
  }, [])
  useEffect(() => { load() }, [load])

  if (err) return <div style={{ ...card, color: C.red, fontSize: 13 }}>{err} <button onClick={load} style={{ marginLeft: 8, background: C.surface2, color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: '6px 12px', cursor: 'pointer' }}>Try again</button></div>
  if (!data) return <div style={{ ...card, color: C.muted, fontSize: 13 }}>Loading visitors…</div>

  const now = Date.now(), today = dayOf(now), owners = new Set(data.owners), me = visitorId()
  const days = Array.from({ length: range }, (_, i) => dayOf(now - (range - 1 - i) * 864e5))
  const inRange = data.visits.filter(v => v.day >= days[0])
  const others = inRange.filter(v => !owners.has(v.id))
  const uniq = list => new Set(list.map(v => v.id)).size
  const perDay = days.map(d => uniq(others.filter(v => v.day === d))), max = Math.max(1, ...perDay)
  const people = groupVisitors(inRange), otherPeople = people.filter(p => !owners.has(p.id))
  const todays = others.filter(v => v.day === today)

  const toggle = async (id, mine) => {
    setBusy(id)
    try { await markMine(id, mine); setData(d => ({ ...d, owners: mine ? [...d.owners, id] : d.owners.filter(x => x !== id) })) } catch (e) { setErr(e.message === 'login' ? 'Your admin session has expired — close this page, reopen it and log in again.' : e.message) }
    setBusy('')
  }

  return <div>
    <div style={{ display: 'flex', gap: 6, marginBottom: 14, alignItems: 'center', flexWrap: 'wrap' }}>
      {[7, 30, 90].map(n => <button key={n} onClick={() => setRange(n)} style={{ padding: '7px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: `1px solid ${range === n ? C.accent : C.border}`, background: range === n ? C.accentBg : C.surface2, color: range === n ? C.accent : C.sub }}>{n} days</button>)}
      <button onClick={load} style={{ padding: '7px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: `1px solid ${C.border}`, background: C.surface2, color: C.sub, marginLeft: 'auto' }}>⟳ Reload</button>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 10, marginBottom: 12 }}>
      {[['Other people today', uniq(todays), plural(todays.length, 'visit')], [`Other people, ${range} days`, otherPeople.length, plural(others.length, 'visit')], [`Your devices, ${range} days`, people.length - otherPeople.length, plural(inRange.length - others.length, 'visit')]].map(([l, n, s], i) => <div key={l} style={card}><div style={label}>{l}</div><div style={{ fontSize: 28, fontWeight: 700, lineHeight: 1, marginBottom: 4, color: i === 2 ? C.sub : C.accent }}>{n}</div><div style={{ fontSize: 11, color: C.muted }}>{s}</div></div>)}
    </div>
    <div style={{ ...card, marginBottom: 12 }}>
      <div style={label}>Other people per day</div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: range > 30 ? 1 : 3, height: 90 }}>
        {perDay.map((n, i) => <div key={days[i]} title={`${days[i]}: ${n}`} style={{ flex: 1, minWidth: 0, height: n ? `${Math.max(8, n / max * 100)}%` : 2, background: n ? C.accent : C.border, borderRadius: '3px 3px 0 0' }} />)}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: C.muted, marginTop: 6 }}><span>{days[0]}</span><span>busiest day: {Math.max(...perDay)}</span><span>today</span></div>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 10, marginBottom: 12 }}>
      <Top title="Country" people={otherPeople} pick={p => p.country} show={k => `${flag(k)} ${countryName(k)}`} />
      <Top title="Device" people={otherPeople} pick={p => p.device} />
      <Top title="Came from" people={otherPeople} pick={p => p.ref || 'Direct / typed / app'} />
    </div>
    <div style={card}>
      <div style={label}>Visitors, newest first</div>
      {people.length === 0 && <div style={{ fontSize: 12, color: C.muted, padding: '12px 0' }}>No visits recorded yet in this period.</div>}
      {people.slice(0, 100).map(p => { const mine = owners.has(p.id); return <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: `1px solid ${C.border}` }}>
        <span style={{ fontSize: 20 }}>{flag(p.country)}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, color: C.text }}>{p.device} · {countryName(p.country)}{p.id === me ? ' · this device' : ''}</div>
          <div style={{ fontSize: 11, color: C.muted }}>{plural(p.visits, 'visit')} · last {when(p.last)}{p.first !== p.last ? ` · first ${when(p.first)}` : ''}{p.ref ? ` · from ${p.ref}` : ''}</div>
        </div>
        <button disabled={busy === p.id} onClick={() => toggle(p.id, !mine)} style={{ flexShrink: 0, padding: '7px 12px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer', border: `1px solid ${mine ? C.accent : C.border}`, background: mine ? C.accentBg : C.surface2, color: mine ? C.accent : C.sub }}>{busy === p.id ? '…' : mine ? '✓ Me' : 'This is me'}</button>
      </div> })}
    </div>
    <div style={{ fontSize: 11, color: C.muted, marginTop: 12, lineHeight: 1.5 }}>A visitor is one browser, so the same person on a phone and a laptop counts as two. Someone who clears their browser data, or comes back after a long gap on Safari, counts as new. Kept for {data.keepDays} days. No names, IP addresses or health data are stored.</div>
  </div>
}
