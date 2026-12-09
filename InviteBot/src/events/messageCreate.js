
const { Events } = require("discord.js");

module.exports = {
  name: Events.MessageCreate,

  async execute(message, client) {
    if (message.author.bot || !message.guild) return;

    const prefix = client.config.commands.prefix;

    if (!message.content.startsWith(prefix)) return;

    const args = message.content
      .slice(prefix.length)
      .trim()
      .split(/\s+/);

    const commandName = args.shift()?.toLowerCase();

    if (!commandName) return;

    const command = client.prefixCommands.get(commandName);

    if (!command) return;

    try {
      await command.execute(message, args, client);
    } catch (error) {
      console.error(
        `Prefix command error (${commandName}):`,
        error
      );

      await message.reply({
        content: "❌ Command execute karte waqt error aaya.",
        allowedMentions: {
          repliedUser: false,
        },
      }).catch(() => {});
    }
  },
};
