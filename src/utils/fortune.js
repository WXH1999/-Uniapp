const BIRTH_KEY = "mj_birthDate";
const VIEWED_DAY_KEY = "mj_fortune_viewed_day";

const DISCLAIMER =
  "仅供娱乐，请勿迷信，不构成打牌或下注建议。根据出生年月日生成，同一自然日结果固定。每人每日仅可查看一次。";

const POOL = [
  {
    seal: "稳",
    title: "牌风沉稳 · 守正待时",
    summary: "今日气场平和，入座先看清规矩再起手，顺势做牌比强追大牌更顺心。",
    suit: "熟桌慢打 · 早定缺门",
    avoid: "临时改规 · 恋牌贪大"
  },
  {
    seal: "顺",
    title: "进张顺畅 · 宜快不宜拖",
    summary: "手牌搭子易成，早听早走最合今日节奏，见好就收反而步步从容。",
    suit: "干脆求听 · 留熟避生",
    avoid: "犹豫拆搭 · 久坐熬夜"
  },
  {
    seal: "明",
    title: "眼明心定 · 察言观桌",
    summary: "今日重在看清牌河与同桌路数，防住关键生张，守得住便是赢面。",
    suit: "多看牌河 · 谨慎出生张",
    avoid: "盲目硬冲 · 情绪上头"
  },
  {
    seal: "和",
    title: "茶暖人和 · 气顺牌顺",
    summary: "牌桌讲究心平气和，同桌谈笑间手气自然舒展，宜约知根知底的牌搭子。",
    suit: "清茶慢叙 · 先讲好章程",
    avoid: "计较口舌 · 仓促拼桌"
  },
  {
    seal: "清",
    title: "思路清朗 · 舍得果断",
    summary: "前三巡理清牌路，该舍的孤张尽早走净，中盘自有好牌落怀。",
    suit: "果断舍孤 · 稳守中盘",
    avoid: "三心二意 · 频换打法"
  },
  {
    seal: "吉",
    title: "吉星轻照 · 从容落子",
    summary: "今日牌运清朗温和，不急不躁按本手节奏行牌，散场自得尽兴。",
    suit: "见听即报 · 适时收场",
    avoid: "连场赶局 · 勉强凑桌"
  }
];

/**
 * 读取已保存的出生年月日。
 *
 * @returns {string} YYYY-MM-DD，未填为空
 */
export function getBirthDate() {
  const raw = uni.getStorageSync(BIRTH_KEY);
  return typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : "";
}

/**
 * 保存出生年月日。
 *
 * @param {string} value YYYY-MM-DD
 */
export function saveBirthDate(value) {
  uni.setStorageSync(BIRTH_KEY, value);
}

/**
 * 今日是否已解锁查看过运势（每人每天仅一次）。
 *
 * @param {Date} [now] 当前时间
 * @returns {boolean}
 */
export function hasViewedFortuneToday(now = new Date()) {
  return uni.getStorageSync(VIEWED_DAY_KEY) === formatYmd(now);
}

/**
 * 标记今日已查看运势。
 *
 * @param {Date} [now] 当前时间
 */
export function markFortuneViewedToday(now = new Date()) {
  uni.setStorageSync(VIEWED_DAY_KEY, formatYmd(now));
}

/**
 * 满 18 岁的最晚出生日期。
 *
 * @param {Date} [now] 当前时间
 * @returns {string} YYYY-MM-DD
 */
export function adultBirthEnd(now = new Date()) {
  return formatYmd(new Date(now.getFullYear() - 18, now.getMonth(), now.getDate()));
}

/**
 * 是否已满 18 周岁。
 *
 * @param {string} ymd 出生日期
 * @param {Date} [now] 当前时间
 * @returns {boolean} 是否成年
 */
export function isAdultBirth(ymd, now = new Date()) {
  return Boolean(ymd) && ymd <= adultBirthEnd(now);
}

/**
 * 展示用生日。
 *
 * @param {string} ymd YYYY-MM-DD
 * @returns {string} 如 1998年3月12日
 */
export function formatBirthLabel(ymd) {
  if (typeof ymd !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) {
    return "";
  }
  const [y, m, d] = ymd.split("-");
  return `${Number(y)}年${Number(m)}月${Number(d)}日`;
}

/**
 * 首页日期行。
 *
 * @param {Date} [now] 当前时间
 * @returns {string} 如 11月21日 星期六
 */
export function formatFortuneDateLabel(now = new Date()) {
  const weeks = "日一二三四五六";
  return `${now.getMonth() + 1}月${now.getDate()}日 · 星期${weeks[now.getDay()]}`;
}

/**
 * 按生日 + 自然日固定一条运势，刷新不变。
 *
 * @param {string} birthDate 出生日期
 * @param {Date} [now] 当前时间
 * @returns {object} 运势文案
 */
export function fortuneFor(birthDate, now = new Date()) {
  const safeBirth = birthDate || "1995-06-15";
  const dayKey = formatYmd(now);
  const seed = hashCode(`${safeBirth}|${dayKey}`);
  const item = POOL[Math.abs(seed) % POOL.length];
  return {
    dateLabel: formatFortuneDateLabel(now),
    seal: item.seal,
    title: item.title,
    summary: item.summary,
    suit: item.suit,
    avoid: item.avoid,
    disclaimer: DISCLAIMER
  };
}

/**
 * 将后端返回的运势与本地宜忌视觉结构融合（彻底剔除旧版练习提示）
 *
 * @param {object} remote 后端返回数据
 * @param {string} birthDate 生日
 * @returns {object}
 */
export function normalizeFortune(remote, birthDate) {
  const fallback = fortuneFor(birthDate);
  if (!remote || !remote.title) {
    return fallback;
  }
  return {
    dateLabel: fallback.dateLabel,
    seal: remote.seal || fallback.seal,
    title: remote.title,
    summary: remote.summary || fallback.summary,
    suit: remote.suit || fallback.suit,
    avoid: remote.avoid || fallback.avoid,
    disclaimer: remote.disclaimer || DISCLAIMER
  };
}

function formatYmd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function hashCode(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash << 5) - hash + text.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}
