require('dotenv').config();

module.exports = {
  token: process.env.BOT_TOKEN,
  clientId: process.env.CLIENT_ID,
  guildId: process.env.GUILD_ID || null,

  prefix: process.env.PREFIX || '.',
  botName: process.env.BOT_NAME || 'HFX Invite Tracker',
  ownerId: process.env.OWNER_ID || '',

  databasePath: process.env.DATABASE_PATH || './data/invites.db',

  inviteLogChannelId: process.env.INVITE_LOG_CHANNEL_ID || '',
  suspiciousLogChannelId: process.env.SUSPICIOUS_LOG_CHANNEL_ID || '',

  minAccountAgeDays: Number.parseInt(
    process.env.MIN_ACCOUNT_AGE_DAYS || '7',
    10
  ),

  suspiciousJoinWindowSeconds: Number.parseInt(
    process.env.SUSPICIOUS_JOIN_WINDOW_SECONDS || '60',
    10
  )
};
