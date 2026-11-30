const axios = require("axios");

module.exports = {
  config: {
    name: "tiktok",
    aliases: ["tiksearch", "tt"],
    version: "1.3",
    author: "Toshiro Editz",
    countDown: 5,
    role: 0,

    shortDescription: {
      en: "Search TikTok videos"
    },

    category: "search",

    guide: {
      en: "{pn} <keyword>"
    }
  },

  onStart: async function ({
    message,
    args,
    event,
    api
  }) {
    const react = emoji =>
      api.setMessageReaction(
        emoji,
        event.messageID,
        () => {},
        true
      );

    const keyword = args.join(" ").trim();

    if (!keyword) {
      await react("❌");

      return message.reply(
        "❌ Please provide a keyword.\n\n" +
        "Example: tt Gojo"
      );
    }

    try {
      await react("⏳");

      const { data } = await axios.get(
        "https://toshiro-cmd.vercel.app/api/search/tiksearch",
        {
          params: { keyword },
          timeout: 15000
        }
      );

      if (!data?.success || !data?.result?.video) {
        throw new Error(
          "No TikTok video found."
        );
      }

      const result = data.result;

      const video = await axios.get(
        result.video,
        {
          responseType: "stream",
          timeout: 30000,
          maxRedirects: 5,
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Linux; Android 10) " +
              "AppleWebKit/537.36 " +
              "Chrome/120 Mobile Safari/537.36",
            Referer: "https://www.tiktok.com/"
          }
        }
      );

      await react("✅");

      return message.reply({
        body:
          `╭━━━━━━━━━━━━╮\n` +
          `│ 🎵 TikTok Search\n` +
          `╰━━━━━━━━━━━━╯\n\n` +
          `🔍 Keyword: ${keyword}\n` +
          `🎬 Title: ${result.title || "Unknown"}\n` +
          `👤 Creator: ${result.author || "Unknown"}\n` +
          `⏳ Duration: ${result.duration || 0}s`,
        attachment: video.data
      });

    } catch (error) {
      console.error(
        "[TIKTOK ERROR]",
        error.response?.data || error.message
      );

      await react("❌");

      let reason = "Unknown error";

      if (error.code === "ECONNABORTED") {
        reason = "Request timeout";
      } else if (error.response?.status === 404) {
        reason = "TikTok video link expired";
      } else if (error.message) {
        reason = error.message;
      }

      return message.reply(
        `❌ TikTok search failed.\n\n` +
        `Reason: ${reason}`
      );
    }
  }
};
