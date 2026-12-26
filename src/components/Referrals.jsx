import { useState, useEffect } from 'react'
import { loadReferrals } from '../lib/referrals.js'

const C = { surface: '#12121A', surface2: '#1A1A26', border: 'rgba(255,255,255,0.08)', accent: '#00FF88', text: '#fff', muted: 'rgba(255,255,255,0.6)', sub: 'rgba(255,255,255,0.82)', ink: '#0A0A0F' }
const small = { fontSize: 11, lineHeight: 1.5, color: C.muted }

// Colour and pictures per app. Pictures are cropped from Wai Git's own screenshots, in public/referrals/
const LOOKS = {
  moomoo: { tint: '#FF8A3D', hero: { src: 'moomoo', w: 800, h: 593, alt: "Open gift box from moomoo's invite page with an AAPL stock card and a cash coupon" } },
  luno: { tint: '#8FA2FF', hero: { src: 'luno', w: 800, h: 240, alt: 'Luno app showing code TZ8YX9: you and your friend each earn RM 75.00 in Bitcoin' } },
  shopback: { tint: '#FF7F70', side: { src: 'shopback', w: 330, h: 336, alt: 'Open gift box with a gold coin' }, more: { src: 'shopback-steps', w: 800, h: 425, alt: 'ShopBack app: add a withdrawal method, spend at least RM25, 180 days to finish' } },
}
const lookOf = item => LOOKS[item.look] || { tint: C.accent }
const Picture = ({ pic, style }) => <img src={`/referrals/${pic.src}.webp`} width={pic.w} height={pic.h} alt={pic.alt} loading="lazy" style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 10, ...style }} />

// Landing page: the rewards at a glance. Shows nothing until a link is switched on in Admin.
export function ReferralTeaser({ onOpen }) {
  const [items, setItems] = useState([])
  useEffect(() => { loadReferrals().then(setItems, () => {}) }, [])
  if (!items.length) return null
  return <button onClick={onOpen} style={{ width: '100%', display: 'block', textAlign: 'left', background: 'rgba(12,12,18,0.9)', border: '1px solid rgba(0,255,136,0.35)', borderRadius: 14, padding: 14, color: C.text }}>
    <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
      <span style={{ fontSize: 17, fontWeight: 900, lineHeight: 1.25 }}>🎁 Join and get rewarded</span>
      <span style={{ color: C.accent, fontSize: 13, fontWeight: 800, flexShrink: 0 }}>See all →</span>
    </span>
    <span style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(items.length, 3)},minmax(0,1fr))`, gap: 8, marginTop: 12 }}>
      {items.slice(0, 3).map((i, n) => <span key={n} style={{ background: C.surface2, borderRadius: 10, padding: '10px 10px 9px', minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 15, fontWeight: 900, lineHeight: 1.2, color: lookOf(i).tint, overflowWrap: 'anywhere' }}>{i.reward || i.icon}</span>
        <span style={{ display: 'block', fontSize: 12, fontWeight: 600, color: C.sub, marginTop: 4, overflowWrap: 'anywhere' }}>{i.name}</span>
      </span>)}
    </span>
    <span style={{ ...small, display: 'block', marginTop: 8 }}>Referral links. New customers only, each app's terms apply.</span>
  </button>
}

function CopyCode({ code }) {
  const [done, setDone] = useState(false)
  const copy = async () => { try { await navigator.clipboard.writeText(code); setDone(true); setTimeout(() => setDone(false), 2000) } catch {} }
  return <button onClick={copy} aria-label={`Copy code ${code}`} style={{ width: '100%', background: C.surface2, border: '1px dashed rgba(255,255,255,0.22)', borderRadius: 10, padding: '10px 14px', color: C.text, fontSize: 14, fontWeight: 800, minHeight: 44, marginTop: 8, overflowWrap: 'anywhere' }}>
    <span style={{ color: C.muted, fontWeight: 500 }}>Use code </span>{code} <span style={{ color: C.accent, marginLeft: 6 }}>{done ? '✓ Copied' : 'Copy'}</span>
  </button>
}

function Item({ item }) {
  const { tint, hero, side, more } = lookOf(item)
  return <article style={{ background: C.surface, border: `1px solid ${tint}55`, borderRadius: 16, padding: 16, marginBottom: 14 }}>
    <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: C.sub, overflowWrap: 'anywhere' }}>{item.icon} {item.name}</h2>
        {item.reward && <div style={{ fontSize: 32, fontWeight: 900, lineHeight: 1.1, letterSpacing: -0.6, color: tint, marginTop: 6 }}>{item.reward}</div>}
        {item.rewardNote && <div style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.35, marginTop: 4 }}>{item.rewardNote}</div>}
      </div>
      {side && <Picture pic={side} style={{ width: 104, flexShrink: 0 }} />}
    </div>
    {hero && <Picture pic={hero} style={{ marginTop: 14 }} />}
    {item.points?.length > 0 && <ul style={{ listStyle: 'none', margin: '14px 0 0' }}>{item.points.map((p, i) => <li key={i} style={{ display: 'flex', gap: 10, fontSize: 14, lineHeight: 1.45, color: C.sub, padding: '4px 0' }}><span aria-hidden="true" style={{ color: tint, fontWeight: 900 }}>✓</span>{p}</li>)}</ul>}
    <a href={item.url} target="_blank" rel="sponsored noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 52, padding: '12px 16px', marginTop: 14, borderRadius: 12, background: tint, color: C.ink, fontSize: 16, fontWeight: 900, textDecoration: 'none', textAlign: 'center' }}>{item.cta || `Join ${item.name}`} →</a>
    {item.code && <CopyCode code={item.code} />}
    {item.steps?.length > 0 && <details style={{ marginTop: 6 }}>
      <summary style={{ cursor: 'pointer', fontSize: 14, fontWeight: 700, padding: '12px 0 6px', color: tint }}>How to get it</summary>
      <ol style={{ margin: '4px 0 0 20px' }}>{item.steps.map((s, i) => <li key={i} style={{ fontSize: 14, lineHeight: 1.5, color: C.sub, padding: '3px 0 3px 4px' }}>{s}</li>)}</ol>
      {more && <Picture pic={more} style={{ marginTop: 10 }} />}
    </details>}
    {(item.offer || item.kind === 'investing') && <p style={{ ...small, marginTop: 8 }}>{item.offer}{item.kind === 'investing' && ' Investments can go down as well as up. Not financial advice.'}</p>}
  </article>
}

// vitalstats.netlify.app/#referrals
export default function Referrals({ onBack }) {
  const [items, setItems] = useState(null), [failed, setFailed] = useState(false)
  useEffect(() => { window.scrollTo(0, 0); loadReferrals().then(setItems, () => setFailed(true)) }, [])
  const note = { color: C.muted, fontSize: 14 }

  return <div style={{ minHeight: '100vh', background: '#0A0A0F', color: C.text, fontFamily: "'Inter',system-ui,sans-serif" }}>
    <div style={{ maxWidth: 520, margin: '0 auto', padding: '12px 16px 48px' }}>
      <button onClick={onBack} style={{ background: 'none', border: 'none', color: C.muted, fontSize: 14, padding: '10px 10px 10px 0', minHeight: 44 }}>← VitaIQ</button>
      <h1 style={{ fontSize: 34, fontWeight: 900, lineHeight: 1.08, letterSpacing: -0.8, margin: '4px 0 8px' }}>Join and <span style={{ color: C.accent, display: 'inline-block' }}>get rewarded</span></h1>
      <p style={{ fontSize: 15, color: C.sub, lineHeight: 1.5 }}>New-member rewards from apps I use myself. Sign up through my link to unlock them.</p>
      <p style={{ ...small, margin: '6px 0 18px' }}>These are referral links, so I may earn a reward too.</p>

      {failed && <p style={note}>The links couldn't load. Please try again in a moment.</p>}
      {!failed && !items && <p style={note}>Loading rewards…</p>}
      {items && !items.length && <p style={note}>No referral links right now.</p>}
      {items && items.map((item, i) => <Item key={i} item={item} />)}
      {items?.some(i => i.kind === 'investing') && <p style={small}>Check any investment platform on the <a href="https://www.sc.com.my/investment-checker" target="_blank" rel="noopener noreferrer" style={{ color: C.sub }}>Securities Commission's Investment Checker</a>.</p>}
    </div>
  </div>
}
