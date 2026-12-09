const { EmbedBuilder } = require('discord.js');
const { db } = require('../../database');

module.exports = {
  name: 'invitecheck',
  aliases: ['ic'],
  description: 'Check a member’s invite statistics.',
  usage: '.invitecheck [@member]',

  async execute(message, args) {
    const member =
      message.mentions.members.first() ||
      (args[0]
        ? await message.guild.members.fetch(args[0]).catch(() => null)
        : message.member);

    if (!member) {
      return message.reply('Usage: `.invitecheck [@member]`');
    }

    const stats = db.prepare(`
      SELECT regular, bonus, fake, left
      FROM invite_stats
      WHERE guild_id = ? AND user_id = ?
    `).get(message.guild.id, member.id);

    const regular = stats?.regular ?? 0;
    const bonus = stats?.bonus ?? 0;
    const fake = stats?.fake ?? 0;
    const left = stats?.left ?? 0;
    const total = regular + bonus;

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle(`Invite Stats — ${member.user.tag}`)
      .setThumbnail(member.user.displayAvatarURL())
      .addFields(
        { name: 'Total Invites', value: String(total), inline: true },
        { name: 'Regular', value: String(regular), inline: true },
        { name: 'Bonus', value: String(bonus), inline: true },
        { name: 'Fake', value: String(fake), inline: true },
        { name: 'Left', value: String(left), inline: true }
      )
      .setFooter({ text: `User ID: ${member.id}` })
      .setTimestamp();

    return message.reply({ embeds: [embed] });
  }
};
