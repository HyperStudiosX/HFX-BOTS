
const { EmbedBuilder, PermissionsBitField } = require("discord.js");

module.exports = {
  name: "invite",

  async execute(message, args, client) {
    const inviteUrl = `https://discord.com/oauth2/authorize?client_id=${client.user.id}&permissions=${PermissionsBitField.Flags.ManageGuild}&scope=bot%20applications.commands`;

    const embed = new EmbedBuilder()
      .setColor("#5865F2")
      .setTitle("Invite HFX Invite Tracker")
      .setDescription(
        "Add HFX Invite Tracker to your Discord server using the link below."
      )
      .addFields({
        name: "Bot Invite Link",
        value: `[Click here to invite the bot](${inviteUrl})`,
      })
      .setFooter({
        text: "HFX Invite Tracker",
      });

    return message.reply({ embeds: [embed] });
  },
};
