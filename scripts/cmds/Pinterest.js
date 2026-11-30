const axios = require("axios");

module.exports = {
  config: {
    name: "pinterest",
    aliases: ["pin"],
    version: "2.2",
    author: "Toshiro Editz",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Search Pinterest Images"
    },
    longDescription: {
      en: "Search Pinterest images by keyword."
    },
    category: "search",
    guide: {
      en: "{pn} <keyword>\n{pn} <keyword> - <limit>\n\nExamples:\n{pn} Zoro\n{pn} Zoro - 10\n{pn} Zoro - 30"
    }
  },

  onStart: async function ({ api, event, message, args }) {
    try {
      await api.setMessageReaction("🤔", event.messageID, () => {});

      const input = args.join(" ").trim();

      if (!input) {
        await api.setMessageReaction("❌", event.messageID, () => {});
        return message.reply(
          "❌ Please provide a keyword.\n\nExample:\npin Zoro\npin Zoro - 10"
        );
      }

      let keyword = input;
      let limit = 1;

      if (input.includes("-")) {
        const split = input.split("-");
        keyword = split[0].trim();
        limit = parseInt(split[1]) || 1;
      }

      if (limit < 1) limit = 1;
      if (limit > 50) limit = 50;

      const apiUrl =
        `https://toshiro-cmd.vercel.app/api/search/pin?keyword=${encodeURIComponent(keyword)}&limit=${limit}`;

      const { data } = await axios.get(apiUrl);

      if (!data.success || !data.result?.preview?.length) {
        await api.setMessageReaction("❌", event.messageID, () => {});
        return message.reply("❌ No images found.");
      }

      const images = data.result.preview.slice(0, limit);

      let sent = 0;

      for (let i = 0; i < images.length; i += 20) {
        const batch = images.slice(i, i + 20);
        const attachments = [];

        for (const url of batch) {
          try {
            const img = await axios.get(url, {
              responseType: "stream",
              timeout: 15000
            });

            attachments.push(img.data);
          } catch {}
        }

        if (!attachments.length) continue;

        await message.reply({
          body:
`📌 𝗣𝗶𝗻𝘁𝗲𝗿𝗲𝘀𝘁 𝗦𝗲𝗮𝗿𝗰𝗵

🎀 𝗞𝗲𝘆𝘄𝗼𝗿𝗱: ${data.keyword}
🖼️ 𝗥𝗲𝘀𝘂𝗹𝘁𝘀: ${sent + attachments.length}/${images.length}
📦 𝗣𝗮𝗿𝘁: ${Math.floor(i / 20) + 1}/${Math.ceil(images.length / 20)}`,
          attachment: attachments
        });

        sent += attachments.length;

        if (i + 20 < images.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }

      await api.setMessageReaction(
        sent > 0 ? "✅" : "❌",
        event.messageID,
        () => {}
      );

      if (!sent) {
        return message.reply("❌ Failed to download images.");
      }

    } catch (err) {
      console.error(err.response?.data || err);

      try {
        await api.setMessageReaction("❌", event.messageID, () => {});
      } catch {}

      return message.reply("❌ Failed to fetch Pinterest images.");
    }
  }
};
