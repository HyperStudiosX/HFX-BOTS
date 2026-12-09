const { EmbedBuilder } = require('discord.js');
const { db } = require('../../database');

module.exports = {
  name: 'inviter',
  aliases: ['whoinvited'],
  description: 'Show who invited a member.',
  usage: '.inviter [@member]',

  async execute(message, args) {
    const member =
      message.mentions.members.first() ||
      (args[0]
        ? await message.guild.members.fetch(args[0]).catch(() => null)
        : message.member);

    if (!member) {
      return message.reply('Usage: `.inviter [@member]`');
    }

    const record = db.prepare(`
      SELECT inviter_id, status
      FROM member_invites
      WHERE guild_id = ? AND member_id = ?
      LIMIT 1
    `).get(message.guild.id, member.id);

    if (!record || !record.inviter_id || record.status === 'removed') {
      return message.reply(`I don't have a recorded inviter for **${member.user.tag}**.`);
    }

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('Invite Record')
      .setDescription(`**${member.user.tag}** was invited by <@${record.inviter_id}>.`)
      .setFooter({ text: `Member ID: ${member.id}` })
      .setTimestamp();

    return message.reply({ embeds: [embed] });
  }
};
