
const {
  Events,
  ActivityType,
} = require("discord.js");

const {
  initializeGuildInvites,
} = require("../inviteManager");

module.exports = {
  name: Events.ClientReady,
  once: true,

  async execute(client) {
    console.log("--------------------------------");
    console.log(`${client.user.tag} is now online!`);
    console.log(`Servers: ${client.guilds.cache.size}`);
    console.log(`Prefix: ${client.config.commands.prefix}`);
    console.log("--------------------------------");

    client.user.setActivity({
      name: "Invites | .invitehelp",
      type: ActivityType.Watching,
    });

    for (const guild of client.guilds.cache.values()) {
      try {
        const initialized = await initializeGuildInvites(guild);

        if (initialized) {
          console.log(
            `Invite cache initialized: ${guild.name}`
          );
        } else {
          console.warn(
            `Could not initialize invites: ${guild.name}`
          );
        }
      } catch (error) {
        console.error(
          `Invite initialization failed for ${guild.name}:`,
          error.message
        );
      }
    }
  },
};
