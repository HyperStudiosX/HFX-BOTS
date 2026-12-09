
const { EmbedBuilder } = require("discord.js");
const { getLeaderboard } = require("../../database");

module.exports = {
  name: "ilb",
  aliases: ["inviteleaderboard", "invitelb"],

  async execute(message, args) {
    const requestedLimit = Number(args[0]) || 10;
    const limit = Math.min(Math.max(requestedLimit, 1), 25);

    const leaderboard = getLeaderboard(
      message.guild.id,
      limit
    );

    if (!leaderboard.length) {
      return message.reply(
        "❌ No invite statistics found for this server."
      );
    }

    const entries = leaderboard.map((stats, index) => {
      const total = stats.total || 0;

      return (
        `**${index + 1}.** <@${stats.inviter_id}>\n` +
        `┗ Real: ${stats.regular || 0} | ` +
        `Bonus: ${stats.bonus || 0} | ` +
        `Fake: ${stats.fake || 0} | ` +
        `Left: ${stats.left || 0}\n` +
        `┗ Total: **${total}**`
      );
    });

    const embed = new EmbedBuilder()
      .setColor("#5865F2")
      .setTitle("Invite Leaderboard")
      .setDescription(entries.join("\n\n"))
      .setFooter({
        text: `Showing top ${leaderboard.length} inviters`,
      })
      .setTimestamp();

    return message.reply({ embeds: [embed] });
  },
};
