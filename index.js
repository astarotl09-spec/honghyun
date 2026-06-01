require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  Partials,
  Events,
  ChannelType,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  EmbedBuilder,
  AttachmentBuilder,
} = require("discord.js");

const TOKEN = process.env.DISCORD_TOKEN;
const GUILD_ID = process.env.GUILD_ID;
const VERIFY_PANEL_CHANNEL_ID = process.env.VERIFY_PANEL_CHANNEL_ID;
const VERIFY_CATEGORY_ID = process.env.VERIFY_CATEGORY_ID;
const VERIFIED_ROLE_ID = process.env.VERIFIED_ROLE_ID;
const STAFF_ROLE_ID = process.env.STAFF_ROLE_ID;
const PANEL_BUTTON_ID = "verify_open_modal";
const MODAL_ID = "verify_modal";
const APPROVE_PREFIX = "verify_approve:";
const REJECT_PREFIX = "verify_reject:";

if (!TOKEN) {
  console.error("❌ .env에 DISCORD_TOKEN이 없습니다.");
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Channel],
});

function safeName(str) {
  return String(str || "user")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣_-]/gi, "-")
    .replace(/-+/g, "-")
    .slice(0, 20);
}

async function sendVerifyPanel(channel) {
  const embed = new EmbedBuilder()
    .setTitle("📋 서버 인증")
    .setDescription(
      [
        "양식 작성 가능한 확클 인증방이 생성됩니다.",
        "아래 **인증 신청** 버튼을 눌러주세요.",
        "",
        "관리자 확인 후 인증완료 역할이 지급됩니다.",
      ].join("\n")
    )
    .setColor(0x5865f2);

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(PANEL_BUTTON_ID)
      .setLabel("인증 신청")
      .setStyle(ButtonStyle.Primary)
      .setEmoji("✅")
  );

  await channel.send({ embeds: [embed], components: [row] });
}

client.once(Events.ClientReady, async () => {
  console.log(`✅ 로그인 완료: ${client.user.tag}`);

  try {
    if (VERIFY_PANEL_CHANNEL_ID) {
      const channel = await client.channels.fetch(VERIFY_PANEL_CHANNEL_ID);
      if (channel && channel.isTextBased()) {
        const recent = await channel.messages.fetch({ limit: 10 }).catch(() => null);
        const alreadyPanel = recent?.some(
          (m) => m.author.id === client.user.id && m.components?.length > 0
        );

        if (!alreadyPanel) {
          await sendVerifyPanel(channel);
          console.log("✅ 인증 패널 메시지 전송 완료");
        } else {
          console.log("ℹ️ 인증 패널이 이미 있어서 새로 보내지 않았습니다.");
        }
      }
    }
  } catch (err) {
    console.error("❌ 인증 패널 전송 실패:", err);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isButton() && interaction.customId === PANEL_BUTTON_ID) {
      if (VERIFIED_ROLE_ID && interaction.member.roles.cache.has(VERIFIED_ROLE_ID)) {
        return interaction.reply({
          content: "이미 인증 완료된 계정입니다.",
          ephemeral: true,
        });
      }

      const modal = new ModalBuilder()
        .setCustomId(MODAL_ID)
        .setTitle("서버 인증 신청");

      const nicknameInput = new TextInputBuilder()
        .setCustomId("nickname")
        .setLabel("직업ㅣ서버")
        .setPlaceholder("예: 수호성ㅣ프레")
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(30);


      modal.addComponents(
        new ActionRowBuilder().addComponents(nicknameInput),
      );

      return interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId === MODAL_ID) {
      await interaction.deferReply({ ephemeral: true });

      const guild = await client.guilds.fetch(GUILD_ID || interaction.guildId);
      const member = await guild.members.fetch(interaction.user.id);

      if (VERIFIED_ROLE_ID && member.roles.cache.has(VERIFIED_ROLE_ID)) {
        return interaction.editReply("이미 인증 완료된 계정입니다.");
      }

      const existing = guild.channels.cache.find(
        (ch) =>
          ch.parentId === VERIFY_CATEGORY_ID &&
          ch.name.includes(interaction.user.id.slice(-4))
      );

      if (existing) {
        return interaction.editReply(`이미 인증방이 있습니다: ${existing}`);
      }

      const nickname = interaction.fields.getTextInputValue("nickname");

      const channelName = `인증-${safeName(nickname)}-${interaction.user.id.slice(-4)}`;

      const verifyChannel = await guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        parent: VERIFY_CATEGORY_ID || null,
        permissionOverwrites: [
          {
            id: guild.roles.everyone.id,
            deny: [PermissionFlagsBits.ViewChannel],
          },
          {
            id: interaction.user.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.AttachFiles,
            ],
          },
          {
            id: STAFF_ROLE_ID,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.ManageMessages,
            ],
          },
          {
            id: client.user.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.ManageChannels,
            ],
          },
        ],
      });

      const embed = new EmbedBuilder()
        .setTitle("📋 인증 신청서")
        .setColor(0x2ecc71)
        .addFields(
          { name: "신청자", value: `${interaction.user} / ${interaction.user.tag}` },
          { name: "서버ㅣ직업", value: nickname || "미입력" },
        )
        .setFooter({ text: `User ID: ${interaction.user.id}` })
        .setTimestamp();

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`${APPROVE_PREFIX}${interaction.user.id}`)
          .setLabel("승인")
          .setStyle(ButtonStyle.Success)
          .setEmoji("✅"),
        new ButtonBuilder()
          .setCustomId(`${REJECT_PREFIX}${interaction.user.id}`)
          .setLabel("거절")
          .setStyle(ButtonStyle.Danger)
          .setEmoji("❌")
      );

      await verifyChannel.send({
        content:
          `📋 인증 신청이 접수되었습니다.\n\n 칭호를 착용한채로 채팅창에 디코 닉네임을 작성한 뒤 캡쳐` +
          `아래 예시 사진을 참고하여 \n 인증 이미지를 업로드해주세요.`,
        files: [
          new AttachmentBuilder("./images/sample.png")
        ]
      });
      await verifyChannel.send({
        content: `<@&${STAFF_ROLE_ID}> ${interaction.user} 님의 인증 신청입니다.`,
        embeds: [embed],
        components: [row],
      });

      await interaction.editReply(`인증방이 생성되었습니다: ${verifyChannel}`);
      return;
    }

    if (interaction.isButton() && interaction.customId.startsWith(APPROVE_PREFIX)) {
      if (!interaction.member.roles.cache.has(STAFF_ROLE_ID)) {
        return interaction.reply({ content: "관리자만 사용할 수 있습니다.", ephemeral: true });
      }

      await interaction.deferReply({ ephemeral: true });

      const userId = interaction.customId.replace(APPROVE_PREFIX, "");
      const guild = interaction.guild;
      const member = await guild.members.fetch(userId).catch(() => null);

      if (!member) {
        return interaction.editReply("유저를 찾을 수 없습니다.");
      }

      await member.roles.add(VERIFIED_ROLE_ID, "인증 승인").catch((err) => {
        console.error("역할 지급 실패:", err);
        throw new Error("역할 지급에 실패했습니다. 봇 역할 순서/권한을 확인하세요.");
      });

      await member.send(
        "✅ 인증이 완료되었습니다.\n서버 이용이 가능해졌습니다. 감사합니다!"
      ).catch(() => null);

      await interaction.editReply("승인 완료. 인증완료 역할을 지급했습니다.");

      await interaction.channel.send(`✅ ${member} 님 인증이 승인되었습니다. 5초 후 채널이 삭제됩니다.`);

      setTimeout(() => {
        interaction.channel.delete("인증 승인 완료 후 자동 삭제").catch(() => null);
      }, 5000);

      return;
    }

    if (interaction.isButton() && interaction.customId.startsWith(REJECT_PREFIX)) {
      if (!interaction.member.roles.cache.has(STAFF_ROLE_ID)) {
        return interaction.reply({ content: "관리자만 사용할 수 있습니다.", ephemeral: true });
      }

      await interaction.deferReply({ ephemeral: true });

      const userId = interaction.customId.replace(REJECT_PREFIX, "");
      const member = await interaction.guild.members.fetch(userId).catch(() => null);

      if (member) {
        await member.send(
          "❌ 인증이 거절되었습니다.\n내용 확인 후 다시 인증 신청해주세요."
        ).catch(() => null);
      }

      await interaction.editReply("거절 완료. 5초 후 인증방이 삭제됩니다.");
      await interaction.channel.send("❌ 인증이 거절되었습니다. 5초 후 채널이 삭제됩니다.");

      setTimeout(() => {
        interaction.channel.delete("인증 거절 후 자동 삭제").catch(() => null);
      }, 5000);

      return;
    }
  } catch (err) {
    console.error(err);

    const msg = `❌ 오류 발생: ${err.message || "알 수 없는 오류"}`;

    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(msg).catch(() => null);
    } else {
      await interaction.reply({ content: msg, ephemeral: true }).catch(() => null);
    }
  }
});

client.login(TOKEN);
