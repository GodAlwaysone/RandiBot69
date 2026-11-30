const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
  config: {
    name: "cvoice",
    version: "1.0.0",
    author: "Toshiro ",
    countDown: 5,
    role: 0,
    shortDescription: "Anime TTS using CVoice.ai",
    longDescription: "Convert text to anime-style speech using CVoice.ai API",
    category: "AI",
    guide: { en: "{pn} <text> | <voice_id>" }
  },

  onStart: async function ({ message, args, event, api }) {
    const input = args.join(" ");
    if (!input) return message.reply("Usage: .cvoice Hello | anime_girl_1");

    const [text, voiceId = "anime_girl_1"] = input.split("|").map(s => s.trim());

    try {
      // REPLACE THIS with the actual CVoice.ai API endpoint
      const response = await axios.post(
        "https://api.cvoice.ai/v1/tts", // Placeholder - get real URL from their docs
        { text, voice: voiceId },
        { 
          responseType: "arraybuffer",
          headers: { "Content-Type": "application/json" } 
        }
      );

      const tempPath = path.join(__dirname, "cache", `cvoice_${Date.now()}.mp3`);
      await fs.ensureDir(path.join(__dirname, "cache"));
      await fs.writeFile(tempPath, Buffer.from(response.data));

      return message.reply({
        body: `🎙️ Voice: ${voiceId}`,
        attachment: fs.createReadStream(tempPath)
      });
    } catch (error) {
      console.error(error.message);
      return message.reply("❌ TTS failed. Check the CVoice.ai API endpoint.");
    }
  }
};
