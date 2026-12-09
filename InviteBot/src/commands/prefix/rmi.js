const { PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database');
const config = require('../../../config');

module.exports = {
  name: 'rmi',
  aliases: [],
  description: 'Reset a member’s invite statistics.',
  usage: '.rmi @member',

  async execute(message, args) {
    const isOwner = message.author.id === config.ownerId;
    const canManageGuild = message.member.permissions.has(
      PermissionFlagsBits.ManageGuild
    );

    if (!isOwner && !canManageGuild) {
      return message.reply('❌ You need **Manage Server** permission to use this command.');
    }

    const member =
      message.mentions.members.first() ||
      (args[0] ? await message.guild.members.fetch(args[0]).catch(() => null) : null);

    if (!member) {
      return message.reply('Usage: `.rmi @member`');
    }

    if (member.id === message.author.id) {
      return message.reply('❌ You cannot reset your own invite stats with this command.');
    }

    const resetMemberInvites = db.transaction((guildId, memberId) => {
      db.prepare(`
        UPDATE invite_uses
        SET status = 'removed'
        WHERE guild_id = ? AND inviter_id = ?
      `).run(guildId, memberId);

      db.prepare(`
        UPDATE member_invites
        SET status = 'removed', inviter_id = NULL
        WHERE guild_id = ? AND inviter_id = ?
      `).run(guildId, memberId);

      db.prepare(`
        DELETE FROM invite_stats
        WHERE guild_id = ? AND user_id = ?
      `).run(guildId, memberId);
    });

    try {
      resetMemberInvites(message.guild.id, member.id);

      return message.reply(
        `✅ Reset invite statistics for **${member.user.tag}**.`
      );
    } catch (error) {
      console.error('[RMI Command Error]', error);
      return message.reply('❌ Could not reset invite statistics. Check the bot logs.');
    }
  }
};
