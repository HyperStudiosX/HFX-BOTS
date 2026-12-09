module.exports = {
  name: 'interactionCreate',

  async execute(interaction) {
    if (!interaction.isChatInputCommand()) return;

    const command = interaction.client.slashCommands?.get(
      interaction.commandName
    );

    if (!command) {
      return interaction.reply({
        content: 'This command is not loaded. Please contact the bot owner.',
        ephemeral: true
      });
    }

    try {
      await command.execute(interaction);
    } catch (error) {
      console.error(`[Slash Command Error: ${interaction.commandName}]`, error);

      const reply = {
        content: 'There was an error while running this command.',
        ephemeral: true
      };

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(reply).catch(() => {});
      } else {
        await interaction.reply(reply).catch(() => {});
      }
    }
  }
};
