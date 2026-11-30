<div align="center">

<img src="https://i.imgur.com/2Q4cx4R.jpeg" alt="Raven Ai logo" width="100">

# ❄️ Raven Ai - Made by Toshiro Editz 

[![Typing SVG](https://readme-typing-svg.demolab.com/?font=Fira+Code&size=22&pause=1000&center=true&vCenter=true&width=600&lines=Raven+Ai+GoatBot+V2;Updated+by+Toshiro+Editz)](https://git.io/typing-svg)

**A self-hosted Facebook Messenger bot framework with a full web dashboard.**

<p align="center"><img src="https://i.imgur.com/Tx00Be7.jpeg" alt="Raven Ai banner" width="600"></p>

[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520.x-brightgreen?style=flat-square)](https://nodejs.org)
[![License: MIT (No Derivatives)](https://img.shields.io/badge/license-MIT%20(No%20Derivatives)-green?style=flat-square)](./LICENSE)
[![Database](https://img.shields.io/badge/database-MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)](#%EF%B8%8F-configuration-highlights-configjson)
[![Powered by fca-toshiro](https://img.shields.io/badge/Powered%20by-fca--toshiro-1e90ff?style=flat-square)](https://www.npmjs.com/package/fca-toshiro)

*216+ chat commands, 10 background events, and a no-login-hassle admin dashboard —*
*originally forked from [Goat-Bot-V2](https://github.com/ntkhang03/Goat-Bot-V2) by **NTKhang**,*
*rebuilt and maintained by **Toshiro Editz**.*

</div>

---

## 📚 Table of Contents

- [Features](#-features)
- [Dashboard](#️-dashboard)
- [Commands](#-commands)
- [Requirements](#-requirements)
- [Installation](#-installation)
- [Configuration highlights](#️-configuration-highlights-configjson)
- [Project structure](#-project-structure)
- [Troubleshooting](#-troubleshooting)
- [Credits](#-credits)

---

## ✨ Features

- **216 chat commands** (`scripts/cmds/`) — games, downloaders (TikTok,
  YouTube, Pinterest, etc.), image/canvas effects, AI chat & image generation,
  moderation, economy/rank system, and more.
- **10 background events** (`scripts/events/`) — welcome/leave messages,
  auto thread-info updates, premium-expiry checks, warning system, bot logs,
  and others.
- **Role & permission system** — admin (role 2), premium (role 3), developer
  (role 4), with per-command role gating, cooldowns, and spam protection
  (auto-ban on command flooding).
- **Rank / level system** — global XP, configurable `deltaNext` curve, and a
  per-thread custom rank-up message with a live leaderboard.
- **Welcome / Leave messages** — per-thread custom text with
  `{userName}`/`{threadName}`/`{memberCount}` variables, editable with a
  live preview straight from the dashboard.
- **Anti-suspension & health monitoring** built into the login flow
  (`fca-toshiro`'s warmup mode + circuit breaker).
- **Multi-account support** — automatically switches between multiple
  Facebook accounts (`account.txt`, `account2.txt`, …) on login failure/cooldown.
- **MongoDB-backed** thread/user data (SQLite and JSON are also supported,
  see `config.json → database.type`).
- **Full web dashboard** — no separate login system to manage; a single
  shared password gates everything.

---

## 🖥️ Dashboard

Plain HTML/CSS/JS, served from `dashboard/public/`, gated by one password
(no accounts, no database for auth):

| Page | What it does |
|---|---|
| **Dashboard home** | Bot status (running/stopped, uptime, thread/user counts), dynamic branding from your bot's name, and **Restart / Stop / Start** controls. |
| **Threads** | Browse every thread the bot knows about, open one to edit its **Welcome**, **Leave**, and **Rankup** messages — each with a live preview and a global leaderboard on the Rankup tab. |
| **Commands** | View and edit the source of any file in `scripts/cmds/` or `scripts/events/` directly in the browser. |
| **Files** | A general file manager over the whole project — browse, edit, rename, delete (soft-deletes to a trash folder), upload, download. Off by default — enable in `config.json`. |
| **Logs** | Live console output streamed in real time (Server-Sent Events). |

- **Restart** = the whole bot process restarts (`process.exit(2)`, caught by
  `index.js`'s supervisor loop), so any file you just edited takes effect.
- **Stop / Start** only pauses/resumes the Facebook connection — the
  dashboard itself stays reachable either way.

---

## 🧩 Commands

216 commands across `scripts/cmds/`, grouped by category — a few highlights:

| Category | Examples |
|---|---|
| Fun & Social | `bonk`, `slap`, `gay`, `horny`, `clown`, `patrick`, `burn`, `rip2` (canvas/meme generators) |
| AI & Image Generation | Gemini chat, GPT image, Midjourney-style image gen, AI music |
| Anime & Media | AMV search, TikTok/Pinterest search & download |
| Economy & Rank | `rank`, `setrankup`, money/level system with premium shop discounts |
| Owner / Admin | Bot configuration, bans, broadcast, backup/restore to Mongo/SQLite |
| Utility / Tools | Misc helper and system commands |

Run `help` in Messenger (with your configured prefix) for the full, live list —
or browse/edit them straight from the dashboard's **Commands** page.

---

## 📦 Requirements

- Node.js ≥ 20.x, npm ≥ 7.0.0
- A MongoDB database (Atlas free tier works fine) — or switch
  `config.json → database.type` to `"sqlite"` or `"json"`
- A Facebook account to run the bot with (cookies, not email/password, is the
  recommended login method)

## 🚀 Installation

```bash
git clone <your-repo-url>
cd <project-folder>
npm install
```

1. **Facebook login** — install the [Cookie-Editor](https://cookie-editor.com/)
   browser extension, log into facebook.com with the account you want the bot
   to use, click the extension → **Export** → **Export as JSON**, then paste
   that into `account.txt` in the project root.
2. **Database** — put your MongoDB URI in `config.json → database.uriMongodb`
   (or switch `database.type` to `"sqlite"`/`"json"` if you don't want Mongo).
3. **Dashboard password** — set `config.json → dashBoard.password` to
   something only you know; this is the only thing gating the whole dashboard
   (including the file manager, if you enable it).
4. **Bot identity** — set `config.json → nickNameBot` (this name also drives
   the dashboard's title, e.g. *"ToshiroBot Dashboard"*) and
   `config.json → prefix` (the command prefix, default `,`).
5. **Admins** — add your own Facebook user ID to `config.json → adminBot`.

```bash
npm start
```

The dashboard prints its URL to the console on startup (check
`config.json → dashBoard.port`, default `5000`).

> ⚠️ **Deploying to a server (Railway, VPS, etc.)?** See
> [Troubleshooting](#-troubleshooting) below — Facebook often blocks
> logins from a new datacenter IP even with valid cookies.

---

## ⚙️ Configuration highlights (`config.json`)

| Key | What it's for |
|---|---|
| `nickNameBot` | Bot's display name — also drives the dashboard's title. |
| `prefix` / `noPrefix` | Command prefix, and whether admins/devs can skip it. |
| `adminBot` / `premiumUsers` / `devUsers` | Role lists (role 2 / 3 / 4). |
| `database` | `type`: `mongodb` \| `sqlite` \| `json`, plus the Mongo URI. |
| `dashBoard` | `enable`, `password`, `port`, `fileManager.enable`. |
| `spamProtection` | Auto-ban thresholds for command flooding. |
| `restartListenMqtt` | Periodic MQTT-listener restart interval. |
| `autoUptime` | Self-ping loop so free-tier hosts don't sleep. |
| `optionsFca` | Options passed straight to `fca-toshiro` (stealth mode, request throttling, persona, etc). |
| `facebookAccount.proxy` | Route the Facebook connection through a proxy — see Troubleshooting. |

See each section's own `notes` field inside `config.json` for the full detail —
every block has an inline explanation.

---

## 📁 Project structure

```
.
├── Goat.js                 # The actual bot process (spawned by index.js)
├── index.js                # Supervisor — spawns/respawns Goat.js on exit
├── bot/                    # Login flow, event handlers, custom startup hooks
├── dashboard/               # Express app + API routes + public/ frontend
├── database/                # DB controllers (threads/users/global/dashboard)
├── scripts/
│   ├── cmds/                # 216 chat commands
│   └── events/              # 10 background events
├── func/                    # Shared helpers (spam tracker, cooldowns, analytics)
├── languages/                # i18n strings
└── config.json / configCommands.json
```

---

## 🛠 Troubleshooting

**"Error retrieving userID... blocked by Facebook for logging in from an
unknown location"** — this isn't a bug in the bot, it's Facebook's anti-bot
protection. It happens when your `account.txt` cookie was exported from one
location (e.g. your phone) and the bot is then run from a totally different
one (e.g. a cloud server's datacenter IP). Fixes, in order of reliability:

1. Set `config.json → facebookAccount.proxy` to a **residential/mobile**
   proxy (not a datacenter one) near where the cookie was originally created.
2. If it still fails, the account may need a one-time human checkpoint: log
   into facebook.com from a real browser, clear any "is this you?" prompt,
   then export fresh cookies and try again.
3. Avoid switching the account's login location back and forth repeatedly —
   each switch looks more suspicious to Facebook than the last.

**Dashboard shows "file manager is turned off"** — enable it with
`config.json → dashBoard.fileManager.enable: true`.

**Edited a command/file from the dashboard but nothing changed** — edits to
`scripts/cmds/`/`scripts/events/`/any other file only take effect after you
hit **Restart** on the dashboard's home page (a fresh Node process is what
actually re-reads the files).

---

## 🙏 Credits

- Original framework: [Goat-Bot-V2](https://github.com/ntkhang03/Goat-Bot-V2) by **NTKhang**
- Facebook API: [`fca-toshiro`](https://www.npmjs.com/package/fca-toshiro)
- Maintained & rebuilt by: **Toshiro Editz** ⚡
