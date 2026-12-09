
const { Events } = require("discord.js");

module.exports = {
  name: Events.InteractionCreate,

  async execute(interaction, client) {
    if (!interaction.isChatInputCommand()) return;

    const command = client.slashCommands.get(
      interaction.commandName
    );

    if (!command) {
      return interaction.reply({
        content: "❌ Command not found.",
        ephemeral: true,
      });
    }

    try {
      await command.execute(interaction, client);
    } catch (error) {
      console.error(
        `Slash command error (${interaction.commandName}):`,
        error
      );

      const response = {
        content: "❌ Command execute karte waqt error aaya.",
        ephemeral: true,
      };

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(response).catch(() => {});
      } else {
        await interaction.reply(response).catch(() => {});
      }
    }
  },
};
