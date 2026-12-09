
const {
  db,
  getGuildSnapshots,
} = require("./database");

const inviteCache = new Map();

function cacheKey(guildId, inviteCode) {
  return `${guildId}:${inviteCode}`;
}

function getCachedInvite(guildId, inviteCode) {
  return inviteCache.get(cacheKey(guildId, inviteCode));
}

function setCachedInvite(guildId, inviteCode, data) {
  inviteCache.set(cacheKey(guildId, inviteCode), data);
}

async function fetchGuildInvites(guild) {
  try {
    const invites = await guild.invites.fetch();

    return invites.map((invite) => ({
      code: invite.code,
      uses: invite.uses ?? 0,
      inviterId: invite.inviter?.id ?? null,
      maxUses: invite.maxUses ?? 0,
      expiresAt: invite.expiresTimestamp ?? null,
    }));
  } catch (error) {
    console.error(
      `Failed to fetch invites for ${guild.id}:`,
      error.message
    );

    return null;
  }
}

async function initializeGuildInvites(guild) {
  const invites = await fetchGuildInvites(guild);

  if (!invites) return false;

  const insertSnapshot = db.prepare(`
    INSERT INTO invite_snapshots
      (guild_id, invite_code, inviter_id, uses)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(guild_id, invite_code)
    DO UPDATE SET
      inviter_id = excluded.inviter_id,
      uses = excluded.uses
  `);

  const transaction = db.transaction((items) => {
    for (const invite of items) {
      insertSnapshot.run(
        guild.id,
        invite.code,
        invite.inviterId,
        invite.uses
      );

      setCachedInvite(guild.id, invite.code, invite);
    }
  });

  transaction(invites);

  return true;
}

async function refreshGuildInvites(guild) {
  const invites = await fetchGuildInvites(guild);

  if (!invites) return false;

  const updateSnapshot = db.prepare(`
    INSERT INTO invite_snapshots
      (guild_id, invite_code, inviter_id, uses)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(guild_id, invite_code)
    DO UPDATE SET
      inviter_id = excluded.inviter_id,
      uses = excluded.uses
  `);

  const transaction = db.transaction((items) => {
    for (const invite of items) {
      updateSnapshot.run(
        guild.id,
        invite.code,
        invite.inviterId,
        invite.uses
      );

      setCachedInvite(guild.id, invite.code, invite);
    }
  });

  transaction(invites);

  return true;
}

async function detectUsedInvite(guild) {
  const invites = await fetchGuildInvites(guild);

  if (!invites) {
    return {
      invite: null,
      reason: "Unable to fetch invites",
    };
  }

  const previousSnapshots = getGuildSnapshots(guild.id);
  const previousMap = new Map(
    previousSnapshots.map((snapshot) => [
      snapshot.invite_code,
      snapshot,
    ])
  );

  let usedInvite = null;

  for (const invite of invites) {
    const previous = previousMap.get(invite.code);

    if (!previous) continue;

    if (invite.uses > previous.uses) {
      usedInvite = invite;
      break;
    }
  }

  const updateSnapshot = db.prepare(`
    INSERT INTO invite_snapshots
      (guild_id, invite_code, inviter_id, uses)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(guild_id, invite_code)
    DO UPDATE SET
      inviter_id = excluded.inviter_id,
      uses = excluded.uses
  `);

  const transaction = db.transaction((items) => {
    for (const invite of items) {
      updateSnapshot.run(
        guild.id,
        invite.code,
        invite.inviterId,
        invite.uses
      );

      setCachedInvite(guild.id, invite.code, invite);
    }
  });

  transaction(invites);

  return {
    invite: usedInvite,
    reason: usedInvite
      ? "Invite use increased"
      : "No invite use change detected",
  };
}

async function removeInviteFromCache(guildId, inviteCode) {
  inviteCache.delete(cacheKey(guildId, inviteCode));

  db.prepare(`
    DELETE FROM invite_snapshots
    WHERE guild_id = ? AND invite_code = ?
  `).run(guildId, inviteCode);
}

function getInviteCache(guildId) {
  const result = [];

  for (const [key, invite] of inviteCache.entries()) {
    if (key.startsWith(`${guildId}:`)) {
      result.push(invite);
    }
  }

  return result;
}

module.exports = {
  fetchGuildInvites,
  initializeGuildInvites,
  refreshGuildInvites,
  detectUsedInvite,
  removeInviteFromCache,
  getCachedInvite,
  getInviteCache,
};
