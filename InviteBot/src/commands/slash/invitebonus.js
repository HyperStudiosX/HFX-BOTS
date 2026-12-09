const {
  SlashCommandBuilder,
  PermissionFlagsBits
} = require('discord.js');
const { db } = require('../../database');
const config = require('../../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('invitebonus')
    .setDescription('Add or remove bonus invites for a member.')
    .addUserOption(option =>
      option
        .setName('member')
        .setDescription('Member to update')
        .setRequired(true)
    )
    .addIntegerOption(option =>
      option
        .setName('amount')
        .setDescription('Positive to add, negative to remove')
        .setRequired(true)
    ),

  async execute(interaction) {
    const isOwner = interaction.user.id === config.ownerId;
    const canManageGuild = interaction.memberPermissions.has(
      PermissionFlagsBits.ManageGuild
    );

    if (!isOwner && !canManageGuild) {
      return interaction.reply({
        content: 'You need **Manage Server** permission to use this command.',
        ephemeral: true
      });
    }

    const user = interaction.options.getUser('member');
    const amount = interaction.options.getInteger('amount');

    if (amount === 0) {
      return interaction.reply({
        content: 'Amount cannot be zero.',
        ephemeral: true
      });
    }

    try {
      db.prepare(`
        INSERT INTO invite_stats (guild_id, user_id, regular, bonus, fake, left)
        VALUES (?, ?, 0, ?, 0, 0)
        ON CONFLICT(guild_id, user_id)
        DO UPDATE SET bonus = MAX(0, bonus + excluded.bonus)
      `).run(interaction.guildId, user.id, amount);

      const stats = db.prepare(`
        SELECT bonus
        FROM invite_stats
        WHERE guild_id = ? AND user_id = ?
      `).get(interaction.guildId, user.id);

      return interaction.reply(
        `Updated bonus invites for **${user.tag}**. Current bonus: **${stats?.bonus ?? 0}**.`
      );
    } catch (error) {
      console.error('[Slash InviteBonus Error]', error);
      return interaction.reply({
        content: 'Could not update bonus invites. Check the bot logs.',
        ephemeral: true
      });
    }
  }
};
