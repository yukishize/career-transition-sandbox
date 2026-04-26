const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'career_sandbox.db');

let db = null;

async function initializeDatabase() {
  const SQL = await initSqlJs();
  
  let data = null;
  if (fs.existsSync(dbPath)) {
    data = fs.readFileSync(dbPath);
  }
  
  db = new SQL.Database(data);
  
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT UNIQUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      role TEXT,
      task_text TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);
  
  db.run(`
    CREATE TABLE IF NOT EXISTS evaluations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER,
      role TEXT,
      score INTEGER,
      strengths TEXT,
      improvements TEXT,
      hr_opinion TEXT,
      answer_text TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(task_id) REFERENCES tasks(id)
    )
  `);
  
  db.run(`
    CREATE TABLE IF NOT EXISTS microtasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      platform TEXT,
      reward_range TEXT,
      url TEXT,
      required_skills TEXT
    )
  `);
  
  db.run(`
    CREATE TABLE IF NOT EXISTS completed_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      microtask_id INTEGER,
      task_id INTEGER,
      screenshot_url TEXT,
      review_url TEXT,
      certificate_text TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(microtask_id) REFERENCES microtasks(id),
      FOREIGN KEY(task_id) REFERENCES tasks(id)
    )
  `);

  const result = db.exec('SELECT COUNT(*) as count FROM microtasks');
  const count = result.length > 0 ? result[0].values[0][0] : 0;
  
  if (count === 0) {
    seedMicrotasks();
  }
  
  saveDatabase();
}

function saveDatabase() {
  const data = db.export();
  const buffer = Buffer.from(data);
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(dbPath, buffer);
}

function getDb() {
  return db;
}

function seedMicrotasks() {
  const microtasks = [
    { title: '电商数据仪表盘搭建', platform: '猪八戒', reward_range: '500-2000元', url: 'https://www.zhubajie.com', required_skills: '数据分析,Excel,可视化' },
    { title: '小程序需求文档撰写', platform: '一品威客', reward_range: '300-1000元', url: 'https://www.epwk.com', required_skills: '产品经理,PRD,需求分析' },
    { title: 'UI设计规范文档', platform: '猪八戒', reward_range: '800-3000元', url: 'https://www.zhubajie.com', required_skills: 'UI设计,Figma,设计规范' },
    { title: 'React组件库开发', platform: '程序员客栈', reward_range: '1000-5000元', url: 'https://www.progamer.com', required_skills: 'React,TypeScript,组件开发' },
    { title: '短视频数据运营报告', platform: '一品威客', reward_range: '400-1500元', url: 'https://www.epwk.com', required_skills: '数据运营,短视频,Excel' },
    { title: 'B端产品原型设计', platform: '猪八戒', reward_range: '1500-8000元', url: 'https://www.zhubajie.com', required_skills: '产品设计,Axure,原型' },
    { title: '企业官网UI重构', platform: '一品威客', reward_range: '2000-6000元', url: 'https://www.epwk.com', required_skills: 'UI设计,响应式设计,HTML/CSS' },
    { title: '数据分析报告代写', platform: '淘宝闲鱼', reward_range: '200-800元', url: 'https://s.taobao.com', required_skills: '数据分析,PPT,可视化' },
    { title: '小程序UI设计', platform: '程序员客栈', reward_range: '1000-4000元', url: 'https://www.progamer.com', required_skills: 'UI设计,小程序,Figma' },
    { title: '需求评审会议记录', platform: '猪八戒', reward_range: '200-500元', url: 'https://www.zhubajie.com', required_skills: '产品经理,会议纪要,文档' },
    { title: 'Vue3后台管理系统', platform: 'Upwork', reward_range: '$200-1000', url: 'https://www.upwork.com', required_skills: 'Vue,TypeScript,Element Plus' },
    { title: '数据埋点文档整理', platform: '一品威客', reward_range: '300-800元', url: 'https://www.epwk.com', required_skills: '数据埋点,产品经理,AXURE' },
    { title: '移动端交互设计', platform: '猪八戒', reward_range: '1500-5000元', url: 'https://www.zhubajie.com', required_skills: '交互设计,UI设计,原型' },
    { title: 'SQL查询任务', platform: '程序员客栈', reward_range: '100-500元', url: 'https://www.progamer.com', required_skills: 'SQL,数据库,数据分析' },
    { title: '竞品分析报告', platform: '淘宝闲鱼', reward_range: '150-500元', url: 'https://s.taobao.com', required_skills: '产品经理,竞品分析,PPT' }
  ];

  for (const task of microtasks) {
    db.run(
      'INSERT INTO microtasks (title, platform, reward_range, url, required_skills) VALUES (?, ?, ?, ?, ?)',
      [task.title, task.platform, task.reward_range, task.url, task.required_skills]
    );
  }
}

function run(sql, params = []) {
  const result = db.exec('SELECT last_insert_rowid() as before_id');
  db.run(sql, params);
  const afterResult = db.exec('SELECT last_insert_rowid() as after_id');
  saveDatabase();
  const afterId = afterResult[0]?.values[0]?.[0];
  if (afterId > (result[0]?.values[0]?.[0] || 0)) {
    return afterId;
  }
  return db.exec('SELECT last_insert_rowid() as id')[0]?.values[0]?.[0] || 0;
}

function get(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

function all(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

function lastInsertRowId() {
  const result = db.exec('SELECT last_insert_rowid()');
  return result[0].values[0][0];
}

module.exports = { initializeDatabase, getDb, run, get, all, lastInsertRowId, saveDatabase };