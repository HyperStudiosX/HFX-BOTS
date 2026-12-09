const {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
} = require("discord.js");

const config = require("./config");

if (!config.bot?.token || config.bot.token === "YOUR_BOT_TOKEN") {
  console.error("ERROR: BOT_TOKEN is missing in .env");
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildInvites,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],

  partials: [
    Partials.User,
    Partials.GuildMember,
  ],
});

client.prefixCommands = new Collection();
client.slashCommands = new Collection();

client.config = config;

async function startBot() {
  try {
    console.log("Starting HFX Invite Tracker...");

    // Load event handlers
    const { loadEvents } = require("./src/handlers/eventHandler");
    await loadEvents(client);

    // Load prefix commands
    const { loadPrefixCommands } = require("./src/handlers/prefixHandler");
    await loadPrefixCommands(client);

    // Load slash commands
    const { loadSlashCommands } = require("./src/handlers/slashHandler");
    await loadSlashCommands(client);

    // Connect to Discord
    await client.login(config.bot.token);
  } catch (error) {
    console.error("Failed to start bot:", error);
    process.exit(1);
  }
}

client.on("error", (error) => {
  console.error("Discord client error:", error);
});

process.on("unhandledRejection", (error) => {
  console.error("Unhandled promise rejection:", error);
});

startBot();
