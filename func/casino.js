const MIN_BET = 100;
const MAX_BET = 500e9;
const WIN_RATE = 0.62;
const LIMIT = 15;
const WINDOW = 12 * 60 * 60 * 1000;
const busy = new Set();

function parseAmount(input) {
  const m = String(input || "").trim().toLowerCase().match(/^(\d+(?:\.\d+)?)([kmbt])?$/);
  if (!m) return NaN;
  return Math.floor(Number(m[1]) * ({ k: 1e3, m: 1e6, b: 1e9, t: 1e12 }[m[2]] || 1));
}

function format(num) {
  const n = Number(num);
  if (!Number.isFinite(n)) return "∞";
  for (const [v, s] of [[1e12, "T"], [1e9, "B"], [1e6, "M"], [1e3, "K"]])
    if (Math.abs(n) >= v) return (n / v).toFixed(2).replace(/\.00$/, "") + s;
  return n.toFixed(0);
}

function getState(user, game) {
  const s = user?.data?.casino?.[game] || {};
  const expired = !s.since || Date.now() - s.since >= WINDOW;
  return { wins: s.wins || 0, losses: s.losses || 0, count: expired ? 0 : s.count || 0, since: expired ? Date.now() : s.since };
}

function timeLeft(since) {
  const mins = Math.ceil((since + WINDOW - Date.now()) / 60000);
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

function check(user, game, bet) {
  if (!Number.isFinite(bet) || bet < MIN_BET) return `🎰 Minimum bet: $${format(MIN_BET)}`;
  if (bet > MAX_BET) return `🚫 Maximum bet: $${format(MAX_BET)}`;
  if (bet > Number(user?.money || 0)) return `💸 Not enough balance!\n💳 Balance: $${format(user?.money || 0)}`;
  const s = getState(user, game);
  if (s.count >= LIMIT) return `⏳ Limit reached (${LIMIT}/${LIMIT})\nReset in ${timeLeft(s.since)}`;
  return null;
}

// pickMultiplier(win) returns the profit multiplier used when win is true
async function play(usersData, userID, game, bet, pickMultiplier) {
  if (busy.has(userID)) return { error: "⏳ Ager game ta sesh hok..." };
  busy.add(userID);
  try {
    const user = await usersData.get(userID);
    const error = check(user, game, bet);
    if (error) return { error };

    const win = Math.random() < WIN_RATE;
    const multiplier = win ? pickMultiplier() : 0;
    const profit = win ? Math.floor(bet * multiplier) : -bet;
    const state = getState(user, game);
    state.count++;
    win ? state.wins++ : state.losses++;

    user.money = Number(user.money || 0) + profit;
    user.data = user.data || {};
    user.data.casino = { ...user.data.casino, [game]: state };
    await usersData.set(userID, user);
    return { win, multiplier, profit, state, balance: user.money };
  } finally {
    busy.delete(userID);
  }
}

function panel({ state, balance, profit }) {
  const total = state.wins + state.losses;
  const rate = total ? (state.wins / total) * 100 : 0;
  const bar = "▰".repeat(Math.round(rate / 10)) + "▱".repeat(10 - Math.round(rate / 10));
  return [
    "━━━━━━━━━━━━━━━━━━",
    `💰 ${profit >= 0 ? "Won: +" : "Lost: -"}$${format(Math.abs(profit))}`,
    `💳 Balance: $${format(balance)}`,
    "━━━━━━━━━━━━━━━━━━",
    `📊 Your Win Rate: ${rate.toFixed(1)}%`,
    bar,
    `🏆 Win ${state.wins}  •  💔 Loss ${state.losses}`,
    `🎟️ Limit: ${state.count}/${LIMIT}  •  ⏳ ${timeLeft(state.since)}`,
    "👑 SAAN EXHAUSTED"
  ].join("\n");
}

module.exports = { MIN_BET, MAX_BET, LIMIT, WIN_RATE, parseAmount, format, check, play, panel };
