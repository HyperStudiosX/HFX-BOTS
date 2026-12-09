
const { EmbedBuilder } = require("discord.js");
const { getStats } = require("../../database");

module.exports = {
  name: "invites",
  aliases: ["i"],

  async execute(message, args) {
    const target =
      message.mentions.members.first() ||
      (args[0]
        ? await message.guild.members
            .fetch(args[0])
            .catch(() => null)
        : null);

    const member = target || message.member;

    const stats = getStats(
      message.guild.id,
      member.id
    );

    const real = stats.regular || 0;
    const bonus = stats.bonus || 0;
    const fake = stats.fake || 0;
    const left = stats.left || 0;

    const embed = new EmbedBuilder()
      .setColor("#5865F2")
      .setTitle("Invite Statistics")
      .setThumbnail(member.user.displayAvatarURL())
      .setDescription(`Invite stats for ${member}`)
      .addFields(
        {
          name: "Total Invites",
          value: `**${real + bonus}**`,
          inline: true,
        },
        {
          name: "Real",
          value: `**${real}**`,
          inline: true,
        },
        {
          name: "Bonus",
          value: `**${bonus}**`,
          inline: true,
        },
        {
          name: "Fake",
          value: `**${fake}**`,
          inline: true,
        },
        {
          name: "Left",
          value: `**${left}**`,
          inline: true,
        }
      )
      .setFooter({
        text: `Requested by ${message.author.tag}`,
      })
      .setTimestamp();

    return message.reply({ embeds: [embed] });
  },
};
