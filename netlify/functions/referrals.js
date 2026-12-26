// VitaIQ — Wai Git's referral sign-up links (Shopee, moomoo, Luno…), edited in Admin → Referrals.
//   GET         → { items: [...] }  only the links that are switched on (what visitors see)
//   GET ?all=1  → { items: [...] }  everything, needs the admin pass
//   POST { items }                  replaces the list, needs the admin pass
// Kept in Netlify Blobs rather than Supabase because the Supabase tables can be written with the public key:
// here nobody without the admin password can swap a referral link for their own.
import { getStore } from '@netlify/blobs'
import { checkToken } from '../lib/adminToken.js'

const KINDS = ['shopping', 'investing', 'other']

// The list until the first save in Admin → Referrals. After that only the saved list counts.
const STARTING = [
  { name: 'Shopee', kind: 'shopping', icon: '🛍️' },
  { name: 'Lazada', kind: 'shopping', icon: '🛒' },
  { name: 'moomoo', kind: 'investing', icon: '📈', url: 'https://j.moomoo.com/0G8nyF', on: true,
    offer: "Claim up to RM8,000* in moomoo's Investment Rewards Pack. *moomoo's conditions and campaign dates apply." },
  { name: 'Luno', kind: 'investing', icon: '🪙', url: 'https://www.luno.com/wallet/rewards/enter_code?code=TZ8YX9', code: 'TZ8YX9', on: true,
    offer: "RM75 in Bitcoin for new customers who join with my code. You must verify your ID and buy crypto first: see the minimum in the app. Luno's terms apply." },
  // Shown at Wai Git's request (25 Dec 2026). ShopBack can take the credit for Shopee orders: hide it once Shopee commissions matter
  { name: 'ShopBack', kind: 'shopping', icon: '💸', url: 'https://app.shopback.com/M2oXif0Z98b', code: '5GMIft', on: true,
    offer: "RM10 bonus after you spend RM25, earn RM10 of confirmed cashback and add a withdrawal method within 180 days. Enter my code to join. ShopBack's terms apply." },
].map(i => ({ url: '', code: '', offer: '', on: false, ...i }))
const json = (status, body, cache = 'no-store') => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': cache } })

// Deploy previews get their own list so tests never change the real one
const referralStore = context => getStore({
  name: !context?.deploy?.context || context.deploy.context === 'production' ? 'vitaiq-referrals' : 'vitaiq-referrals-preview',
  region: 'ap-southeast-1', consistency: 'strong',
})

const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

function httpsUrl(v) {
  try {
    const u = new URL(String(v ?? '').trim())
    return u.protocol === 'https:' && u.hostname.includes('.') && !u.username && u.href.length <= 600 ? u.href : ''
  } catch { return '' }
}

// Returns { items } or { error } with a message Admin can show
export function cleanItems(raw) {
  if (!Array.isArray(raw) || raw.length > 20) return { error: 'Send a list of up to 20 links.' }
  const items = []
  for (const r of raw) {
    const name = text(r?.name, 40), typed = text(r?.url, 700), url = httpsUrl(typed)
    if (!name) return { error: 'Every link needs a name.' }
    if (typed && !url) return { error: `${name}: the link must be a full address starting with https://` }
    if (r.on && !url) return { error: `${name}: paste your link before showing it.` }
    items.push({ name, kind: KINDS.includes(r.kind) ? r.kind : 'other', icon: text(r.icon, 8) || '🔗', url, code: text(r.code, 40), offer: text(r.offer, 160), on: !!r.on })
  }
  return { items }
}

export default async (req, context) => {
  const admin = checkToken(req.headers.get('x-admin-token'), process.env.ADMIN_PASSWORD)

  if (req.method === 'POST') {
    if (!admin) return json(401, { error: 'log in again' })
    let body = {}
    try { body = (await req.json()) || {} } catch {}
    const { items, error } = cleanItems(body.items)
    if (error) return json(400, { error })
    await referralStore(context).setJSON('list', items)
    return json(200, { items })
  }
  if (req.method !== 'GET') return json(405, { error: 'method not allowed' })

  const all = new URL(req.url).searchParams.has('all')
  if (all && !admin) return json(401, { error: 'log in again' })
  const items = (await referralStore(context).get('list', { type: 'json' })) || STARTING
  return all ? json(200, { items }) : json(200, { items: items.filter(i => i.on && i.url) }, 'public, max-age=300')
}
