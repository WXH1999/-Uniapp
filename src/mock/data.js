import { reactive } from "vue";
import { api } from "@/utils/request";
import { AUTO_END_MS } from "@/mock/demo";

export const matchStore = reactive({
  rev: 0,
  loading: false,
  matches: []
});

/**
 * 从后端或演示引擎拉取我的对局列表并标准化为统一前端结构
 *
 * @returns {Promise<Array>}
 */
export async function refreshMatches() {
  matchStore.loading = true;
  try {
    const list = (await api({ url: "/matches" })) || [];
    matchStore.matches = list.map(normalizeMatch);
    matchStore.rev += 1;
    return matchStore.matches;
  } catch (e) {
    return matchStore.matches;
  } finally {
    matchStore.loading = false;
  }
}

/**
 * 标准化接口返回的对局数据（兼容后端接口与本地演示引擎）
 *
 * @param {object} server 接口返回对局
 * @returns {object}
 */
/**
 * 房间展示名：昵称的房间 + 创建时间。
 *
 * @param {Date} date 创建时间
 * @param {string} nickname 创建者昵称
 * @returns {string}
 */
export function roomTitle(date, nickname) {
  const d = date instanceof Date ? date : new Date(date);
  const name = String(nickname || "牌友").trim() || "牌友";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${name}的房间 ${d.getMonth() + 1}月${d.getDate()}日 ${hh}:${mm}`;
}

export function normalizeMatch(server) {
  const created = server.createdAt ? new Date(server.createdAt) : new Date();
  const lastActive = server.lastActiveAt ? new Date(server.lastActiveAt) : created;
  const ended =
    server.ended !== undefined
      ? Boolean(server.ended)
      : Date.now() - lastActive.getTime() >= AUTO_END_MS;
  const endedAtDate = ended
    ? server.endedAt
      ? new Date(server.endedAt)
      : lastActive
    : null;

  const seats = (server.seats || []).map((seat) => ({
    userId: seat.userId,
    nickname: seat.empty ? "空位" : seat.nickname || "玩家",
    avatarText: seat.empty ? "+" : (seat.nickname || "玩").slice(0, 1),
    marked: Boolean(seat.marked),
    empty: Boolean(seat.empty),
    score: Number(seat.score || 0)
  }));

  const players = seats
    .filter((s) => !s.empty && s.userId !== null && s.userId !== undefined)
    .map((s) => ({
      userId: s.userId,
      nickname: s.nickname,
      text: s.avatarText,
      marked: s.marked,
      score: s.score
    }));

  const transfers = (server.transfers || []).map((t) => ({
    ...t,
    timeText: formatShortClock(new Date(t.createdAt))
  }));

  const activeTransferCount =
    server.activeTransferCount !== undefined
      ? Number(server.activeTransferCount)
      : transfers.filter((t) => !t.revoked).length;

  const myRecord = server.myRecord || { valid: false, score: null, source: null };
  const valid = Boolean(myRecord.valid);
  const score = valid ? Number(myRecord.score || 0) : null;
  const result = !valid ? null : score > 0 ? "赢" : score < 0 ? "输" : "和";
  const myTableScore = Number(server.myTableScore || 0);
  const hasUnsyncedDiff =
    server.hasUnsyncedDiff !== undefined
      ? Boolean(server.hasUnsyncedDiff)
      : Boolean(server.seated) && activeTransferCount > 0 && valid && score !== myTableScore;

  return {
    id: server.shareId,
    shareId: server.shareId,
    title: server.title || roomTitle(created, "牌友"),
    playedAt: created.toISOString(),
    createdAt: created.toISOString(),
    lastActiveAt: lastActive.toISOString(),
    time: formatMatchTime(created),
    ended,
    endedAt: endedAtDate ? endedAtDate.toISOString() : null,
    endedTimeText: endedAtDate ? formatMatchTime(endedAtDate) : "",
    remainMinutes: ended
      ? 0
      : Math.max(1, Math.ceil((lastActive.getTime() + AUTO_END_MS - Date.now()) / 60000)),
    full: Boolean(server.full),
    seated: server.seated !== undefined ? Boolean(server.seated) : true,
    seatedCount: players.length,
    seats,
    players,
    transfers,
    activeTransferCount,
    myTableScore,
    valid,
    score,
    result,
    recordSource: myRecord.source || null,
    hasUnsyncedDiff
  };
}

/**
 * 保存个人战绩（双轨：SYNC 一键同步计分 / MANUAL 手填）
 *
 * @param {string} shareId 对局分享码
 * @param {number} score 分数（整数，单位：分）
 * @param {"SYNC"|"MANUAL"} [source] 来源
 * @returns {Promise<object>} 更新后的标准化对局
 */
export async function saveMatchRecord(shareId, score, source = "MANUAL") {
  const updated = await api({
    url: `/matches/${shareId}/record`,
    method: "PUT",
    data: { score, source }
  });
  const norm = normalizeMatch(updated);
  const idx = matchStore.matches.findIndex((m) => m.shareId === shareId);
  if (idx >= 0) {
    matchStore.matches.splice(idx, 1, norm);
  } else {
    matchStore.matches.unshift(norm);
  }
  matchStore.rev += 1;
  return norm;
}

/**
 * 格式化分数，强制带单位「分」
 *
 * @param {number|null|undefined} score 分数
 * @returns {string} 如 +90分、-50分、+0分
 */
export function formatScore(score) {
  if (score === null || score === undefined || Number.isNaN(Number(score))) {
    return "";
  }
  const n = Number(score);
  if (n > 0) {
    return `+${n}分`;
  }
  if (n < 0) {
    return `${n}分`;
  }
  return "+0分";
}

/**
 * 对局行战绩状态展示
 *
 * @param {object} item 标准化对局
 * @returns {{ text: string, subText: string, tone: string }}
 */
export function matchScoreView(item) {
  if (!item) {
    return { text: "待记战绩", subText: "", tone: "muted" };
  }
  if (!item.valid) {
    if (item.activeTransferCount > 0) {
      return {
        text: `待同步 ${formatScore(item.myTableScore)}`,
        subText: "本局已计分",
        tone: "amber"
      };
    }
    return { text: "记本局战绩", subText: "", tone: "muted" };
  }
  const text = formatScore(item.score);
  if (item.hasUnsyncedDiff) {
    return {
      text,
      subText: `桌面 ${formatScore(item.myTableScore)} · 待更新`,
      tone: "amber"
    };
  }
  if (item.score > 0) {
    return { text, subText: item.recordSource === "SYNC" ? "计分同步" : "手填战绩", tone: "win" };
  }
  if (item.score < 0) {
    return { text, subText: item.recordSource === "SYNC" ? "计分同步" : "手填战绩", tone: "lose" };
  }
  return { text: "+0分", subText: "平局和牌", tone: "draw" };
}

/**
 * 格式化时间
 *
 * @param {Date} date 时间
 * @returns {string}
 */
export function formatMatchTime(date) {
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  if (sameDay) {
    return `今天 ${hh}:${mm}`;
  }
  return `${date.getMonth() + 1}月${date.getDate()}日 ${hh}:${mm}`;
}

export function formatShortClock(date) {
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function startOfWeek(date) {
  const d = startOfDay(date);
  const day = d.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + offset);
  return d;
}

export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function addMonths(date, months) {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

export function periodRange(mode, cursor) {
  if (mode === "month") {
    const start = startOfMonth(cursor);
    return { start, end: addMonths(start, 1) };
  }
  const start = startOfWeek(cursor);
  return { start, end: addDays(start, 7) };
}

export function periodLabel(mode, cursor) {
  if (mode === "all") {
    return "全部有效对局";
  }
  const { start, end } = periodRange(mode, cursor);
  if (mode === "month") {
    return `${start.getFullYear()}年${start.getMonth() + 1}月`;
  }
  const last = addDays(end, -1);
  return `${start.getMonth() + 1}月${start.getDate()}日 – ${last.getMonth() + 1}月${last.getDate()}日`;
}

export function isCurrentPeriod(mode, cursor) {
  if (mode === "all") {
    return true;
  }
  const now = new Date();
  const current = mode === "month" ? startOfMonth(now) : startOfWeek(now);
  const { start } = periodRange(mode, cursor);
  return start.getTime() === current.getTime();
}

export function listValidMatches() {
  matchStore.rev;
  return matchStore.matches
    .filter((item) => item.valid)
    .slice()
    .sort((a, b) => new Date(b.playedAt) - new Date(a.playedAt));
}

export function matchesInPeriod(mode, cursor) {
  const validList = listValidMatches();
  if (mode === "all") {
    return validList;
  }
  const { start, end } = periodRange(mode, cursor);
  const from = start.getTime();
  const to = end.getTime();
  return validList.filter((item) => {
    const t = new Date(item.playedAt).getTime();
    return t >= from && t < to;
  });
}

export function summarizeScores(list) {
  let net = 0;
  let win = 0;
  let lose = 0;
  let draw = 0;
  list.forEach((item) => {
    const score = Number(item.score || 0);
    net += score;
    if (score > 0) {
      win += 1;
    } else if (score < 0) {
      lose += 1;
    } else {
      draw += 1;
    }
  });
  return {
    count: list.length,
    net,
    win,
    lose,
    draw
  };
}

export function overviewStats() {
  matchStore.rev;
  const list = listValidMatches();
  const summary = summarizeScores(list);
  return {
    ...summary,
    validCount: summary.count,
    allCount: matchStore.matches.length,
    invalidCount: Math.max(0, matchStore.matches.length - summary.count),
    recent: list.slice(0, 5)
  };
}
