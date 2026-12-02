<template>
  <view class="page">
    <!-- 翡翠黑金麻将战绩海报预览卡 -->
    <view class="poster-card">
      <view class="poster-top">
        <view>
          <text class="p-brand">麻将助手 · 个人牌桌档案</text>
          <text class="p-name">{{ nickname }}</text>
        </view>
        <view class="p-seal" aria-hidden="true">
          <text class="p-seal-char">{{ todayQuote.seal }}</text>
        </view>
      </view>

      <view class="scope-pill">
        <text class="scope-txt">严格仅统计已确认保存的有效对局</text>
      </view>

      <view class="hero-score">
        <text class="hs-label">累计娱乐净分</text>
        <text class="hs-val num-tabular">{{ netText }}</text>
      </view>

      <view class="grid-stats">
        <view class="g-cell">
          <text class="g-val num-tabular">{{ overview.validCount }}</text>
          <text class="g-lab">有效场次</text>
        </view>
        <view class="g-cell">
          <text class="g-val num-tabular win">{{ overview.win }}</text>
          <text class="g-lab">赢</text>
        </view>
        <view class="g-cell">
          <text class="g-val num-tabular lose">{{ overview.lose }}</text>
          <text class="g-lab">输</text>
        </view>
        <view class="g-cell">
          <text class="g-val num-tabular">{{ overview.draw }}</text>
          <text class="g-lab">和</text>
        </view>
      </view>

      <view v-if="showFortune" class="fortune-strip">
        <text class="fs-kicker">今日牌风</text>
        <text class="fs-txt">{{ todayQuote.title }} · 宜{{ todayQuote.suit }}</text>
      </view>

      <view class="poster-foot">
        <view class="pf-copy">
          <text class="pf-main">微信搜「麻将助手」</text>
          <text class="pf-sub">入桌看同桌标记 · 桌面随手记分（仅记娱乐分数，非金额）</text>
        </view>
        <view class="qr-badge" aria-hidden="true">
          <view class="qr-inner">
            <view class="qr-dot" />
          </view>
        </view>
      </view>
    </view>

    <!-- 选项与分享操作 -->
    <ios-card class="opt-card">
      <view class="opt-row" @tap="showFortune = !showFortune">
        <text class="opt-lbl">附带今日运势短句</text>
        <view class="toggle" :class="{ on: showFortune }">
          <view class="knob" />
        </view>
      </view>
    </ios-card>

    <view class="actions">
      <button class="save-btn" :disabled="rendering" @tap="generateAndSave">
        {{ rendering ? "正在绘制高清海报..." : "生成并保存海报图片" }}
      </button>
      <button class="share-btn" open-type="share">转发给微信好友</button>
    </view>

    <text class="note">
      未同步或未填写输赢的无效对局不进入海报数字；海报绝不包含他人昵称、红框举报与任何金额信息。
    </text>

    <!-- 离屏高清绘制画布 -->
    <canvas
      canvas-id="posterCanvas"
      id="posterCanvas"
      class="offscreen-canvas"
      style="width: 680px; height: 920px;"
    />
  </view>
</template>

<script setup>
import { computed, getCurrentInstance, ref } from "vue";
import { onShareAppMessage, onShow } from "@dcloudio/uni-app";
import { formatScore, overviewStats, refreshMatches } from "@/mock/data";
import { getCachedUser } from "@/utils/auth";
import { fortuneFor, getBirthDate } from "@/utils/fortune";
import { api } from "@/utils/request";

const instance = getCurrentInstance();
const nickname = ref(getCachedUser().nickname || "川麻老友");
const showFortune = ref(true);
const rendering = ref(false);

const overview = computed(() => overviewStats());
const netText = computed(() => formatScore(overview.value.net) || "+0分");
const todayQuote = computed(() => fortuneFor(getBirthDate() || "1995-06-15"));

onShow(async () => {
  await refreshMatches();
  try {
    const me = await api({ url: "/users/me" });
    if (me && me.nickname) {
      nickname.value = me.nickname;
    }
  } catch (e) {
    // ignore
  }
});

onShareAppMessage(() => ({
  title: `${nickname.value}的有效对局战绩：${overview.value.validCount}场 · ${netText.value}`,
  path: "/pages/home/home"
}));

function generateAndSave() {
  rendering.value = true;
  const ctx = uni.createCanvasContext("posterCanvas", instance && instance.proxy);
  const W = 680;
  const H = 920;

  // 背景渐变
  const grd = ctx.createLinearGradient(0, 0, W, H);
  grd.addColorStop(0, "#0E4631");
  grd.addColorStop(1, "#07251A");
  ctx.setFillStyle(grd);
  ctx.fillRect(0, 0, W, H);

  // 外层金线装饰框
  ctx.setStrokeStyle("rgba(253, 230, 138, 0.25)");
  ctx.setLineWidth(2);
  ctx.strokeRect(32, 32, W - 64, H - 64);

  // 顶部标题与昵称
  ctx.setFillStyle("rgba(255, 255, 255, 0.65)");
  ctx.setFontSize(22);
  ctx.fillText("麻将助手 · 个人有效对局档案", 64, 102);

  ctx.setFillStyle("#FFFFFF");
  ctx.setFontSize(46);
  ctx.fillText(nickname.value, 64, 166);

  // 右上印章
  ctx.setFillStyle("#B78628");
  ctx.fillRect(W - 148, 80, 84, 96);
  ctx.setFillStyle("#FFFFFF");
  ctx.setFontSize(44);
  ctx.fillText(todayQuote.value.seal || "顺", W - 128, 144);

  // 有效口径说明条
  ctx.setFillStyle("rgba(255, 255, 255, 0.1)");
  ctx.fillRect(64, 202, 360, 44);
  ctx.setFillStyle("#FDE68A");
  ctx.setFontSize(20);
  ctx.fillText("统计口径：仅本人确认的有效对局", 82, 231);

  // 核心累计净分
  ctx.setFillStyle("rgba(255, 255, 255, 0.65)");
  ctx.setFontSize(24);
  ctx.fillText("累计娱乐净分", 64, 320);

  ctx.setFillStyle("#86EFAC");
  ctx.setFontSize(76);
  ctx.fillText(netText.value, 64, 410);

  // 四宫格统计
  const metrics = [
    { label: "有效场次", val: String(overview.value.validCount) },
    { label: "赢场", val: String(overview.value.win) },
    { label: "输场", val: String(overview.value.lose) },
    { label: "和局", val: String(overview.value.draw) }
  ];
  metrics.forEach((m, idx) => {
    const x = 64 + idx * 142;
    ctx.setFillStyle("rgba(255, 255, 255, 0.08)");
    ctx.fillRect(x, 466, 128, 132);
    ctx.setFillStyle("#FFFFFF");
    ctx.setFontSize(38);
    ctx.fillText(m.val, x + 28, 528);
    ctx.setFillStyle("rgba(255, 255, 255, 0.62)");
    ctx.setFontSize(20);
    ctx.fillText(m.label, x + 24, 572);
  });

  // 运势横条
  if (showFortune.value) {
    ctx.setFillStyle("rgba(255, 255, 255, 0.08)");
    ctx.fillRect(64, 636, W - 128, 86);
    ctx.setFillStyle("#FDE68A");
    ctx.setFontSize(22);
    ctx.fillText(`今日牌风：${todayQuote.value.title}`, 88, 688);
  }

  // 底部合规与小程序提示
  ctx.setFillStyle("rgba(255, 255, 255, 0.85)");
  ctx.setFontSize(24);
  ctx.fillText("微信搜索「麻将助手」小程序", 64, 804);
  ctx.setFillStyle("rgba(255, 255, 255, 0.5)");
  ctx.setFontSize(18);
  ctx.fillText("仅记录娱乐分数（单位：分），不涉及任何金额与资金结算", 64, 842);

  ctx.draw(false, () => {
    setTimeout(() => {
      uni.canvasToTempFilePath(
        {
          canvasId: "posterCanvas",
          destWidth: W,
          destHeight: H,
          success: (res) => {
            rendering.value = false;
            saveOrPreviewImage(res.tempFilePath);
          },
          fail: () => {
            rendering.value = false;
            uni.showToast({ title: "海报已准备，可截屏或直接转发", icon: "none" });
          }
        },
        instance && instance.proxy
      );
    }, 180);
  });
}

function saveOrPreviewImage(tempFilePath) {
  // #ifdef MP-WEIXIN
  uni.saveImageToPhotosAlbum({
    filePath: tempFilePath,
    success: () => {
      uni.showToast({ title: "已保存到手机相册", icon: "success" });
    },
    fail: () => {
      uni.previewImage({ urls: [tempFilePath] });
    }
  });
  // #endif

  // #ifndef MP-WEIXIN
  uni.previewImage({
    urls: [tempFilePath],
    fail: () => {
      uni.showToast({ title: "海报已生成", icon: "none" });
    }
  });
  // #endif
}
</script>

<style lang="scss" scoped>
.page {
  padding: 14px 0 40px;
}

.poster-card {
  margin: 0 16px 14px;
  padding: 26px 22px 22px;
  border-radius: 26px;
  background: linear-gradient(155deg, #124e37 0%, #07261a 100%);
  border: 1px solid rgba(253, 230, 138, 0.28);
  box-shadow: 0 14px 32px rgba(7, 38, 26, 0.28);
  color: #ffffff;
}

.poster-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.p-brand {
  display: block;
  font-size: 12px;
  letter-spacing: 0.6px;
  color: rgba(255, 255, 255, 0.68);
}

.p-name {
  display: block;
  margin-top: 6px;
  font-size: 26px;
  font-weight: 800;
  color: #ffffff;
}

.p-seal {
  width: 48px;
  height: 56px;
  border-radius: 12px;
  background: linear-gradient(155deg, #c99633 0%, #9a6d18 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
}

.p-seal-char {
  font-size: 24px;
  font-weight: 800;
  color: #ffffff;
}

.scope-pill {
  display: inline-block;
  margin-top: 12px;
  padding: 4px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.1);
}

.scope-txt {
  font-size: 11px;
  font-weight: 600;
  color: #fde68a;
}

.hero-score {
  margin-top: 22px;
}

.hs-label {
  display: block;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.68);
}

.hs-val {
  display: block;
  margin-top: 4px;
  font-size: 40px;
  font-weight: 800;
  color: #86efac;
  line-height: 1.1;
}

.grid-stats {
  margin-top: 20px;
  display: flex;
  gap: 8px;
}

.g-cell {
  flex: 1;
  padding: 12px 6px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.g-val {
  font-size: 20px;
  font-weight: 800;
  color: #ffffff;
}

.g-val.win {
  color: #86efac;
}

.g-val.lose {
  color: #fca5a5;
}

.g-lab {
  margin-top: 3px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.68);
}

.fortune-strip {
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.08);
  display: flex;
  align-items: center;
  gap: 8px;
}

.fs-kicker {
  padding: 2px 7px;
  border-radius: 6px;
  background: rgba(253, 230, 138, 0.18);
  font-size: 11px;
  font-weight: 700;
  color: #fde68a;
  flex-shrink: 0;
}

.fs-txt {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.88);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.poster-foot {
  margin-top: 22px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.pf-copy {
  flex: 1;
}

.pf-main {
  display: block;
  font-size: 14px;
  font-weight: 700;
  color: #ffffff;
}

.pf-sub {
  display: block;
  margin-top: 3px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.62);
  line-height: 1.4;
}

.qr-badge {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: $mj-ivory;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.qr-inner {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 2.5px solid $mj-jade;
  display: flex;
  align-items: center;
  justify-content: center;
}

.qr-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: $mj-jade;
}

.opt-card {
  margin-bottom: 16px;
}

.opt-row {
  min-height: 50px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.opt-lbl {
  font-size: 15px;
  font-weight: 500;
  color: $ios-label;
}

.toggle {
  width: 46px;
  height: 28px;
  padding: 2px;
  border-radius: 999px;
  background: $ios-tertiary;
  display: flex;
  align-items: center;
  transition: background-color 0.18s ease;
}

.toggle.on {
  background: $mj-jade;
  justify-content: flex-end;
}

.knob {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #ffffff;
}

.actions {
  margin: 0 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.save-btn {
  height: 50px;
  line-height: 50px;
  border-radius: 14px;
  background: $mj-jade;
  color: #ffffff;
  font-size: 16px;
  font-weight: 700;
}

.share-btn {
  height: 48px;
  line-height: 48px;
  border-radius: 14px;
  background: #ffffff;
  border: 1px solid $mj-jade-border;
  color: $mj-jade;
  font-size: 15px;
  font-weight: 700;
}

.note {
  display: block;
  margin: 14px 24px 0;
  font-size: 12px;
  color: $ios-tertiary;
  line-height: 1.5;
  text-align: center;
}

.offscreen-canvas {
  position: fixed;
  left: -9999px;
  top: -9999px;
  pointer-events: none;
}
</style>
