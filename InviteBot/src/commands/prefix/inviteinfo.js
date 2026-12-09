const { EmbedBuilder } = require('discord.js');
const { db } = require('../../database');

module.exports = {
  name: 'inviteinfo',
  aliases: ['ii'],
  description: 'Show details about a tracked invite code.',
  usage: '.inviteinfo <invite-code>',

  async execute(message, args) {
    const code = args[0]?.trim();

    if (!code) {
      return message.reply('Usage: `.inviteinfo <invite-code>`');
    }

    const invite = db.prepare(`
      SELECT code, inviter_id, uses, status, created_at
      FROM invite_uses
      WHERE guild_id = ? AND code = ?
      ORDER BY created_at DESC
      LIMIT 1
    `).get(message.guild.id, code);

    if (!invite) {
      return message.reply('❌ I could not find a tracked invite with that code.');
    }

    const inviter = invite.inviter_id
      ? `<@${invite.inviter_id}>`
      : 'Unknown';

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('Tracked Invite Details')
      .addFields(
        { name: 'Invite Code', value: `\`${invite.code}\``, inline: true },
        { name: 'Inviter', value: inviter, inline: true },
        { name: 'Recorded Uses', value: String(invite.uses ?? 0), inline: true },
        { name: 'Status', value: invite.status || 'Unknown', inline: true },
        {
          name: 'Created',
          value: invite.created_at
            ? new Date(invite.created_at).toLocaleString()
            : 'Unknown',
          inline: true
        }
      )
      .setTimestamp();

    return message.reply({ embeds: [embed] });
  }
};
