# Resebotti

Resebotti lets each server member give **3 respektiä each day**. A member's lifetime totals for given and received respektiä are stored per Discord server.

## Commands

- `/rep user:` — give one respektiä. Start typing the name and choose a member from Discord's suggestions. The acknowledgement is sent to the channel.
- `/respektit` — privately shows your lifetime totals and how many of today's 3 respektiä remain. This is an ephemeral response, visible only to you.

Discord does not provide name autocomplete for `+rep` prefix commands. `/rep` is the Discord-native equivalent that provides the requested picker. The bot refuses self-respekti and bot accounts.

The quota is checked against the calendar date in `BOT_TIMEZONE` (default: `Europe/Helsinki`). It renews at 00:00 without needing a cron job or bot restart.

## Set up

1. In the [Discord Developer Portal](https://discord.com/developers/applications), create an application, add a **Bot**, and reset/copy its token. Keep the token secret.
2. On the Bot page, enable **Server Members Intent**. Resebotti needs it to offer member name suggestions.
3. Under **OAuth2 → URL Generator**, choose scopes `bot` and `applications.commands`. Give the bot at least `View Channels` and `Send Messages`, then open the generated link to add it to your server.
4. Copy `.env.example` to `.env` and fill in `DISCORD_TOKEN`, `CLIENT_ID`, and (for fast development command updates) `GUILD_ID`.
5. Run:

   ```powershell
   .\start-resebotti.ps1
   ```

This project includes a portable Node.js runtime under `tools\`, so no system-wide Node installation is required. Its launcher and dependencies use only files in this project on D:. If Windows blocks PowerShell scripts, run `powershell -ExecutionPolicy Bypass -File .\start-resebotti.ps1` from this folder. Use Developer Mode in Discord (Advanced settings) to copy the application/server IDs. If `GUILD_ID` is empty, Discord registers the commands globally; those can take up to about an hour to appear.

## Data and operations

Data is stored locally in `data/respekti.json`, so back it up if the lifetime totals matter. Do not commit `.env` or the data file. To update slash-command descriptions/options, restart the bot; it re-registers them on every startup.

Run the automated logic checks with:

```powershell
.\test-resebotti.ps1
```

If dependencies ever need to be reinstalled, run `./install-dependencies.ps1`. It keeps npm's cache in `data\npm-cache` inside this project.
