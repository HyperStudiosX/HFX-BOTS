const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");
const config = require("../config");

const databasePath = path.resolve(config.database.path);

fs.mkdirSync(path.dirname(databasePath), {
  recursive: true,
});

const db = new Database(databasePath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS guild_settings (
    guild_id TEXT PRIMARY KEY,
    prefix TEXT DEFAULT '.',
    log_channel_id TEXT,
    min_account_age_days INTEGER DEFAULT 7,
    suspicious_join_window_seconds INTEGER DEFAULT 60,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS invite_stats (
    guild_id TEXT NOT NULL,
    inviter_id TEXT NOT NULL,
    regular INTEGER DEFAULT 0,
    bonus INTEGER DEFAULT 0,
    fake INTEGER DEFAULT 0,
    left INTEGER DEFAULT 0,
    PRIMARY KEY (guild_id, inviter_id)
  );

  CREATE TABLE IF NOT EXISTS invite_uses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id TEXT NOT NULL,
    inviter_id TEXT,
    invite_code TEXT,
    member_id TEXT NOT NULL,
    status TEXT DEFAULT 'real',
    reason TEXT,
    joined_at INTEGER NOT NULL,
    left_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS invite_snapshots (
    guild_id TEXT NOT NULL,
    invite_code TEXT NOT NULL,
    inviter_id TEXT,
    uses INTEGER DEFAULT 0,
    PRIMARY KEY (guild_id, invite_code)
  );

  CREATE TABLE IF NOT EXISTS member_invites (
    guild_id TEXT NOT NULL,
    member_id TEXT NOT NULL,
    inviter_id TEXT,
    invite_code TEXT,
    joined_at INTEGER NOT NULL,
    account_created_at INTEGER NOT NULL,
    status TEXT DEFAULT 'real',
    reason TEXT,
    PRIMARY KEY (guild_id, member_id)
  );

  CREATE INDEX IF NOT EXISTS idx_invite_uses_member
  ON invite_uses(guild_id, member_id);

  CREATE INDEX IF NOT EXISTS idx_invite_uses_inviter
  ON invite_uses(guild_id, inviter_id);

  CREATE INDEX IF NOT EXISTS idx_member_invites_inviter
  ON member_invites(guild_id, inviter_id);
`);

const statements = {
  getStats: db.prepare(`
    SELECT *
    FROM invite_stats
    WHERE guild_id = ? AND inviter_id = ?
  `),

  createStats: db.prepare(`
    INSERT OR IGNORE INTO invite_stats (guild_id, inviter_id)
    VALUES (?, ?)
  `),

  getOrCreateStats: db.prepare(`
    INSERT OR IGNORE INTO invite_stats (guild_id, inviter_id)
    VALUES (?, ?)
  `),

  getGuildSettings: db.prepare(`
    SELECT *
    FROM guild_settings
    WHERE guild_id = ?
  `),

  createGuildSettings: db.prepare(`
    INSERT OR IGNORE INTO guild_settings
    (guild_id, created_at)
    VALUES (?, ?)
  `),

  getMemberInvite: db.prepare(`
    SELECT *
    FROM member_invites
    WHERE guild_id = ? AND member_id = ?
  `),

  getInviteSnapshot: db.prepare(`
    SELECT *
    FROM invite_snapshots
    WHERE guild_id = ? AND invite_code = ?
  `),

  getGuildSnapshots: db.prepare(`
    SELECT *
    FROM invite_snapshots
    WHERE guild_id = ?
  `),

  getLeaderboard: db.prepare(`
    SELECT
      inviter_id,
      inviter_id AS user_id,
      regular,
      bonus,
      fake,
      left,
      (regular + bonus) AS total
    FROM invite_stats
    WHERE guild_id = ?
    ORDER BY total DESC
    LIMIT ?
  `),
};

function getStats(guildId, inviterId) {
  statements.getOrCreateStats.run(guildId, inviterId);
  return statements.getStats.get(guildId, inviterId);
}

function getGuildSettings(guildId) {
  statements.createGuildSettings.run(guildId, Date.now());
  return statements.getGuildSettings.get(guildId);
}

function getMemberInvite(guildId, memberId) {
  return statements.getMemberInvite.get(guildId, memberId);
}

function getInviteSnapshot(guildId, inviteCode) {
  return statements.getInviteSnapshot.get(guildId, inviteCode);
}

function getGuildSnapshots(guildId) {
  return statements.getGuildSnapshots.all(guildId);
}

function getLeaderboard(guildId, limit = 10) {
  return statements.getLeaderboard.all(guildId, limit);
}

module.exports = {
  db,
  statements,
  getStats,
  getGuildSettings,
  getMemberInvite,
  getInviteSnapshot,
  getGuildSnapshots,
  getLeaderboard,
};
