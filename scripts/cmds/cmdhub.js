"use strict";

const axios = require("axios");

const API_URL = (process.env.HUB_URL || "https://toshiro-cmd.vercel.app").replace(/\/+$/, "");
const API_KEY = process.env.HUB_KEY || "goat-toshiro";
const TEXTSAVE_URL = "https://toshiro-textsave.vercel.app";

const LIST_URL = `${API_URL}/api/hub/list`;

function extractCommands(data) {
  let items =
    data?.commands ||
    data?.files ||
    data?.list ||
    data?.data?.commands ||
    data?.data?.files ||
    data?.data ||
    [];

  if (!Array.isArray(items) && typeof items === "object" && items !== null) {
    items = Object.keys(items);
  }

  if (typeof items === "string") items = [items];

  if (!Array.isArray(items)) return [];

  return [...new Set(
    items
      .map(item => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object") {
          return item.name || item.filename || item.file || item.command;
        }
        return null;
      })
      .filter(Boolean)
      .map(name => String(name).split("/").pop().replace(/\.js$/i, ""))
      .filter(name => /^[a-z0-9_-]+$/i.test(name))
  )];
}

function generateLoader(CMD) {
  return `const axios = require("axios");
const Module = require("module");
const path = require("path");
const fs = require("fs");
const { execFileSync } = require("child_process");

const API_URL = (process.env.HUB_URL || "https://toshiro-cmd.vercel.app").replace(/\\/+$/, "");
const API_KEY = process.env.HUB_KEY || "goat-toshiro";

const CMD = "${CMD}";
const FILE_URL = \`\${API_URL}/api/hub/file?name=\${encodeURIComponent(CMD)}\`;
const CACHE_FILE = path.join(__dirname, \`.hub_\${CMD}.json\`);
const CACHE_MS = 30000;

let cached = null;
let pending = null;

function compile(code) {
  const filename = path.join(__dirname, \`.hub_\${CMD}.js\`);
  const m = new Module(filename, module);

  m.filename = filename;
  m.paths = Module._nodeModulePaths(__dirname);
  m._compile(code, filename);

  if (!m.exports?.config || typeof m.exports.onStart !== "function") {
    throw new Error(\`Invalid Hub command: \${CMD}\`);
  }

  return m.exports;
}

function fetchSync() {
  const script =
    'const u=new URL(process.env.H_URL);' +
    'const m=u.protocol==="https:"?require("https"):require("http");' +
    'const r=m.get(u,{headers:{"x-hub-key":process.env.H_KEY},timeout:6000},res=>{' +
    'let b="";res.setEncoding("utf8");' +
    'res.on("data",c=>b+=c);' +
    'res.on("end",()=>process.stdout.write(b));' +
    '});' +
    'r.on("timeout",()=>{r.destroy();process.exit(1)});' +
    'r.on("error",()=>process.exit(1));';

  const out = execFileSync(process.execPath, ["-e", script], {
    env: {
      ...process.env,
      H_URL: FILE_URL,
      H_KEY: API_KEY
    },
    timeout: 9000,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    maxBuffer: 5 * 1024 * 1024,
    windowsHide: true
  });

  return JSON.parse(out);
}

let initial = null;

try {
  const data = fetchSync();

  if (data?.success && typeof data.code === "string") {
    initial = data;

    try {
      fs.writeFileSync(CACHE_FILE, JSON.stringify(data));
    } catch (_) {}
  }
} catch (_) {}

if (!initial) {
  try {
    initial = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
  } catch (_) {}
}

if (initial?.code) {
  try {
    cached = {
      at: Date.now(),
      sha: initial.sha,
      mod: compile(initial.code)
    };
  } catch (error) {
    console.log(\`[hub:\${CMD}] \${error.message}\`);
  }
}

const remoteConfig = cached?.mod?.config || {};

function normalizeDescription(description) {
  if (typeof description === "string") return { en: description };
  return description || { en: \`Hub command: \${CMD}\` };
}

function normalizeGuide(guide) {
  if (typeof guide === "string") return { en: guide };
  return guide || { en: "{pn}" };
}

async function fetchRemote() {
  const { data } = await axios.get(FILE_URL, {
    headers: { "x-hub-key": API_KEY },
    timeout: 15000
  });

  if (!data?.success || typeof data.code !== "string") {
    throw new Error(data?.message || "Hub request failed");
  }

  if (cached?.sha === data.sha) {
    cached.at = Date.now();
    return cached.mod;
  }

  const mod = compile(data.code);

  cached = {
    at: Date.now(),
    sha: data.sha,
    mod
  };

  try {
    fs.writeFileSync(CACHE_FILE, JSON.stringify(data));
  } catch (_) {}

  return mod;
}

async function load() {
  if (cached && Date.now() - cached.at < CACHE_MS) {
    return cached.mod;
  }

  if (!pending) {
    pending = fetchRemote()
      .catch(error => {
        if (cached) {
          cached.at = Date.now() - CACHE_MS + 5000;
          return cached.mod;
        }
        throw error;
      })
      .finally(() => {
        pending = null;
      });
  }

  return pending;
}

const short = error =>
  String(error?.message || error).replace(/\\s+/g, " ").slice(0, 250);

const call = (mod, fn, ctx) => mod[fn].call(mod, ctx);

module.exports = {
  config: {
    name: remoteConfig.name || CMD,
    aliases: Array.isArray(remoteConfig.aliases) ? remoteConfig.aliases : [],
    version: remoteConfig.version || "1.0.0",
    author: remoteConfig.author || "Toshiro Editz",
    countDown: Number.isFinite(remoteConfig.countDown) ? remoteConfig.countDown : 3,
    role: Number.isInteger(remoteConfig.role) ? remoteConfig.role : 0,
    description: normalizeDescription(remoteConfig.description),
    category: remoteConfig.category || "hub",
    guide: normalizeGuide(remoteConfig.guide)
  },

  onLoad: async function (ctx) {
    try {
      const command = await load();

      if (typeof command.onLoad === "function") {
        await call(command, "onLoad", ctx);
      }
    } catch (error) {
      console.log(\`[hub:\${CMD}] \${short(error)}\`);
    }
  },

  onStart: async function (ctx) {
    try {
      const command = await load();

      if ((command.config.role || 0) > (ctx.role || 0)) {
        return ctx.message.reply("⛔ You don't have permission to use this command.");
      }

      return await call(command, "onStart", ctx);
    } catch (error) {
      return ctx.message.reply(\`❌ \${short(error)}\`);
    }
  },

  onChat: async function (ctx) {
    try {
      const command = await load();

      if (typeof command.onChat === "function") {
        return await call(command, "onChat", ctx);
      }
    } catch (_) {}
  },

  onReply: async function (ctx) {
    try {
      const command = await load();

      if (typeof command.onReply === "function") {
        return await call(command, "onReply", ctx);
      }
    } catch (error) {
      return ctx.message?.reply(\`❌ \${short(error)}\`);
    }
  },

  onReaction: async function (ctx) {
    try {
      const command = await load();

      if (typeof command.onReaction === "function") {
        return await call(command, "onReaction", ctx);
      }
    } catch (error) {
      return ctx.message?.reply(\`❌ \${short(error)}\`);
    }
  }
};
`;
}

async function saveText(content, title) {
  const { data } = await axios.post(
    `${TEXTSAVE_URL}/api/paste`,
    {
      title,
      text: content
    },
    {
      timeout: 20000,
      maxBodyLength: 200000,
      validateStatus: () => true
    }
  );

  if (!data?.id || !data?.raw) {
    throw new Error(
      data?.message || `TextSave upload failed: ${JSON.stringify(data).slice(0, 300)}`
    );
  }

  return data.raw.startsWith("http")
    ? data.raw
    : `${TEXTSAVE_URL}${data.raw.startsWith("/") ? "" : "/"}${data.raw}`;
}

module.exports = {
  config: {
    name: "hub",
    aliases: ["hublist", "hubcmd"],
    version: "5.1.0",
    author: "Toshiro Editz",
    countDown: 5,
    role: 0,
    description: {
      en: "Browse Hub commands and generate loaders."
    },
    category: "hub",
    guide: {
      en: "{pn}"
    }
  },

  onStart: async function ({ message, event }) {
    try {
      const { data } = await axios.get(LIST_URL, {
        headers: { "x-hub-key": API_KEY },
        timeout: 15000
      });

      const list = extractCommands(data);

      if (!list.length) {
        return message.reply(
          "❌ No commands available.\n\n" +
          `API: ${LIST_URL}\n` +
          `Response: ${JSON.stringify(data).slice(0, 1500)}`
        );
      }

      const text = list
        .map((cmd, i) => `│ ${i + 1}. ${cmd}`)
        .join("\n");

      return message.reply(
        `╭━━〔 RAVEN HUB 〕━━╮\n` +
        `│\n` +
        `│ 📦 Available Commands: ${list.length}\n` +
        `${text}\n` +
        `│\n` +
        `╰━━━━━━━━━━━━━━━━╯\n\n` +
        `↪ Reply with command number.`,
        (err, info) => {
          if (err || !info?.messageID) return;

          global.GoatBot.onReply.set(info.messageID, {
            commandName: "hub",
            messageID: info.messageID,
            author: event.senderID,
            list
          });
        }
      );
    } catch (error) {
      return message.reply(`❌ Hub Error: ${error.message}`);
    }
  },

  onReply: async function ({ message, event, Reply }) {
    try {
      if (event.senderID !== Reply.author) {
        return message.reply("⛔ This menu is not yours.");
      }

      const index = Number(event.body?.trim());

      if (!Number.isInteger(index) || index < 1 || index > Reply.list.length) {
        return message.reply("❌ Invalid selection. Reply with a valid number.");
      }

      const CMD = Reply.list[index - 1];
      const code = generateLoader(CMD);

      global.GoatBot.onReply.delete(Reply.messageID);

      const link = await saveText(code, `${CMD} Hub Loader`);

      return message.reply(
        `📦 Command: ${CMD}\n` +
        `✅ Loader generated\n\n` +
        `Raw Url = 🔗 ${link}`
      );

    } catch (error) {
      return message.reply(`❌ Hub Error: ${error.message}`);
    }
  }
};