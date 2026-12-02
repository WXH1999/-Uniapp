/**
 * 登录态与延迟按需授权辅助（避免开屏强制拦截，操作时再唤起授权）
 */

const TOKEN_KEY = "satoken";
const USER_CACHE_KEY = "mj_user_cache";

/**
 * 当前是否已登录
 *
 * @returns {boolean}
 */
export function isLoggedIn() {
  return Boolean(uni.getStorageSync(TOKEN_KEY));
}

/**
 * 读取本地缓存的当前用户简要信息
 *
 * @returns {{ userId: string|number, nickname: string, maskedPhone: string, marked: boolean }}
 */
export function getCachedUser() {
  const cached = uni.getStorageSync(USER_CACHE_KEY);
  if (cached && typeof cached === "object") {
    return cached;
  }
  return {
    userId: "u1",
    nickname: "我",
    maskedPhone: "138****8000",
    marked: false
  };
}

/**
 * 写入本地用户缓存
 *
 * @param {object} user 用户对象
 */
export function setCachedUser(user) {
  if (!user) {
    return;
  }
  uni.setStorageSync(USER_CACHE_KEY, user);
}

/**
 * 清除登录态
 */
export function clearAuth() {
  uni.removeStorageSync(TOKEN_KEY);
}

/**
 * 确保已登录；未登录时友好引导跳转登录页，不搞开屏强拦
 *
 * @param {string} [sceneText] 操作说明文案
 * @returns {boolean} 已登录返回 true
 */
export function ensureLoggedIn(sceneText = "继续该操作前需授权手机号登录") {
  if (isLoggedIn()) {
    return true;
  }
  uni.showModal({
    title: "手机号快捷登录",
    content: `${sceneText}（同一手机号唯一绑定账号，界面脱敏展示）`,
    confirmText: "去登录",
    cancelText: "再看看",
    confirmColor: "#0F6B4A",
    success: (res) => {
      if (res.confirm) {
        uni.navigateTo({ url: "/pages/login/login" });
      }
    }
  });
  return false;
}
