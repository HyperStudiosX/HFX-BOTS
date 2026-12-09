
# HFX Invite Tracker

Advanced Discord Invite Tracker with Prefix and Slash Commands.

## Features

- Invite tracking and statistics
- Real, fake, left and bonus invite counts
- Invite leaderboard
- Invite attribution
- Account age detection
- Suspicious join detection
- Join and leave logs
- Admin moderation commands
- SQLite database
- Prefix and slash commands
- Multi-server support

## Requirements

- Node.js 20 or newer
- Discord Bot Token
- Discord Server with Manage Server permission

## Installation

```bash
git clone https://github.com/HyperStudiosX/HFX-INVITE-TRACKER.git
cd HFX-INVITE-TRACKER
npm install
```

## Configuration

1. Copy `.env.example` to `.env`.
2. Add your Discord Bot Token.
3. Add your Discord Application ID.
4. Configure your prefix and other settings.

## Start the Bot

```bash
npm start
```

## Commands

| Command | Description |
|---------|-------------|
| `.i` | Check invites |
| `.invites` | Check invites |
| `.invited` | Check who invited a member |
| `.invite` | Get bot invite link |
| `.ilb` | Invite leaderboard |
| `.rmi` | Remove member invites |
| `.invitecheck` | Check suspicious invites |
| `.inviteinfo` | Detailed invite information |
| `.invitefake` | Mark fake invites |
| `.invitebonus` | Add bonus invites |
| `.invitesettings` | Configure invite tracking |
| `.invitehelp` | Show help |

All supported commands will also be available as slash commands.

## Fake Invite Detection

The bot uses account age, invite attribution, join and leave history, and suspicious join patterns to identify potentially fake invites.

Discord does not expose member IP addresses to bots. Therefore, IP-based detection is not supported.

## License

MIT
