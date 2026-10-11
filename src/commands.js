import { SlashCommandBuilder } from 'discord.js';

export const commands = [
  new SlashCommandBuilder()
    .setName('rep')
    .setDescription('Anna yksi respektiä toiselle jäsenelle.')
    .addStringOption((option) =>
      option
        .setName('user')
        .setDescription('Jäsen, jolle annat respektiä')
        .setRequired(true)
        .setAutocomplete(true),
    ),
  new SlashCommandBuilder()
    .setName('respektit')
    .setDescription('Näytä omat respektit ja tämän päivän käyttövara.'),
].map((command) => command.toJSON());
