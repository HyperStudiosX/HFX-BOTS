
require("dotenv").config();

const config = {
  bot: {
    token: process.env.BOT_TOKEN,
    clientId: process.env.CLIENT_ID,
    ownerId: process.env.OWNER_ID,
    name: process.env.BOT_NAME || "HFX Invite Tracker",
  },

  commands: {
    prefix: process.env.PREFIX || ".",
  },

  database: {
    path: process.env.DATABASE_PATH || "./data/invites.db",
  },

  invites: {
    logChannelId: process.env.INVITE_LOG_CHANNEL_ID || null,
    joinLogs: process.env.INVITE_JOIN_LOG !== "false",
    leaveLogs: process.env.INVITE_LEAVE_LOG !== "false",
  },

  detection: {
    minAccountAgeDays: Number(
      process.env.MIN_ACCOUNT_AGE_DAYS || 7
    ),

    suspiciousJoinWindowSeconds: Number(
      process.env.SUSPICIOUS_JOIN_WINDOW_SECONDS || 60
    ),
  },

  development: {
    guildId: process.env.GUILD_ID || null,
  },
};

module.exports = config;
