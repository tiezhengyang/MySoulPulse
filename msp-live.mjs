// T-MSP-VLIVE-1229 · Local-only proxy hook for the real-time interactive host session
// used by web/msp-studio-virtual-live.html. Follows the msp-gen.mjs pattern:
// credentials come from the backend environment (or a key file) and are never
// logged, echoed, or sent to the page. The upstream service/model name is set
// ONLY here in backend config — it must never appear on any page.
// Not wired into server.mjs; run standalone, e.g.:
//   MSP_LIVE_SESSION_URL=... MSP_LIVE_ACCESS_TOKEN=... node msp-live.mjs
import http from 'node:http'
import { readFileSync } from 'node:fs'

const port = Number(process.env.MSP_LIVE_PORT || 8918)
const sessionUrl = (process.env.MSP_LIVE_SESSION_URL || '').trim()
const keyFile = process.env.MSP_LIVE_KEY_FILE || ''
const token = (process.env.MSP_LIVE_ACCESS_TOKEN || (keyFile ? readFileSync(keyFile, 'utf8') : '')).trim()
const configured = Boolean(sessionUrl && token)
const originOk = o => /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(o || '')

const send = (res, obj, status = 200, origin = '') => {
  const headers = { 'Content-Type': 'application/json' }
  if (originOk(origin)) headers['Access-Control-Allow-Origin'] = origin
  res.writeHead(status, headers)
  res.end(JSON.stringify(obj))
}

function readBody(req) {
  return new Promise((ok, fail) => {
    let size = 0, buf = []
    req.on('data', c => { if ((size += c.length) > 32768) { fail(Error('too large')); req.destroy() } else buf.push(c) })
    req.on('end', () => ok(Buffer.concat(buf).toString()))
    req.on('error', fail)
  })
}

http.createServer((req, res) => {
  const origin = req.headers.origin || ''
  if (req.method === 'OPTIONS') {
    const headers = { 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600' }
    if (originOk(origin)) headers['Access-Control-Allow-Origin'] = origin
    res.writeHead(204, headers)
    return res.end()
  }
  const path = new URL(req.url, 'http://127.0.0.1').pathname
  if (path === '/msp-live/health' && req.method === 'GET') return send(res, { ok: true, configured }, 200, origin)
  if (path !== '/msp-live/start') return send(res, { ok: false, error: 'not found' }, 404, origin)
  if (req.method !== 'POST') return send(res, { ok: false, error: 'method not allowed' }, 405, origin)
  if (!originOk(origin)) return send(res, { ok: false, error: '只接受本机页面调用' }, 403, origin)
  if (!configured) return send(res, {
    ok: false, code: 'not_configured',
    error: '实时数字人未接通：需后台注入 MSP_LIVE_SESSION_URL 与 MSP_LIVE_ACCESS_TOKEN（或 MSP_LIVE_KEY_FILE）后重启本服务。'
  }, 503, origin)
  readBody(req).then(async () => {
    // Upstream session handshake; body kept opaque so no credential or model name round-trips to the page.
    const r = await fetch(sessionUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: '{}',
      redirect: 'error',
      signal: AbortSignal.timeout(15000)
    })
    const json = await r.json().catch(() => ({}))
    if (!r.ok) return send(res, { ok: false, error: String(json?.error?.message || ('HTTP ' + r.status)).slice(0, 200) }, 502, origin)
    const out = { ok: true, session: {} }
    if (json.id || json.session_id) out.session.id = String(json.id || json.session_id).slice(0, 80)
    if (typeof json.endpoint === 'string') out.session.endpoint = json.endpoint.slice(0, 200)
    send(res, out, 200, origin)
  }).catch(err => send(res, { ok: false, error: String(err && err.message || err).slice(0, 200) }, 502, origin))
}).listen(port, '127.0.0.1', () => console.log('MSP live session helper ' + port + ' configured=' + configured))
