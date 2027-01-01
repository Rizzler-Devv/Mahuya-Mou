const casino = require("../../func/casino.js");

module.exports = {
  config: {
    name: "hunt",
    aliases: ["treasure"],
    version: "3.6.0",
    author: "Inno Alt",
    role: 0,
    countDown: 5,
    shortDescription: "Treasure Chest Hunting Game",
    longDescription: "Bet money, pick 1 of 5 mystery chests, and win up to 5x multipliers or risk hitting traps.",
    category: "GAMES",
    guide: {
      en: "{pn} <amount>"
    }
  },

  formatMoney: function (num) {
    const n = Number(num);
    if (n === Infinity || isNaN(n)) return "∞";
    if (n < 1000) return n.toFixed(0);
    const units = [
      { v: 1e12, s: "T" },
      { v: 1e9, s: "B" },
      { v: 1e6, s: "M" },
      { v: 1e3, s: "K" }
    ];
    for (let u of units) {
      if (n >= u.v)
        return (n / u.v).toFixed(2).replace(/\.00$/, "") + u.s;
    }
    return n.toLocaleString();
  },

  parseAmount: function (input) {
    if (!input) return NaN;
    let a = input.toLowerCase();
    if (a.endsWith("k")) return parseFloat(a) * 1e3;
    if (a.endsWith("m")) return parseFloat(a) * 1e6;
    if (a.endsWith("b")) return parseFloat(a) * 1e9;
    if (a.endsWith("t")) return parseFloat(a) * 1e12;
    return parseInt(a);
  },

  onStart: async function ({ api, event, args, usersData, message }) {
    const { senderID } = event;

    if (!args[0]) {
      return message.reply("⚠️ Usage: /hunt <bet_amount>\nExample: /hunt 1k or /hunt 10b");
    }

    const betAmount = casino.parseAmount(args[0]);
    const error = casino.check(await usersData.get(senderID), "hunt", betAmount);
    if (error) return message.reply(error);

    const promptMsg = await message.reply(
      `🏴‍☠️ 𝗧𝗥𝗘𝗔𝗦𝗨𝗥𝗘 𝗛𝗨𝗡𝗧\n━━━━━━━━━━━━━━━━━━━━━━\n💰 Bet Amount: $${this.formatMoney(betAmount)}\n\nSelect a chest to open:\n📦 Chest 1\n📦 Chest 2\n📦 Chest 3\n📦 Chest 4\n📦 Chest 5\n\n👉 Reply with 1, 2, 3, 4, or 5 to choose!`
    );

    global.GoatBot.onReply.set(promptMsg.messageID, {
      commandName: this.config.name,
      messageID: promptMsg.messageID,
      author: senderID,
      betAmount: betAmount
    });
  },

  onReply: async function ({ api, event, Reply, usersData, message }) {
    const { author, betAmount, messageID } = Reply;
    if (event.senderID !== author) return;

    const choice = parseInt(event.body.trim());
    if (isNaN(choice) || choice < 1 || choice > 5) {
      return message.reply("⚠️ Invalid choice! Please reply with 1, 2, 3, 4, or 5.");
    }

    global.GoatBot.onReply.delete(messageID);
    try { await api.unsendMessage(messageID); } catch (e) {}

    const prizes = { jackpot: 5, gold: 2.5, coins: 1.5 };
    const names = Object.keys(prizes);
    const result = await casino.play(usersData, author, "hunt", betAmount,
      () => prizes[names[Math.floor(Math.random() * names.length)]]);
    if (result.error) return message.reply(result.error);

    const chosenResult = result.win ? names.find(n => prizes[n] === result.multiplier) : "bomb";
    const rest = ["jackpot", "gold", "coins", "bomb", "bomb"];
    rest.splice(rest.indexOf(chosenResult), 1);
    rest.sort(() => Math.random() - 0.5);
    const resultMapping = {};
    for (let id = 1; id <= 5; id++) resultMapping[id] = id === choice ? chosenResult : rest.pop();

    const chestDisplay = [1, 2, 3, 4, 5].map(id => {
      const res = resultMapping[id];
      let icon = "📦";
      if (res === "jackpot") icon = "💎";
      if (res === "gold") icon = "🥇";
      if (res === "coins") icon = "🪙";
      if (res === "bomb") icon = "💣";
      return id === choice ? `👉 ${icon}` : `${icon}`;
    }).join("  |  ");

    const titles = {
      jackpot: "🎉 𝗥𝗢𝗬𝗔𝗟 𝗝𝗔𝗖𝗞𝗣𝗢𝗧! 💎",
      gold: "🥇 𝗚𝗢𝗟𝗗 𝗧𝗥𝗘𝗔𝗦𝗨𝗥𝗘!",
      coins: "🪙 𝗦𝗜𝗟𝗩𝗘𝗥 𝗖𝗢𝗜𝗡𝗦!",
      bomb: "💥 𝗕𝗢𝗢𝗠! 💣"
    };

    return message.reply(`${titles[chosenResult]}\n━━━━━━━━━━━━━━━━━━\n${chestDisplay}\n${casino.panel(result)}`);
  }
};
