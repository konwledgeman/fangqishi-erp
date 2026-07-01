import http from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { db, STATUSES, CAUSES, CITIES } from './db.js';
import { verifyPassword, newToken } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const WEB_DIST = path.join(__dirname, '..', 'web', 'dist');
const SESSION_TTL = 7 * 24 * 3600 * 1000; // 7 天

// ---------- 工具 ----------
function send(res, status, body, headers = {}) {
  const data = typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
    ...headers,
  });
  res.end(data);
}
function ok(res, data) { send(res, 200, data); }
function err(res, status, msg) { send(res, status, { error: msg }); }

function readBody(req) {
  return new Promise((resolve, reject) => {
    let buf = '';
    req.on('data', c => { buf += c; if (buf.length > 5e6) reject(new Error('body too large')); });
    req.on('end', () => {
      if (!buf) return resolve({});
      try { resolve(JSON.parse(buf)); } catch { reject(new Error('invalid json')); }
    });
    req.on('error', reject);
  });
}

function authUser(req) {
  const h = req.headers['authorization'] || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) return null;
  const s = db.prepare('SELECT * FROM sessions WHERE token=?').get(token);
  if (!s || s.expires_at < Date.now()) return null;
  return db.prepare('SELECT id,username,name,role FROM users WHERE id=?').get(s.user_id) || null;
}

// ---------- 路由 ----------
const routes = [];
const route = (method, pattern, handler, opts = {}) =>
  routes.push({ method, pattern, handler, ...opts });

// 把 /api/cases/:id 转正则
function compile(pattern) {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:[^/]+/g, m => { keys.push(m.slice(1)); return '([^/]+)'; }) + '$');
  return { re, keys };
}

// --- 登录/会话 ---
route('POST', '/api/login', async (req, res) => {
  const { username, password } = await readBody(req);
  const u = db.prepare('SELECT * FROM users WHERE username=?').get(String(username || ''));
  if (!u || !verifyPassword(password, u.password)) return err(res, 401, '用户名或密码错误');
  const token = newToken();
  db.prepare('INSERT INTO sessions(token,user_id,expires_at) VALUES(?,?,?)')
    .run(token, u.id, Date.now() + SESSION_TTL);
  ok(res, { token, user: { id: u.id, username: u.username, name: u.name, role: u.role } });
});

route('POST', '/api/logout', (req, res, _p, user) => {
  const h = req.headers['authorization'] || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (token) db.prepare('DELETE FROM sessions WHERE token=?').run(token);
  ok(res, { ok: true });
}, { auth: true });

route('GET', '/api/me', (req, res, _p, user) => ok(res, { user }), { auth: true });

// --- 下拉元数据 ---
route('GET', '/api/meta', (req, res) => {
  const entities = db.prepare('SELECT id,name,city,active FROM entities ORDER BY city,name').all();
  ok(res, { statuses: STATUSES, causes: CAUSES, cities: CITIES, entities });
}, { auth: true });

// --- 主体管理 ---
route('GET', '/api/entities', (req, res) =>
  ok(res, db.prepare('SELECT * FROM entities ORDER BY city,name').all()), { auth: true });

route('POST', '/api/entities', async (req, res) => {
  const b = await readBody(req);
  if (!b.name || !b.city) return err(res, 400, '名称和城市必填');
  const info = db.prepare('INSERT INTO entities(name,city,active) VALUES(?,?,?)')
    .run(b.name, b.city, b.active === 0 ? 0 : 1);
  ok(res, { id: info.lastInsertRowid });
}, { auth: true, admin: true });

route('PUT', '/api/entities/:id', async (req, res, p) => {
  const b = await readBody(req);
  db.prepare('UPDATE entities SET name=?,city=?,active=? WHERE id=?')
    .run(b.name, b.city, b.active ? 1 : 0, p.id);
  ok(res, { ok: true });
}, { auth: true, admin: true });

route('DELETE', '/api/entities/:id', (req, res, p) => {
  db.prepare('DELETE FROM entities WHERE id=?').run(p.id);
  ok(res, { ok: true });
}, { auth: true, admin: true });

// --- 案件列表(筛选+分页) ---
route('GET', '/api/cases', (req, res, _p, user, url) => {
  const q = url.searchParams;
  const where = [];
  const args = [];
  if (q.get('city')) { where.push('c.city=?'); args.push(q.get('city')); }
  if (q.get('status')) { where.push('c.status=?'); args.push(q.get('status')); }
  if (q.get('entity_id')) { where.push('c.entity_id=?'); args.push(q.get('entity_id')); }
  if (q.get('cause')) { where.push('c.cause=?'); args.push(q.get('cause')); }
  const kw = (q.get('keyword') || '').trim();
  if (kw) {
    where.push('(c.parties LIKE ? OR c.defendant LIKE ? OR c.case_no LIKE ? OR c.court LIKE ?)');
    const like = `%${kw}%`;
    args.push(like, like, like, like);
  }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const page = Math.max(1, parseInt(q.get('page') || '1', 10));
  const pageSize = Math.min(100, Math.max(1, parseInt(q.get('pageSize') || '20', 10)));
  const total = db.prepare(`SELECT COUNT(*) n FROM cases c ${whereSql}`).get(...args).n;
  const items = db.prepare(
    `SELECT c.*, e.name AS entity_name
     FROM cases c LEFT JOIN entities e ON e.id=c.entity_id
     ${whereSql} ORDER BY c.updated_at DESC, c.id DESC LIMIT ? OFFSET ?`
  ).all(...args, pageSize, (page - 1) * pageSize);
  ok(res, { total, page, pageSize, items });
}, { auth: true });

// --- 案件详情(含进展) ---
route('GET', '/api/cases/:id', (req, res, p) => {
  const c = db.prepare(
    `SELECT c.*, e.name AS entity_name FROM cases c
     LEFT JOIN entities e ON e.id=c.entity_id WHERE c.id=?`).get(p.id);
  if (!c) return err(res, 404, '案件不存在');
  c.progress = db.prepare('SELECT * FROM progress WHERE case_id=? ORDER BY id ASC').all(p.id);
  ok(res, c);
}, { auth: true });

const CASE_FIELDS = ['parties', 'plaintiff', 'entity_id', 'city', 'defendant', 'case_no',
  'cause', 'court', 'judge_contact', 'status', 'status_raw', 'amount', 'remark',
  'awarded_amount', 'collected', 'court_fee', 'lawyer_fee', 'hearing_fee'];

// 取字段值：undefined -> null，布尔 -> 0/1（node:sqlite 不接受布尔）
function fieldVal(b, f) {
  let v = b[f];
  if (v === undefined) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  return v;
}

route('POST', '/api/cases', async (req, res) => {
  const b = await readBody(req);
  const vals = CASE_FIELDS.map(f => fieldVal(b, f));
  const info = db.prepare(
    `INSERT INTO cases(${CASE_FIELDS.join(',')}) VALUES(${CASE_FIELDS.map(() => '?').join(',')})`
  ).run(...vals);
  const caseId = info.lastInsertRowid;
  if (Array.isArray(b.progress)) {
    const ins = db.prepare('INSERT INTO progress(case_id,date,content) VALUES(?,?,?)');
    for (const p of b.progress) if (p.content) ins.run(caseId, p.date || '', p.content);
  }
  ok(res, { id: caseId });
}, { auth: true, admin: true });

route('PUT', '/api/cases/:id', async (req, res, p) => {
  const b = await readBody(req);
  // 只更新请求里带到的字段，避免局部更新把其它字段清空
  const fields = CASE_FIELDS.filter(f => Object.prototype.hasOwnProperty.call(b, f));
  if (fields.length === 0) return ok(res, { ok: true });
  const sets = fields.map(f => `${f}=?`).join(',');
  const vals = fields.map(f => fieldVal(b, f));
  db.prepare(`UPDATE cases SET ${sets}, updated_at=datetime('now','localtime') WHERE id=?`)
    .run(...vals, p.id);
  ok(res, { ok: true });
}, { auth: true, admin: true });

route('DELETE', '/api/cases/:id', (req, res, p) => {
  db.prepare('DELETE FROM progress WHERE case_id=?').run(p.id);
  db.prepare('DELETE FROM cases WHERE id=?').run(p.id);
  ok(res, { ok: true });
}, { auth: true, admin: true });

// --- 进展记录 ---
route('POST', '/api/cases/:id/progress', async (req, res, p) => {
  const b = await readBody(req);
  if (!b.content) return err(res, 400, '进展内容必填');
  const info = db.prepare('INSERT INTO progress(case_id,date,content) VALUES(?,?,?)')
    .run(p.id, b.date || '', b.content);
  db.prepare(`UPDATE cases SET updated_at=datetime('now','localtime') WHERE id=?`).run(p.id);
  ok(res, { id: info.lastInsertRowid });
}, { auth: true, admin: true });

route('DELETE', '/api/progress/:id', (req, res, p) => {
  db.prepare('DELETE FROM progress WHERE id=?').run(p.id);
  ok(res, { ok: true });
}, { auth: true, admin: true });

// --- 统计 ---
route('GET', '/api/stats', (req, res) => {
  const byCity = db.prepare('SELECT city, COUNT(*) n FROM cases GROUP BY city').all();
  const byStatus = db.prepare('SELECT status, COUNT(*) n FROM cases GROUP BY status').all();
  const total = db.prepare('SELECT COUNT(*) n FROM cases').get().n;
  const money = db.prepare(`SELECT
    COALESCE(SUM(amount),0) AS claim,
    COALESCE(SUM(awarded_amount),0) AS awarded,
    COALESCE(SUM(COALESCE(court_fee,0)+COALESCE(lawyer_fee,0)+COALESCE(hearing_fee,0)),0) AS cost,
    SUM(CASE WHEN collected=1 THEN 1 ELSE 0 END) AS collectedCount
    FROM cases`).get();
  ok(res, { total, byCity, byStatus, money });
}, { auth: true });

// ---------- 静态文件(生产构建) ----------
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
function serveStatic(req, res, pathname) {
  let fp = path.join(WEB_DIST, pathname);
  if (!fp.startsWith(WEB_DIST)) return err(res, 403, 'forbidden');
  if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) fp = path.join(WEB_DIST, 'index.html');
  if (!fs.existsSync(fp)) return send(res, 404, '前端未构建。开发期请用 web 的 dev 服务器。');
  const ext = path.extname(fp);
  res.writeHead(200, { 'Content-Type': (MIME[ext] || 'application/octet-stream') + (ext === '.html' ? '; charset=utf-8' : '') });
  fs.createReadStream(fp).pipe(res);
}

// ---------- 主处理 ----------
const compiled = routes.map(r => ({ ...r, ...compile(r.pattern) }));

const server = http.createServer(async (req, res) => {
  // CORS(开发期 Vite 跨端口)
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  }
  if (req.method === 'OPTIONS') return send(res, 204, '');

  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  if (!pathname.startsWith('/api/')) return serveStatic(req, res, pathname);

  for (const r of compiled) {
    if (r.method !== req.method) continue;
    const m = r.re.exec(pathname);
    if (!m) continue;
    const params = {};
    r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
    let user = null;
    if (r.auth || r.admin) {
      user = authUser(req);
      if (!user) return err(res, 401, '请先登录');
      if (r.admin && user.role !== 'admin') return err(res, 403, '无权限(只读账号)');
    }
    try {
      return await r.handler(req, res, params, user, url);
    } catch (e) {
      console.error('handler error:', e);
      return err(res, 500, e.message || '服务器错误');
    }
  }
  err(res, 404, '接口不存在');
});

server.listen(PORT, () => console.log(`API 服务已启动: http://localhost:${PORT}`));
