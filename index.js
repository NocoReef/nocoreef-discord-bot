console.log("🚀 Bot process starting...");
import 'dotenv/config';
import {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder
} from 'discord.js';

const TOKEN = process.env.DISCORD_BOT_TOKEN;
const CLIENT_ID = process.env.DISCORD_CLIENT_ID;
const GUILD_ID = process.env.DISCORD_GUILD_ID;
const MAKE_WEBHOOK_URL = process.env.MAKE_WEBHOOK_URL;

if (!TOKEN || !CLIENT_ID || !GUILD_ID || !MAKE_WEBHOOK_URL) {
  throw new Error(
    'Missing env vars: DISCORD_BOT_TOKEN, DISCORD_CLIENT_ID, DISCORD_GUILD_ID, MAKE_WEBHOOK_URL'
  );
}

// Register /verify as a guild command (fast)
const commands = [
  new SlashCommandBuilder()
    .setName('verify')
    .setDescription('Verify your NoCo Reef Club membership code')
    .addStringOption(opt =>
      opt.setName('code')
        .setDescription('Code from your email')
        .setRequired(true)
    )
    .toJSON()
];

const rest = new REST({ version: '10' }).setToken(TOKEN);

await rest.put(
  Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
  { body: commands }
);

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.once('ready', () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== 'verify') return;

  const code = interaction.options.getString('code', true).trim();
  const discordUserId = interaction.user.id;

  await interaction.reply({ content: '🔍 Checking your code…', ephemeral: true });

  try {
    const res = await fetch(MAKE_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, discordUserId })
    });

    if (res.ok) {
      await interaction.editReply('✅ Verified! Your member channels are now unlocked 🪸');
    } else {
      await interaction.editReply('❌ Invalid or already-used code. Double-check your email and try again.');
    }
  } catch (err) {
    console.error(err);
    await interaction.editReply('⚠️ Verification is temporarily unavailable. Please try again shortly.');
  }
});

await client.login(TOKEN);
