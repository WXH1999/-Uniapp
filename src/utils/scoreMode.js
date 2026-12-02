/**
 * 计分显示模式工具：
 * - self：只显示自己（只显示自己的座位累计分与和自己相关的给分明细）
 * - all：显示全部（显示同桌所有人的座位累计分与全部给分明细）
 */

const SCORE_VIEW_MODE_KEY = "mj_score_view_mode";

export const SCORE_VIEW_MODES = {
  SELF: "self",
  ALL: "all"
};

/**
 * 规范化计分显示模式值
 *
 * @param {string} mode 模式
 * @returns {"self"|"all"}
 */
export function normalizeScoreViewMode(mode) {
  return mode === SCORE_VIEW_MODES.SELF ? SCORE_VIEW_MODES.SELF : SCORE_VIEW_MODES.ALL;
}

/**
 * 读取本地持久化的计分显示模式，默认显示全部
 *
 * @returns {"self"|"all"}
 */
export function getScoreViewMode() {
  try {
    const saved = uni.getStorageSync(SCORE_VIEW_MODE_KEY);
    return normalizeScoreViewMode(saved);
  } catch (e) {
    return SCORE_VIEW_MODES.ALL;
  }
}

/**
 * 保存计分显示模式到本地存储
 *
 * @param {string} mode 模式
 * @returns {"self"|"all"}
 */
export function setScoreViewMode(mode) {
  const next = normalizeScoreViewMode(mode);
  try {
    uni.setStorageSync(SCORE_VIEW_MODE_KEY, next);
  } catch (e) {
    // ignore storage write failure
  }
  return next;
}

/**
 * 判断一条给分明细是否与指定用户相关（给分人或收分人为自己）
 *
 * @param {object} transfer 给分明细
 * @param {number|string|null|undefined} userId 当前用户 ID
 * @returns {boolean}
 */
export function isTransferRelatedToUser(transfer, userId) {
  if (!transfer || userId === null || userId === undefined || userId === "") {
    return false;
  }
  const uid = Number(userId);
  if (!Number.isFinite(uid)) {
    return false;
  }
  return Number(transfer.fromUserId) === uid || Number(transfer.toUserId) === uid;
}

/**
 * 按计分显示模式过滤给分明细列表
 *
 * @param {Array} transfers 全部给分明细
 * @param {"self"|"all"} mode 显示模式
 * @param {number|string|null|undefined} userId 当前用户 ID
 * @returns {Array}
 */
export function filterTransfersByMode(transfers, mode, userId) {
  const list = Array.isArray(transfers) ? transfers : [];
  if (normalizeScoreViewMode(mode) === SCORE_VIEW_MODES.SELF) {
    return list.filter((item) => isTransferRelatedToUser(item, userId));
  }
  return list;
}
