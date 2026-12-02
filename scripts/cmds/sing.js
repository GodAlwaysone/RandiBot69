const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");
const { Readable } = require("stream");

const BASE_API = "https://toshiro-cmd.vercel.app";
const SEARCH_API = `${BASE_API}/api/search/ytsearch`;
const YTDL_API = `${BASE_API}/api/downloader/ytdl`;
const YT_AUDIO_API = `${BASE_API}/api/downloader/yt-audio`;

module.exports = {
  config: {
    name: "sing",
    version: "1.1.0",
    author: "Toshiro Editz",
    countDown: 10,
    role: 0,
    shortDescription: "Search and download MP3 songs",
    longDescription: "Search YouTube songs and download MP3 by replying with a number",
    category: "music",
    guide: "{pn} <song name>"
  },

  onStart: async function ({ message, args, event }) {
    const query = args.join(" ").trim();
    if (!query)
      return message.reply("🎵 Please enter a song name.\nExample: sing moho aftermath");

    try {
      const response = await axios.get(SEARCH_API, {
        params: { q: query },
        timeout: 30000
      });

      const results = response.data?.results;
      if (!response.data?.success || !Array.isArray(results) || !results.length)
        return message.reply("❌ No songs found.");

      const songs = results.slice(0, 5);

      const canvasBuffer = await buildPremiumCanvas(songs);
      const imageStream = Readable.from(canvasBuffer);
      imageStream.path = "songs.png";

      const body = [
        "🎧 𝗬𝗢𝗨𝗧𝗨𝗕𝗘 𝗠𝗨𝗦𝗜𝗖",
        "",
        ...songs.map((s, i) => `${i + 1}. ${s.title}\n    🎤 ${s.channel}`),
        "",
        "↩️ Reply with a number (1-5) to download MP3.",
        "",
        "⸻ TOSHIRO EDITZ ⸻"
      ].join("\n");

      message.reply(
        { body, attachment: imageStream },
        (err, info) => {
          if (err || !info) return;
          global.GoatBot.onReply.set(info.messageID, {
            commandName: "sing",
            author: event.senderID,
            songs,
            messageID: info.messageID
          });
        }
      );
    } catch (error) {
      console.error("Sing search error:", error.message);
      return message.reply("❌ Search failed. Please try again.");
    }
  },

  onReply: async function ({ message, event, Reply, api }) {
    if (event.senderID !== Reply.author) return;

    const number = parseInt(event.body.trim(), 10);
    if (isNaN(number) || number < 1 || number > Reply.songs.length)
      return message.reply("❌ Reply with a valid song number.");

    const song = Reply.songs[number - 1];
    if (!song?.url) return message.reply("❌ Invalid song URL.");

    api.unsendMessage(Reply.messageID);

    const processing = await message.reply(
      `⏳ Downloading: ${song.title}\nPlease wait...`
    );

    try {
      const audioUrl = await getAudioUrl(song.url);

      const audio = await axios.get(audioUrl, {
        responseType: "stream",
        timeout: 180000,
        maxRedirects: 5
      });

      message.reply({
        body: `🎵 ${song.title}\n🎤 ${song.channel}\n\n❄️ Toshiro Music`,
        attachment: audio.data
      }, err => {
        if (err) message.reply("❌ Failed to send MP3.");
      });

      if (processing?.messageID) api.unsendMessage(processing.messageID);
    } catch (error) {
      console.error("Sing download error:", error.message);
      if (processing?.messageID) api.unsendMessage(processing.messageID);
      message.reply(`❌ Download failed.\n${song.title}\nPlease try again later.`);
    }
  }
};

async function getAudioUrl(url) {
  try {
    const res = await axios.get(YTDL_API, { params: { url }, timeout: 180000 });
    const audios = res.data?.audios;
    if (res.data?.success && Array.isArray(audios)) {
      const a = audios.find(i => i.format === "mp3" && i.url);
      if (a?.url) return a.url;
    }
  } catch (e) { console.log("YTDL failed:", e.message); }

  try {
    const res = await axios.get(YT_AUDIO_API, { params: { url, quality: 192 }, timeout: 120000 });
    const dl = res.data?.result?.download_url;
    if (res.data?.success && dl) return dl;
  } catch (e) { console.log("YT-AUDIO 1 failed:", e.message); }

  try {
    const res = await axios.get(YT_AUDIO_API, { params: { url, quality: 192 }, timeout: 60000 });
    const dl = res.data?.result?.download_url;
    if (res.data?.success && dl) return dl;
  } catch (e) { console.log("YT-AUDIO 2 failed:", e.message); }

  throw new Error("All audio APIs failed");
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function truncate(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + "…").width > maxWidth) {
    t = t.slice(0, -1);
  }
  return t + "…";
}

async function buildPremiumCanvas(songs) {
  const W = 1080, H = 1350;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#0f1020");
  bg.addColorStop(0.5, "#1a1b2e");
  bg.addColorStop(1, "#0b0c16");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow1 = ctx.createRadialGradient(150, 150, 0, 150, 150, 600);
  glow1.addColorStop(0, "rgba(255,183,77,0.18)");
  glow1.addColorStop(1, "rgba(255,183,77,0)");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, W, H);

  const glow2 = ctx.createRadialGradient(W - 150, H - 150, 0, W - 150, H - 150, 700);
  glow2.addColorStop(0, "rgba(120,170,255,0.15)");
  glow2.addColorStop(1, "rgba(120,170,255,0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 56px Sans";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("YouTube Music", 70, 120);

  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.font = "30px Sans";
  ctx.fillText("Search Results", 72, 165);

  const div = ctx.createLinearGradient(70, 0, W - 70, 0);
  div.addColorStop(0, "rgba(255,255,255,0)");
  div.addColorStop(0.5, "rgba(255,255,255,0.3)");
  div.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = div;
  ctx.fillRect(70, 195, W - 140, 2);

  const cardX = 60, cardW = W - 120;
  const cardH = 190, gap = 26;
  let y = 235;

  for (let i = 0; i < songs.length; i++) {
    const s = songs[i];

    ctx.save();
    roundRect(ctx, cardX, y, cardW, cardH, 28);
    const cardBg = ctx.createLinearGradient(cardX, y, cardX + cardW, y + cardH);
    cardBg.addColorStop(0, "rgba(255,255,255,0.08)");
    cardBg.addColorStop(1, "rgba(255,255,255,0.03)");
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    const thumbSize = 140;
    const thumbX = cardX + 24;
    const thumbY = y + (cardH - thumbSize) / 2;

    ctx.save();
    roundRect(ctx, thumbX, thumbY, thumbSize, thumbSize, 20);
    ctx.clip();
    try {
      const img = await loadImage(s.thumbnail);
      ctx.drawImage(img, thumbX, thumbY, thumbSize, thumbSize);
    } catch {
      ctx.fillStyle = "#2a2b3d";
      ctx.fillRect(thumbX, thumbY, thumbSize, thumbSize);
    }
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(thumbX + thumbSize - 8, thumbY + 8, 26, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,190,90,0.95)";
    ctx.fill();
    ctx.fillStyle = "#1a1b2e";
    ctx.font = "bold 28px Sans";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), thumbX + thumbSize - 8, thumbY + 9);
    ctx.restore();

    const textX = thumbX + thumbSize + 28;
    const maxTextW = cardX + cardW - textX - 30;

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px Sans";
    ctx.fillText(truncate(ctx, s.title, maxTextW), textX, y + 85);

    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "26px Sans";
    ctx.fillText(truncate(ctx, s.channel || "Unknown", maxTextW), textX, y + 130);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(textX, y + 150);
    ctx.lineTo(textX + 16, y + 158);
    ctx.lineTo(textX, y + 166);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,190,90,0.9)";
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "22px Sans";
    ctx.fillText("Reply to download", textX + 26, y + 166);

    y += cardH + gap;
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.font = "24px Sans";
  ctx.fillText("TOSHIRO EDITZ  •  PREMIUM MUSIC", W / 2, H - 60);

  return canvas.toBuffer("image/png");
}
