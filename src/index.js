import 'dotenv/config';
import { Client, Events, GatewayIntentBits, REST, Routes } from 'discord.js';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { commands } from './commands.js';
import { JsonStore } from './json-store.js';
import { RespektiService } from './respekti-service.js';

const required = ['DISCORD_TOKEN', 'CLIENT_ID'];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

const timeZone = process.env.BOT_TIMEZONE || 'Europe/Helsinki';
try {
  Intl.DateTimeFormat(undefined, { timeZone });
} catch {
  throw new Error(`BOT_TIMEZONE is not a valid IANA timezone: ${timeZone}`);
}

const projectRoot = join(fileURLToPath(new URL('..', import.meta.url)));
const store = new JsonStore(join(projectRoot, 'data', 'respekti.json'));
await store.init();
const respekti = new RespektiService(store, { timeZone });

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

async function registerCommands() {
  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
  const route = process.env.GUILD_ID
    ? Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID)
    : Routes.applicationCommands(process.env.CLIENT_ID);
  await rest.put(route, { body: commands });
  console.log(`Registered ${commands.length} commands ${process.env.GUILD_ID ? 'for the development server' : 'globally'}.`);
}

async function respondToAutocomplete(interaction) {
  const query = interaction.options.getFocused().trim().toLocaleLowerCase('fi-FI');
  const members = await interaction.guild.members.fetch({
    query: query || undefined,
    limit: 25,
  });
  const choices = members
    .filter((member) => !member.user.bot)
    .map((member) => ({
      name: `${member.displayName} (@${member.user.username})`.slice(0, 100),
      value: member.id,
    }));
  await interaction.respond(choices);
}

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Resebotti is ready as ${readyClient.user.tag}. Daily reset timezone: ${timeZone}.`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isAutocomplete()) {
      if (interaction.commandName === 'rep' && interaction.inGuild()) {
        await respondToAutocomplete(interaction);
      }
      return;
    }

    if (!interaction.isChatInputCommand()) return;
    if (!interaction.inGuild()) {
      await interaction.reply({ content: 'Resebotti toimii vain palvelimella.', ephemeral: true });
      return;
    }

    if (interaction.commandName === 'rep') {
      const recipientId = interaction.options.getString('user', true);
      const member = await interaction.guild.members.fetch(recipientId).catch(() => null);
      if (!member || member.user.bot) {
        await interaction.reply({ content: 'Valitse palvelimella oleva käyttäjä, ei bottia.', ephemeral: true });
        return;
      }

      const result = await respekti.give({
        guildId: interaction.guildId,
        senderId: interaction.user.id,
        recipientId,
      });
      if (!result.ok) {
        const content = result.reason === 'self'
          ? 'Et voi antaa respektiä itsellesi.'
          : 'Olet käyttänyt kaikki 3 tämän päivän respektiäsi. Uudet 3 ovat käytössä keskiyöllä.';
        await interaction.reply({ content, ephemeral: true });
        return;
      }

      await interaction.reply(`👏 ${interaction.user} antoi käyttäjälle ${member} respektiä! Jäljellä tänään: **${result.remaining}/3**.`);
      return;
    }

    if (interaction.commandName === 'respektit') {
      const summary = await respekti.summary({ guildId: interaction.guildId, userId: interaction.user.id });
      await interaction.reply({
        content: `Sinun respektisi:\n- Annettu yhteensä: **${summary.sent}**\n- Saatu yhteensä: **${summary.received}**\n- Jäljellä tänään: **${summary.remainingToday}/3**`,
        ephemeral: true,
      });
    }
  } catch (error) {
    console.error('Interaction handling failed:', error);
    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: 'Jokin meni pieleen. Yritä hetken kuluttua uudelleen.', ephemeral: true }).catch(() => {});
    }
  }
});

await registerCommands();
await client.login(process.env.DISCORD_TOKEN);
