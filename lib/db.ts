import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

let db:DatabaseSync|null=null;
export const dataDir=()=>process.env.DATA_DIR||path.join(process.cwd(),'.data');
export function getDb(){
  if(db)return db;
  const dir=dataDir();
  fs.mkdirSync(dir,{recursive:true});
  db=new DatabaseSync(path.join(dir,'hirestaff.db'));
  db.exec(`PRAGMA journal_mode=WAL;PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,username TEXT UNIQUE NOT NULL COLLATE NOCASE,pass TEXT NOT NULL,created TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS applications(id INTEGER PRIMARY KEY,ref TEXT UNIQUE NOT NULL,job_id TEXT NOT NULL,job_title TEXT NOT NULL,employer TEXT NOT NULL,name TEXT NOT NULL,phone TEXT NOT NULL,email TEXT NOT NULL,city TEXT NOT NULL,experience TEXT NOT NULL,message TEXT NOT NULL,cv_file TEXT NOT NULL DEFAULT '',cv_name TEXT NOT NULL DEFAULT '',cv_link TEXT NOT NULL DEFAULT '',user_id INTEGER,status TEXT NOT NULL DEFAULT 'new',notes TEXT NOT NULL DEFAULT '',created TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS applications_job ON applications(job_id);
    CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,data TEXT NOT NULL,employer TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'published',source TEXT NOT NULL DEFAULT 'admin',submitter TEXT NOT NULL DEFAULT '',published_at TEXT NOT NULL DEFAULT '',created TEXT NOT NULL,updated TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS employers(key TEXT PRIMARY KEY,data TEXT NOT NULL,updated TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY,slug TEXT UNIQUE NOT NULL,employer TEXT NOT NULL,kind TEXT NOT NULL DEFAULT 'news',title TEXT NOT NULL,body TEXT NOT NULL,image TEXT NOT NULL DEFAULT '',link TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'pending',author TEXT NOT NULL DEFAULT '',created TEXT NOT NULL,published_at TEXT NOT NULL DEFAULT '');
    CREATE INDEX IF NOT EXISTS posts_employer ON posts(employer,status);
    CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS cvs(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,data TEXT NOT NULL,published INTEGER NOT NULL DEFAULT 1,show_contact INTEGER NOT NULL DEFAULT 1,views INTEGER NOT NULL DEFAULT 0,updated TEXT NOT NULL);`);
  // columns added after launch
  const cols=(db.prepare('PRAGMA table_info(applications)').all() as {name:string}[]).map(c=>c.name);
  if(!cols.includes('gender'))db.exec("ALTER TABLE applications ADD COLUMN gender TEXT NOT NULL DEFAULT ''");
  if(!cols.includes('photo_file'))db.exec("ALTER TABLE applications ADD COLUMN photo_file TEXT NOT NULL DEFAULT ''");
  return db;
}
