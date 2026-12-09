const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getLeaderboard } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ilb')
    .setDescription('Show the invite leaderboard.'),

  async execute(interaction) {
    const leaderboard = getLeaderboard(interaction.guildId, 10);

    if (!leaderboard.length) {
      return interaction.reply({
        content: 'No invite statistics have been recorded yet.',
        ephemeral: true
      });
    }

    const lines = leaderboard.map((entry, index) => {
      const total = (entry.regular || 0) + (entry.bonus || 0);
      return `**${index + 1}.** <@${entry.user_id}> — **${total}** invites`;
    });

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('Invite Leaderboard')
      .setDescription(lines.join('\n'))
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  }
};
