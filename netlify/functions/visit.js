// VitaIQ — counts a visit (called by src/lib/visits.js once per visit). See netlify/lib/visitStore.js
// for exactly what is kept. Entries older than 90 days are deleted.
// The status code says what kind of visit it was, so the 9:05 pm site check can count the day's visitors
// from Netlify's request log without the admin password:
//   201 someone else, first visit in this 9 pm–9 pm day    200 the same person again
//   202 one of Wai Git's own devices                       204 bot, not counted
import { visitStore, visitKey, parseVisitKey, dayMYT, KEEP_DAYS, VISITOR_ID } from '../lib/visitStore.js'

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

const reportDay = ms => dayMYT(ms + 3 * 3600e3) // days that run 9 pm to 9 pm Malaysia time

async function alreadyHereToday(store, id, now) {
  const lists = await Promise.all([now, now - 864e5].map(ms => store.list({ prefix: `visits/${dayMYT(ms)}/` })))
  return lists.flatMap(l => l.blobs).map(b => parseVisitKey(b.key)).some(v => v && v.id === id && reportDay(v.t) === reportDay(now))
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
  if (!/^Mozilla\/5\.0 \(/.test(ua) || BOT.test(ua)) return empty(204)
  // Security scanners pose as iPhones, but only Chrome-based browsers send sec-ch-ua and no iPhone browser is one
  if (/iPhone|iPad|iPod/.test(ua) && req.headers.get('sec-ch-ua')) return empty(204)

  let body = {}
  try { body = JSON.parse((await req.text()).slice(0, 500)) || {} } catch {}
  if (!VISITOR_ID.test(body.id || '')) return empty(400)

  const cc = context?.geo?.country?.code
  const country = /^[A-Z]{2}$/.test(cc || '') ? cc : '--'
  const device = deviceOf(ua, !!body.touch)
  const ref = /^[a-z0-9.-]{1,60}$/.test(body.ref || '') && body.ref !== site ? body.ref : ''

  const store = visitStore(context), now = Date.now()
  const [mine, again] = await Promise.all([store.get(`owner/${body.id}`), alreadyHereToday(store, body.id, now)])
  await store.set(visitKey({ now, id: body.id, country, device, ref }), '1', { onlyIfNew: true })

  if (Math.random() < 0.05) {
    const job = sweep(store).catch(e => console.warn('visit sweep:', e.message))
    if (context?.waitUntil) context.waitUntil(job); else await job
  }
  return empty(mine ? 202 : again ? 200 : 201)
}
