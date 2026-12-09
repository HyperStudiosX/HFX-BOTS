
const fs = require("fs");
const path = require("path");

async function loadSlashCommands(client) {
  const commandsPath = path.join(__dirname, "../commands/slash");

  if (!fs.existsSync(commandsPath)) {
    fs.mkdirSync(commandsPath, { recursive: true });
    console.log("Created slash commands directory.");
    return;
  }

  const commandFiles = fs
    .readdirSync(commandsPath)
    .filter((file) => file.endsWith(".js"));

  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);

    delete require.cache[require.resolve(filePath)];

    const command = require(filePath);

    if (
      !command.data ||
      typeof command.execute !== "function"
    ) {
      console.warn(`Skipping invalid slash command: ${file}`);
      continue;
    }

    client.slashCommands.set(
      command.data.name,
      command
    );

    console.log(`Loaded slash command: ${command.data.name}`);
  }
}

module.exports = {
  loadSlashCommands,
};
