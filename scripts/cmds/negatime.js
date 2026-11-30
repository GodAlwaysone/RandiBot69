"use strict";

const os = require("os");
const net = require("net");
const dns = require("dns");
const pidusage = require("pidusage");

module.exports = {
  config: {
    name: "negatime",
    aliases: ["nt"],
    version: "1.5.1",
    author: "Anik Islam Sadik",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Check bot and server status."
    },
    longDescription: {
      en: "Displays bot uptime, server uptime, ping, host, CPU, memory and system information."
    },
    category: "system",
    guide: {
      en: "{pn}"
    }
  },

  onStart: async function ({ api, event }) {
    const { threadID, messageID } = event;

    try {
      const cpus = os.cpus();
      const totalMemory = os.totalmem();
      const freeMemory = os.freemem();

      let botMemory;

      try {
        const stats = await pidusage(process.pid);
        botMemory = stats.memory;
      } catch {
        botMemory = process.memoryUsage().rss;
      }

      let ping = await measurePing();

      if (ping === null) {
        const pingStart = Date.now();

        try {
          if (typeof api.getUserInfo === "function") {
            await api.getUserInfo(api.getCurrentUserID());
          } else if (typeof api.getThreadInfo === "function") {
            await api.getThreadInfo(threadID);
          }
        } catch {}

        ping = Date.now() - pingStart;
      }

      const pingStatus =
        ping < 100
          ? "(✅ Excellent)"
          : ping < 300
          ? "(😸 Good)"
          : ping < 600
          ? "(🥹 Slow)"
          : "(❤️‍🩹 Very Slow)";

      const text =
        `⏱️ Uptime\n` +
        ` • Server: ${formatUptime(os.uptime())}\n` +
        ` • Bot: ${formatUptime(process.uptime())}\n` +
        ` • Ping: ${ping}ms ${pingStatus}\n\n` +

        `🖥️ System & Host\n` +
        ` • Host: ${detectHost()}\n` +
        ` • Hostname: ${os.hostname()}\n` +
        ` • Platform: ${os.platform()}\n` +
        ` • Arch: ${os.arch()}\n` +
        ` • CPU: ${cpus[0]?.model?.trim() || "Unknown CPU"}\n` +
        ` • Cores: ${cpus.length}\n\n` +

        `🧠 Memory\n` +
        ` • Total: ${formatBytes(totalMemory)}\n` +
        ` • Used: ${formatBytes(totalMemory - freeMemory)}\n` +
        ` • Free: ${formatBytes(freeMemory)}\n` +
        ` • Bot Process: ${formatBytes(botMemory)}\n\n` +

        `ℹ️ Other\n` +
        ` • Node.js: ${process.version}\n` +
        ` • Timezone: Asia/Dhaka\n\n` +

        `🕒 ${getTime()}`;

      return api.sendMessage(
        {
          body: text
        },
        threadID,
        (err) => {
          if (err) console.error("[NEGATIME SEND ERROR]", err);
        },
        messageID
      );

    } catch (error) {
      console.error("[NEGATIME ERROR]", error);

      return api.sendMessage(
        {
          body: `❌ Error: ${error.message}`
        },
        threadID,
        null,
        messageID
      );
    }
  }
};

function resolveHost(host) {
  return new Promise((resolve) => {
    dns.lookup(host, { family: 4 }, (err, address) => {
      resolve(err ? null : address);
    });
  });
}

function tcpPing(address, port, timeout) {
  return new Promise((resolve) => {
    const start = process.hrtime.bigint();
    const socket = new net.Socket();
    let finished = false;

    const finish = (value) => {
      if (finished) return;
      finished = true;
      socket.destroy();
      resolve(value);
    };

    socket.setTimeout(timeout);

    socket.once("connect", () => {
      finish(
        Number(process.hrtime.bigint() - start) / 1e6
      );
    });

    socket.once("timeout", () => finish(null));
    socket.once("error", () => finish(null));

    socket.connect(port, address);
  });
}

async function measurePing() {
  const hosts = [
    "www.facebook.com",
    "www.google.com",
    "1.1.1.1"
  ];

  for (const host of hosts) {
    const address = net.isIP(host)
      ? host
      : await resolveHost(host);

    if (!address) continue;

    const samples = [];

    for (let i = 0; i < 5; i++) {
      const value = await tcpPing(address, 443, 2000);

      if (value !== null) {
        samples.push(value);
      }
    }

    if (samples.length) {
      samples.sort((a, b) => a - b);

      const best = samples.slice(
        0,
        Math.max(1, Math.ceil(samples.length / 2))
      );

      const average =
        best.reduce((a, b) => a + b, 0) / best.length;

      return Math.max(1, Math.round(average));
    }
  }

  return null;
}

function detectHost() {
  const env = process.env;

  if (env.RENDER || env.RENDER_SERVICE_ID)
    return "Render (Cloud Host)";

  if (env.RAILWAY_STATIC_URL || env.RAILWAY_ENVIRONMENT)
    return "Railway (Cloud Host)";

  if (env.HEROKU_APP_ID)
    return "Heroku (Cloud Host)";

  if (env.VERCEL)
    return "Vercel (Serverless)";

  if (env.REPL_ID || env.REPL_SLUG)
    return "Replit (Cloud Host)";

  if (env.KUBERNETES_SERVICE_HOST)
    return "Kubernetes Cluster";

  return "Dedicated VPS / Local";
}

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  return `${days}d ${hours}h ${minutes}m ${secs}s`;
}

function formatBytes(bytes) {
  if (!bytes) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB", "TB"];
  const index = Math.floor(
    Math.log(bytes) / Math.log(1024)
  );

  return `${parseFloat(
    (bytes / Math.pow(1024, index)).toFixed(2)
  )} ${units[index]}`;
}

function getTime() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    hour12: true,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(new Date());
}