
const fs = require("fs");
const path = require("path");

async function loadPrefixCommands(client) {
  const commandsPath = path.join(__dirname, "../commands/prefix");

  if (!fs.existsSync(commandsPath)) {
    fs.mkdirSync(commandsPath, { recursive: true });
    console.log("Created prefix commands directory.");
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
      !command.name ||
      typeof command.execute !== "function"
    ) {
      console.warn(`Skipping invalid prefix command: ${file}`);
      continue;
    }

    client.prefixCommands.set(
      command.name.toLowerCase(),
      command
    );

    if (Array.isArray(command.aliases)) {
      for (const alias of command.aliases) {
        client.prefixCommands.set(
          alias.toLowerCase(),
          command
        );
      }
    }

    console.log(`Loaded prefix command: ${command.name}`);
  }
}

module.exports = {
  loadPrefixCommands,
};
