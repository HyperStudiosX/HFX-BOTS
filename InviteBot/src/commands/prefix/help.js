const fs = require('node:fs');
const path = require('node:path');
const { EmbedBuilder } = require('discord.js');
const config = require('../../../config');

module.exports = {
  name: 'help',
  aliases: ['commands'],
  description: 'Show the bot command list.',
  usage: '.help',

  async execute(message) {
    const commandsDir = path.join(__dirname);
    const commandFiles = fs
      .readdirSync(commandsDir)
      .filter((file) => file.endsWith('.js') && file !== 'help.js');

    const commands = [];

    for (const file of commandFiles) {
      try {
        const command = require(path.join(commandsDir, file));
        if (command.name) commands.push(command);
      } catch (error) {
        console.error(`[Help Command] Could not load ${file}:`, error);
      }
    }

    const commandLines = commands
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((command) => {
        const aliases = command.aliases?.length
          ? ` *(aliases: ${command.aliases.map((alias) => `\`${config.prefix}${alias}\``).join(', ')})*`
          : '';

        return `\`${config.prefix}${command.name}\` — ${command.description || 'No description'}${aliases}`;
      });

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle(`${config.botName} — Commands`)
      .setDescription(commandLines.length ? commandLines.join('\n') : 'No prefix commands found.')
      .addFields({
        name: 'Command Help',
        value: `Use \`${config.prefix}help\` to view this list. Commands may also be available as slash commands.`,
      })
      .setFooter({ text: `Prefix: ${config.prefix}` })
      .setTimestamp();

    return message.reply({ embeds: [embed] });
  }
};
