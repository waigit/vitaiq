import { useState, useEffect } from 'react'
import { loadReferrals } from '../lib/referrals.js'

const C = { surface: '#12121A', surface2: '#1A1A26', border: 'rgba(255,255,255,0.08)', accent: '#00FF88', text: '#fff', muted: 'rgba(255,255,255,0.55)', sub: 'rgba(255,255,255,0.72)', yellow: '#FFD60A' }
const GROUPS = [['shopping', 'Shopping'], ['investing', 'Investing & crypto'], ['other', 'More']]
const listNames = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`

// Landing page: one row that opens the referral page. Shows nothing until a link is switched on in Admin.
export function ReferralTeaser({ onOpen }) {
  const [items, setItems] = useState([])
  useEffect(() => { loadReferrals().then(setItems, () => {}) }, [])
  if (!items.length) return null
  const names = items.slice(0, 3).map(i => i.name)
  return <div style={{ padding: '0 16px 12px', position: 'relative', zIndex: 5 }}>
    <button onClick={onOpen} style={{ width: '100%', maxWidth: 960, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', background: 'rgba(12,12,18,0.88)', border: '1px solid rgba(0,255,136,0.3)', borderRadius: 12, padding: '12px 14px', color: C.text }}>
      <span style={{ fontSize: 22 }}>🎁</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 14, fontWeight: 800, lineHeight: 1.3 }}>Joining {listNames(names)}?</span>
        <span style={{ display: 'block', fontSize: 11, color: C.muted, marginTop: 2 }}>Sign up with my referral link</span>
      </span>
      <span style={{ color: C.accent, fontSize: 13, fontWeight: 800, flexShrink: 0 }}>See links →</span>
    </button>
  </div>
}

function CopyCode({ code }) {
  const [done, setDone] = useState(false)
  const copy = async () => { try { await navigator.clipboard.writeText(code); setDone(true); setTimeout(() => setDone(false), 2000) } catch {} }
  return <button onClick={copy} aria-label={`Copy code ${code}`} style={{ background: C.surface2, border: `1px dashed ${C.border}`, borderRadius: 8, padding: '10px 12px', color: C.text, fontSize: 13, fontWeight: 700, minHeight: 44, overflowWrap: 'anywhere', textAlign: 'left' }}>
    <span style={{ color: C.muted, fontWeight: 500 }}>Code </span>{code} <span style={{ color: C.accent }}>{done ? '✓ Copied' : 'Copy'}</span>
  </button>
}

function Item({ item }) {
  return <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16, marginBottom: 10 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <span style={{ fontSize: 26 }}>{item.icon}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 17, fontWeight: 800, overflowWrap: 'anywhere' }}>{item.name}</div>
        {item.offer && <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.45, marginTop: 2, overflowWrap: 'anywhere' }}>{item.offer}</div>}
      </div>
    </div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
      <a href={item.url} target="_blank" rel="sponsored noopener noreferrer" style={{ flex: '1 1 160px', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 44, padding: '10px 16px', borderRadius: 8, background: C.accent, color: '#0A0A0F', fontSize: 14, fontWeight: 800, textDecoration: 'none', textAlign: 'center' }}>Sign up to {item.name}</a>
      {item.code && <CopyCode code={item.code} />}
    </div>
  </div>
}

// vitalstats.netlify.app/#referrals
export default function Referrals({ onBack }) {
  const [items, setItems] = useState(null), [failed, setFailed] = useState(false)
  useEffect(() => { window.scrollTo(0, 0); loadReferrals().then(setItems, () => setFailed(true)) }, [])

  return <div style={{ minHeight: '100vh', background: '#0A0A0F', color: C.text, fontFamily: "'Inter',system-ui,sans-serif" }}>
    <div style={{ maxWidth: 620, margin: '0 auto', padding: '16px 16px 48px' }}>
      <button onClick={onBack} style={{ background: 'none', border: 'none', color: C.muted, fontSize: 14, padding: '10px 10px 10px 0', minHeight: 44 }}>← VitaIQ</button>
      <h1 style={{ fontSize: 28, fontWeight: 900, lineHeight: 1.2, margin: '8px 0' }}>Signing up? <span style={{ color: C.accent }}>Use my link.</span></h1>
      <p style={{ fontSize: 14, color: C.sub, lineHeight: 1.55, marginBottom: 20 }}>These are my personal referral links. I may earn a reward when you join. Any welcome reward for you depends on each app's own terms, so check them before you sign up.</p>

      {failed && <p style={{ color: C.muted, fontSize: 14 }}>The links couldn't load. Please try again in a moment.</p>}
      {!failed && !items && <p style={{ color: C.muted, fontSize: 14 }}>Loading links…</p>}
      {items && !items.length && <p style={{ color: C.muted, fontSize: 14 }}>No referral links right now.</p>}

      {items && GROUPS.map(([kind, title]) => {
        const group = items.filter(i => i.kind === kind)
        return group.length > 0 && <section key={kind} style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 14, fontWeight: 700, color: C.muted, marginBottom: 10 }}>{title}</h2>
          {kind === 'investing' && <div style={{ border: '1px solid rgba(255,214,10,0.35)', background: 'rgba(255,214,10,0.07)', borderRadius: 12, padding: '12px 14px', marginBottom: 10, fontSize: 13, lineHeight: 1.5, color: C.sub }}>
            <b style={{ color: C.yellow }}>You can lose money.</b> Prices of shares and crypto fall as well as rise. This is not investment advice or a recommendation to buy anything. Check that a platform is authorised in Malaysia on the <a href="https://www.sc.com.my/investment-checker" target="_blank" rel="noopener noreferrer" style={{ color: C.text }}>Securities Commission's Investment Checker</a>.
          </div>}
          {group.map((item, i) => <Item key={i} item={item} />)}
        </section>
      })}
    </div>
  </div>
}
