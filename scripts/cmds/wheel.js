const casino = require("../../func/casino.js");

const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const GIF_URLS = {
  loss: "https://i.imgur.com/1jkKESg.gif",
  "2x": "https://i.imgur.com/wGVdDKi.gif",
  "3x": "https://i.imgur.com/1EWNoe9.gif",
  "5x": "https://i.imgur.com/8thK7IV.gif",
  "7x": "https://i.imgur.com/bI428mz.gif"
};

module.exports = {
  config: {
    name: "wheel",
    version: "5.6.0",
    author: "Inno Alt",
    role: 0,
    countDown: 5,
    category: "GAMES",
    guide: {
      en: "{pn} <amount>"
    }
  },

  onStart: async ({ message, event, args, usersData, api }) => {
    const { senderID, threadID } = event;
    const cacheDir = path.join(__dirname, "cache");
    if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

    const betAmount = casino.parseAmount(args[0]);
    const result = await casino.play(usersData, senderID, "wheel", betAmount, () => {
      const roll = Math.random() * 100;
      return roll < 50 ? 2 : roll < 80 ? 3 : roll < 95 ? 5 : 7;
    });
    if (result.error) return message.reply(result.error);

    const { win, multiplier } = result;
    const winType = win ? `${multiplier}x` : "loss";

    const statusText = win ? `WIN (${multiplier}X) ✨` : "NO MATCH FOUND 💔";
    const msgBody = `🎡 𝗪𝗛𝗘𝗘𝗟 𝗦𝗣𝗜𝗡\n\n${win ? "🎉" : "💀"} Result: ${statusText}\n${casino.panel(result)}`;

    const filePath = path.join(cacheDir, `wheel_${Date.now()}.gif`);
    api.setMessageReaction("🌀", event.messageID, () => {}, true);

    try {
      const imageResponse = await axios({
        url: GIF_URLS[winType],
        method: "GET",
        responseType: "stream",
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
      });

      const writer = fs.createWriteStream(filePath);
      imageResponse.data.pipe(writer);

      await new Promise((resolve, reject) => {
        writer.on("finish", resolve);
        writer.on("error", reject);
      });

      return api.sendMessage(
        {
          body: msgBody,
          attachment: fs.createReadStream(filePath)
        },
        threadID,
        () => {
          api.setMessageReaction("✅", event.messageID, () => {}, true);
          if (fs.existsSync(filePath)) {
            try { fs.unlinkSync(filePath); } catch {}
          }
        },
        event.messageID
      );
    } catch (e) {
      console.error(e);
      api.setMessageReaction("❌", event.messageID, () => {}, true);
      return message.reply("⚠️ Network error, please try again.");
    }
  }
};


