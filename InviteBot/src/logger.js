
const {
  EmbedBuilder,
  Colors,
} = require("discord.js");

const config = require("../config");

async function sendLog(guild, embed) {
  const channelId = config.invites.logChannelId;

  if (!channelId) return false;

  const channel = guild.channels.cache.get(channelId);

  if (!channel || !channel.isTextBased()) {
    return false;
  }

  try {
    await channel.send({ embeds: [embed] });
    return true;
  } catch (error) {
    console.error("Failed to send invite log:", error.message);
    return false;
  }
}

async function logMemberJoin(member, data = {}) {
  if (!config.invites.joinLogs) return;

  const embed = new EmbedBuilder()
    .setColor(data.suspicious ? Colors.Orange : Colors.Green)
    .setTitle("Member Joined")
    .setThumbnail(member.user.displayAvatarURL())
    .addFields(
      {
        name: "Member",
        value: `${member.user.tag} (${member.id})`,
      },
      {
        name: "Inviter",
        value: data.inviterId
          ? `<@${data.inviterId}>`
          : "Unknown",
      },
      {
        name: "Invite Code",
        value: data.inviteCode || "Unknown",
      },
      {
        name: "Account Age",
        value: data.accountAgeDays !== undefined
          ? `${data.accountAgeDays} days`
          : "Unknown",
      },
      {
        name: "Status",
        value: data.suspicious
          ? "Suspicious"
          : "Normal",
      }
    )
    .setTimestamp();

  if (data.reasons?.length) {
    embed.addFields({
      name: "Detection Reasons",
      value: data.reasons.join("\n").slice(0, 1024),
    });
  }

  await sendLog(member.guild, embed);
}

async function logMemberLeave(member, data = {}) {
  if (!config.invites.leaveLogs) return;

  const embed = new EmbedBuilder()
    .setColor(Colors.Red)
    .setTitle("Member Left")
    .setThumbnail(member.user.displayAvatarURL())
    .addFields(
      {
        name: "Member",
        value: `${member.user.tag} (${member.id})`,
      },
      {
        name: "Original Inviter",
        value: data.inviterId
          ? `<@${data.inviterId}>`
          : "Unknown",
      },
      {
        name: "Previous Status",
        value: data.status || "Unknown",
      }
    )
    .setTimestamp();

  await sendLog(member.guild, embed);
}

async function logSuspiciousActivity(guild, data = {}) {
  const embed = new EmbedBuilder()
    .setColor(Colors.Orange)
    .setTitle("Suspicious Invite Activity")
    .setDescription(data.description || "Suspicious activity detected.")
    .setTimestamp();

  if (data.memberId) {
    embed.addFields({
      name: "Member",
      value: `<@${data.memberId}> (${data.memberId})`,
    });
  }

  if (data.inviterId) {
    embed.addFields({
      name: "Inviter",
      value: `<@${data.inviterId}>`,
    });
  }

  if (data.reasons?.length) {
    embed.addFields({
      name: "Reasons",
      value: data.reasons.join("\n").slice(0, 1024),
    });
  }

  await sendLog(guild, embed);
}

module.exports = {
  logMemberJoin,
  logMemberLeave,
  logSuspiciousActivity,
};
