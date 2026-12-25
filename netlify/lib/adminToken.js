// VitaIQ — short-lived admin pass. admin-auth hands one out after a correct password;
// visitor-stats checks it. Signed with ADMIN_PASSWORD, so nothing extra has to be set up,
// and changing the password cancels every pass already given out.
import { createHmac, timingSafeEqual } from 'node:crypto'

const HOURS = 12
const sign = (exp, secret) => createHmac('sha256', secret).update(`vitaiq-admin:${exp}`).digest('hex')

export function makeToken(secret, now = Date.now()) {
  const exp = now + HOURS * 3600e3
  return `${exp}.${sign(exp, secret)}`
}

export function checkToken(token, secret, now = Date.now()) {
  const m = /^(\d{13})\.([0-9a-f]{64})$/.exec(token || '')
  if (!secret || !m || Number(m[1]) < now) return false
  return timingSafeEqual(Buffer.from(m[2]), Buffer.from(sign(m[1], secret)))
}
