const {
  SlashCommandBuilder,
  EmbedBuilder
} = require('discord.js');

const { getStats } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('invites')
    .setDescription('Check a member’s invite statistics.')
    .addUserOption(option =>
      option
        .setName('member')
        .setDescription('Member whose invite stats you want to view')
        .setRequired(false)
    ),

  async execute(interaction) {
    const user =
      interaction.options.getUser('member') || interaction.user;

    const stats = getStats(interaction.guildId, user.id);

    const regular = stats?.regular ?? 0;
    const bonus = stats?.bonus ?? 0;
    const fake = stats?.fake ?? 0;
    const left = stats?.left ?? 0;

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle(`Invite Stats — ${user.tag}`)
      .setThumbnail(user.displayAvatarURL())
      .addFields(
        { name: 'Total Invites', value: String(regular + bonus), inline: true },
        { name: 'Regular', value: String(regular), inline: true },
        { name: 'Bonus', value: String(bonus), inline: true },
        { name: 'Fake', value: String(fake), inline: true },
        { name: 'Left', value: String(left), inline: true }
      )
      .setFooter({ text: `User ID: ${user.id}` })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  }
};
