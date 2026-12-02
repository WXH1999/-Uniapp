/**
 * V1 唯一合法的两种举报类型：跑路（未履约）、盒子牌（有合作嫌疑）
 */
export const REPORT_TYPES = [
  {
    value: "RUNAWAY",
    key: "runaway",
    label: "跑路（未履约）",
    desc: "约定后未到场、牌局中途无故离开"
  },
  {
    value: "BOX_TILE",
    key: "box_tile",
    label: "盒子牌（有合作嫌疑）",
    desc: "疑似与他人配合做牌、通牌等合作嫌疑"
  }
];

export const APPEAL_REASONS = [
  { value: "DISPUTE", label: "情况有出入" },
  { value: "SETTLED", label: "已线下协商" },
  { value: "NOT_ME", label: "并非我本人到场" },
  { value: "WEAK_EVIDENCE", label: "材料不能说明问题" }
];

/**
 * 举报类型展示全称（兼容历史枚举回显，新提交仅限两项）
 *
 * @param {string} type RUNAWAY / BOX_TILE
 * @returns {string} 中文全称
 */
export function reportTypeName(type) {
  if (type === "RUNAWAY" || type === "run" || type === "runaway") {
    return "跑路（未履约）";
  }
  if (type === "BOX_TILE" || type === "box_tile" || type === "boxTile") {
    return "盒子牌（有合作嫌疑）";
  }
  return "历史记录";
}

/**
 * 申诉原因展示名。
 *
 * @param {string} value 枚举
 * @returns {string} 中文名
 */
export function appealReasonName(value) {
  const found = APPEAL_REASONS.find((item) => item.value === value);
  return found ? found.label : value || "";
}

/**
 * 工单状态文案。
 *
 * @param {string} status 状态
 * @param {"report"|"appeal"} kind 种类
 * @returns {string} 文案
 */
export function ticketStatusName(status, kind) {
  if (status === "PENDING") {
    return "审核中";
  }
  if (status === "APPROVED") {
    return kind === "appeal" ? "申诉成立" : "已生效计票";
  }
  if (status === "REJECTED") {
    return kind === "appeal" ? "申诉未成立" : "未通过";
  }
  if (status === "WITHDRAWN") {
    return "已撤回";
  }
  return status || "";
}

/**
 * 状态色：pending / ok / bad / mute
 *
 * @param {string} status 状态
 * @returns {string} 色名
 */
export function ticketTone(status) {
  if (status === "PENDING") {
    return "pending";
  }
  if (status === "APPROVED") {
    return "ok";
  }
  if (status === "REJECTED") {
    return "bad";
  }
  return "mute";
}
