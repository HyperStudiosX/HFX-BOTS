
const { Events } = require("discord.js");

const { db } = require("../database");
const { logMemberLeave } = require("../logger");

module.exports = {
  name: Events.GuildMemberRemove,

  async execute(member) {
    const guildId = member.guild.id;
    const memberId = member.id;

    try {
      const record = db.prepare(`
        SELECT *
        FROM member_invites
        WHERE guild_id = ? AND member_id = ?
      `).get(guildId, memberId);

      if (!record) {
        await logMemberLeave(member, {
          status: "Unknown",
        });

        return;
      }

      const transaction = db.transaction(() => {
        if (record.inviter_id) {
          db.prepare(`
            UPDATE invite_stats
            SET
              left = left + 1,
              regular = CASE
                WHEN regular > 0 AND ? = 'real'
                THEN regular - 1
                ELSE regular
              END,
              fake = CASE
                WHEN fake > 0 AND ? = 'fake'
                THEN fake - 1
                ELSE fake
              END
            WHERE guild_id = ? AND inviter_id = ?
          `).run(
            record.status,
            record.status,
            guildId,
            record.inviter_id
          );
        }

        db.prepare(`
          UPDATE member_invites
          SET status = 'left'
          WHERE guild_id = ? AND member_id = ?
        `).run(guildId, memberId);

        db.prepare(`
          UPDATE invite_uses
          SET status = 'left', left_at = ?
          WHERE guild_id = ?
            AND member_id = ?
            AND status IN ('real', 'fake')
        `).run(Date.now(), guildId, memberId);
      });

      transaction();

      await logMemberLeave(member, {
        inviterId: record.inviter_id,
        status: record.status,
      });

      console.log(
        `${member.user.tag} left ${member.guild.name}`
      );
    } catch (error) {
      console.error(
        "Failed to process member leave:",
        error.message
      );
    }
  },
};
