
require("dotenv").config();

const fs = require("fs");
const path = require("path");

const {
  REST,
  Routes,
} = require("discord.js");

const config = require("../config");

const commandsPath = path.join(__dirname, "commands", "slash");

async function deployCommands() {
  if (!config.bot.token || !config.bot.clientId) {
    throw new Error(
      "BOT_TOKEN and CLIENT_ID must be configured in .env"
    );
  }

  if (!fs.existsSync(commandsPath)) {
    throw new Error(
      "Slash commands directory does not exist."
    );
  }

  const commandFiles = fs
    .readdirSync(commandsPath)
    .filter((file) => file.endsWith(".js"));

  const commands = [];

  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);

    if (!command.data) {
      console.warn(`Skipping invalid command: ${file}`);
      continue;
    }

    commands.push(command.data.toJSON());
  }

  const rest = new REST({ version: "10" }).setToken(
    config.bot.token
  );

  const route = config.development.guildId
    ? Routes.applicationGuildCommands(
        config.bot.clientId,
        config.development.guildId
      )
    : Routes.applicationCommands(config.bot.clientId);

  console.log(
    `Registering ${commands.length} slash commands...`
  );

  await rest.put(route, { body: commands });

  console.log("Slash commands registered successfully.");
}

deployCommands().catch((error) => {
  console.error("Failed to deploy slash commands:", error);
  process.exitCode = 1;
});
