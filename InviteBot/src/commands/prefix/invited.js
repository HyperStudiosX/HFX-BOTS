
const { EmbedBuilder } = require("discord.js");
const { getMemberInvite } = require("../../database");

module.exports = {
  name: "invited",

  async execute(message, args) {
    const target =
      message.mentions.members.first() ||
      (args[0]
        ? await message.guild.members
            .fetch(args[0])
            .catch(() => null)
        : null);

    if (!target) {
      return message.reply(
        "❌ Please mention a member or provide their ID."
      );
    }

    const record = getMemberInvite(
      message.guild.id,
      target.id
    );

    if (!record) {
      return message.reply(
        "❌ No invite record found for this member."
      );
    }

    const inviter = record.inviter_id
      ? `<@${record.inviter_id}>`
      : "Unknown";

    const embed = new EmbedBuilder()
      .setColor("#5865F2")
      .setTitle("Invite Information")
      .setThumbnail(target.user.displayAvatarURL())
      .addFields(
        {
          name: "Member",
          value: `${target.user.tag} (${target.id})`,
        },
        {
          name: "Invited By",
          value: inviter,
        },
        {
          name: "Invite Code",
          value: record.invite_code || "Unknown",
        },
        {
          name: "Status",
          value: record.status || "Unknown",
          inline: true,
        },
        {
          name: "Join Date",
          value: `<t:${Math.floor(record.joined_at / 1000)}:F>`,
        },
        {
          name: "Account Created",
          value: `<t:${Math.floor(record.account_created_at / 1000)}:F>`,
        }
      )
      .setTimestamp();

    return message.reply({ embeds: [embed] });
  },
};
