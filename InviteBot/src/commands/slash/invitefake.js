const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { db } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('invitefake')
    .setDescription('Show a member’s recorded fake invites.')
    .addUserOption(option =>
      option
        .setName('member')
        .setDescription('Member to check')
        .setRequired(false)
    ),

  async execute(interaction) {
    const user = interaction.options.getUser('member') || interaction.user;

    const stats = db.prepare(`
      SELECT fake
      FROM invite_stats
      WHERE guild_id = ? AND user_id = ?
    `).get(interaction.guildId, user.id);

    const embed = new EmbedBuilder()
      .setColor(0xED4245)
      .setTitle(`Fake Invites — ${user.tag}`)
      .setThumbnail(user.displayAvatarURL())
      .setDescription(`Recorded fake invites: **${stats?.fake ?? 0}**`)
      .setFooter({ text: `User ID: ${user.id}` })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  }
};
