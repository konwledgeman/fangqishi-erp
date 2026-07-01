import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const db = new DatabaseSync(path.join(__dirname, 'data.db'));

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  name TEXT,
  role TEXT NOT NULL DEFAULT 'viewer',          -- admin(总助,可录入) | viewer(老板,只看)
  created_at TEXT DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS entities (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,                            -- 标准主体名称(原告公司)
  city TEXT NOT NULL,                            -- 深圳/成都/广州/北京/其他
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS cases (
  id INTEGER PRIMARY KEY,
  seq INTEGER,                                   -- 原表序号(参考)
  parties TEXT,                                  -- 当事人名称原文(原告VS被告)
  plaintiff TEXT,                               -- 原告(主体名)
  entity_id INTEGER,                            -- 关联标准主体(可空)
  city TEXT,                                    -- 城市
  defendant TEXT,                              -- 被告
  case_no TEXT,                                -- 案号
  cause TEXT,                                  -- 案由
  court TEXT,                                  -- 法院
  judge_contact TEXT,                          -- 承办法官及联系方式
  status TEXT,                                 -- 标准案件状态
  status_raw TEXT,                             -- 原始状态文字(保留)
  amount REAL,                                 -- 诉讼标的额/欠款金额(可空)
  remark TEXT,                                 -- 备注
  created_at TEXT DEFAULT (datetime('now','localtime')),
  updated_at TEXT DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS progress (
  id INTEGER PRIMARY KEY,
  case_id INTEGER NOT NULL,                     -- 所属案件
  date TEXT,                                    -- 进展日期(原文)
  content TEXT NOT NULL,                        -- 进展内容(台账一条)
  created_at TEXT DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_cases_city ON cases(city);
CREATE INDEX IF NOT EXISTS idx_cases_status ON cases(status);
CREATE INDEX IF NOT EXISTS idx_cases_entity ON cases(entity_id);
CREATE INDEX IF NOT EXISTS idx_progress_case ON progress(case_id);
`);

// ---- 增量迁移：给已存在的 cases 表补充新列(不丢历史数据) ----
function ensureColumns(table, columns) {
  const existing = db.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name);
  for (const [name, ddl] of columns) {
    if (!existing.includes(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
  }
}
ensureColumns('cases', [
  ['awarded_amount', 'awarded_amount REAL'],   // 法院支持金额
  ['collected', 'collected INTEGER DEFAULT 0'], // 是否完成收款 0/1
  ['court_fee', 'court_fee REAL'],             // 诉讼费
  ['lawyer_fee', 'lawyer_fee REAL'],           // 律师费
  ['hearing_fee', 'hearing_fee REAL'],         // 开庭费
]);

// 下拉枚举：状态 / 案由 / 城市
export const STATUSES = [
  '待补充', '待起诉', '资料制作中', '立案中', '受理中', '开庭审理中',
  '已判决', '上诉中', '再审中', '强制执行中', '调解中', '已结案', '暂停', '其他',
];
export const CAUSES = ['服务合同纠纷', '名誉权纠纷', '委托合同纠纷', '劳动仲裁', '其他'];
export const CITIES = ['深圳', '成都', '广州', '北京', '其他'];
