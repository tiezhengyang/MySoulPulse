// Local-only helper for the 视频生成 dialog on msp-studio-virtual.html.
// It writes text (script + storyboard) through a chat model and nothing else.
// The API key is read from the environment or the key file reported by
// openbot.list_api_keys; it is never logged, echoed, or sent to the page.
import http from 'node:http'
import {readFileSync} from 'node:fs'
import {spawn} from 'node:child_process'

const port = Number(process.env.MSP_GEN_PORT || 8916)
const base = (process.env.MSP_GEN_BASE || 'https://api.apimart.ai/v1').replace(/\/+$/, '')
const model = process.env.MSP_GEN_MODEL || 'deepseek-flash'
const proxy = process.env.MSP_GEN_PROXY || ''
const keyFile = process.env.MSP_GEN_KEY_FILE || ''
const key = (process.env.APIMART || (keyFile ? readFileSync(keyFile, 'utf8') : '')).trim()
const originOk = o => /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(o || '')

const RULE = '硬性要求：视频首帧与尾帧必须是完全相同的一张人物图（无缝循环），只允许中间段变化；时长不限。'
const RULE_EN = 'Hard rule: the first and last frame must be the exact same portrait frame (seamless loop); only the middle may change; any length.'
const SYSTEM = {
 script: mode => mode === 'en'
  ? `You are a script writer for looping virtual-host livestream clips. Rewrite the user's rough idea into a ready-to-use video generation script. ${RULE_EN} Output the script only, under 220 words.`
  : `你是直播带货虚拟人的循环短视频脚本助手。把用户的粗略描述改写成可直接投给视频生成模型的脚本。${RULE}只输出脚本本身，不超过300字。`,
 preview: mode => mode === 'en'
  ? `You are a storyboard writer for looping virtual-host clips. Output a storyboard preview with these sections: [First frame] the fixed portrait (identical to the last frame); [Middle] short timed beats; [Last frame] back to the exact first frame; [Prompt tip] one line for the video generator. ${RULE_EN} Output the storyboard only.`
  : `你是直播带货虚拟人循环短视频的分镜编剧。输出分镜预览，按以下小节：【首帧】固定人物图（与尾帧完全相同）；【中段】按时间顺序的简短镜头；【尾帧】回到首帧同一画面；【生成提示】给视频生成工具的一句话。${RULE}只输出分镜本身。`
}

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

function parseResponse(json) {
 const out = json?.choices?.[0]?.message?.content
 if (typeof out === 'string' && out.trim()) return out.trim().slice(0, 8000)
 throw Error('模型未返回内容')
}

function friendly(raw) {
 const msg = String(raw).slice(0, 200)
 if (/insufficient balance/i.test(msg)) return '渠道余额不足：需要充值后才能真实生成，本次未扣款。'
 if (/model|not found|unsupported/i.test(msg)) return `模型名不可用：${model}。请确认渠道支持该型号。`
 return msg
}

// node fetch reaches the gateway directly or via NODE_USE_ENV_PROXY; curl is the fallback.
function viaCurl(prompt) {
 return new Promise((ok, fail) => {
  // The key and proxy travel through curl's config on fd 3, never argv or logs.
  const config = (proxy ? `proxy = ${proxy}\n` : '') + `header = "Authorization: Bearer ${key}"\n`
  const child = spawn('/usr/bin/curl', ['-sS', '-m', '60', '-K', '/dev/fd/3', '-X', 'POST', base + '/chat/completions',
   '-H', 'Content-Type: application/json', '-d', '@-'], { env: { ...process.env }, stdio: ['pipe', 'pipe', 'pipe', 'pipe'] })
  let out = '', err = '', done = false
  const timer = setTimeout(() => { if (!done) { done = true; child.kill(); fail(Error('timeout')) } }, 65000)
  child.stdout.on('data', d => { out += d })
  child.stderr.on('data', d => { err += d })
  child.on('error', e => { if (!done) { done = true; clearTimeout(timer); fail(e) } })
  child.on('close', code => {
   if (done) return
   done = true; clearTimeout(timer)
   if (code !== 0) return fail(Error(err.slice(0, 160) || 'curl exit ' + code))
   try {
    const json = JSON.parse(out)
    if (json.error) return fail(Error(json.error.message || 'gateway error'))
    ok(parseResponse(json))
   } catch (e) { fail(e) }
  })
  child.stdio[3].end(config)
  child.stdin.end(JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], temperature: 0.7, max_tokens: 900 }))
 })
}

async function viaFetch(prompt) {
 const r = await fetch(base + '/chat/completions', {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
  body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], temperature: 0.7, max_tokens: 900 }),
  redirect: 'error',
  signal: AbortSignal.timeout(60000)
 })
 const json = await r.json().catch(() => ({}))
 if (!r.ok) throw Error(json?.error?.message || 'HTTP ' + r.status)
 return parseResponse(json)
}

let busy = false
http.createServer((req, res) => {
 const origin = req.headers.origin || ''
 if (req.method === 'OPTIONS') {
  const headers = { 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600' }
  if (originOk(origin)) headers['Access-Control-Allow-Origin'] = origin
  res.writeHead(204, headers)
  return res.end()
 }
 const path = new URL(req.url, 'http://127.0.0.1').pathname
 if (path !== '/msp-gen') return send(res, { ok: false, error: 'not found' }, 404, origin)
 if (req.method !== 'POST') return send(res, { ok: false, error: 'method not allowed' }, 405, origin)
 if (!originOk(origin)) return send(res, { ok: false, error: '只接受本机页面调用' }, 403, origin)
 if (!key) return send(res, { ok: false, error: '缺少密钥：请用 APIMART 或 MSP_GEN_KEY_FILE 指定 openbot 已有密钥后重启本服务。' }, 401, origin)
 if (busy) return send(res, { ok: false, error: '上一个生成还在进行，请稍候。' }, 429, origin)
 busy = true
 readBody(req).then(raw => {
  const data = JSON.parse(raw)
  const mode = data.mode, text = typeof data.text === 'string' ? data.text.trim().slice(0, 2000) : ''
  const lang = data.lang === 'en' ? 'en' : 'zh'
  if (!['script', 'preview'].includes(mode) || !text) throw Error('参数不合法')
  const prompt = SYSTEM[mode](lang) + (mode === 'preview' && typeof data.script === 'string' && data.script.trim()
   ? `\n\n用户描述：\n${text}\n\n已优化脚本：\n${data.script.trim().slice(0, 2000)}`
   : `\n\n用户描述：\n${text}`)
  return (proxy ? viaCurl(prompt) : viaFetch(prompt).catch(() => viaCurl(prompt))).then(out => {
   send(res, { ok: true, text: out }, 200, origin)
  }, err => send(res, { ok: false, error: friendly(err && err.message || err) }, 502, origin))
 }).catch(() => send(res, { ok: false, error: '请求格式错误' }, 400, origin))
 .finally(() => { busy = false })
}).listen(port, '127.0.0.1', () => console.log('MSP gen helper ' + port + ' model=' + model))
