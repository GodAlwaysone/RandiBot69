const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
  config: {
    name: "tpg",
    aliases: ["image", "imagine", "genimg"],
    version: "3.0.0",
    author: "Toshiro Editz",
    countDown: 5,
    role: 0,
    shortDescription: "Generate or edit AI images",
    longDescription: "Generate an image or edit a replied image",
    category: "ai",
    guide: {
      en: "{pn} <prompt>"
    }
  },

  onStart: async function ({ api, event, args }) {
    const prompt = args.join(" ").trim();

    if (!prompt) {
      return api.sendMessage(
        "❌ Please provide a prompt.",
        event.threadID,
        event.messageID
      );
    }

    let loading;
    let filePath;

    try {
      loading = await api.sendMessage(
        "⏳ Generating image...",
        event.threadID
      );

      let imageUrl = null;

      if (event.messageReply?.attachments?.length) {
        const image = event.messageReply.attachments.find(
          a =>
            a &&
            (
              a.type === "photo" ||
              a.type === "image"
            )
        );

        if (image) {
          imageUrl =
            image.url ||
            image.largePreviewUrl ||
            image.previewUrl ||
            null;
        }
      }

      const params = {
        prompt,
        ratio: "1:1"
      };

      if (imageUrl) {
        params.image = imageUrl;
      }

      const response = await axios.get(
        "https://toshiro-cmd.vercel.app/api/image/gptimg2",
        {
          params,
          responseType: "arraybuffer",
          timeout: 180000,
          validateStatus: () => true
        }
      );

      const contentType =
        response.headers["content-type"] || "";

      if (
        response.status < 200 ||
        response.status >= 300 ||
        !response.data ||
        response.data.length < 100 ||
        !contentType.startsWith("image/")
      ) {
        let error = "Image generation failed.";

        try {
          const text = Buffer.from(response.data).toString("utf8");
          const json = JSON.parse(text);

          error =
            json.message ||
            json.error ||
            error;
        } catch {}

        if (loading?.messageID) {
          await api.unsendMessage(
            loading.messageID
          ).catch(() => {});
        }

        return api.sendMessage(
          `❌ ${error}`,
          event.threadID,
          event.messageID
        );
      }

      const tempDir = path.join(
        __dirname,
        "cache"
      );

      await fs.ensureDir(tempDir);

      filePath = path.join(
        tempDir,
        `img_${Date.now()}.png`
      );

      await fs.writeFile(
        filePath,
        Buffer.from(response.data)
      );

      if (loading?.messageID) {
        await api.unsendMessage(
          loading.messageID
        ).catch(() => {});
      }

      const message = imageUrl
        ? `🖼️ Edited image\n\nPrompt: ${prompt}`
        : `🖼️ Generated image\n\nPrompt: ${prompt}`;

      const result = await api.sendMessage(
        {
          body: message,
          attachment: fs.createReadStream(filePath)
        },
        event.threadID,
        event.messageID
      );

      setTimeout(() => {
        fs.remove(filePath).catch(() => {});
      }, 10000);

      return result;

    } catch (error) {
      console.error(
        "IMG ERROR:",
        error
      );

      if (loading?.messageID) {
        await api.unsendMessage(
          loading.messageID
        ).catch(() => {});
      }

      if (filePath) {
        await fs.remove(filePath).catch(() => {});
      }

      return api.sendMessage(
        `❌ ${error.message || "Image generation failed."}`,
        event.threadID,
        event.messageID
      );
    }
  }
};
