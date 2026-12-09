const {
  SlashCommandBuilder,
  PermissionFlagsBits
} = require('discord.js');
const { db } = require('../../database');
const config = require('../../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rmi')
    .setDescription('Reset a member’s invite statistics.')
    .addUserOption(option =>
      option
        .setName('member')
        .setDescription('Member whose invite stats to reset')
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

    try {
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

      resetMemberInvites(interaction.guildId, user.id);

      return interaction.reply(
        `Reset invite statistics for **${user.tag}**.`
      );
    } catch (error) {
      console.error('[Slash RMI Error]', error);
      return interaction.reply({
        content: 'Could not reset invite statistics. Check the bot logs.',
        ephemeral: true
      });
    }
  }
};
