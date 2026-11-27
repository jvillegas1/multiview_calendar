/**
 * Local dev API (Node + SQLite). Mirrors tools/multiview/api for testing without PHP.
 * Production uses PHP — this is dev-only.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..', 'var', 'www', 'html', 'wbdottolive.com', 'tools', 'multiview');
const DB_PATH = path.join(ROOT, 'data', 'multiview.db');
const SCHEMA_PATH = path.join(ROOT, 'api', 'schema.sql');
const PORT = 8080;

function ensureDb() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const isNew = !fs.existsSync(DB_PATH);
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA foreign_keys = ON');
  if (isNew) {
    db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  }
  return db;
}

const db = ensureDb();

function newId() {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 24);
}

function now() {
  return new Date().toISOString();
}

function rowBool(row, key) {
  return Boolean(row[key]);
}

function getMatchdays() {
  const matchdays = db.prepare('SELECT * FROM Matchday ORDER BY number ASC').all();
  if (!matchdays.length) return [];

  const compIds = [...new Set(matchdays.map((m) => m.competitionId))];
  const competitions = Object.fromEntries(
    db.prepare(`SELECT * FROM Competition WHERE id IN (${compIds.map(() => '?').join(',')})`).all(...compIds).map((c) => [c.id, c])
  );

  const mdIds = matchdays.map((m) => m.id);
  const daysByMd = {};
  if (mdIds.length) {
    for (const day of db.prepare(`SELECT * FROM Day WHERE matchdayId IN (${mdIds.map(() => '?').join(',')}) ORDER BY dayNumber ASC`).all(...mdIds)) {
      (daysByMd[day.matchdayId] ??= []).push(day);
    }
  }

  const allDays = Object.values(daysByMd).flat();
  const windowsByDay = {};
  if (allDays.length) {
    const dayIds = allDays.map((d) => d.id);
    for (const w of db.prepare(`SELECT * FROM MultiviewWindow WHERE dayId IN (${dayIds.map(() => '?').join(',')}) ORDER BY createdAt ASC`).all(...dayIds)) {
      w.noMultiview = rowBool(w, 'noMultiview');
      (windowsByDay[w.dayId] ??= []).push(w);
    }
  }

  const allWindows = Object.values(windowsByDay).flat();
  const boxesByWin = {};
  if (allWindows.length) {
    const winIds = allWindows.map((w) => w.id);
    for (const b of db.prepare(`SELECT * FROM Box WHERE windowId IN (${winIds.map(() => '?').join(',')}) ORDER BY boxNumber ASC`).all(...winIds)) {
      (boxesByWin[b.windowId] ??= []).push(b);
    }
  }

  return matchdays
    .map((md) => {
      const comp = competitions[md.competitionId];
      if (!comp) return null;
      const days = (daysByMd[md.id] ?? []).map((day) => ({
        ...day,
        windows: (windowsByDay[day.id] ?? []).map((win) => ({
          ...win,
          boxes: boxesByWin[win.id] ?? [],
        })),
      }));
      return {
        id: md.id,
        number: md.number,
        competitionId: md.competitionId,
        competition: comp,
        days,
        createdAt: md.createdAt,
        updatedAt: md.updatedAt,
      };
    })
    .filter(Boolean);
}

function getCompetitions() {
  return db.prepare('SELECT * FROM Competition ORDER BY name ASC').all();
}

function handleAction(action, body) {
  switch (action) {
    case 'getMatchdays':
      return { success: true, data: getMatchdays() };
    case 'getCompetitions':
      return { success: true, data: getCompetitions() };
    case 'updateCompetition': {
      const { id, data = {} } = body;
      const fields = [];
      const params = [];
      if ('name' in data) { fields.push('name = ?'); params.push(data.name); }
      if ('phase' in data) { fields.push('phase = ?'); params.push(data.phase); }
      if (!fields.length) throw new Error('No fields to update');
      fields.push('updatedAt = ?');
      params.push(now(), id);
      db.prepare(`UPDATE Competition SET ${fields.join(', ')} WHERE id = ?`).run(...params);
      return { success: true, data: { id } };
    }
    case 'createMatchday': {
      const id = newId();
      const ts = now();
      db.prepare('INSERT INTO Matchday (id, number, competitionId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)')
        .run(id, body.number, body.competitionId, ts, ts);
      return { success: true, data: { id } };
    }
    case 'createMatchdayWithCompetition': {
      const compId = newId();
      const mdId = newId();
      const ts = now();
      db.exec('BEGIN');
      try {
        db.prepare('INSERT INTO Competition (id, name, phase, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)')
          .run(compId, body.name, body.phase ?? null, ts, ts);
        db.prepare('INSERT INTO Matchday (id, number, competitionId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)')
          .run(mdId, body.number, compId, ts, ts);
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
      return { success: true, data: { id: mdId, competitionId: compId } };
    }
    case 'updateMatchday': {
      db.prepare('UPDATE Matchday SET number = ?, updatedAt = ? WHERE id = ?')
        .run(body.data?.number, now(), body.id);
      return { success: true, data: { id: body.id } };
    }
    case 'deleteMatchday': {
      const row = db.prepare('SELECT m.*, (SELECT COUNT(*) FROM Matchday WHERE competitionId = m.competitionId) as compCount FROM Matchday m WHERE m.id = ?').get(body.id);
      if (!row) throw new Error('Matchday not found');
      db.prepare('DELETE FROM Matchday WHERE id = ?').run(body.id);
      if (row.compCount === 1) db.prepare('DELETE FROM Competition WHERE id = ?').run(row.competitionId);
      return { success: true, data: null };
    }
    case 'createDay': {
      const max = db.prepare('SELECT MAX(dayNumber) as maxNum FROM Day WHERE matchdayId = ?').get(body.matchdayId);
      const next = (max?.maxNum ?? 0) + 1;
      const id = newId();
      const ts = now();
      db.prepare('INSERT INTO Day (id, dayNumber, title, date, matchdayId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(id, next, body.title ?? null, body.date, body.matchdayId, ts, ts);
      return { success: true, data: { id } };
    }
    case 'updateDay': {
      const { id, data = {} } = body;
      const fields = [];
      const params = [];
      if ('title' in data) { fields.push('title = ?'); params.push(data.title); }
      if (data.date) { fields.push('date = ?'); params.push(data.date); }
      if (!fields.length) throw new Error('No fields to update');
      fields.push('updatedAt = ?');
      params.push(now(), id);
      db.prepare(`UPDATE Day SET ${fields.join(', ')} WHERE id = ?`).run(...params);
      return { success: true, data: { id } };
    }
    case 'deleteDay':
      db.prepare('DELETE FROM Day WHERE id = ?').run(body.id);
      return { success: true, data: null };
    case 'updateWindow': {
      const { id, data = {} } = body;
      const allowed = ['startTime', 'endTime', 'multiviewOutput', 'noMultiview'];
      const fields = [];
      const params = [];
      for (const key of allowed) {
        if (key in data) {
          fields.push(`${key} = ?`);
          params.push(key === 'noMultiview' ? (data[key] ? 1 : 0) : data[key]);
        }
      }
      if (!fields.length) throw new Error('No fields to update');
      fields.push('updatedAt = ?');
      params.push(now(), id);
      db.prepare(`UPDATE MultiviewWindow SET ${fields.join(', ')} WHERE id = ?`).run(...params);
      return { success: true, data: { id } };
    }
    case 'createWindow': {
      const id = newId();
      const ts = now();
      db.prepare('INSERT INTO MultiviewWindow (id, region, noMultiview, dayId, createdAt, updatedAt) VALUES (?, ?, 0, ?, ?, ?)')
        .run(id, body.region, body.dayId, ts, ts);
      return { success: true, data: { id } };
    }
    case 'deleteWindow':
      db.prepare('DELETE FROM MultiviewWindow WHERE id = ?').run(body.id);
      return { success: true, data: null };
    case 'toggleNoMultiview': {
      const row = db.prepare('SELECT noMultiview FROM MultiviewWindow WHERE id = ?').get(body.id);
      if (!row) throw new Error('Window not found');
      const newVal = rowBool(row, 'noMultiview') ? 0 : 1;
      db.prepare('UPDATE MultiviewWindow SET noMultiview = ?, updatedAt = ? WHERE id = ?').run(newVal, now(), body.id);
      return { success: true, data: { noMultiview: Boolean(newVal) } };
    }
    case 'updateBox': {
      const existing = db.prepare('SELECT b.*, w.region FROM Box b JOIN MultiviewWindow w ON w.id = b.windowId WHERE b.id = ?').get(body.id);
      if (!existing) throw new Error('Box not found');
      const data = body.data ?? {};
      const warnings = [];
      if (existing.region === 'UK') {
        if ('inflowId' in data && !data.inflowId) warnings.push('UK boxes should have an Inflow ID');
        if ('mobiiId' in data && !data.mobiiId) warnings.push('UK boxes should have a Mobii ID');
      }
      const allowed = ['boxNumber', 'source', 'game', 'inflowId', 'mobiiId'];
      const fields = [];
      const params = [];
      for (const key of allowed) {
        if (key in data) { fields.push(`${key} = ?`); params.push(data[key]); }
      }
      if (fields.length) {
        fields.push('updatedAt = ?');
        params.push(now(), body.id);
        db.prepare(`UPDATE Box SET ${fields.join(', ')} WHERE id = ?`).run(...params);
      }
      return { success: true, data: { id: body.id, warnings } };
    }
    case 'createBox': {
      const max = db.prepare('SELECT MAX(boxNumber) as maxNum FROM Box WHERE windowId = ?').get(body.windowId);
      const next = (max?.maxNum ?? 0) + 1;
      const id = newId();
      const ts = now();
      db.prepare('INSERT INTO Box (id, boxNumber, windowId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)')
        .run(id, next, body.windowId, ts, ts);
      return { success: true, data: { id } };
    }
    case 'deleteBox':
      db.prepare('DELETE FROM Box WHERE id = ?').run(body.id);
      return { success: true, data: null };
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);

  try {
    if (req.method === 'GET' && url.pathname === '/api/index.php') {
      const resource = url.searchParams.get('resource') ?? 'matchdays';
      if (resource === 'matchdays') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(getMatchdays()));
        return;
      }
      if (resource === 'competitions') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(getCompetitions()));
        return;
      }
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: 'Unknown resource' }));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/index.php') {
      const body = await readBody(req);
      const action = body.action ?? '';
      if (!action) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: 'action required' }));
        return;
      }
      const result = handleAction(action, body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, error: err instanceof Error ? err.message : 'Server error' }));
  }
});

server.listen(PORT, () => {
  console.log(`Multiview dev API: http://localhost:${PORT}/api/index.php`);
  console.log(`Database: ${DB_PATH}`);
});
