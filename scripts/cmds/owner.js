const axios = require("axios");
const moment = require("moment-timezone");


module.exports = {
  config: {
    name: "owner",
    aliases: ["admininfo", "info", "ownerinfo"],
    version: "6.0.0",
    author: "Inno Alt",
    countDown: 5,
    role: 0,
    shortDescription: { en: "Show owner information" },
    category: "owner",
    guide: { en: "{pn}" }
  },

  onStart: async function ({ event, message }) {
    const ownerName = "Siam Ahmed Saan";
    const address = "Gulshan Rd 133, Dhaka";

    const videoLinks = [
      "https://files.catbox.moe/2spj4f.mp4",
      "https://files.catbox.moe/8mj9n3.mp4"
    ];

    const videoLink = videoLinks[Math.floor(Math.random() * videoLinks.length)];
    const timeBD = moment().tz("Asia/Dhaka");

    const infoMsg = `╭────────────────────╮
   👑 𝗢𝗪𝗡𝗘𝗥 𝗣𝗥𝗢𝗙𝗜𝗟𝗘 👑
╰────────────────────╯

🪪 𝗜𝗗𝗘𝗡𝗧𝗜𝗧𝗬
   👤 Name       : ${ownerName}
   📍 Address    : ${address}

💻 𝗦𝗬𝗦𝗧𝗘𝗠
   📅 Date (BD)  : ${timeBD.format("DD MMMM, YYYY")}
   🕒 Time (BD)  : ${timeBD.format("hh:mm:ss A")}

💎 Thanks for using my bot!
⚡ Powered by SAAN`;

    try {
      const video = await axios.get(videoLink, {
        responseType: "stream",
        timeout: 30000,
        maxRedirects: 5,
        headers: {
          "User-Agent": "Mozilla/5.0",
          "Referer": "https://imgur.com/"
        }
      });

      video.data.path = "owner.mp4";

      return message.reply({
        body: infoMsg,
        attachment: video.data
      });
    } catch (error) {
      return message.reply(infoMsg);
    }
  },

  onChat: async function ({ event, message }) {
    const body = event.body?.trim().toLowerCase();

    if (["owner", "info", "admininfo", "ownerinfo"].includes(body)) {
      return module.exports.onStart({ event, message });
    }
  }
};

