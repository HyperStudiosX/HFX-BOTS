const { PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database');
const config = require('../../../config');

module.exports = {
  name: 'invitebonus',
  aliases: ['ib'],
  description: 'Add or remove bonus invites for a member.',
  usage: '.invitebonus @member <amount>',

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

    const amountArg = args.find((arg) => /^-?\d+$/.test(arg));
    const amount = Number(amountArg);

    if (!member || !amountArg || !Number.isSafeInteger(amount) || amount === 0) {
      return message.reply('Usage: `.invitebonus @member <amount>`\nUse a positive amount to add bonus invites or a negative amount to remove them.');
    }

    const updateBonus = db.transaction((guildId, userId, change) => {
      db.prepare(`
        INSERT INTO invite_stats (guild_id, user_id, regular, bonus, fake, left)
        VALUES (?, ?, 0, ?, 0, 0)
        ON CONFLICT(guild_id, user_id)
        DO UPDATE SET bonus = MAX(0, bonus + excluded.bonus)
      `).run(guildId, userId, change);
    });

    try {
      updateBonus(message.guild.id, member.id, amount);

      const updated = db.prepare(`
        SELECT bonus
        FROM invite_stats
        WHERE guild_id = ? AND user_id = ?
      `).get(message.guild.id, member.id);

      return message.reply(
        `✅ Updated bonus invites for **${member.user.tag}**. Current bonus: **${updated?.bonus ?? 0}**.`
      );
    } catch (error) {
      console.error('[InviteBonus Command Error]', error);
      return message.reply('❌ Could not update bonus invites. Check the bot logs.');
    }
  }
};
