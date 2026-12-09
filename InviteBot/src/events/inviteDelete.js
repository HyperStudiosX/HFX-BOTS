
const { Events } = require("discord.js");

const {
  removeInviteFromCache,
} = require("../inviteManager");

module.exports = {
  name: Events.InviteDelete,

  async execute(invite) {
    if (!invite.guild) return;

    try {
      await removeInviteFromCache(
        invite.guild.id,
        invite.code
      );

      console.log(
        `Invite deleted: ${invite.code} in ${invite.guild.name}`
      );
    } catch (error) {
      console.error(
        "Failed to remove deleted invite:",
        error.message
      );
    }
  },
};
