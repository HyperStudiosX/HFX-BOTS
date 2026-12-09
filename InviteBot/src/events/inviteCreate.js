
const { Events } = require("discord.js");

const {
  refreshGuildInvites,
} = require("../inviteManager");

module.exports = {
  name: Events.InviteCreate,

  async execute(invite) {
    if (!invite.guild) return;

    try {
      await refreshGuildInvites(invite.guild);

      console.log(
        `New invite created: ${invite.code} in ${invite.guild.name}`
      );
    } catch (error) {
      console.error(
        "Failed to update invite cache:",
        error.message
      );
    }
  },
};
