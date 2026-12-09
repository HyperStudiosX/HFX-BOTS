const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Show the Invite Tracker command list.'),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('Invite Tracker — Commands')
      .setDescription([
        '**Invite stats**',
        '`/invites` — Check invite counts',
        '`/invited` — Check who invited a member',
        '`/inviter` — Show a member’s inviter',
        '`/invitecheck` — View detailed invite stats',
        '`/invitefake` — View recorded fake invites',
        '`/ilb` — Show the invite leaderboard',
        '',
        '**Invite tools**',
        '`/invite` — Get the bot invite link',
        '`/inviteinfo` — Look up a tracked invite code',
        '`/invitesettings` — View server tracker settings',
        '',
        '**Moderation**',
        '`/rmi` — Reset a member’s invite stats',
        '`/invitebonus` — Add or remove bonus invites'
      ].join('\n'))
      .setFooter({ text: 'Prefix commands are also available. Use .help for their list.' })
      .setTimestamp();

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }
};
