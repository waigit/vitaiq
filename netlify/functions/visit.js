// VitaIQ — counts a visit (called by src/lib/visits.js once per visit). See netlify/lib/visitStore.js
// for exactly what is kept. Entries older than 90 days are deleted.
// The log lines are read by the 9:05 pm site check to report the day's visitors (Netlify keeps logs ~24 h):
//   visit who=other|mine id=<first 6 of the random id> country=MY device=iPhone from=direct
//   visit-skipped bot
import { visitStore, visitKey, dayMYT, KEEP_DAYS, VISITOR_ID } from '../lib/visitStore.js'

const BOT = /(?<!cu)bot|crawl|spider|slurp|headless|lighthouse|preview|monitor/i // (Cubot is a phone brand)
const empty = status => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } })

function deviceOf(ua, touch) {
  if (/iPhone|iPod/.test(ua)) return 'iPhone'
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && touch)) return 'iPad' // iPads introduce themselves as Macs
  if (/Android/.test(ua)) return 'Android'
  if (/Macintosh/.test(ua)) return 'Mac'
  if (/Windows/.test(ua)) return 'Windows'
  if (/Linux|CrOS/.test(ua)) return 'Linux'
  return 'Other'
}

async function sweep(store) {
  const oldest = dayMYT(Date.now() - KEEP_DAYS * 864e5)
  const { directories } = await store.list({ prefix: 'visits/', directories: true })
  for (const dir of directories.filter(d => d.split('/')[1] < oldest).slice(0, 5)) {
    const { blobs } = await store.list({ prefix: `${dir.replace(/\/$/, '')}/` })
    for (const { key } of blobs.slice(0, 200)) await store.delete(key)
  }
}

export default async (req, context) => {
  if (req.method !== 'POST') return empty(405)
  const site = new URL(req.url).host
  let origin = ''
  try { origin = new URL(req.headers.get('origin')).host } catch {}
  if (origin !== site) return empty(403) // only VitaIQ's own pages may report a visit

  const ua = req.headers.get('user-agent') || ''
  if (!/^Mozilla\/5\.0 \(/.test(ua) || BOT.test(ua)) { console.log('visit-skipped bot'); return empty(204) }

  let body = {}
  try { body = JSON.parse((await req.text()).slice(0, 500)) || {} } catch {}
  if (!VISITOR_ID.test(body.id || '')) return empty(400)

  const cc = context?.geo?.country?.code
  const country = /^[A-Z]{2}$/.test(cc || '') ? cc : '--'
  const device = deviceOf(ua, !!body.touch)
  const ref = /^[a-z0-9.-]{1,60}$/.test(body.ref || '') && body.ref !== site ? body.ref : ''

  const store = visitStore(context)
  await store.set(visitKey({ now: Date.now(), id: body.id, country, device, ref }), '1', { onlyIfNew: true })
  const mine = await store.get(`owner/${body.id}`).catch(() => null)
  console.log(`visit who=${mine ? 'mine' : 'other'} id=${body.id.slice(0, 6)} country=${country} device=${device} from=${ref || 'direct'}`)

  if (Math.random() < 0.05) {
    const job = sweep(store).catch(e => console.warn('visit sweep:', e.message))
    if (context?.waitUntil) context.waitUntil(job); else await job
  }
  return empty(204)
}
