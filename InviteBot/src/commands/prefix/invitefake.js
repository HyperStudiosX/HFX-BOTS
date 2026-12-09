const { EmbedBuilder } = require('discord.js');
const { db } = require('../../database');

module.exports = {
  name: 'invitefake',
  aliases: ['ifake'],
  description: 'Show a member’s recorded fake invites.',
  usage: '.invitefake [@member]',

  async execute(message, args) {
    const member =
      message.mentions.members.first() ||
      (args[0]
        ? await message.guild.members.fetch(args[0]).catch(() => null)
        : message.member);

    if (!member) {
      return message.reply('Usage: `.invitefake [@member]`');
    }

    const stats = db.prepare(`
      SELECT fake
      FROM invite_stats
      WHERE guild_id = ? AND user_id = ?
    `).get(message.guild.id, member.id);

    const fakeCount = stats?.fake ?? 0;

    const embed = new EmbedBuilder()
      .setColor(0xED4245)
      .setTitle(`Fake Invites — ${member.user.tag}`)
      .setThumbnail(member.user.displayAvatarURL())
      .setDescription(`Recorded fake invites: **${fakeCount}**`)
      .setFooter({ text: `User ID: ${member.id}` })
      .setTimestamp();

    return message.reply({ embeds: [embed] });
  }
};
