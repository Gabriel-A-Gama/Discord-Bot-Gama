const fs = require('fs');
const warns = require("./warn.json");
const bannedIds = require('./bannedIds.json');

require('dotenv').config();

const {
  EmbedBuilder,
  PermissionsBitField,
  ActivityType,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');

const Discord = require("discord.js");
const bot = new Discord.Client({ intents: 3276799 });

const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, NoSubscriberBehavior } = require("@discordjs/voice");
const ytdl = require("@distube/ytdl-core");

const config = require("./config");

const queues = new Map();

const prefix = "wolf ";

const activities = [`⭐️ Wolf Loaders`, `📌 Abra um ticket`];
let nowActivity = 0;

const botPresence = () => {
  bot.user.setActivity({
    name: `${activities[nowActivity++ % activities.length]}`,
    type: ActivityType.Playing,
  });
  setTimeout(botPresence, 5000);
};

bot.on('ready', () => {
  console.log(`Logged in as ${bot.user.tag}!`);
  botPresence();
});

bot.on('messageCreate', async message => {
  if (message.author.bot) return;
  if (!message.content.startsWith(prefix)) return;

  const commandBody = message.content.slice(prefix.length);
  const args = commandBody.split(' ');
  const command = args.shift().toLowerCase();
  const authorMember = message.guild.members.cache.get(message.author.id);

  switch (command) {
    case "help":
      if (!authorMember) return message.reply("Não foi possível encontrar o membro.");
      if (!authorMember.permissions.has(PermissionsBitField.Flags.KickMembers)) return message.reply("Você não tem permissão para fazer isso.");

      const infoEmbed = new EmbedBuilder()
        .setColor(0x55F300)
        .setAuthor({ name: `Wolf Loaders`, url: "https://discord.gg/9xdGMSJJjK" })
        .setTitle("Tópico de ajuda")
        .addFields({ name: "Admin comandos", value: "wolf ban <utilizador> [Motivo]\nwolf kick <utilizador> [Motivo]\nwolf warn <utilizador>\nwolf clear [entre 1 a 100 máx.]" })
        .addFields({ name: "Public comandos", value: "wolf check\nwolf list" })
        .setThumbnail(message.author.avatarURL());

      message.channel.send({ embeds: [infoEmbed] });
      break;

    case "warn":
      if (!authorMember) return message.reply("Não foi possível encontrar o membro.");
      if (!authorMember.permissions.has(PermissionsBitField.Flags.KickMembers)) return message.reply("Você não tem permissão para fazer isso.");

      const userToWarn = message.mentions.users.first();
      if (!userToWarn) return message.reply("Por favor, mencione o usuário que você deseja advertir.");

      const memberToWarn = message.guild.members.cache.get(userToWarn.id);

      if (!warns[userToWarn.id]) {
        warns[userToWarn.id] = { warnCount: 1 };
      } else {
        warns[userToWarn.id].warnCount += 1;
      }

      if (warns[userToWarn.id].warnCount >= 5) {
        if (memberToWarn.permissions.has(PermissionsBitField.Flags.Administrator)) return message.reply("Você não pode kikar ou banir um administrador.");
        const reason = args.slice(1).join(" ");
        memberToWarn.kick(reason);
        message.reply(`${userToWarn} foi kikado por ultrapassar o limite de advertências.`);
        warns[userToWarn.id].warnCount = 0;
      } else {
        message.reply(`${userToWarn} você foi advertido por ${message.author}. (${warns[userToWarn.id].warnCount}/5)`);
      }

      fs.writeFile("./warn.json", JSON.stringify(warns), err => {
        if (err) console.log(err);
      });
      break;

    case "clear":
      if (!authorMember) return message.reply("Não foi possível encontrar o membro.");
      if (!authorMember.permissions.has(PermissionsBitField.Flags.BanMembers)) return message.reply("Você não tem permissão para fazer isso.");

      const amount = args[0];
      if (!amount) return message.reply('Por favor, especifique quantas mensagens deseja excluir.');
      if (isNaN(amount) || parseInt(amount) <= 0 || parseInt(amount) > 100) return message.reply('Por favor, especifique um número entre 1 e 100.');

      await message.channel.bulkDelete(Math.min(parseInt(amount), 100));
      break;

    case "kick":
      if (!authorMember) return message.reply("Não foi possível encontrar o membro.");
      if (!authorMember.permissions.has(PermissionsBitField.Flags.KickMembers)) return message.reply("Você não tem permissão para fazer isso.");

      const userToKick = message.mentions.members.first() || message.guild.members.cache.get(args[0]);
      if (!userToKick) return message.reply("Por favor, mencione ou forneça o ID do usuário que deseja kikar.");
      if (userToKick.permissions.has(PermissionsBitField.Flags.BanMembers)) return message.reply("Você não pode kikar um administrador.");

      const reasonForKick = args.slice(1).join(" ");
      userToKick.kick(reasonForKick)
        .then(() => message.reply(`${userToKick.user.username} foi kikado. Razão: ${reasonForKick || "Nenhum"}`))
        .catch(error => {
          console.error("Erro ao tentar kikar o usuário:", error);
          message.reply("Houve um erro ao tentar kikar o usuário.");
        });
      break;

    case "ban":
      if (!authorMember) return message.reply("Não foi possível encontrar o membro.");
      if (!authorMember.permissions.has(PermissionsBitField.Flags.BanMembers)) return message.reply("Você não tem permissão para fazer isso.");

      const userToBan = message.mentions.members.first() || message.guild.members.cache.get(args[0]);
      if (!userToBan) return message.reply("Por favor, mencione ou forneça o ID do usuário que deseja banir.");
      if (userToBan.permissions.has(PermissionsBitField.Flags.BanMembers)) return message.reply("Você não pode banir um administrador.");

      const reasonForBan = args.slice(1).join(" ");
      message.guild.members.ban(userToBan, { reason: reasonForBan })
        .then(() => message.reply(`${userToBan.user.username} foi banido. Razão: ${reasonForBan || "Nenhum"}`))
        .catch(error => {
          console.error("Erro ao tentar banir o usuário:", error);
          message.reply("Houve um erro ao tentar banir o usuário.");
        });
      break;

    case "anuncio":
      if (!authorMember) return message.reply("Não foi possível encontrar o membro.");
      if (!authorMember.permissions.has(PermissionsBitField.Flags.KickMembers)) return message.reply("Você não tem permissão para fazer isso.");

      const args2 = message.content.slice(config.prefix.length).trim().split(/ +/g);
      const channelIndex = args2.findIndex(arg => arg.startsWith('<#'));
      const content = args2.slice(channelIndex + 1).join(' ');

      if (!content) return message.reply('Mensagem inválida. Tente novamente.');

      const channelAnuncio = message.mentions.channels.first();
      if (!channelAnuncio) return message.reply('Canal inválido. Tente novamente.');

      const infoEmbed2 = new EmbedBuilder()
        .setColor(0x55F300)
        .setAuthor({ name: `Wolf Loaders`, url: "https://discord.gg/9xdGMSJJjK" })
        .addFields({ name: "Anuncio: ", value: content })
        .setThumbnail(message.author.avatarURL());

      channelAnuncio.send("@everyone");
      channelAnuncio.send({ embeds: [infoEmbed2] });
      message.reply(`Anúncio enviado para ${channelAnuncio}.`);
      break;

    case "anuncio2":
      if (!authorMember) return message.reply("Não foi possível encontrar o membro.");
      if (!authorMember.permissions.has(PermissionsBitField.Flags.KickMembers)) return message.reply("Você não tem permissão para fazer isso.");

      const argsanuncio2 = message.content.slice(config.prefix.length).trim().split(/ +/g);
      const channelIndex2 = argsanuncio2.findIndex(arg => arg.startsWith('<#'));
      const content2 = argsanuncio2.slice(channelIndex2 + 1).join(' ');

      if (!content2) return message.reply('Mensagem inválida. Tente novamente.');

      const channel2 = message.mentions.channels.first();
      if (!channel2) return message.reply('Canal inválido. Tente novamente.');

      channel2.send("@everyone")
        .then(() => {
          channel2.send(content2);
          message.reply(`Anúncio enviado para ${channel2}.`);
        })
        .catch(error => {
          console.error("Erro ao tentar enviar o anúncio:", error);
          message.reply("Houve um erro ao tentar enviar o anúncio.");
        });
      break;

    case "setcargotodos":
      if (!authorMember.permissions.has(PermissionsBitField.Flags.ManageRoles)) return message.reply("Você não tem permissão para gerenciar cargos.");
      if (!authorMember.permissions.has(PermissionsBitField.Flags.BanMembers)) return message.reply("Você não tem permissão para fazer isso.");

      {
        const roleArgAll = "Membro";
        const roleAll = message.guild.roles.cache.get(roleArgAll) ||
          message.guild.roles.cache.find(r => r.name.toLowerCase() === roleArgAll.toLowerCase());
        if (!roleAll) return message.reply(`Cargo "${roleArgAll}" não encontrado.`);

        await message.reply(`Iniciando atribuição do cargo **${roleAll.name}** a membros...`);

        const sleep = ms => new Promise(res => setTimeout(res, ms));
        let added = 0;

        try {
          const members = await message.guild.members.fetch();
          for (const [, member] of members) {
            if (member.user.bot) continue;
            if (member.permissions.has(PermissionsBitField.Flags.Administrator)) continue;
            if (member.roles.cache.has(roleAll.id)) continue;
            try {
              await member.roles.add(roleAll);
              added++;
            } catch (err) {
              console.error(`Erro ao adicionar cargo a ${member.user.tag}:`, err);
            }
            await sleep(250);
          }
          message.reply(`✅ Terminei! Cargo **${roleAll.name}** adicionado a **${added}** membros.`);
        } catch (err) {
          console.error("Erro no setcargotodos:", err);
          message.reply("❌ Ocorreu um erro ao tentar atribuir cargos em massa.");
        }
      }
      break;

    case "sorteio":
      if (!authorMember.permissions.has(PermissionsBitField.Flags.BanMembers)) return message.reply("Você não tem permissão para fazer isso.");

      {
        const timeArg = parseInt(args[0]);
        if (isNaN(timeArg) || timeArg <= 0) return message.reply("Use: wolf sorteio <segundos> <prêmio>");

        const prize = args.slice(1).join(" ");
        if (!prize) return message.reply("Especifique o prêmio do sorteio.");

        const embedSorteio = new EmbedBuilder()
          .setTitle("🎉 Sorteio!")
          .setDescription(`${prize}\n\nReaja com 🎉 para participar!\nDuração: ${timeArg} segundos.`)
          .setFooter({ text: `Sorteio por ${message.author.tag}` });

        const sent = await message.channel.send({ embeds: [embedSorteio] });
        await sent.react("🎉");
        message.reply(`Sorteio iniciado por ${timeArg} segundos!`);

        await new Promise(res => setTimeout(res, timeArg * 1000));

        const reaction = sent.reactions.cache.get("🎉");
        if (!reaction) return message.channel.send("Ninguém participou do sorteio.");

        const users = await reaction.users.fetch();
        const participants = users.filter(u => !u.bot);

        if (participants.size === 0) return message.channel.send("Ninguém participou do sorteio.");

        const winnersArray = Array.from(participants.values());
        const winner = winnersArray[Math.floor(Math.random() * winnersArray.length)];
        message.channel.send(`🎊 Parabéns <@${winner.id}>! Você ganhou: **${prize}**`);
      }
      break;

    case "comandos":
      if (!authorMember.permissions.has(PermissionsBitField.Flags.BanMembers)) return message.reply("Você não tem permissão para fazer isso.");

      const comandos = [
        { name: "help", desc: "Mostra comandos disponíveis (apenas staff)." },
        { name: "warn <@usuário>", desc: "Adiciona uma advertência a um usuário. 5 warns = kick." },
        { name: "clear <1-100>", desc: "Apaga mensagens no canal." },
        { name: "kick <@usuário> [motivo]", desc: "Expulsa um usuário." },
        { name: "ban <@usuário> [motivo]", desc: "Bane um usuário." },
        { name: "anuncio <#canal> <mensagem>", desc: "Envia anúncio com embed e @everyone." },
        { name: "anuncio2 <#canal> <mensagem>", desc: "Envia anúncio sem embed customizado." },
        { name: "setcargotodos", desc: "Atribui cargo 'Membro' a todos (exceto bots e admins)." },
        { name: "sorteio <tempo(segundos)> <prêmio>", desc: "Cria um sorteio no canal atual." },
        { name: "ticket", desc: "Abre um ticket de suporte." },
        { name: "list", desc: "Lista os jogos suportados." },
        { name: "check", desc: "Testa se o bot está online." },
      ];

      const embedComandos = new EmbedBuilder()
        .setColor(0x3498db)
        .setTitle("📜 Lista de Comandos")
        .setDescription("Aqui estão todos os comandos disponíveis no bot:")
        .addFields(comandos.map(cmd => ({ name: `wolf ${cmd.name}`, value: cmd.desc })))
        .setFooter({ text: `Total: ${comandos.length} comandos` });

      message.channel.send({ embeds: [embedComandos] });
      break;

    case "list":
      message.reply("Combat Arms Classic\nCombat Arms Brazil\nCombat Arms Reloaded\nCSGO\nValorant\nMuChaos\nPUBG\nMTA SanAndreas\nBlack Shot\nOrigin Brazil\nMucab Brazil\nPoint Blank Brazil\nZula\nIronSight");
      break;

    case "check":
      message.reply("Eu estou online!");
      break;

    case "ticket": {
      const categoriaId = "1416850833446015087";
      const user = message.author;

      if (message.guild.channels.cache.find(c => c.name === `ticket-${user.id}`)) {
        return message.reply("❌ Você já tem um ticket aberto!");
      }

      const staffRole = message.guild.roles.cache.find(r => r.name === "Admin");
      if (!staffRole) return message.reply("❌ Cargo 'Admin' não encontrado. Verifique se ele existe no servidor.");

      const ticketChannel = await message.guild.channels.create({
        name: `ticket-${user.id}`,
        type: 0,
        parent: categoriaId,
        permissionOverwrites: [
          { id: message.guild.id, deny: ["ViewChannel"] },
          { id: user.id, allow: ["ViewChannel", "SendMessages"] },
          { id: staffRole.id, allow: ["ViewChannel"] },
        ],
      });

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("close_ticket")
          .setLabel("🔒 Encerrar Ticket")
          .setStyle(ButtonStyle.Danger)
      );

      ticketChannel.send({
        content: `🎫 Olá ${user}, explique seu problema que a staff irá ajudar.`,
        components: [row],
      });

      message.reply(`✅ Ticket criado: ${ticketChannel}`);
      break;
    }
  }
});

bot.on("interactionCreate", async (interaction) => {
  if (!interaction.isButton()) return;

  const channel = interaction.channel;
  const guild = interaction.guild;
  const auditLogChannel = guild.channels.cache.find(ch => ch.name === "registro-auditoria");

  if (interaction.customId === "close_ticket") {
    const user = interaction.user;
    await interaction.reply("🔒 Você fechou este ticket. Apenas a staff pode encerrar agora.");
    channel.permissionOverwrites.edit(user.id, { SendMessages: false }).catch(console.error);

    if (auditLogChannel) {
      auditLogChannel.send(`📌 O ticket **${channel.name}** foi fechado por **${user.tag}** (ID: ${user.id}).`);
    }

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("delete_ticket")
        .setLabel("Encerrar Ticket (Staff)")
        .setStyle(ButtonStyle.Danger)
    );

    await channel.send({ content: "⚠️ Somente a staff pode encerrar este ticket.", components: [row] });
  }

  if (interaction.customId === "delete_ticket") {
    const user = interaction.user;
    await interaction.reply("🗑️ Este ticket será encerrado em 5 segundos...");

    setTimeout(() => {
      if (auditLogChannel) {
        auditLogChannel.send(`✅ O ticket **${channel.name}** foi encerrado por **${user.tag}** (ID: ${user.id}).`);
      }
      channel.delete().catch(console.error);
    }, 5000);
  }
});

const palavrasProibidas = ["hack", "cheat"];
const canaisPermitidosLinks = ["123456789012345678"];

bot.on("messageCreate", async (message) => {
  if (message.author.bot) return;

  if (palavrasProibidas.some(p => message.content.toLowerCase().includes(p))) {
    await message.delete().catch(() => { });
    return message.channel.send(`${message.author}, essa palavra não é permitida aqui! ❌`);
  }

  if (!message.member.lastMessages) message.member.lastMessages = [];
  message.member.lastMessages.push(Date.now());
  message.member.lastMessages = message.member.lastMessages.filter(t => Date.now() - t < 10000);
  if (message.member.lastMessages.length >= 5) {
    await message.delete().catch(() => { });
    return message.channel.send(`${message.author}, pare de floodar!`);
  }
});

bot.on('guildMemberAdd', async member => {
  const bannedUsers = bannedIds.bannedUsers;
  if (bannedUsers.includes(member.id)) {
    try {
      await member.ban({ reason: 'Usuário banido automaticamente por estar na lista de IDs banidos.' });
      console.log(`Usuário ${member.user.tag} banido automaticamente.`);

      if (!member.guild || !member.guild.channels) return;

      const auditLogChannel = member.guild.channels.cache.find(ch => ch.name === 'registro-auditoria');
      if (auditLogChannel) {
        const embed = new EmbedBuilder()
          .setColor('#ff0000')
          .setTitle('Usuário Banido Automaticamente')
          .setDescription(`O usuário ${member.user.tag} foi banido automaticamente por estar na lista de IDs banidos.`);
        auditLogChannel.send({ embeds: [embed] });
      }
    } catch (err) {
      console.error(`Erro ao banir o usuário ${member.user.tag}:`, err);
    }
    return;
  }

  if (!member.guild || !member.guild.channels) return;

  const channel = member.guild.channels.cache.find(ch => ch.name === '🎊boas-vindas-e-saidas');
  if (!channel) return;

  const cargoNome = "Membro";
  const cargo = member.guild.roles.cache.find(r => r.name === cargoNome);
  if (!cargo) {
    console.error(`Cargo "${cargoNome}" não encontrado.`);
    return;
  }

  try {
    await member.roles.add(cargo);
  } catch (err) {
    console.error(`Erro ao dar cargo para ${member.user.tag}:`, err);
  }

  const welcomeMessage = `Bem-vindo ao servidor, ${member}!`;
  const avatarURL = member.user.avatarURL() || null;

  const welcomeEmbed = new EmbedBuilder()
    .setColor(0x008bff)
    .setAuthor({ name: `Wolf Loaders`, url: "https://discord.gg/9xdGMSJJjK" })
    .addFields({ name: "Boas-Vindas: ", value: welcomeMessage })
    .setThumbnail(avatarURL);

  channel.send({ embeds: [welcomeEmbed] });
});

bot.on('guildMemberRemove', member => {
  const channel = member.guild.channels.cache.find(ch => ch.name === '🎊boas-vindas-e-saidas');
  if (!channel) return;

  const goodbyeMessage = `Até mais, ${member.user.username}! Esperamos vê-lo (a) novamente em breve.`;
  const avatarURL = member.user.avatarURL() || null;

  const goodbyeEmbed = new EmbedBuilder()
    .setColor(0xff0000)
    .setAuthor({ name: `Wolf Loaders`, url: "https://discord.gg/9xdGMSJJjK" })
    .addFields({ name: "Saida: ", value: goodbyeMessage })
    .setThumbnail(avatarURL);

  channel.send({ embeds: [goodbyeEmbed] });
});

bot.on('messageDelete', async (deletedMessage) => {
  const auditLogChannel = deletedMessage.guild.channels.cache.find(ch => ch.name === 'registro-auditoria');
  if (!auditLogChannel) return;

  const mensagemDeletada = deletedMessage.content || 'A mensagem não continha texto.';
  const autorOriginal = deletedMessage.member?.user.tag || 'Desconhecido';

  const embed = new EmbedBuilder()
    .setColor('#ff0000')
    .setTitle('Mensagem Deletada')
    .addFields({ name: 'Autor Original', value: autorOriginal })
    .addFields({ name: 'Conteúdo', value: mensagemDeletada });

  auditLogChannel.send({ embeds: [embed] });
});

bot.on('guildBanAdd', async ban => {
  const guild = ban.guild;
  const user = ban.user;

  try {
    const auditLogs = await guild.fetchAuditLogs({ limit: 1, type: 22 });
    const banLog = auditLogs.entries.first();
    const executor = banLog.executor;

    const auditLogChannel = guild.channels.cache.find(ch => ch.name === 'registro-auditoria');
    if (!auditLogChannel) return;

    const embed = new EmbedBuilder()
      .setColor('#ff0000')
      .setTitle('Usuário Banido')
      .setDescription(`O usuário ${user.tag} foi banido por ${executor.tag}.`);

    auditLogChannel.send({ embeds: [embed] });
  } catch (err) {
    console.error('Erro ao obter logs de auditoria:', err);
  }
});

bot.on('error', (err) => {
  console.error('Unhandled error event:', err);
});

const express = require('express');
const app = express();
app.use(express.json());

app.post('/sendMessage', async (req, res) => {
  const { userId, message } = req.body;

  if (!userId || !message) {
    return res.status(400).json({ status: 'error', message: 'userId ou message faltando' });
  }

  try {
    const user = await bot.users.fetch(userId);
    if (!user) return res.status(404).json({ status: 'error', message: 'Usuário não encontrado' });

    await user.send(message);
    return res.json({ status: 'success', message: 'Mensagem enviada' });
  } catch (err) {
    console.error('Erro ao enviar DM:', err);
    return res.status(500).json({ status: 'error', message: 'Erro ao enviar mensagem' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor HTTP do bot rodando na porta ${PORT}`);
});

bot.login(config.token);
