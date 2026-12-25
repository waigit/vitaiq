// VitaIQ — where visits are kept (Netlify Blobs, store "vitaiq-visits").
// Every visit is its own tiny entry and everything about it is in the key, so two people arriving at
// once can never overwrite each other, and the stats page only has to list keys.
//   visits/<YYYY-MM-DD, Malaysia>/<epoch minute>_<random visitor id>_<country>_<device>_<referring site>
//   owner/<visitor id>   ← devices Wai Git marked as his own in Admin → Visitors
// Never stored: IP address, health data, exact location, full browser string.
import { getStore } from '@netlify/blobs'

export const KEEP_DAYS = 90
export const VISITOR_ID = /^[a-z0-9]{16}$/
export const DEVICES = ['iPhone', 'iPad', 'Android', 'Mac', 'Windows', 'Linux', 'Other']

// Deploy previews get their own store so test visits never mix with real ones
export const visitStore = context => getStore({
  name: !context?.deploy?.context || context.deploy.context === 'production' ? 'vitaiq-visits' : 'vitaiq-visits-preview',
  region: 'ap-southeast-1', consistency: 'strong',
})

export const dayMYT = ms => new Date(ms + 8 * 3600e3).toISOString().slice(0, 10)

export const visitKey = ({ now, id, country, device, ref }) =>
  `visits/${dayMYT(now)}/${Math.floor(now / 60e3)}_${id}_${country}_${device}_${ref}`

export function parseVisitKey(key) {
  const m = /^visits\/(\d{4}-\d\d-\d\d)\/(\d+)_([a-z0-9]{16})_([A-Z]{2}|--)_([A-Za-z]+)_(.*)$/.exec(key)
  return m && { day: m[1], t: Number(m[2]) * 60e3, id: m[3], country: m[4], device: m[5], ref: m[6] }
}
