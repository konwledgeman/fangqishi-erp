import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { db, CITIES } from './db.js';
import { hashPassword } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ---- 标准主体清单(草稿，待总助核对) ----
const ENTITY_SEED = [
  { name: '深圳市中润达咨询有限公司', city: '深圳' },
  { name: '深圳市众和润达法律咨询有限公司', city: '深圳' },
  { name: '成都市中润达法律咨询有限公司', city: '成都' },
  { name: '成都市中和润达法律咨询有限公司', city: '成都' },
  { name: '广州市中和润达咨询有限公司', city: '广州' },
  { name: '广州市众和润达法律咨询有限公司', city: '广州' },
  { name: '北京市众和润达法律咨询有限公司', city: '北京' },
];

// ---- 用户 ----
const USER_SEED = [
  { username: 'zhuli', password: '123456', name: '总经理助理', role: 'admin' },
  { username: 'laoban', password: '123456', name: '老板', role: 'viewer' },
];

function seedUsers() {
  const exists = db.prepare('SELECT COUNT(*) n FROM users').get().n;
  if (exists > 0) { console.log(`用户已存在(${exists})，跳过`); return; }
  const ins = db.prepare('INSERT INTO users(username,password,name,role) VALUES(?,?,?,?)');
  for (const u of USER_SEED) ins.run(u.username, hashPassword(u.password), u.name, u.role);
  console.log(`已创建 ${USER_SEED.length} 个用户(默认密码 123456，请尽快修改)`);
}

function seedEntities() {
  const exists = db.prepare('SELECT COUNT(*) n FROM entities').get().n;
  if (exists > 0) { console.log(`主体已存在(${exists})，跳过`); return; }
  const ins = db.prepare('INSERT INTO entities(name,city,active) VALUES(?,?,1)');
  for (const e of ENTITY_SEED) ins.run(e.name, e.city);
  console.log(`已创建 ${ENTITY_SEED.length} 个标准主体`);
}

// 把一长串台账拆成多条按日期的进展
function parseLedger(text) {
  if (!text) return [];
  return text.split(/\r?\n/)
    .map(s => s.trim())
    .filter(Boolean)
    .map(line => {
      const stripped = line.replace(/^\d+\s*[、.]\s*/, '');
      const m = stripped.match(/^((?:\d{2,4}[.\-/年])?\d{1,2}[.\-/月]\d{1,2}日?)/);
      return { date: m ? m[1] : '', content: line };
    });
}

// 把原告名匹配到标准主体(按城市+字号关键词)
function matchEntity(plaintiff, city, entities) {
  const fam = plaintiff.includes('中和润达') ? '中和润达'
    : plaintiff.includes('众和润达') ? '众和润达'
    : plaintiff.includes('中润达') ? '中润达' : null;
  if (!fam) return null;
  const e = entities.find(en => en.city === city && en.name.includes(fam));
  return e ? e.id : null;
}

function seedCases() {
  const exists = db.prepare('SELECT COUNT(*) n FROM cases').get().n;
  if (exists > 0) { console.log(`案件已存在(${exists})，跳过`); return; }

  const seedPath = path.join(__dirname, '..', 'seed', 'cases.seed.json');
  if (!fs.existsSync(seedPath)) { console.log('未找到 seed/cases.seed.json，跳过案件导入'); return; }
  const rows = JSON.parse(fs.readFileSync(seedPath, 'utf-8'));
  const entities = db.prepare('SELECT id,name,city FROM entities').all();

  const insCase = db.prepare(`INSERT INTO cases
    (seq, parties, plaintiff, entity_id, city, defendant, case_no, cause, court,
     judge_contact, status, status_raw, amount, remark)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const insProg = db.prepare('INSERT INTO progress(case_id,date,content) VALUES(?,?,?)');

  let nCases = 0, nProg = 0;
  const tx = db.prepare('SELECT 1'); // noop placeholder
  db.exec('BEGIN');
  try {
    for (const r of rows) {
      const city = CITIES.includes(r['城市']) ? r['城市'] : '其他';
      const entityId = matchEntity(r['原告'] || '', city, entities);
      const info = insCase.run(
        r['序号'] ?? null,
        r['当事人名称'] || '',
        r['原告'] || '',
        entityId,
        city,
        r['被告'] || '',
        r['案号'] || '',
        r['案由'] || '',
        r['法院'] || '',
        r['承办法官及联系方式'] || '',
        r['案件状态'] || '其他',
        r['案件状态_原始'] || '',
        null,
        r['备注'] || '',
      );
      const caseId = info.lastInsertRowid;
      nCases++;
      for (const p of parseLedger(r['案件台账'])) {
        insProg.run(caseId, p.date, p.content);
        nProg++;
      }
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  console.log(`已导入 ${nCases} 条案件、${nProg} 条进展记录`);
}

seedUsers();
seedEntities();
seedCases();
console.log('Seed 完成。');
