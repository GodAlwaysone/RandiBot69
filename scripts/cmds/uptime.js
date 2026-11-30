module.exports = {
  config: {
    name: "uptime",
    aliases: ["up", "runtime"],
    version: "2.0",
    author: "Anik Islam Sadik",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Bot uptime and system status"
    },
    longDescription: {
      en: "Shows bot uptime, CPU, RAM, platform, Node.js version and total commands, users and threads."
    },
    category: "SYSTEM",
    guide: {
      en: "{pn}"
    }
  },

  onStart: async function ({ api, event, usersData, threadsData }) {
    await sendUptime({ api, event, usersData, threadsData });
  },

  onChat: async function ({ api, event, usersData, threadsData }) {
    const body = (event.body || "").trim().toLowerCase();
    if (body !== "uptime") return;
    await sendUptime({ api, event, usersData, threadsData });
  }
};

async function sendUptime({ api, event, usersData, threadsData }) {
  const os = require("os");
  const { threadID } = event;

  const uptime = process.uptime();
  const days = Math.floor(uptime / 86400);
  const hours = Math.floor((uptime % 86400) / 3600);
  const minutes = Math.floor((uptime % 3600) / 60);
  const seconds = Math.floor(uptime % 60);

  const totalMem = os.totalmem();
  const usedMem = totalMem - os.freemem();
  const toGB = n => (n / 1024 / 1024 / 1024).toFixed(1);
  const ramPercent = ((usedMem / totalMem) * 100).toFixed(1);

  const cpus = os.cpus();
  const cpuModel = cpus.length ? cpus[0].model.trim() : "Unknown";

  let totalUsers = 0;
  let totalThreads = 0;

  try {
    totalUsers = (await usersData.getAll()).length;
  } catch (e) {}

  try {
    totalThreads = (await threadsData.getAll()).length;
  } catch (e) {}

  const totalCommands = global.GoatBot.commands.size;
  const botName = global.GoatBot.config.nickNameBot || "Bot";

  const text =
`╭─────────────⭓
│ ⏱️ UPTIME
├─────⭔
│ ${days}d ${hours}h ${minutes}m ${seconds}s
│ Days: ${days} | Hours: ${hours}
│ Minutes: ${minutes} | Seconds: ${seconds}
├─────⭔
│ 💻 SYSTEM
│ CPU: ${cpuModel} (${cpus.length} cores)
│ RAM: ${toGB(usedMem)} GB / ${toGB(totalMem)} GB (${ramPercent}%)
│ Platform: ${os.platform()} ${os.arch()}
│ Node: ${process.version}
├─────⭔
│ 🤖 Bot: ${botName}
│ 🧩 Commands: ${totalCommands}
│ 👥 Users: ${totalUsers}
│ 💬 Threads: ${totalThreads}
╰─────────────⭓`;

  await api.sendMessage(text, threadID);
}
