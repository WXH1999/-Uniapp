/**
 * 激励视频广告辅助：有广告位 ID 时拉起微信激励视频，否则演示环境模拟观看。
 */

/**
 * 观看激励视频广告。成功返回 true；用户中途关闭返回 false。
 *
 * @param {{ tip?: string }} [options] 演示环境提示文案
 * @returns {Promise<boolean>}
 */
export function watchRewardedAd(options = {}) {
  const tip = options.tip || "观看完整广告后即可解锁";
  const adUnitId = (import.meta.env.VITE_REWARD_AD_UNIT_ID || "").trim();

  // #ifdef MP-WEIXIN
  if (adUnitId && typeof wx !== "undefined" && wx.createRewardedVideoAd) {
    return playWechatRewardedAd(adUnitId, tip);
  }
  // #endif

  return simulateRewardedAd(tip);
}

/**
 * @param {string} adUnitId
 * @param {string} tip
 * @returns {Promise<boolean>}
 */
function playWechatRewardedAd(adUnitId, tip) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    try {
      const videoAd = wx.createRewardedVideoAd({ adUnitId });
      const onClose = (res) => {
        videoAd.offClose(onClose);
        videoAd.offError(onError);
        finish(Boolean(res && res.isEnded));
      };
      const onError = () => {
        videoAd.offClose(onClose);
        videoAd.offError(onError);
        simulateRewardedAd(`${tip}（广告暂不可用，已切换演示）`).then(finish);
      };
      videoAd.onClose(onClose);
      videoAd.onError(onError);
      videoAd
        .show()
        .catch(() =>
          videoAd
            .load()
            .then(() => videoAd.show())
            .catch(() => {
              videoAd.offClose(onClose);
              videoAd.offError(onError);
              simulateRewardedAd(`${tip}（广告暂不可用，已切换演示）`).then(finish);
            })
        );
    } catch (e) {
      simulateRewardedAd(tip).then(finish);
    }
  });
}

/**
 * 演示环境：弹窗确认后模拟观看约 1.2 秒。
 *
 * @param {string} tip
 * @returns {Promise<boolean>}
 */
function simulateRewardedAd(tip) {
  return new Promise((resolve) => {
    uni.showModal({
      title: "观看广告",
      content: tip,
      confirmText: "开始观看",
      cancelText: "取消",
      confirmColor: "#0F6B4A",
      success: (res) => {
        if (!res.confirm) {
          resolve(false);
          return;
        }
        uni.showLoading({ title: "广告播放中…", mask: true });
        setTimeout(() => {
          uni.hideLoading();
          resolve(true);
        }, 1200);
      },
      fail: () => resolve(false)
    });
  });
}
