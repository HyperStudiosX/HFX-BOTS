const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getMemberInvite } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('invited')
    .setDescription('Check who invited a member.')
    .addUserOption(option =>
      option
        .setName('member')
        .setDescription('Member to check')
        .setRequired(false)
    ),

  async execute(interaction) {
    const member = interaction.options.getUser('member') || interaction.user;
    const record = getMemberInvite(interaction.guildId, member.id);

    if (!record || !record.inviter_id || record.status === 'removed') {
      return interaction.reply({
        content: `I don't have a recorded inviter for **${member.tag}**.`,
        ephemeral: true
      });
    }

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('Invite Record')
      .setDescription(`**${member.tag}** was invited by <@${record.inviter_id}>.`)
      .setFooter({ text: `Member ID: ${member.id}` })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  }
};
