/**
 * 演示与离线持久化引擎：后端未启动时自动回落，完整支持：
 * 1) 4 小时静默自动结束对局（展示最后一次动作时间）
 * 2) 对局内一对一「谁给谁多少分」+ 10 分钟内误填撤回 + 全桌零和守恒
 * 3) 双轨个人战绩（一键同步本局计分 / 手填赢输和）+ 漂移检测
 * 4) 跑路（未履约）与 盒子牌（有合作嫌疑）两类举报详情
 */
import { fortuneFor } from "@/utils/fortune";

export const AUTO_END_MS = 4 * 60 * 60 * 1000;
export const REVOKE_LIMIT_MS = 10 * 60 * 1000;
const DEMO_STORAGE_KEY = "mj_demo_state_v4";

function isoAgo(minutesAgo) {
  return new Date(Date.now() - minutesAgo * 60 * 1000).toISOString();
}

function roomTitle(iso, nickname) {
  const d = iso ? new Date(iso) : new Date();
  const name = String(nickname || "牌友").trim() || "牌友";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${name}的房间 ${d.getMonth() + 1}月${d.getDate()}日 ${hh}:${mm}`;
}

function buildInitialState() {
  const nowMin = (h, m = 0) => isoAgo(h * 60 + m);
  return {
    me: {
      userId: 1,
      nickname: "川麻老友",
      maskedPhone: "138****8000",
      marked: false,
      appealRemain: 2,
      appealLimit: 2
    },
    quota: {
      marked: false,
      remain: 2,
      limit: 2,
      pending: false,
      canAppeal: false
    },
    matches: [
      {
        shareId: "882910",
        title: roomTitle(nowMin(1, 10), "川麻老友"),
        createdAt: nowMin(1, 10),
        lastActiveAt: nowMin(0, 6),
        seats: [
          { userId: 1, nickname: "川麻老友", marked: false },
          { userId: 2, nickname: "阿凯", marked: true },
          { userId: 3, nickname: "小林", marked: false }
        ],
        transfers: [
          {
            id: 9001,
            fromUserId: 2,
            fromNickname: "阿凯",
            toUserId: 1,
            toNickname: "川麻老友",
            points: 40,
            revoked: false,
            createdAt: nowMin(0, 32)
          },
          {
            id: 9002,
            fromUserId: 2,
            fromNickname: "阿凯",
            toUserId: 3,
            toNickname: "小林",
            points: 20,
            revoked: false,
            createdAt: nowMin(0, 18)
          },
          {
            id: 9003,
            fromUserId: 1,
            fromNickname: "川麻老友",
            toUserId: 3,
            toNickname: "小林",
            points: 10,
            revoked: false,
            createdAt: nowMin(0, 6)
          }
        ],
        records: {}
      },
      {
        shareId: "761504",
        title: roomTitle(nowMin(26, 30), "川麻老友"),
        createdAt: nowMin(26, 30),
        lastActiveAt: nowMin(23, 15),
        seats: [
          { userId: 1, nickname: "川麻老友", marked: false },
          { userId: 5, nickname: "阿周", marked: false },
          { userId: 6, nickname: "小陈", marked: false },
          { userId: 7, nickname: "老吴", marked: false }
        ],
        transfers: [
          {
            id: 8901,
            fromUserId: 5,
            fromNickname: "阿周",
            toUserId: 1,
            toNickname: "川麻老友",
            points: 50,
            revoked: false,
            createdAt: nowMin(24, 40)
          },
          {
            id: 8902,
            fromUserId: 6,
            fromNickname: "小陈",
            toUserId: 1,
            toNickname: "川麻老友",
            points: 30,
            revoked: false,
            createdAt: nowMin(23, 15)
          }
        ],
        records: {
          1: { score: 80, source: "SYNC", updatedAt: nowMin(23, 10) }
        }
      },
      {
        shareId: "650318",
        title: roomTitle(nowMin(52, 0), "川麻老友"),
        createdAt: nowMin(52, 0),
        lastActiveAt: nowMin(49, 20),
        seats: [
          { userId: 1, nickname: "川麻老友", marked: false },
          { userId: 5, nickname: "阿周", marked: false },
          { userId: 2, nickname: "阿凯", marked: true },
          { userId: 8, nickname: "大刘", marked: false }
        ],
        transfers: [
          {
            id: 8801,
            fromUserId: 1,
            fromNickname: "川麻老友",
            toUserId: 8,
            toNickname: "大刘",
            points: 35,
            revoked: false,
            createdAt: nowMin(49, 20)
          }
        ],
        records: {}
      },
      {
        shareId: "539201",
        title: roomTitle(nowMin(78, 0), "川麻老友"),
        createdAt: nowMin(78, 0),
        lastActiveAt: nowMin(75, 10),
        seats: [
          { userId: 1, nickname: "川麻老友", marked: false },
          { userId: 3, nickname: "小林", marked: false },
          { userId: 6, nickname: "小陈", marked: false },
          { userId: 7, nickname: "老吴", marked: false }
        ],
        transfers: [],
        records: {
          1: { score: -50, source: "MANUAL", updatedAt: nowMin(74, 50) }
        }
      },
      {
        shareId: "418092",
        title: roomTitle(nowMin(122, 0), "川麻老友"),
        createdAt: nowMin(122, 0),
        lastActiveAt: nowMin(119, 0),
        seats: [
          { userId: 1, nickname: "川麻老友", marked: false },
          { userId: 5, nickname: "阿周", marked: false },
          { userId: 6, nickname: "小陈", marked: false },
          { userId: 8, nickname: "大刘", marked: false }
        ],
        transfers: [],
        records: {
          1: { score: 140, source: "MANUAL", updatedAt: nowMin(118, 30) }
        }
      },
      {
        shareId: "309411",
        title: roomTitle(nowMin(210, 0), "川麻老友"),
        createdAt: nowMin(210, 0),
        lastActiveAt: nowMin(207, 0),
        seats: [
          { userId: 1, nickname: "川麻老友", marked: false },
          { userId: 3, nickname: "小林", marked: false },
          { userId: 7, nickname: "老吴", marked: false },
          { userId: 8, nickname: "大刘", marked: false }
        ],
        transfers: [],
        records: {
          1: { score: 0, source: "MANUAL", updatedAt: nowMin(206, 40) }
        }
      }
    ],
    reports: [
      {
        id: 101,
        reportType: "RUNAWAY",
        teahouse: "顺和茶楼",
        roomNo: "A12",
        note: "约好八点开局，打了一圈无故离场失联。",
        status: "APPROVED",
        rejectReason: null,
        createdAt: nowMin(160, 0)
      },
      {
        id: 102,
        reportType: "BOX_TILE",
        teahouse: "老张茶楼",
        roomNo: "8号桌",
        note: "连续多把异常喂牌，疑似两人配合打盒子牌。",
        status: "PENDING",
        rejectReason: null,
        createdAt: nowMin(30, 0)
      }
    ],
    appeals: [],
    reportDetails: {
      2: {
        userId: 2,
        nickname: "阿凯",
        marked: true,
        types: [
          { key: "runaway", name: "跑路（未履约）", count: 1 },
          { key: "box_tile", name: "盒子牌（有合作嫌疑）", count: 1 }
        ]
      }
    }
  };
}

function loadPersistedState() {
  try {
    const saved = uni.getStorageSync(DEMO_STORAGE_KEY);
    if (saved && saved.matches && Array.isArray(saved.matches)) {
      return saved;
    }
  } catch (e) {
    // ignore storage read failure
  }
  return buildInitialState();
}

export const demoState = loadPersistedState();

function persistDemo() {
  try {
    uni.setStorageSync(DEMO_STORAGE_KEY, demoState);
  } catch (e) {
    // ignore storage write failure
  }
}

/**
 * 计算单场对局派生视图（实时座位分、4小时静默自动收局、个人战绩与同步漂移）
 *
 * @param {object} raw 原始对局
 * @returns {object}
 */
export function hydrateDemoMatch(raw) {
  const meId = Number(demoState.me.userId);
  const lastMs = new Date(raw.lastActiveAt || raw.createdAt).getTime();
  const ended = Date.now() - lastMs >= AUTO_END_MS;
  const endedAt = ended ? raw.lastActiveAt || raw.createdAt : null;

  const scoreMap = {};
  (raw.seats || []).forEach((s) => {
    scoreMap[Number(s.userId)] = 0;
  });
  const transfers = (raw.transfers || [])
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((t) => {
      if (!t.revoked) {
        scoreMap[Number(t.fromUserId)] = (scoreMap[Number(t.fromUserId)] || 0) - Number(t.points);
        scoreMap[Number(t.toUserId)] = (scoreMap[Number(t.toUserId)] || 0) + Number(t.points);
      }
      const ageMs = Date.now() - new Date(t.createdAt).getTime();
      const canRevoke =
        !ended &&
        !t.revoked &&
        Number(t.fromUserId) === meId &&
        ageMs <= REVOKE_LIMIT_MS;
      return {
        ...t,
        canRevoke
      };
    });

  const seatedRows = (raw.seats || []).map((s) => ({
    userId: Number(s.userId),
    nickname: s.nickname,
    marked: Boolean(s.marked),
    empty: false,
    score: scoreMap[Number(s.userId)] || 0
  }));
  const seats = [...seatedRows];
  while (seats.length < 4) {
    seats.push({
      userId: null,
      nickname: "空位",
      marked: false,
      empty: true,
      score: 0
    });
  }

  const seated = seatedRows.some((s) => s.userId === meId);
  const myTableScore = scoreMap[meId] || 0;
  const activeTransferCount = transfers.filter((t) => !t.revoked).length;
  const rec = (raw.records && raw.records[meId]) || null;
  const myRecord = rec
    ? {
        valid: true,
        score: Number(rec.score),
        source: rec.source || "MANUAL",
        updatedAt: rec.updatedAt
      }
    : {
        valid: false,
        score: null,
        source: null,
        updatedAt: null
      };

  const hasUnsyncedDiff =
    seated &&
    activeTransferCount > 0 &&
    myRecord.valid &&
    myRecord.score !== myTableScore;

  return {
    shareId: raw.shareId,
    title: raw.title || roomTitle(raw.createdAt, "牌友"),
    createdAt: raw.createdAt,
    lastActiveAt: raw.lastActiveAt || raw.createdAt,
    ended,
    endedAt,
    full: seatedRows.length >= 4,
    seated,
    seatedCount: seatedRows.length,
    seats,
    transfers,
    activeTransferCount,
    myTableScore,
    myRecord,
    hasUnsyncedDiff
  };
}

/**
 * 是否启用演示回落。默认开启，设 VITE_USE_DEMO=false 可关闭。
 *
 * @returns {boolean}
 */
export function isDemoEnabled() {
  return import.meta.env.VITE_USE_DEMO !== "false";
}

/**
 * 按请求路径返回演示数据。
 *
 * @param {{ url: string, method?: string, data?: object }} options 请求参数
 * @returns {any}
 */
export function resolveDemo(options) {
  const method = (options.method || "GET").toUpperCase();
  const path = String(options.url || "").split("?")[0];
  const body = options.data || {};
  const meId = Number(demoState.me.userId);

  if (method === "POST" && path === "/fortunes/today") {
    return fortuneFor(body.birthDate || "1995-06-15");
  }

  if (method === "POST" && path === "/auth/dev-preview") {
    const rawPhone = String(body.phone || "13800138000").trim();
    if (/^\d{11}$/.test(rawPhone)) {
      demoState.me.maskedPhone = `${rawPhone.slice(0, 3)}****${rawPhone.slice(7)}`;
    }
    if (body.nickname && String(body.nickname).trim()) {
      demoState.me.nickname = String(body.nickname).trim().slice(0, 12);
    }
    persistDemo();
    return { tokenName: "satoken", tokenValue: `demo-${Date.now()}` };
  }

  if (method === "GET" && path === "/users/me") {
    return { ...demoState.me };
  }

  if (method === "PUT" && path === "/users/me") {
    if (body.nickname && String(body.nickname).trim()) {
      const name = String(body.nickname).trim().slice(0, 12);
      demoState.me.nickname = name;
      demoState.matches.forEach((m) => {
        m.seats.forEach((s) => {
          if (Number(s.userId) === meId) {
            s.nickname = name;
          }
        });
      });
      persistDemo();
    }
    return { ...demoState.me };
  }

  if (method === "GET" && path === "/matches") {
    return demoState.matches
      .filter((m) => m.seats.some((s) => Number(s.userId) === meId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(hydrateDemoMatch);
  }

  if (method === "POST" && path === "/matches") {
    const nowIso = new Date().toISOString();
    const shareId = String(Math.floor(100000 + Math.random() * 900000));
    const raw = {
      shareId,
      title: roomTitle(nowIso, demoState.me.nickname),
      createdAt: nowIso,
      lastActiveAt: nowIso,
      seats: [
        {
          userId: meId,
          nickname: demoState.me.nickname,
          marked: Boolean(demoState.me.marked)
        }
      ],
      transfers: [],
      records: {}
    };
    demoState.matches.unshift(raw);
    persistDemo();
    return hydrateDemoMatch(raw);
  }

  const getMatch = path.match(/^\/matches\/([^/]+)$/);
  if (method === "GET" && getMatch) {
    const shareId = decodeURIComponent(getMatch[1]);
    const raw = ensureOrGetRawMatch(shareId);
    return hydrateDemoMatch(raw);
  }

  const joinMatch = path.match(/^\/matches\/([^/]+)\/join$/);
  if (method === "POST" && joinMatch) {
    const shareId = decodeURIComponent(joinMatch[1]);
    const raw = ensureOrGetRawMatch(shareId);
    const view = hydrateDemoMatch(raw);
    if (!raw.seats.some((s) => Number(s.userId) === meId)) {
      if (view.ended) {
        throw { code: 40010, message: "该对局已静默满 4 小时自动结束，无法入座" };
      }
      if (raw.seats.length >= 4) {
        throw { code: 40011, message: "对局已满" };
      }
      raw.seats.push({
        userId: meId,
        nickname: demoState.me.nickname,
        marked: Boolean(demoState.me.marked)
      });
      raw.lastActiveAt = new Date().toISOString();
      persistDemo();
    }
    return hydrateDemoMatch(raw);
  }

  const addDemoFriend = path.match(/^\/matches\/([^/]+)\/demo-seat$/);
  if (method === "POST" && addDemoFriend) {
    const shareId = decodeURIComponent(addDemoFriend[1]);
    const raw = ensureOrGetRawMatch(shareId);
    const view = hydrateDemoMatch(raw);
    if (view.ended || raw.seats.length >= 4) {
      return view;
    }
    const candidates = [
      { userId: 3, nickname: "小林", marked: false },
      { userId: 2, nickname: "阿凯", marked: true },
      { userId: 5, nickname: "阿周", marked: false },
      { userId: 6, nickname: "小陈", marked: false }
    ];
    const used = new Set(raw.seats.map((s) => Number(s.userId)));
    const pick = candidates.find((c) => !used.has(c.userId));
    if (pick) {
      raw.seats.push({ ...pick });
      raw.lastActiveAt = new Date().toISOString();
      persistDemo();
    }
    return hydrateDemoMatch(raw);
  }

  const transferMatch = path.match(/^\/matches\/([^/]+)\/transfers$/);
  if (method === "POST" && transferMatch) {
    const shareId = decodeURIComponent(transferMatch[1]);
    const raw = ensureOrGetRawMatch(shareId);
    const view = hydrateDemoMatch(raw);
    if (view.ended) {
      throw { code: 40010, message: "对局已自动结束，不能再给分" };
    }
    const toUserId = Number(body.toUserId);
    const points = Number.parseInt(body.points, 10);
    if (!Number.isFinite(points) || points < 1 || points > 9999) {
      throw { code: 40001, message: "请输入 1~9999 的正整数分数" };
    }
    const fromSeat = raw.seats.find((s) => Number(s.userId) === meId);
    const toSeat = raw.seats.find((s) => Number(s.userId) === toUserId);
    if (!fromSeat || !toSeat || meId === toUserId) {
      throw { code: 40001, message: "仅可向同桌其他已入座玩家给分" };
    }
    const nowIso = new Date().toISOString();
    raw.transfers = raw.transfers || [];
    raw.transfers.push({
      id: Date.now(),
      fromUserId: meId,
      fromNickname: fromSeat.nickname,
      toUserId,
      toNickname: toSeat.nickname,
      points,
      revoked: false,
      createdAt: nowIso
    });
    raw.lastActiveAt = nowIso;
    persistDemo();
    return hydrateDemoMatch(raw);
  }

  const revokeMatch = path.match(/^\/matches\/([^/]+)\/transfers\/(\d+)\/revoke$/);
  if (method === "POST" && revokeMatch) {
    const shareId = decodeURIComponent(revokeMatch[1]);
    const transferId = Number(revokeMatch[2]);
    const raw = ensureOrGetRawMatch(shareId);
    const view = hydrateDemoMatch(raw);
    if (view.ended) {
      throw { code: 40010, message: "对局已自动结束，无法撤回" };
    }
    const target = (raw.transfers || []).find((t) => Number(t.id) === transferId);
    if (!target || target.revoked || Number(target.fromUserId) !== meId) {
      throw { code: 40003, message: "无法撤回该笔记录" };
    }
    if (Date.now() - new Date(target.createdAt).getTime() > REVOKE_LIMIT_MS) {
      throw { code: 40003, message: "已超过 10 分钟撤回时限，请让对方反向给分冲抵" };
    }
    target.revoked = true;
    raw.lastActiveAt = new Date().toISOString();
    persistDemo();
    return hydrateDemoMatch(raw);
  }

  const saveRecord = path.match(/^\/matches\/([^/]+)\/record$/);
  if (method === "PUT" && saveRecord) {
    const shareId = decodeURIComponent(saveRecord[1]);
    const raw = ensureOrGetRawMatch(shareId);
    const score = Number.parseInt(body.score, 10);
    if (!Number.isFinite(score) || score < -99999 || score > 99999) {
      throw { code: 40001, message: "分数超出合理范围" };
    }
    raw.records = raw.records || {};
    raw.records[meId] = {
      score,
      source: body.source === "SYNC" ? "SYNC" : "MANUAL",
      updatedAt: new Date().toISOString()
    };
    // 注意：保存个人战绩不刷新 lastActiveAt（严格符合 PRD 5.3.3 起算点规则）
    persistDemo();
    return hydrateDemoMatch(raw);
  }

  const detail = path.match(/^\/matches\/([^/]+)\/users\/([^/]+)\/report-detail$/);
  if (method === "GET" && detail) {
    const userId = Number(decodeURIComponent(detail[2]));
    const raw = ensureOrGetRawMatch(decodeURIComponent(detail[1]));
    const seat = (raw.seats || []).find((s) => Number(s.userId) === userId);
    if (demoState.reportDetails[userId]) {
      return { ...demoState.reportDetails[userId] };
    }
    return {
      userId,
      nickname: (seat && seat.nickname) || "牌友",
      marked: Boolean(seat && seat.marked),
      types: []
    };
  }

  if (method === "POST" && path === "/reports") {
    const ticket = {
      id: Date.now(),
      reportType: body.reportType === "BOX_TILE" ? "BOX_TILE" : body.reportType === "RUNAWAY" ? "RUNAWAY" : "RUNAWAY",
      teahouse: body.teahouse || "顺和茶楼",
      roomNo: body.roomNo || "1号桌",
      note: body.note || "",
      status: "PENDING",
      rejectReason: null,
      createdAt: new Date().toISOString()
    };
    demoState.reports.unshift(ticket);
    persistDemo();
    return ticket.id;
  }

  if (method === "GET" && path === "/reports/mine") {
    return pageOf(demoState.reports);
  }
  const reportOne = path.match(/^\/reports\/mine\/(\d+)$/);
  if (method === "GET" && reportOne) {
    return findById(demoState.reports, Number(reportOne[1]));
  }

  if (method === "GET" && path === "/appeals/quota") {
    return { ...demoState.quota };
  }
  if (method === "GET" && path === "/appeals/mine") {
    return pageOf(demoState.appeals);
  }
  const appealOne = path.match(/^\/appeals\/mine\/(\d+)$/);
  if (method === "GET" && appealOne) {
    return findById(demoState.appeals, Number(appealOne[1]));
  }
  if (method === "POST" && path === "/appeals") {
    const ticket = {
      id: Date.now(),
      reason: body.reason || "DISPUTE",
      status: "PENDING",
      rejectReason: null,
      createdAt: new Date().toISOString()
    };
    demoState.appeals.unshift(ticket);
    demoState.quota.remain = Math.max(0, demoState.quota.remain - 1);
    demoState.quota.pending = true;
    demoState.quota.canAppeal = false;
    demoState.me.appealRemain = demoState.quota.remain;
    persistDemo();
    return ticket.id;
  }
  const withdraw = path.match(/^\/appeals\/(\d+)\/withdraw$/);
  if (method === "POST" && withdraw) {
    const ticket = findById(demoState.appeals, Number(withdraw[1]));
    if (ticket && ticket.status === "PENDING") {
      ticket.status = "WITHDRAWN";
      demoState.quota.remain = Math.min(2, demoState.quota.remain + 1);
      demoState.quota.pending = demoState.appeals.some((item) => item.status === "PENDING");
      demoState.quota.canAppeal =
        demoState.quota.marked && demoState.quota.remain > 0 && !demoState.quota.pending;
      demoState.me.appealRemain = demoState.quota.remain;
      persistDemo();
    }
    return null;
  }

  return undefined;
}

function ensureOrGetRawMatch(shareId) {
  let raw = demoState.matches.find((m) => String(m.shareId) === String(shareId));
  if (!raw) {
    const nowIso = new Date().toISOString();
    raw = {
      shareId: String(shareId),
      title: roomTitle(nowIso, "牌友"),
      createdAt: nowIso,
      lastActiveAt: nowIso,
      seats: [
        { userId: 3, nickname: "小林", marked: false },
        { userId: 5, nickname: "阿周", marked: false }
      ],
      transfers: [],
      records: {}
    };
    demoState.matches.unshift(raw);
    persistDemo();
  }
  return raw;
}

function pageOf(records) {
  return {
    records: records.map((item) => ({ ...item })),
    total: records.length,
    page: 0,
    size: 50,
    pages: 1
  };
}

function findById(list, id) {
  const found = list.find((item) => Number(item.id) === Number(id));
  return found ? { ...found } : undefined;
}
