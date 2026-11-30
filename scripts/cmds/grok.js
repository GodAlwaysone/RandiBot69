const axios = require("axios");

module.exports = {
  config: {
    name: "grok",
    aliases: ["imagine", "grok-imagine"],
    version: "0.0.1",
    author: "ArYAN",
    countDown: 5,
    role: 0,
    shortDescription: "Create or edit image using Grok Imagine",
    longDescription: "Generate image from prompt or edit reply image using Grok Imagine model",
    category: "image",
    guide: {
      en: "{pn} <prompt> | Reply to an image with {pn} <prompt> to edit"
    }
  },

  onStart: async function ({ api, event, args, message }) {
    const { messageID, type, messageReply, attachments } = event;

    try {
      let imageUrl = null;

      if (type === "message_reply" && messageReply?.attachments?.length > 0) {
        if (["photo", "animated_image"].includes(messageReply.attachments[0].type)) {
          imageUrl = messageReply.attachments[0].url;
        }
      } else if (attachments?.length > 0) {
        if (["photo", "animated_image"].includes(attachments[0].type)) {
          imageUrl = attachments[0].url;
        }
      }

      const promptText = args.join(" ");

      if (!promptText) {
        return message.reply("⚠️ Please provide a prompt!");
      }

      api.setMessageReaction("⏰", messageID, () => {}, true);

      let apiUrl = `https://hi-nix.vercel.app/api/grok-imagine?prompt=${encodeURIComponent(promptText)}`;
      if (imageUrl) {
        apiUrl += `&image=${encodeURIComponent(imageUrl)}`;
      }

      const response = await axios.get(apiUrl, { timeout: 150000 });

      if (!response.data || !response.data.success || !response.data.image_url) {
        api.setMessageReaction("❌", messageID, () => {}, true);
        return message.reply(`❌ Server Error: ${response.data?.error || "Unknown error"}`);
      }

      const imageStream = (await axios.get(response.data.image_url, { responseType: "stream", timeout: 30000 })).data;

      api.setMessageReaction("✅", messageID, () => {}, true);

      return message.reply({
        body: `✨ Grok Imagine Output\n\n📐 Prompt: ${promptText}`,
        attachment: imageStream
      });
    } catch (err) {
      api.setMessageReaction("❌", messageID, () => {}, true);
      const errMsg = err.response?.data?.error || err.message;
      return message.reply(`❌ API Failed: ${errMsg}`);
    }
  }
};
