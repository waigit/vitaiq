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
// Every benefit below was checked on the app's own pages or in Wai Git's app on 26 Dec 2026; recheck when offers change.
const STARTING = [
  { name: 'Shopee', kind: 'shopping', icon: '🛍️' },
  { name: 'Lazada', kind: 'shopping', icon: '🛒' },
  { name: 'moomoo', kind: 'investing', icon: '📈', url: 'https://j.moomoo.com/0G8nyF', on: true, look: 'moomoo',
    reward: 'Up to RM8,000*', rewardNote: 'in cash coupons and free stock for new investors', cta: 'Get my moomoo rewards',
    points: ['0% commission on Malaysian and US stocks for your first 180 days', 'Malaysia, US, Singapore, Hong Kong and China markets in one app', 'Practise first with virtual money', 'No minimum deposit to open an account'],
    steps: ['Tap the button and open your account from my invite page.', 'Verify your ID in the app.', 'Deposit or transfer in to unlock rewards. What you get depends on the amount and how long you keep it there.'],
    offer: "*Maximum total for new customers. What you get depends on your deposit. Platform fees apply to trades. moomoo's terms and campaign dates apply." },
  { name: 'Luno', kind: 'investing', icon: '🪙', url: 'https://www.luno.com/wallet/rewards/enter_code?code=TZ8YX9', code: 'TZ8YX9', on: true, look: 'luno',
    reward: 'RM75 in Bitcoin', rewardNote: 'when you join with my code', cta: 'Claim my RM75 Bitcoin',
    points: ['Registered crypto exchange in Malaysia', 'Top up by FPX from major Malaysian banks', 'Buy, sell and withdraw 24/7 on your phone', 'Trusted by over 8 million customers worldwide'],
    steps: ['Join with my code TZ8YX9.', 'Verify your ID in the app.', 'Buy crypto worth at least the minimum shown in the app, and Luno adds your RM75 in Bitcoin.'],
    offer: "New customers only. A crypto purchase is needed to get the RM75. Luno's terms apply." },
  // Shown at Wai Git's request (25 Dec 2026). ShopBack can take the credit for Shopee orders: hide it once Shopee commissions matter
  { name: 'ShopBack', kind: 'shopping', icon: '💸', url: 'https://app.shopback.com/M2oXif0Z98b', code: '5GMIft', on: true, look: 'shopback',
    reward: 'RM10 bonus', rewardNote: 'plus cashback every time you shop', cta: 'Get my RM10 bonus',
    points: ['Cashback at Agoda, Klook, foodpanda, UNIQLO, Watsons and more', 'Withdraw it to your bank account or PayPal', 'RM4 billion in cashback already awarded', 'Free to join'],
    steps: ['Join with my code 5GMIft and add how you want to be paid.', 'Shop through ShopBack and spend at least RM25.', 'Once RM10 of your cashback is confirmed, you get the extra RM10.'],
    offer: "New members only, with all steps done within 180 days of joining. Some stores don't count. ShopBack's terms apply." },
].map(i => ({ url: '', code: '', offer: '', on: false, look: '', reward: '', rewardNote: '', cta: '', points: [], steps: [], ...i }))
const json = (status, body, cache = 'no-store') => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': cache } })

// Deploy previews get their own list so tests never change the real one
const referralStore = context => getStore({
  name: !context?.deploy?.context || context.deploy.context === 'production' ? 'vitaiq-referrals' : 'vitaiq-referrals-preview',
  region: 'ap-southeast-1', consistency: 'strong',
})

const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
const lines = (v, max) => (Array.isArray(v) ? v : []).map(l => text(l, max)).filter(Boolean).slice(0, 5)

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
    items.push({ name, kind: KINDS.includes(r.kind) ? r.kind : 'other', icon: text(r.icon, 8) || '🔗', url, code: text(r.code, 40), offer: text(r.offer, 240), on: !!r.on,
      look: /^[a-z0-9-]{1,30}$/.test(r.look || '') ? r.look : '', reward: text(r.reward, 24), rewardNote: text(r.rewardNote, 60), cta: text(r.cta, 30), points: lines(r.points, 90), steps: lines(r.steps, 160) })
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
