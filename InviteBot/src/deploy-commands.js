require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const { REST, Routes } = require('discord.js');

const commandsPath = path.join(__dirname, 'commands', 'slash');
const commandFiles = fs
  .readdirSync(commandsPath)
  .filter((file) => file.endsWith('.js'));

const commands = [];

for (const file of commandFiles) {
  try {
    const command = require(path.join(commandsPath, file));

    if (!command.data?.toJSON) {
      console.warn(`[Deploy] Skipped invalid slash command: ${file}`);
      continue;
    }

    commands.push(command.data.toJSON());
  } catch (error) {
    console.error(`[Deploy] Failed to read ${file}:`, error);
  }
}

const token = process.env.BOT_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;

if (!token || !clientId) {
  console.error('[Deploy] BOT_TOKEN and CLIENT_ID are required in .env');
  process.exit(1);
}

const rest = new REST({ version: '10' }).setToken(token);

async function deploy() {
  try {
    if (guildId) {
      await rest.put(
        Routes.applicationGuildCommands(clientId, guildId),
        { body: commands }
      );

      console.log(`[Deploy] Registered ${commands.length} guild slash commands.`);
    } else {
      await rest.put(
        Routes.applicationCommands(clientId),
        { body: commands }
      );

      console.log(`[Deploy] Registered ${commands.length} global slash commands.`);
      console.log('[Deploy] Global command updates may take time to appear.');
    }
  } catch (error) {
    console.error('[Deploy] Failed to register slash commands:', error);
    process.exitCode = 1;
  }
}

deploy();
