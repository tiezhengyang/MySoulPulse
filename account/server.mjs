#!/usr/bin/env node
// MSP 账户模块（一期 · 本地测试模式）· 2026-12-24 · 缺陷修复师
// 工单 MSP-T0-1223-S5。纯 Node 内置模块，零第三方依赖。
// 硬口径（O记裁定）：
//   ① 仅回环地址测试模式（绑 127.0.0.1 + Host 头校验）；虚构资料；零短信零邮件（验证码 mock：写日志+开发态回显）。
//   ② 注册=邮箱/手机+验证码+设密码；登录=密码或验证码；退出即会话失效；刷新保持会话（HttpOnly cookie）。
//   ③ 入账接口定死（B 裁定）：下单服务端登录态绑定账户；存档位/金额/币种；待付单按账户+档位去重；
//      仅支付模块核实成功后服务端调 grantOnce(orderId)，买家与权益一律从订单读，拒前端指定账户或时长；
//      模拟查单（/api/mock/*）与正式验签（pay-formal-STUB.mjs，本地禁用）分开；
//      同一同步临界区内更新支付状态+唯一订单流水并原子落盘，重试不重复入账；模拟库独立隔离（data/mock-pay/）。
'use strict';
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(__dir, 'data');
const MOCK_DIR = path.join(DATA, 'mock-pay');          // 模拟支付独立隔离库
const HOST = '127.0.0.1';
const PORT = Number(process.env.MSP_ACCOUNT_PORT || 8797);
const CODE_TTL_S = 300;                                 // 验证码限时 5 分钟
const SESSION_TTL_MS = 30 * 86400e3;
const BUILD = 'msp-account-1224.r2';

// ── 套餐基线（价格口径沿用 S5 原单，最终以工程师 RMB 基线为准；币种 CNY）──
const PLANS = {
  SUB_2H:  { id: 'SUB_2H',  kind: 'subscription', label: '30 天套餐 · 2 小时',  hours: 2,  days: 30, amount: 199, currency: 'CNY' },
  SUB_6H:  { id: 'SUB_6H',  kind: 'subscription', label: '30 天套餐 · 6 小时',  hours: 6,  days: 30, amount: 599, currency: 'CNY' },
  SUB_12H: { id: 'SUB_12H', kind: 'subscription', label: '30 天套餐 · 12 小时', hours: 12, days: 30, amount: 999, currency: 'CNY' },
  BOOST_1H:{ id: 'BOOST_1H',kind: 'boost',        label: '加油包 · 永久 1 小时', hours: 1,  days: 0,  amount: 159, currency: 'CNY' },
};

fs.mkdirSync(MOCK_DIR, { recursive: true });
const FILES = {
  accounts: path.join(DATA, 'accounts.json'),
  orders: path.join(DATA, 'orders.json'),
  sessions: path.join(DATA, 'sessions.json'),
  codes: path.join(DATA, 'codes.json'),
  mockPay: path.join(MOCK_DIR, 'ledger.json'),         // 与业务库物理分目录=独立隔离
};
const DB = {};
for (const [k, f] of Object.entries(FILES)) {
  try { DB[k] = JSON.parse(fs.readFileSync(f, 'utf8')); }
  catch { DB[k] = k === 'accounts' || k === 'orders' || k === 'sessions' ? {} : {}; }
}
// accounts: {account: {id, account, kind, pass:{salt,hash}, created_at, subscription|null, boost_total_hours, grant_journal[]}}
// orders:   {order_id: {id, account, plan_id, kind, label, hours, days, amount, currency, status, created_at, paid_at}}
// sessions: {token: {account, created_at, expires_at}}
// codes:    {codeKey: {account, purpose, code_hash, salt, expires_at, used}}
const LOG_PATH = path.join(__dir, 'account-module.log');
function log(...a) {
  const line = `[${new Date().toISOString()}] ${a.join(' ')}`;
  console.log(line);
  try { fs.appendFileSync(LOG_PATH, line + '\n'); } catch {}
}

// ── 工具 ──
const nowIso = () => new Date().toISOString();
function newId(prefix) { return `${prefix}_${crypto.randomBytes(8).toString('hex')}`; }
function hashPwd(pwd, salt) { return crypto.scryptSync(pwd, salt, 32).toString('hex'); }
function hashCode(code, salt) { return crypto.scryptSync(String(code), salt, 32).toString('hex'); }
function maskAccount(acc) {
  if (acc.includes('@')) {
    const [u, d] = acc.split('@');
    return (u.slice(0, 1) + '***' + (u.length > 1 ? '@' + d : '@' + d));
  }
  return acc.slice(0, 3) + '****' + acc.slice(-4);      // 手机 138****0001
}
function accountKind(acc) { return acc.includes('@') ? 'email' : 'phone'; }
function validAccount(acc) {
  if (accountKind(acc) === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(acc);
  return /^1[3-9]\d{9}$/.test(acc);                     // 手机=大陆 11 位（仅本地校验，不发消息）
}
function normAccount(a) { return String(a || '').trim().toLowerCase(); }
// 原子落盘（tmp+rename）；同临界区多文件=「同一事务」等价（单线程同步段内完成全部变更+落盘）
function saveAll(...keys) {
  for (const k of keys) {
    const tmp = FILES[k] + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(DB[k], null, 1));
    fs.renameSync(tmp, FILES[k]);
  }
}

// ── HTTP 基础 ──
const ALLOW_ORIGIN_RE = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/;
function send(res, code, obj, req) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let buf = '';
    req.on('data', c => { buf += c; if (buf.length > 64e3) { reject(new Error('body_too_big')); req.destroy(); } });
    req.on('end', () => { try { resolve(buf ? JSON.parse(buf) : {}); } catch { reject(new Error('bad_json')); } });
    req.on('error', reject);
  });
}
function cookie(req, name) {
  const h = req.headers.cookie || '';
  for (const p of h.split(/;\s*/)) { const i = p.indexOf('='); if (i > 0 && p.slice(0, i) === name) return decodeURIComponent(p.slice(i + 1)); }
  return null;
}
function sessionAccount(req) {
  const tok = cookie(req, 'msp_session');
  if (!tok) return null;
  const s = DB.sessions[tok];
  if (!s) return null;
  if (Date.now() > s.expires_at) { delete DB.sessions[tok]; saveAll('sessions'); return null; }
  return s.account;
}
function setSession(res, account) {
  const tok = crypto.randomBytes(24).toString('hex');
  DB.sessions[tok] = { account, created_at: nowIso(), expires_at: Date.now() + SESSION_TTL_MS };
  saveAll('sessions');
  res.setHeader('Set-Cookie', `msp_session=${tok}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_TTL_MS / 1000 | 0}`);
  return tok;
}

// ── 验证码（mock：本地生成，写日志+开发态回显；绑账号+用途+限时+一次有效）──
function issueCode(account, purpose) {
  const code = String(crypto.randomInt(100000, 1e6));
  const salt = crypto.randomBytes(8).toString('hex');
  const key = `${account}|${purpose}`;
  DB.codes[key] = { account, purpose, code_hash: hashCode(code, salt), salt, expires_at: Date.now() + CODE_TTL_S * 1000, used: false };
  saveAll('codes');
  log(`[mock-code] 开发态验证码 account=${account} purpose=${purpose} code=${code} ttl=${CODE_TTL_S}s（本地 mock，零短信零邮件）`);
  return code;
}
function consumeCode(account, purpose, code) {
  const key = `${account}|${purpose}`;
  const c = DB.codes[key];
  if (!c || c.used) return { ok: false, err: '验证码已使用或不存在（一次有效）' };
  if (Date.now() > c.expires_at) { delete DB.codes[key]; saveAll('codes'); return { ok: false, err: '验证码已过期' }; }
  if (hashCode(code, c.salt) !== c.code_hash) return { ok: false, err: '验证码错误' };
  c.used = true; saveAll('codes');                       // 校验通过即置一次有效
  return { ok: true };
}

// ── 入账核心（B 裁定）：仅支付模块核实成功后由服务端调用；买家与权益一律从订单读 ──
function grantOnce(orderId) {
  const ord = DB.orders[orderId];
  if (!ord) return { ok: false, err: 'order_not_found' };
  const user = DB.accounts[ord.account];                 // 买家从订单读，绝不从请求读
  if (!user) return { ok: false, err: 'account_not_found' };
  if (user.grant_journal.includes(orderId)) { log(`[grant] 幂等跳过 order=${orderId}（流水已有，重试不重复入账）`); return { ok: true, granted: false, reason: 'duplicate' }; }
  if (ord.kind === 'subscription') {
    const alive = user.subscription && Date.parse(user.subscription.expires_at) > Date.now();
    const from = alive ? Date.parse(user.subscription.expires_at) : Date.now();
    user.subscription = { plan_id: ord.plan_id, label: ord.label, hours: (user.subscription ? user.subscription.hours : 0) + ord.hours, started_at: user.subscription ? user.subscription.started_at : nowIso(), expires_at: new Date(from + ord.days * 86400e3).toISOString(), days: ord.days };
  } else {
    user.boost_total_hours = (user.boost_total_hours || 0) + ord.hours;  // 永久分账，无到期
    user.boost_entries = user.boost_entries || [];
    user.boost_entries.push({ order_id: orderId, hours: ord.hours, granted_at: nowIso() });
  }
  ord.status = 'paid'; ord.paid_at = nowIso();
  user.grant_journal.push(orderId);
  saveAll('accounts', 'orders');                          // 同一临界区：支付状态+权益+唯一流水一起落盘
  log(`[grant] 入账成功 account=${maskAccount(ord.account)} order=${orderId} plan=${ord.plan_id} hours=${ord.hours}`);
  return { ok: true, granted: true };
}
// 模拟查单核实：核商户/订单/金额/币种/成功态。正式验签=pay-formal-STUB.mjs（本地禁用，分开）。
function verifyMockPay(payId) {
  const p = DB.mockPay[payId];
  if (!p) return { ok: false, err: 'pay_not_found' };
  if (p.merchant !== 'mock') return { ok: false, err: 'merchant_invalid' };
  if (p.status !== 'success') return { ok: false, err: 'pay_not_success' };
  const ord = DB.orders[p.order_id];
  if (!ord) return { ok: false, err: 'order_not_found' };
  if (ord.amount !== p.amount || ord.currency !== p.currency) return { ok: false, err: 'amount_currency_mismatch' };
  return { ok: true, order_id: p.order_id };
}

// ── 路由 ──
async function route(req, res) {
  const u = new URL(req.url, `http://${req.headers.host || HOST}`);
  const p = u.pathname, m = req.method;
  const body = (m === 'POST') ? await readBody(req) : {};

  if (m === 'GET' && p === '/api/health') return send(res, 200, { ok: true, build: BUILD, mode: 'loopback-test-only' }, req);

  if (m === 'GET' && p === '/api/plans') return send(res, 200, { ok: true, plans: Object.values(PLANS) }, req);

  if (m === 'POST' && p === '/api/code/send') {
    const acc = normAccount(body.account); const purpose = body.purpose;
    if (!validAccount(acc)) return send(res, 400, { ok: false, err: '账号需为邮箱或 11 位手机号' }, req);
    if (!['register', 'login'].includes(purpose)) return send(res, 400, { ok: false, err: 'purpose 仅 register|login' }, req);
    if (purpose === 'register' && DB.accounts[acc]) return send(res, 409, { ok: false, err: '该账号已注册' }, req);
    const code = issueCode(acc, purpose);
    return send(res, 200, { ok: true, ttl_s: CODE_TTL_S, dev_code: code /* 开发态回显；正式环境走短信/邮件通道，本地禁用 */ }, req);
  }

  if (m === 'POST' && p === '/api/register') {
    const acc = normAccount(body.account);
    const { code, password } = body;
    if (!validAccount(acc)) return send(res, 400, { ok: false, err: '账号需为邮箱或 11 位手机号' }, req);
    if (DB.accounts[acc]) return send(res, 409, { ok: false, err: '该账号已注册' }, req);
    if (typeof password !== 'string' || password.length < 8) return send(res, 400, { ok: false, err: '密码至少 8 位' }, req);
    const cc = consumeCode(acc, 'register', code);
    if (!cc.ok) return send(res, 400, { ok: false, err: cc.err }, req);
    const salt = crypto.randomBytes(16).toString('hex');
    DB.accounts[acc] = { id: newId('usr'), account: acc, kind: accountKind(acc), pass: { salt, hash: hashPwd(password, salt) }, created_at: nowIso(), subscription: null, boost_total_hours: 0, boost_entries: [], grant_journal: [] };
    saveAll('accounts');
    setSession(res, acc);
    log(`[auth] 注册成功 account=${maskAccount(acc)} kind=${accountKind(acc)}`);
    return send(res, 200, { ok: true, account_masked: maskAccount(acc) }, req);
  }

  if (m === 'POST' && p === '/api/login') {
    const acc = normAccount(body.account);
    const user = DB.accounts[acc];
    if (!user) return send(res, 401, { ok: false, err: '账号或密码错误' }, req);
    if (body.password !== undefined) {
      const ok = crypto.timingSafeEqual(Buffer.from(hashPwd(String(body.password), user.pass.salt), 'hex'), Buffer.from(user.pass.hash, 'hex'));
      if (!ok) return send(res, 401, { ok: false, err: '账号或密码错误' }, req);
    } else if (body.code !== undefined) {
      const cc = consumeCode(acc, 'login', body.code);
      if (!cc.ok) return send(res, 401, { ok: false, err: cc.err }, req);
    } else return send(res, 400, { ok: false, err: '需 password 或 code' }, req);
    setSession(res, acc);
    log(`[auth] 登录成功 account=${maskAccount(acc)} 方式=${body.password !== undefined ? '密码' : '验证码'}`);
    return send(res, 200, { ok: true, account_masked: maskAccount(acc) }, req);
  }

  // 以下需登录态（/api/mock/notify 除外=支付方回调模拟：不带买家会话，买家与权益仍从订单读）
  const authed = sessionAccount(req);
  const needAuth = ['/api/me', '/api/logout', '/api/mock/pay'].includes(p) || p.startsWith('/api/orders');
  if (needAuth && !authed) return send(res, 401, { ok: false, err: 'not_logged_in' }, req);
  const user = authed ? DB.accounts[authed] : null;

  if (m === 'POST' && p === '/api/logout') {
    const tok = cookie(req, 'msp_session');
    if (tok) { delete DB.sessions[tok]; saveAll('sessions'); }   // 退出即会话失效
    res.setHeader('Set-Cookie', 'msp_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
    log(`[auth] 退出 account=${maskAccount(authed)}`);
    return send(res, 200, { ok: true }, req);
  }

  if (m === 'GET' && p === '/api/me') {
    const sub = user.subscription ? { ...user.subscription } : null;
    if (sub) {
      sub.remaining_seconds = Math.max(0, Math.round((Date.parse(sub.expires_at) - Date.now()) / 1000));
      sub.expired = sub.remaining_seconds <= 0;
    }
    return send(res, 200, {
      ok: true, account_masked: maskAccount(user.account), account_kind: user.kind, created_at: user.created_at,
      subscription: sub || { hours: 0, remaining_seconds: 0, expires_at: null, expired: false },   // 空账户显示零
      boost: { total_hours: user.boost_total_hours || 0, entries: user.boost_entries || [] },       // 永久分账
      orders: Object.values(DB.orders).filter(o => o.account === authed).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 20),
      cross_end_note: '桌面端与网页端共用账户：仅本地测试、跨端未验',
    }, req);
  }

  // 下单：服务端登录态绑定账户（拒前端传 account）；存档位/金额/币种；待付单按账户+档位去重
  if (m === 'POST' && p === '/api/orders') {
    if (body.account !== undefined || body.user_id !== undefined || body.hours !== undefined)
      return send(res, 400, { ok: false, err: '拒前端指定账户或时长：下单只收 plan_id，买家与权益由服务端/订单定' }, req);
    const plan = PLANS[body.plan_id];
    if (!plan) return send(res, 400, { ok: false, err: 'plan_id 无效' }, req);
    const dup = Object.values(DB.orders).find(o => o.account === authed && o.plan_id === plan.id && o.status === 'pending');
    if (dup) { log(`[order] 去重复用待付单 account=${maskAccount(authed)} plan=${plan.id} order=${dup.id}`); return send(res, 200, { ok: true, dedup: true, order: dup }, req); }
    const ord = { id: newId('ord'), account: authed /* 服务端登录态绑定 */, plan_id: plan.id, kind: plan.kind, label: plan.label, hours: plan.hours, days: plan.days, amount: plan.amount, currency: plan.currency, status: 'pending', created_at: nowIso(), paid_at: null };
    DB.orders[ord.id] = ord; saveAll('orders');
    log(`[order] 新建待付单 account=${maskAccount(authed)} plan=${plan.id} amount=${plan.amount} ${plan.currency} order=${ord.id}`);
    return send(res, 201, { ok: true, order: ord }, req);
  }
  if (m === 'GET' && p === '/api/orders') {
    return send(res, 200, { ok: true, orders: Object.values(DB.orders).filter(o => o.account === authed) }, req);
  }

  // ── 模拟支付（独立隔离库；模拟查单与正式验签分开）──
  if (m === 'POST' && p === '/api/mock/pay') {
    if (body.account !== undefined || body.hours !== undefined) return send(res, 400, { ok: false, err: '拒前端指定账户或时长' }, req);
    const ord = DB.orders[body.order_id];
    if (!ord) return send(res, 404, { ok: false, err: 'order_not_found' }, req);
    if (ord.account !== authed) return send(res, 403, { ok: false, err: '订单不属于当前登录账户' }, req);
    const result = body.result === 'fail' ? 'failed' : 'success';
    const pay = { pay_id: newId('pay'), order_id: ord.id, amount: ord.amount, currency: ord.currency, merchant: 'mock', status: result, created_at: nowIso() };
    DB.mockPay[pay.pay_id] = pay; saveAll('mockPay');     // 失败支付也留模拟单证，但核实关卡会拦下
    log(`[mock-pay] 模拟收银 order=${ord.id} result=${result} pay=${pay.pay_id}`);
    return send(res, 201, { ok: true, pay_id: pay.pay_id, status: pay.status }, req);
  }
  if (m === 'POST' && p === '/api/mock/notify') {
    if (body.account !== undefined || body.user_id !== undefined || body.hours !== undefined)
      return send(res, 400, { ok: false, err: '拒前端指定账户或时长：通知只收 pay_id，买家与权益从订单读' }, req);
    const v = verifyMockPay(body.pay_id);                 // 模拟核实：核商户/订单/金额/币种/成功态
    if (!v.ok) { log(`[notify] 核实未过 pay=${body.pay_id} err=${v.err}`); return send(res, 422, { ok: false, stage: 'verify', err: v.err }, req); }
    const g = grantOnce(v.order_id);                      // 同一临界区：支付状态+权益+唯一流水
    return send(res, g.ok ? 200 : 422, g.ok ? { ok: true, granted: g.granted, reason: g.reason || null } : { ok: false, stage: 'grant', err: g.err }, req);
  }

  return send(res, 404, { ok: false, err: 'not_found' }, req);
}

const server = http.createServer(async (req, res) => {
  // 仅回环地址测试模式
  const rip = (req.socket.remoteAddress || '').replace('::ffff:', '');
  const hostOk = ALLOW_ORIGIN_RE.test(`http://${(req.headers.host || '').split(':')[0]}`);
  if (!['127.0.0.1', '::1'].includes(rip) || !hostOk) {
    return send(res, 403, { ok: false, err: 'loopback_test_only' });
  }
  const origin = req.headers.origin;
  if (origin && ALLOW_ORIGIN_RE.test(origin)) {           // 仅放行回环页面源
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  }
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  try { await route(req, res); }
  catch (e) { log('[err]', e.message); send(res, e.message === 'bad_json' ? 400 : 500, { ok: false, err: e.message }, req); }
});
server.listen(PORT, HOST, () => log(`[boot] MSP 账户模块 ${BUILD} 监听 http://${HOST}:${PORT} （仅回环 · 本地测试模式）`));
