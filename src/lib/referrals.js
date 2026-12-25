// VitaIQ — referral sign-up links. Visitors only ever get the ones switched on in Admin → Referrals.
import { adminToken } from './visits.js'

// Rows Admin starts with. Nothing here is shown to visitors until a link is pasted and switched on.
export const PRESETS = [
  { name: 'Shopee', kind: 'shopping', icon: '🛍️' },
  { name: 'Lazada', kind: 'shopping', icon: '🛒' },
  { name: 'moomoo', kind: 'investing', icon: '📈' },
  { name: 'Luno', kind: 'investing', icon: '🪙' },
].map(p => ({ url: '', code: '', offer: '', on: false, ...p }))

export async function loadReferrals(options) {
  const res = await fetch('/api/referrals', options)
  if (!res.ok) throw new Error(`Referrals unavailable (${res.status})`)
  const { items } = await res.json()
  return Array.isArray(items) ? items : []
}

async function admin(path, options = {}) {
  const res = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken.get() } })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(res.status === 401 ? 'Your admin session has expired. Close this page, reopen it and log in again.' : body.error || `Could not reach the server (${res.status})`)
  return body.items || []
}
export const loadAllReferrals = () => admin('/api/referrals?all=1')
export async function saveReferrals(items) {
  const saved = await admin('/api/referrals', { method: 'POST', body: JSON.stringify({ items }) })
  loadReferrals({ cache: 'reload' }).catch(() => {}) // so this browser shows the new list straight away
  return saved
}
