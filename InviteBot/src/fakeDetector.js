
const config = require("../config");

const recentJoins = new Map();

function getAccountAgeDays(member) {
  const createdAt = member.user.createdTimestamp;
  const ageMs = Date.now() - createdAt;

  return Math.floor(ageMs / (24 * 60 * 60 * 1000));
}

function getJoinKey(guildId, inviterId) {
  return `${guildId}:${inviterId || "unknown"}`;
}

function recordJoin(guildId, inviterId, memberId) {
  const key = getJoinKey(guildId, inviterId);

  if (!recentJoins.has(key)) {
    recentJoins.set(key, []);
  }

  const joins = recentJoins.get(key);
  const now = Date.now();

  const windowMs =
    config.detection.suspiciousJoinWindowSeconds * 1000;

  const recent = joins.filter(
    (join) => now - join.timestamp <= windowMs
  );

  recent.push({
    memberId,
    timestamp: now,
  });

  recentJoins.set(key, recent);

  return recent.length;
}

function detectSuspiciousJoin(member, inviterId) {
  const reasons = [];
  const accountAgeDays = getAccountAgeDays(member);

  if (
    accountAgeDays <
    config.detection.minAccountAgeDays
  ) {
    reasons.push(
      `New account: ${accountAgeDays} days old`
    );
  }

  const recentJoinCount = recordJoin(
    member.guild.id,
    inviterId,
    member.id
  );

  if (recentJoinCount >= 5) {
    reasons.push(
      `${recentJoinCount} joins from the same inviter within the suspicious join window`
    );
  }

  return {
    suspicious: reasons.length > 0,
    reasons,
    accountAgeDays,
    recentJoinCount,
  };
}

function clearRecentJoins(guildId) {
  for (const key of recentJoins.keys()) {
    if (key.startsWith(`${guildId}:`)) {
      recentJoins.delete(key);
    }
  }
}

module.exports = {
  getAccountAgeDays,
  recordJoin,
  detectSuspiciousJoin,
  clearRecentJoins,
};
