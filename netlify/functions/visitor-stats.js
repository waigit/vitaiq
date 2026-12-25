// VitaIQ — visitor list for Admin → Visitors. Needs the pass admin-auth gives after the right password.
//   GET                       → { visits: [...], owners: [...], keepDays }
//   POST { id, mine: bool }   → mark / unmark a device as Wai Git's own
import { visitStore, parseVisitKey, VISITOR_ID, KEEP_DAYS, dayMYT } from '../lib/visitStore.js'
import { checkToken } from '../lib/adminToken.js'

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

export default async (req, context) => {
  if (!checkToken(req.headers.get('x-admin-token'), process.env.ADMIN_PASSWORD)) return json(401, { error: 'log in again' })
  const store = visitStore(context)

  if (req.method === 'POST') {
    let body = {}
    try { body = (await req.json()) || {} } catch {}
    if (!VISITOR_ID.test(body.id || '')) return json(400, { error: 'bad id' })
    if (body.mine) await store.set(`owner/${body.id}`, '1'); else await store.delete(`owner/${body.id}`)
    console.log(`visit-owner id=${body.id.slice(0, 6)} mine=${!!body.mine}`) // lets the evening report leave out a device marked after its visit
    return json(200, { ok: true })
  }
  if (req.method !== 'GET') return json(405, { error: 'method not allowed' })

  const [v, o] = await Promise.all([store.list({ prefix: 'visits/' }), store.list({ prefix: 'owner/' })])
  const oldest = dayMYT(Date.now() - KEEP_DAYS * 864e5)
  return json(200, {
    visits: v.blobs.map(b => parseVisitKey(b.key)).filter(x => x && x.day >= oldest),
    owners: o.blobs.map(b => b.key.slice(6)),
    keepDays: KEEP_DAYS,
  })
}
