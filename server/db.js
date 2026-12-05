/* =========================================================
   db.js – SQLite store cho hệ thống tài khoản tập trung
   Dùng node:sqlite (Node >= 22.5, không cần thư viện ngoài)
   ========================================================= */
"use strict";

const path = require("node:path");
const fs = require("node:fs");
const { DatabaseSync } = require("node:sqlite");
const { hashPassword } = require("./security");

const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(__dirname, "data");

const SESSION_TTL = {
  remember: 30 * 24 * 60 * 60 * 1000,
  session: 12 * 60 * 60 * 1000
};
const ONLINE_WINDOW = 15 * 60 * 1000;
const RESET_TTL = 30 * 60 * 1000;

function nowISO() {
  return new Date().toISOString();
}

function randomId(bytes) {
  return require("node:crypto").randomBytes(bytes).toString("hex");
}

function mapUser(row) {
  if (!row) return null;
  let completed = [];
  try {
    completed = JSON.parse(row.completed_lessons || "[]");
  } catch (err) {
    completed = [];
  }
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    username: row.username,
    role: row.role,
    class: row.class_name || "",
    phone: row.phone || "",
    studentCode: row.student_code || "",
    active: Number(row.active) === 1,
    completedLessons: Array.isArray(completed) ? completed : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at || null
  };
}

function deriveUsername(email, used) {
  let base = String(email || "").split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "");
  if (base.length < 2) base = "user" + (base || "01");
  let candidate = base;
  let i = 1;
  while (used.has(candidate)) {
    i += 1;
    candidate = base + i;
  }
  used.add(candidate);
  return candidate;
}

function createStore(dbPath) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(dbPath || process.env.AGRI_DB || path.join(DATA_DIR, "app.db"));

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'admin')),
      class_name TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      student_code TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      completed_lessons TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      remember INTEGER NOT NULL DEFAULT 0,
      ip TEXT NOT NULL DEFAULT '',
      user_agent TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      revoked_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_resets_user ON password_resets(user_id);

    CREATE TABLE IF NOT EXISTS login_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT,
      identifier TEXT NOT NULL DEFAULT '',
      ok INTEGER NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      ip TEXT NOT NULL DEFAULT '',
      user_agent TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_login_events_user ON login_events(user_id);
  `);

  /* ---------- Seed từ db.json (tài khoản mẫu) ---------- */

  function seed() {
    const existing = db.prepare("SELECT COUNT(*) AS n FROM users").get().n;
    if (Number(existing) > 0) return;

    let seedUsers = [];
    try {
      const json = JSON.parse(fs.readFileSync(path.join(ROOT, "db.json"), "utf8"));
      seedUsers = Array.isArray(json.users) ? json.users : [];
    } catch (err) {
      seedUsers = [];
    }

    if (!seedUsers.length) {
      seedUsers = [{
        id: "u_admin",
        name: "Quản trị viên",
        email: "admin@agri.vn",
        role: "admin",
        active: true,
        createdAt: nowISO()
      }];
    }

    const password = process.env.SEED_PASSWORD || "Agri@123";
    const hash = hashPassword(password);
    const used = new Set();
    const insert = db.prepare(`
      INSERT INTO users (id, name, email, username, password_hash, role, class_name, phone, student_code, active, completed_lessons, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    db.exec("BEGIN");
    try {
      seedUsers.forEach((u) => {
        const username = deriveUsername(u.email, used);
        insert.run(
          u.id,
          u.name || "Người dùng",
          String(u.email || "").toLowerCase(),
          username,
          hash,
          ["student", "teacher", "admin"].includes(u.role) ? u.role : "student",
          u.class || "",
          u.phone || "",
          u.studentCode || "",
          u.active === false ? 0 : 1,
          JSON.stringify(Array.isArray(u.completedLessons) ? u.completedLessons : []),
          u.createdAt || nowISO()
        );
      });
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }

  seed();

  /* ---------- Users ---------- */

  function getUserById(id) {
    return mapUser(db.prepare("SELECT * FROM users WHERE id = ?").get(String(id)));
  }

  function getUserByIdentifier(identifier) {
    const key = String(identifier || "").trim().toLowerCase();
    if (!key) return null;
    return mapUser(db.prepare(
      "SELECT * FROM users WHERE lower(email) = ? OR lower(username) = ? LIMIT 1"
    ).get(key, key));
  }

  function getPasswordHash(id) {
    const row = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(String(id));
    return row ? row.password_hash : null;
  }

  function publicUser(user) {
    if (!user) return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      username: user.username,
      role: user.role,
      class: user.class,
      phone: user.phone,
      studentCode: user.studentCode,
      active: user.active,
      completedLessons: user.completedLessons,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
  }

  function listUsers() {
    const cutoff = new Date(Date.now() - ONLINE_WINDOW).toISOString();
    const now = nowISO();
    const rows = db.prepare(`
      SELECT u.*,
        (SELECT MAX(created_at) FROM login_events le WHERE le.user_id = u.id AND le.ok = 1) AS last_login_at,
        (SELECT COUNT(*) FROM sessions s
           WHERE s.user_id = u.id AND s.revoked_at IS NULL AND s.expires_at > ?) AS active_sessions,
        (SELECT COUNT(*) FROM sessions s
           WHERE s.user_id = u.id AND s.revoked_at IS NULL AND s.expires_at > ? AND s.last_seen_at >= ?) AS online_sessions
      FROM users u
      ORDER BY CASE u.role WHEN 'admin' THEN 0 WHEN 'teacher' THEN 1 ELSE 2 END, u.name COLLATE NOCASE
    `).all(now, now, cutoff);

    return rows.map((row) => Object.assign(publicUser(mapUser(row)), {
      lastLoginAt: row.last_login_at || null,
      activeSessions: Number(row.active_sessions || 0),
      online: Number(row.online_sessions || 0) > 0
    }));
  }

  function emailExists(email, excludeId) {
    const row = db.prepare(
      "SELECT id FROM users WHERE lower(email) = lower(?) AND id <> ? LIMIT 1"
    ).get(String(email), String(excludeId || ""));
    return !!row;
  }

  function usernameExists(username, excludeId) {
    const row = db.prepare(
      "SELECT id FROM users WHERE lower(username) = lower(?) AND id <> ? LIMIT 1"
    ).get(String(username), String(excludeId || ""));
    return !!row;
  }

  function createUser(payload) {
    const id = payload.id || "u_" + randomId(6);
    const now = nowISO();
    db.prepare(`
      INSERT INTO users (id, name, email, username, password_hash, role, class_name, phone, student_code, active, completed_lessons, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      payload.name,
      payload.email,
      payload.username,
      payload.passwordHash,
      payload.role,
      payload.class || "",
      payload.phone || "",
      payload.studentCode || "",
      payload.active === false ? 0 : 1,
      JSON.stringify(payload.completedLessons || []),
      now
    );
    return getUserById(id);
  }

  function updateUser(id, patch) {
    const current = db.prepare("SELECT * FROM users WHERE id = ?").get(String(id));
    if (!current) return null;
    const next = {
      name: patch.name !== undefined ? patch.name : current.name,
      email: patch.email !== undefined ? patch.email : current.email,
      username: patch.username !== undefined ? patch.username : current.username,
      role: patch.role !== undefined ? patch.role : current.role,
      class_name: patch.class !== undefined ? patch.class : current.class_name,
      phone: patch.phone !== undefined ? patch.phone : current.phone,
      student_code: patch.studentCode !== undefined ? patch.studentCode : current.student_code,
      active: patch.active !== undefined ? (patch.active ? 1 : 0) : current.active,
      completed_lessons: patch.completedLessons !== undefined
        ? JSON.stringify(patch.completedLessons)
        : current.completed_lessons
    };
    db.prepare(`
      UPDATE users SET name = ?, email = ?, username = ?, role = ?, class_name = ?, phone = ?,
        student_code = ?, active = ?, completed_lessons = ?, updated_at = ?
      WHERE id = ?
    `).run(
      next.name, next.email, next.username, next.role, next.class_name,
      next.phone, next.student_code, next.active, next.completed_lessons, nowISO(), String(id)
    );
    return getUserById(id);
  }

  function setPassword(id, passwordHash) {
    db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?")
      .run(passwordHash, nowISO(), String(id));
  }

  function deleteUser(id) {
    return db.prepare("DELETE FROM users WHERE id = ?").run(String(id)).changes > 0;
  }

  function countActiveAdmins() {
    return Number(db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND active = 1").get().n);
  }

  /* ---------- Sessions ---------- */

  function createSession(userId, options) {
    const remember = !!options.remember;
    const ttl = remember ? SESSION_TTL.remember : SESSION_TTL.session;
    const id = randomId(18);
    const now = new Date();
    const expires = new Date(now.getTime() + ttl);
    db.prepare(`
      INSERT INTO sessions (id, user_id, remember, ip, user_agent, created_at, last_seen_at, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, String(userId), remember ? 1 : 0,
      String(options.ip || "").slice(0, 120),
      String(options.userAgent || "").slice(0, 300),
      now.toISOString(), now.toISOString(), expires.toISOString()
    );
    return {
      id,
      userId: String(userId),
      remember,
      createdAt: now.toISOString(),
      expiresAt: expires.toISOString(),
      ttl
    };
  }

  function getSession(sid) {
    const row = db.prepare(`
      SELECT s.*, u.id AS u_id, u.name AS u_name, u.email AS u_email, u.username AS u_username,
        u.password_hash AS u_password_hash, u.role AS u_role, u.class_name AS u_class, u.phone AS u_phone,
        u.student_code AS u_student_code, u.active AS u_active, u.completed_lessons AS u_completed_lessons,
        u.created_at AS u_created_at, u.updated_at AS u_updated_at
      FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = ?
    `).get(String(sid));
    if (!row) return null;
    return {
      session: {
        id: row.id,
        userId: row.user_id,
        remember: Number(row.remember) === 1,
        ip: row.ip,
        userAgent: row.user_agent,
        createdAt: row.created_at,
        lastSeenAt: row.last_seen_at,
        expiresAt: row.expires_at,
        revokedAt: row.revoked_at
      },
      user: mapUser({
        id: row.u_id,
        name: row.u_name,
        email: row.u_email,
        username: row.u_username,
        role: row.u_role,
        class_name: row.u_class,
        phone: row.u_phone,
        student_code: row.u_student_code,
        active: row.u_active,
        completed_lessons: row.u_completed_lessons,
        created_at: row.u_created_at,
        updated_at: row.u_updated_at
      })
    };
  }

  function touchSession(sid) {
    db.prepare("UPDATE sessions SET last_seen_at = ? WHERE id = ? AND revoked_at IS NULL")
      .run(nowISO(), String(sid));
  }

  function revokeSession(sid) {
    return db.prepare("UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL")
      .run(nowISO(), String(sid)).changes > 0;
  }

  function revokeUserSessions(userId, keepSid) {
    if (keepSid) {
      return db.prepare(
        "UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND id <> ? AND revoked_at IS NULL"
      ).run(nowISO(), String(userId), String(keepSid)).changes;
    }
    return db.prepare(
      "UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL"
    ).run(nowISO(), String(userId)).changes;
  }

  function cleanupSessions() {
    const cutoff = nowISO();
    db.prepare("DELETE FROM sessions WHERE expires_at < ? OR revoked_at IS NOT NULL").run(cutoff);
  }

  /* ---------- Password resets ---------- */

  function createPasswordReset(userId, tokenHash) {
    db.prepare(
      "UPDATE password_resets SET used_at = ? WHERE user_id = ? AND used_at IS NULL"
    ).run(nowISO(), String(userId));
    const id = "pr_" + randomId(6);
    const created = new Date();
    const expires = new Date(created.getTime() + RESET_TTL);
    db.prepare(`
      INSERT INTO password_resets (id, user_id, token_hash, created_at, expires_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, String(userId), tokenHash, created.toISOString(), expires.toISOString());
    return { id, expiresAt: expires.toISOString() };
  }

  function findPasswordReset(tokenHash) {
    return db.prepare(`
      SELECT * FROM password_resets
      WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?
      ORDER BY created_at DESC LIMIT 1
    `).get(String(tokenHash), nowISO()) || null;
  }

  function usePasswordReset(id) {
    db.prepare("UPDATE password_resets SET used_at = ? WHERE id = ?").run(nowISO(), String(id));
  }

  /* ---------- Login events ---------- */

  function recordLoginEvent(event) {
    db.prepare(`
      INSERT INTO login_events (user_id, identifier, ok, reason, ip, user_agent, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      event.userId ? String(event.userId) : null,
      String(event.identifier || "").slice(0, 190),
      event.ok ? 1 : 0,
      String(event.reason || "").slice(0, 120),
      String(event.ip || "").slice(0, 120),
      String(event.userAgent || "").slice(0, 300),
      nowISO()
    );
  }

  function lastLoginAt(userId) {
    const row = db.prepare(
      "SELECT MAX(created_at) AS last FROM login_events WHERE user_id = ? AND ok = 1"
    ).get(String(userId));
    return row ? row.last || null : null;
  }

  return {
    raw: db,
    SESSION_TTL,
    RESET_TTL,
    getUserById,
    getUserByIdentifier,
    getPasswordHash,
    publicUser,
    listUsers,
    emailExists,
    usernameExists,
    createUser,
    updateUser,
    setPassword,
    deleteUser,
    countActiveAdmins,
    createSession,
    getSession,
    touchSession,
    revokeSession,
    revokeUserSessions,
    cleanupSessions,
    createPasswordReset,
    findPasswordReset,
    usePasswordReset,
    recordLoginEvent,
    lastLoginAt,
    close: () => db.close()
  };
}

module.exports = { createStore, mapUser, SESSION_TTL, RESET_TTL };
