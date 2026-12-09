const fs = require('node:fs');
const path = require('node:path');
const { Collection } = require('discord.js');

async function loadSlashCommands(client) {
  client.slashCommands = new Collection();

  const commandsPath = path.join(__dirname, '..', 'commands', 'slash');

  if (!fs.existsSync(commandsPath)) {
    console.warn('[Slash Handler] Slash commands folder not found.');
    return;
  }

  const commandFiles = fs
    .readdirSync(commandsPath)
    .filter((file) => file.endsWith('.js'));

  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);

    try {
      delete require.cache[require.resolve(filePath)];
      const command = require(filePath);

      if (!command.data?.name || typeof command.execute !== 'function') {
        console.warn(`[Slash Handler] Skipped invalid command: ${file}`);
        continue;
      }

      client.slashCommands.set(command.data.name, command);
    } catch (error) {
      console.error(`[Slash Handler] Failed to load ${file}:`, error);
    }
  }

  console.log(
    `[Slash Handler] Loaded ${client.slashCommands.size} slash commands.`
  );
}

module.exports = { loadSlashCommands };
