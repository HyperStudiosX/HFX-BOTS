const { PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { getGuildSettings } = require('../../database');
const config = require('../../../config');

module.exports = {
  name: 'invitesettings',
  aliases: ['isettings'],
  description: 'View invite tracker settings for this server.',
  usage: '.invitesettings',

  async execute(message) {
    const isOwner = message.author.id === config.ownerId;
    const canManageGuild = message.member.permissions.has(
      PermissionFlagsBits.ManageGuild
    );

    if (!isOwner && !canManageGuild) {
      return message.reply('❌ You need **Manage Server** permission to use this command.');
    }

    const settings = getGuildSettings(message.guild.id);

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle(`Invite Tracker Settings — ${message.guild.name}`)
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

    return message.reply({ embeds: [embed] });
  }
};
