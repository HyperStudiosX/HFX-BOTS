const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { db } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('inviteinfo')
    .setDescription('Show details about a tracked invite code.')
    .addStringOption(option =>
      option
        .setName('code')
        .setDescription('Invite code to look up')
        .setRequired(true)
    ),

  async execute(interaction) {
    const code = interaction.options.getString('code').trim();

    const invite = db.prepare(`
      SELECT code, inviter_id, uses, status, created_at
      FROM invite_uses
      WHERE guild_id = ? AND code = ?
      ORDER BY created_at DESC
      LIMIT 1
    `).get(interaction.guildId, code);

    if (!invite) {
      return interaction.reply({
        content: 'I could not find a tracked invite with that code.',
        ephemeral: true
      });
    }

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('Tracked Invite Details')
      .addFields(
        { name: 'Invite Code', value: `\`${invite.code}\``, inline: true },
        {
          name: 'Inviter',
          value: invite.inviter_id ? `<@${invite.inviter_id}>` : 'Unknown',
          inline: true
        },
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

    return interaction.reply({ embeds: [embed] });
  }
};
