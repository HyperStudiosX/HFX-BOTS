
const { Events } = require("discord.js");

const { db } = require("../database");
const { detectUsedInvite } = require("../inviteManager");
const { detectSuspiciousJoin } = require("../fakeDetector");
const { logMemberJoin, logSuspiciousActivity } = require("../logger");

module.exports = {
  name: Events.GuildMemberAdd,

  async execute(member) {
    const guildId = member.guild.id;
    const memberId = member.id;
    const joinedAt = Date.now();
    const accountCreatedAt = member.user.createdTimestamp;

    let inviterId = null;
    let inviteCode = null;

    try {
      const result = await detectUsedInvite(member.guild);

      if (result.invite) {
        inviterId = result.invite.inviterId;
        inviteCode = result.invite.code;
      }
    } catch (error) {
      console.error("Invite detection failed:", error.message);
    }

    const detection = detectSuspiciousJoin(member, inviterId);

    const status = detection.suspicious ? "fake" : "real";
    const reason = detection.reasons.join("; ") || null;

    try {
      const transaction = db.transaction(() => {
        db.prepare(`
          INSERT OR REPLACE INTO member_invites (
            guild_id,
            member_id,
            inviter_id,
            invite_code,
            joined_at,
            account_created_at,
            status,
            reason
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          guildId,
          memberId,
          inviterId,
          inviteCode,
          joinedAt,
          accountCreatedAt,
          status,
          reason
        );

        db.prepare(`
          INSERT INTO invite_uses (
            guild_id,
            inviter_id,
            invite_code,
            member_id,
            status,
            reason,
            joined_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(
          guildId,
          inviterId,
          inviteCode,
          memberId,
          status,
          reason,
          joinedAt
        );

        if (inviterId) {
          db.prepare(`
            INSERT OR IGNORE INTO invite_stats (
              guild_id,
              inviter_id
            )
            VALUES (?, ?)
          `).run(guildId, inviterId);

          if (status === "fake") {
            db.prepare(`
              UPDATE invite_stats
              SET fake = fake + 1
              WHERE guild_id = ? AND inviter_id = ?
            `).run(guildId, inviterId);
          } else {
            db.prepare(`
              UPDATE invite_stats
              SET regular = regular + 1
              WHERE guild_id = ? AND inviter_id = ?
            `).run(guildId, inviterId);
          }
        }
      });

      transaction();
    } catch (error) {
      console.error("Failed to save invite record:", error.message);
    }

    await logMemberJoin(member, {
      inviterId,
      inviteCode,
      accountAgeDays: detection.accountAgeDays,
      suspicious: detection.suspicious,
      reasons: detection.reasons,
    });

    if (detection.suspicious) {
      await logSuspiciousActivity(member.guild, {
        memberId,
        inviterId,
        reasons: detection.reasons,
        description: "A potentially suspicious invite was detected.",
      });
    }
  },
};
