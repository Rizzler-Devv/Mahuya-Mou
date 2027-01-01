const casino = require("../../func/casino.js");

const SYMBOLS = ["🍒", "🍋", "🍇", "🔔", "⭐", "💎"];
const random = () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];

function buildLine(multiplier) {
  const [a, b, c] = [...SYMBOLS].sort(() => Math.random() - 0.5);
  if (multiplier >= 5) return ["💎", "💎", "💎"];
  if (multiplier >= 2) return [a === "💎" ? b : a, a === "💎" ? b : a, a === "💎" ? b : a];
  if (multiplier === 1) return [a, a, b].sort(() => Math.random() - 0.5);
  return [a, b, c];
}

module.exports = {
  config: {
    name: "slot",
    aliases: ["slots"],
    version: "1.0.0",
    author: "Inno Alt",
    countDown: 5,
    role: 0,
    shortDescription: { en: "Premium slot machine" },
    longDescription: { en: "Bet money on the slot machine" },
    category: "GAMES",
    guide: { en: "{pn} <amount>  (example: {pn} 10k)" }
  },

  onStart: async function ({ message, event, args, usersData }) {
    const bet = casino.parseAmount(args[0]);
    const result = await casino.play(usersData, event.senderID, "slot", bet, () => {
      const roll = Math.random();
      return roll < 0.8 ? 1 : roll < 0.95 ? 2 : 5;
    });
    if (result.error) return message.reply(result.error);

    const line = buildLine(result.multiplier);
    const row = () => `┃  ${random()} ┃ ${random()} ┃ ${random()}  ┃`;
    const title = result.multiplier >= 5 ? "💎 𝗠𝗘𝗚𝗔 𝗝𝗔𝗖𝗞𝗣𝗢𝗧 💎" : result.win ? "🎉 𝗬𝗢𝗨 𝗪𝗜𝗡 🎉" : "💔 𝗡𝗢 𝗟𝗨𝗖𝗞";

    return message.reply([
      "╔══ 🎰 𝗦𝗔𝗔𝗡 𝗦𝗟𝗢𝗧𝗦 🎰 ══╗",
      row(),
      `▶  ${line.join(" ┃ ")}  ◀`,
      row(),
      "╚════════════════╝",
      result.win ? `${title}  (${result.multiplier}x)` : title,
      casino.panel(result)
    ].join("\n"));
  }
};
