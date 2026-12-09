const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder
} = require('discord.js');
const { getGuildSettings } = require('../../database');
const config = require('../../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('invitesettings')
    .setDescription('View invite tracker settings for this server.'),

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

    const settings = getGuildSettings(interaction.guildId);

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle(`Invite Tracker Settings — ${interaction.guild.name}`)
      .addFields(
        {
          name: 'Log Channel',
          value: settings?.log_channel_id
            ? `<#${settings.log_channel_id}>`
            : 'Not configured',
          inline: true
        },
        {
          name: 'Minimum Account Age',
          value: `${config.minAccountAgeDays} days`,
          inline: true
        },
        {
          name: 'Suspicious Join Window',
          value: `${config.suspiciousJoinWindowSeconds} seconds`,
          inline: true
        }
      )
      .setFooter({ text: 'Settings are read-only in this command.' })
      .setTimestamp();

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }
};
