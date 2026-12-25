// VitaIQ — visitor count, no outside tracker and no cookies. Once per visit (30+ minutes since the last
// one) the browser tells /api/visit "someone is here", with a random ID kept in this browser.
// Health data, the page address and anything after "#" are never included.
const ID = 'vitaiq_visitor', LAST = 'vitaiq_last_visit', TOKEN = 'vitaiq_admin_token'
const GAP = 30 * 60e3

export function visitorId() {
  try {
    let id = localStorage.getItem(ID)
    if (!/^[a-z0-9]{16}$/.test(id || '')) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('')
      localStorage.setItem(ID, id)
    }
    return id
  } catch { return null } // storage blocked: can't tell visits apart, so don't count
}

// Automated browsers, and scanners that say "iPhone" while running on something else
const isRobot = () => navigator.webdriver || (/iPhone/.test(navigator.userAgent) && !/iPhone/.test(navigator.platform || 'iPhone'))

function report() {
  if (document.visibilityState !== 'visible' || isRobot()) return
  const id = visitorId()
  if (!id) return
  try {
    const now = Date.now()
    if (now - Number(localStorage.getItem(LAST) || 0) < GAP) { localStorage.setItem(LAST, now); return }
    localStorage.setItem(LAST, now)
    let ref = ''
    try { ref = new URL(document.referrer).hostname } catch {}
    fetch('/api/visit', {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ref, touch: navigator.maxTouchPoints > 1 }),
    }).then(r => { if (!r.ok) localStorage.removeItem(LAST) }, () => localStorage.removeItem(LAST))
  } catch {}
}

export function countVisits() {
  report()
  document.addEventListener('visibilitychange', report) // app reopened from the Home Screen later on
}

// ── Admin → Visitors ──
export const adminToken = {
  get: () => { try { return sessionStorage.getItem(TOKEN) || '' } catch { return '' } },
  set: t => { try { sessionStorage.setItem(TOKEN, t) } catch {} },
}

async function stats(options = {}) {
  const res = await fetch('/api/visitor-stats', { ...options, headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken.get() } })
  if (!res.ok) throw new Error(res.status === 401 ? 'login' : `Visitor stats unavailable (${res.status})`)
  return res.json()
}
export const loadVisits = () => stats()
export const markMine = (id, mine) => stats({ method: 'POST', body: JSON.stringify({ id, mine }) })
