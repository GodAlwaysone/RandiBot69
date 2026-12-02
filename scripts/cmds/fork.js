module.exports = {
  config: {
    name: "fork",
    aliases: ["github"],
    version: "1.0.0",
    author: "Toshiro Editz",
    countDown: 5,
    role: 0,
    shortDescription: "Get the GitHub repository",
    longDescription: "Get the Raven GoatBot V2 source code",
    category: "info",
    guide: "{pn}"
  },

  onStart: async function ({ message }) {
    const msg = `╭─〔 ❄️ RAVEN GOATBOT V2 〕─╮

📂 GitHub Repository
https://github.com/toshiroeditz/Raven-Goatbot-V2-Updated-

❄️ Fork the repository and start your own project!
⭐ Don't forget to give this repository a star!

╰──────〔 TOSHIRO EDITZ 〕──────╯

⚡ Powered by fca-toshiro`;

    return message.reply(msg);
  }
};
