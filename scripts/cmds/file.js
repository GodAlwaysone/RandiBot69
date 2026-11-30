"use strict";

const fs = require("fs");
const path = require("path");
const axios = require("axios");

const TEXTSAVE_URL = "https://toshiro-textsave.vercel.app";

module.exports = {
  config: {
    name: "file",
    aliases: ["givefile"],
    version: "2.2",
    author: "Toshiro Editz",
    countDown: 5,
    role: 2,
    description: "Get command source code or raw link",
    category: "owner",
    guide: {
      en: "{pn} filename\n{pn} -raw filename"
    }
  },

  onStart: async function ({ api, event, args }) {
    const { threadID, messageID, senderID } = event;

    try {
      let botAdmins = [];

      try {
        botAdmins =
          global.config?.ADMINBOT ||
          global.GoatBot?.config?.ADMINBOT ||
          require("../../config.json").ADMINBOT ||
          [];
      } catch (e) {}

      if (
        botAdmins.length > 0 &&
        !botAdmins.map(String).includes(String(senderID))
      ) {
        return api.sendMessage(
          "❌ You don't have permission to use this command.",
          threadID,
          messageID
        );
      }

      const rawMode = args[0] === "-raw";
      const fileName = rawMode ? args[1] : args[0];

      if (!fileName) {
        return api.sendMessage(
          "🔰 Usage:\nfile baby\nfile -raw baby",
          threadID,
          messageID
        );
      }

      if (!/^[a-zA-Z0-9_-]+$/.test(fileName)) {
        return api.sendMessage(
          "❌ Invalid filename.",
          threadID,
          messageID
        );
      }

      const filePath = path.join(__dirname, `${fileName}.js`);

      if (!fs.existsSync(filePath)) {
        return api.sendMessage(
          `❌ File not found: ${fileName}.js`,
          threadID,
          messageID
        );
      }

      const fileContent = fs.readFileSync(filePath, "utf8");

      if (!fileContent.trim()) {
        return api.sendMessage(
          "❌ This file is empty.",
          threadID,
          messageID
        );
      }

      if (!rawMode) {
        return api.sendMessage(
          fileContent,
          threadID,
          messageID
        );
      }

      if (fileContent.length > 200000) {
        return api.sendMessage(
          "❌ File exceeds TextSave's 200,000 character limit.",
          threadID,
          messageID
        );
      }

      const loading = await api.sendMessage(
        "⏳ Uploading to TextSave...",
        threadID
      );

      const response = await axios.post(
        `${TEXTSAVE_URL}/api/paste`,
        {
          title: `${fileName}.js`,
          text: fileContent
        },
        {
          headers: {
            "Content-Type": "application/json"
          },
          timeout: 30000
        }
      );

      const data = response.data;

      if (!data?.raw) {
        throw new Error("Invalid TextSave API response.");
      }

      if (loading?.messageID) {
        await api.unsendMessage(loading.messageID);
      }

      return api.sendMessage(
        `📄 ${fileName}.js\n🔗 Raw link - ${data.raw}`,
        threadID,
        messageID
      );

    } catch (error) {
      return api.sendMessage(
        `❌ Error: ${error.response?.data?.error || error.message}`,
        threadID,
        messageID
      );
    }
  }
};