<template>
  <view class="page">
    <ios-large-title title="麻将助手" :caption="dateLabel">
      <template #extra>
        <view v-if="!loggedIn" class="login-pill" @tap="goLogin">
          <text class="login-pill-txt">登录绑定</text>
        </view>
        <view v-else class="user-pill" @tap="goProfile">
          <view class="u-dot" :class="{ red: meMarked }" />
          <text class="user-pill-txt">{{ meNickname }}</text>
        </view>
      </template>
    </ios-large-title>

    <!-- 1. 第一屏核心视觉：今日麻将运势（温润玉牌签卡） -->
    <view class="fortune-card">
      <view class="fortune-head">
        <view class="fortune-badge">
          <view class="badge-dot" />
          <text class="badge-txt">今日麻将运势</text>
        </view>
        <text v-if="hasBirth && revealed" class="birth-edit" @tap="editBirth">
          {{ birthLabel }} · 修改
        </text>
      </view>

      <view v-if="!hasBirth" class="fortune-setup">
        <text class="setup-title">先填出生年月日，再观看广告解锁今日牌风签</text>
        <text class="setup-sub">须年满 18 周岁。每人每天仅可查看一次，同一自然日结果固定，仅供娱乐。</text>
        <picker
          mode="date"
          :value="birthDraft || '1995-06-15'"
          start="1940-01-01"
          :end="adultEnd"
          @change="onPickBirth"
        >
          <view class="date-picker-row">
            <text class="dp-label">出生日期</text>
            <view class="dp-right">
              <text class="dp-val">{{ birthDraft ? draftBirthLabel : "点击选择日期" }}</text>
              <text class="dp-arrow">›</text>
            </view>
          </view>
        </picker>
        <button class="jade-btn" :disabled="!birthDraft || loading" @tap="saveAndReveal">
          观看广告查看运势
        </button>
      </view>

      <view v-else-if="!revealed" class="fortune-setup">
        <text class="setup-title">今日牌风签待解锁</text>
        <text class="setup-sub">已关联生日 {{ birthLabel }}。观看完整广告后可查看今日宜忌，每日仅一次。</text>
        <button class="jade-btn" :disabled="loading" @tap="reveal">
          观看广告查看运势
        </button>
      </view>

      <view v-else class="fortune-content">
        <view class="fortune-main">
          <view class="seal-tile" aria-hidden="true">
            <text class="seal-char">{{ todayFortune.seal || "顺" }}</text>
          </view>
          <view class="fortune-copy">
            <text class="ftitle">{{ todayFortune.title }}</text>
            <text class="fbody">{{ todayFortune.summary }}</text>
          </view>
        </view>

        <view class="yiji-grid">
          <view class="yiji-box suit">
            <text class="yj-tag suit">宜</text>
            <text class="yj-text">{{ todayFortune.suit }}</text>
          </view>
          <view class="yiji-box avoid">
            <text class="yj-tag avoid">忌</text>
            <text class="yj-text">{{ todayFortune.avoid }}</text>
          </view>
        </view>

        <text class="fdisc">{{ todayFortune.disclaimer }}</text>
        <text class="once-tip">今日已解锁 · 明日可再次观看广告查看</text>
      </view>
    </view>

    <!-- 2. 并列快捷入口：麻将计分 & 快速记录战绩 -->
    <view class="quick-grid">
      <view
        class="quick-card primary-card"
        hover-class="card-pressed"
        :hover-stay-time="80"
        @tap="handleQuickScore"
      >
        <view class="qc-icon-wrap jade" aria-hidden="true">
          <view class="icon-grid">
            <view class="ig-dot" />
            <view class="ig-dot" />
            <view class="ig-dot" />
            <view class="ig-dot" />
          </view>
        </view>
        <text class="qc-title">麻将计分</text>
        <text class="qc-desc">{{ activeMatchHint }}</text>
        <view class="qc-cta">
          <text class="qc-cta-txt">{{ activeMatch ? "进入牌桌计分" : "开局同桌计分" }}</text>
          <text class="qc-cta-arr">›</text>
        </view>
      </view>

      <view
        class="quick-card ivory-card"
        hover-class="card-pressed"
        :hover-stay-time="80"
        @tap="handleQuickRecord"
      >
        <view class="qc-icon-wrap gold" aria-hidden="true">
          <view class="icon-bars">
            <view class="ib-bar short" />
            <view class="ib-bar tall" />
            <view class="ib-bar mid" />
          </view>
        </view>
        <text class="qc-title dark">快速记战绩</text>
        <text class="qc-desc dark">{{ pendingRecordHint }}</text>
        <view class="qc-cta dark">
          <text class="qc-cta-txt jade">同步 / 手填输赢</text>
          <text class="qc-cta-arr jade">›</text>
        </view>
      </view>
    </view>

    <!-- 3. 首页广告 Banner 位 -->
    <view class="ad-banner" @tap="onBannerTap">
      <view class="ad-badge">
        <text class="ad-badge-txt">广告</text>
      </view>
      <view class="ad-copy">
        <text class="ad-title">{{ bannerTitle }}</text>
        <text class="ad-sub">{{ bannerSub }}</text>
      </view>
      <view class="ad-cta">
        <text class="ad-cta-txt">了解更多</text>
      </view>
    </view>

    <!-- 选择待记战绩对局弹层 -->
    <view v-if="pickerVisible" class="picker-mask" @tap="pickerVisible = false">
      <view class="picker-sheet" @tap.stop>
        <view class="grabber" />
        <text class="p-title">选择要记录战绩的对局</text>
        <text class="p-sub">优先列出尚未保存战绩或桌面计分有更新的对局</text>
        <scroll-view scroll-y class="p-list">
          <view
            v-for="m in candidateMatches"
            :key="m.shareId"
            class="p-row"
            @tap="pickMatchToRecord(m)"
          >
            <view class="p-left">
              <text class="p-name">{{ m.title }}</text>
              <text class="p-time">
                {{ m.ended ? `已结束 · ${m.endedTimeText}` : `未结束 · ${m.time}` }}
                <template v-if="m.activeTransferCount > 0">
                  · 桌面 {{ formatScore(m.myTableScore) }}
                </template>
              </text>
            </view>
            <text class="p-badge" :class="{ done: m.valid && !m.hasUnsyncedDiff }">
              {{
                !m.valid
                  ? m.activeTransferCount > 0
                    ? "一键同步"
                    : "待填写"
                  : m.hasUnsyncedDiff
                  ? "待更新"
                  : formatScore(m.score)
              }}
            </text>
          </view>
        </scroll-view>
        <button class="create-sub-btn" @tap="createNewForRecord">
          没有对应牌局？新建一场对局
        </button>
      </view>
    </view>

    <ios-score-sheet
      :visible="sheetVisible"
      :match="targetMatch"
      :kind="resultKind"
      :model-value="amount"
      :saving="saving"
      @update:kind="resultKind = $event"
      @update:model-value="amount = $event"
      @sync="confirmSyncTable"
      @confirm="confirmManual"
      @cancel="closeRecordSheet"
    />
  </view>
</template>

<script setup>
import { computed, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { formatScore, matchStore, refreshMatches } from "@/mock/data";
import { useMatchScore } from "@/composables/useMatchScore";
import { api } from "@/utils/request";
import { ensureLoggedIn, getCachedUser, isLoggedIn, setCachedUser } from "@/utils/auth";
import { watchRewardedAd } from "@/utils/ad";
import {
  adultBirthEnd,
  formatBirthLabel,
  formatFortuneDateLabel,
  fortuneFor,
  getBirthDate,
  hasViewedFortuneToday,
  isAdultBirth,
  markFortuneViewedToday,
  normalizeFortune,
  saveBirthDate
} from "@/utils/fortune";

const dateLabel = formatFortuneDateLabel();
const adultEnd = adultBirthEnd();
const loggedIn = ref(isLoggedIn());
const meNickname = ref(getCachedUser().nickname || "麻将玩家");
const meMarked = ref(Boolean(getCachedUser().marked));

const birthDraft = ref(getBirthDate());
const hasBirth = ref(Boolean(getBirthDate()));
const revealed = ref(hasViewedFortuneToday() && Boolean(getBirthDate()));
const todayFortune = ref(fortuneFor(getBirthDate() || "1995-06-15"));
const loading = ref(false);
const pickerVisible = ref(false);

const bannerTitle = "牌桌好搭子 · 茶叙慢局";
const bannerSub = "首页广告位预留，接入流量主后展示正式 Banner";

const {
  sheetVisible,
  targetMatch,
  resultKind,
  amount,
  saving,
  openRecordSheet,
  closeRecordSheet,
  confirmSyncTable,
  confirmManual
} = useMatchScore();

const birthLabel = computed(() => formatBirthLabel(getBirthDate() || birthDraft.value));
const draftBirthLabel = computed(() => formatBirthLabel(birthDraft.value));

onShow(async () => {
  loggedIn.value = isLoggedIn();
  const saved = getBirthDate();
  birthDraft.value = saved;
  hasBirth.value = Boolean(saved);
  if (saved) {
    todayFortune.value = fortuneFor(saved);
  }
  // 每人每天仅一次：仅当今日已看过广告解锁时才直接展示
  revealed.value = Boolean(saved) && hasViewedFortuneToday();
  await refreshMatches();
  if (loggedIn.value) {
    try {
      const me = await api({ url: "/users/me" });
      setCachedUser(me);
      meNickname.value = me.nickname || "麻将玩家";
      meMarked.value = Boolean(me.marked);
    } catch (e) {
      // ignore
    }
  }
});

function onPickBirth(e) {
  birthDraft.value = e.detail.value;
}

async function loadFortune(birthDate) {
  loading.value = true;
  try {
    const data = await api({
      url: "/fortunes/today",
      method: "POST",
      data: { birthDate }
    });
    todayFortune.value = normalizeFortune(data, birthDate);
    markFortuneViewedToday();
    revealed.value = true;
  } finally {
    loading.value = false;
  }
}

/**
 * 观看广告后解锁今日运势；若今日已解锁则直接展示，不再重复拉广告。
 *
 * @param {string} birthDate
 */
async function unlockFortuneByAd(birthDate) {
  if (hasViewedFortuneToday()) {
    todayFortune.value = fortuneFor(birthDate);
    revealed.value = true;
    uni.showToast({ title: "今日运势已解锁", icon: "none" });
    return;
  }
  if (loading.value) {
    return;
  }
  const ok = await watchRewardedAd({
    tip: "观看完整广告后即可查看今日麻将运势（每人每天仅一次）"
  });
  if (!ok) {
    uni.showToast({ title: "需观看完整广告才能查看", icon: "none" });
    return;
  }
  await loadFortune(birthDate);
}

function saveAndReveal() {
  if (!ensureLoggedIn("查看专属今日运势需先登录账号")) {
    return;
  }
  if (!isAdultBirth(birthDraft.value)) {
    uni.showToast({ title: "仅限年满 18 周岁成年用户使用", icon: "none" });
    return;
  }
  saveBirthDate(birthDraft.value);
  hasBirth.value = true;
  unlockFortuneByAd(birthDraft.value);
}

function reveal() {
  if (!ensureLoggedIn("查看专属今日运势需先登录账号")) {
    return;
  }
  const saved = getBirthDate();
  if (!saved) {
    hasBirth.value = false;
    return;
  }
  unlockFortuneByAd(saved);
}

function editBirth() {
  // 仅允许改生日；若今日已解锁，改完后仍保持已解锁状态
  hasBirth.value = false;
  if (!hasViewedFortuneToday()) {
    revealed.value = false;
  }
}

// 首页「麻将计分」快捷入口：按 PRD 5.2.2 只直达尚未自动结束的最近参与对局
const activeMatch = computed(() =>
  matchStore.matches.find((m) => !m.ended && m.seated) || null
);

const activeMatchHint = computed(() => {
  if (activeMatch.value) {
    return `未结束 · 本局 ${formatScore(activeMatch.value.myTableScore)}`;
  }
  return "谁给谁多少分 · 零和守恒";
});

async function handleQuickScore() {
  if (!ensureLoggedIn("使用对局内麻将计分需绑定手机号")) {
    return;
  }
  if (activeMatch.value) {
    uni.navigateTo({ url: `/pages/match/detail?id=${activeMatch.value.shareId}` });
    return;
  }
  uni.showModal({
    title: "开启麻将计分",
    content: "当前没有未结束的对局（静默满 4 小时自动收局）。立即新建一局并拉同桌扫码计分？",
    confirmText: "创建对局",
    cancelText: "去对局列表",
    confirmColor: "#0F6B4A",
    success: async (res) => {
      if (res.confirm) {
        const created = await api({ url: "/matches", method: "POST", data: {} });
        await refreshMatches();
        uni.navigateTo({ url: `/pages/match/detail?id=${created.shareId}` });
      } else {
        uni.switchTab({ url: "/pages/match/match" });
      }
    }
  });
}

// 首页「快速记战绩」快捷入口：优先落到未保存战绩或计分有变动待更新的对局
const pendingMatches = computed(() =>
  matchStore.matches.filter((m) => !m.valid || m.hasUnsyncedDiff)
);

const candidateMatches = computed(() => {
  const pending = pendingMatches.value;
  const done = matchStore.matches.filter((m) => m.valid && !m.hasUnsyncedDiff);
  return [...pending, ...done];
});

const pendingRecordHint = computed(() => {
  if (pendingMatches.value.length > 0) {
    return `${pendingMatches.value.length} 场对局待同步/填写`;
  }
  return "双轨归档 · 纳入海报统计";
});

function handleQuickRecord() {
  if (!ensureLoggedIn("记录个人战绩需绑定手机号")) {
    return;
  }
  if (!matchStore.matches.length) {
    uni.switchTab({ url: "/pages/match/match" });
    return;
  }
  if (pendingMatches.value.length === 1) {
    openRecordSheet(pendingMatches.value[0]);
    return;
  }
  pickerVisible.value = true;
}

function pickMatchToRecord(match) {
  pickerVisible.value = false;
  openRecordSheet(match);
}

async function createNewForRecord() {
  pickerVisible.value = false;
  const created = await api({ url: "/matches", method: "POST", data: {} });
  await refreshMatches();
  uni.navigateTo({ url: `/pages/match/detail?id=${created.shareId}` });
}

function goLogin() {
  uni.navigateTo({ url: "/pages/login/login" });
}

function goProfile() {
  uni.navigateTo({ url: "/pages/mine/profile" });
}

function onBannerTap() {
  uni.showToast({
    title: "广告位已预留，待接入流量主 Banner",
    icon: "none"
  });
}
</script>

<style lang="scss" scoped>
.page {
  padding-bottom: 36px;
}

.login-pill,
.user-pill {
  height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  background: #ffffff;
  border: 1px solid $mj-jade-border;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.login-pill-txt {
  font-size: 13px;
  font-weight: 600;
  color: $mj-jade;
}

.u-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: $ios-green;
}

.u-dot.red {
  background: $ios-red;
}

.user-pill-txt {
  font-size: 13px;
  font-weight: 600;
  color: $ios-label;
  max-width: 96px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fortune-card {
  margin: 0 16px 14px;
  padding: 18px 18px 16px;
  border-radius: 22px;
  background: linear-gradient(155deg, #ffffff 0%, #f5f9f6 100%);
  border: 1px solid $mj-jade-border;
  box-shadow: 0 8px 24px rgba(15, 107, 74, 0.07);
}

.fortune-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.fortune-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: $mj-jade-soft;
}

.badge-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: $mj-jade;
}

.badge-txt {
  font-size: 12px;
  font-weight: 700;
  color: $mj-jade;
}

.birth-edit {
  font-size: 12px;
  color: $ios-secondary;
}

.setup-title {
  display: block;
  font-size: 19px;
  font-weight: 700;
  color: $ios-label;
}

.setup-sub {
  display: block;
  margin-top: 6px;
  margin-bottom: 14px;
  font-size: 13px;
  color: $ios-secondary;
  line-height: 1.45;
}

.date-picker-row {
  height: 48px;
  padding: 0 14px;
  margin-bottom: 12px;
  border-radius: 13px;
  background: #ffffff;
  border: 1px solid $ios-card-border;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.dp-label {
  font-size: 15px;
  color: $ios-label;
  font-weight: 500;
}

.dp-right {
  display: flex;
  align-items: center;
  gap: 4px;
}

.dp-val {
  font-size: 15px;
  font-weight: 600;
  color: $mj-jade;
}

.dp-arrow {
  font-size: 18px;
  color: $ios-tertiary;
}

.jade-btn {
  height: 48px;
  line-height: 48px;
  border-radius: 14px;
  background: $mj-jade;
  color: #ffffff;
  font-size: 16px;
  font-weight: 600;
}

.jade-btn[disabled] {
  opacity: 0.42;
}

.fortune-main {
  display: flex;
  align-items: center;
  gap: 14px;
}

.seal-tile {
  width: 62px;
  height: 76px;
  border-radius: 15px;
  background: linear-gradient(155deg, $mj-jade 0%, $mj-jade-deep 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 6px 14px rgba(15, 107, 74, 0.22);
}

.seal-char {
  font-size: 30px;
  font-weight: 800;
  color: #ffffff;
}

.fortune-copy {
  flex: 1;
  min-width: 0;
}

.ftitle {
  display: block;
  font-size: 20px;
  font-weight: 800;
  color: $ios-label;
  line-height: 1.25;
}

.fbody {
  display: block;
  margin-top: 6px;
  font-size: 14px;
  color: $ios-secondary;
  line-height: 1.5;
}

.yiji-grid {
  margin-top: 14px;
  display: flex;
  gap: 10px;
}

.yiji-box {
  flex: 1;
  padding: 9px 10px;
  border-radius: 12px;
  background: #ffffff;
  border: 1px solid $ios-card-border;
  display: flex;
  align-items: center;
  gap: 8px;
}

.yj-tag {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.yj-tag.suit {
  background: $mj-jade-soft;
  color: $mj-jade;
}

.yj-tag.avoid {
  background: $ios-amber-soft;
  color: $ios-amber;
}

.yj-text {
  font-size: 12px;
  font-weight: 600;
  color: $ios-label;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fdisc {
  display: block;
  margin-top: 12px;
  font-size: 11px;
  color: $ios-tertiary;
  line-height: 1.4;
}

.once-tip {
  display: block;
  margin-top: 8px;
  font-size: 12px;
  font-weight: 600;
  color: $mj-jade;
}

.quick-grid {
  margin: 0 16px 20px;
  display: flex;
  gap: 12px;
}

.quick-card {
  flex: 1;
  min-width: 0;
  padding: 16px 15px;
  border-radius: 20px;
  transition: opacity 0.12s ease;
}

.card-pressed {
  opacity: 0.88;
}

.primary-card {
  background: linear-gradient(150deg, $mj-jade 0%, $mj-jade-deep 100%);
  color: #ffffff;
  box-shadow: 0 8px 20px rgba(15, 107, 74, 0.2);
}

.ivory-card {
  background: #ffffff;
  border: 1px solid $ios-card-border;
  box-shadow: $ios-card-shadow;
}

.qc-icon-wrap {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
}

.qc-icon-wrap.jade {
  background: rgba(255, 255, 255, 0.16);
}

.qc-icon-wrap.gold {
  background: $mj-gold-soft;
}

.icon-grid {
  width: 18px;
  height: 18px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.ig-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #ffffff;
}

.icon-bars {
  width: 18px;
  height: 18px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}

.ib-bar {
  width: 4px;
  border-radius: 2px;
  background: $mj-gold;
}

.ib-bar.short {
  height: 8px;
}

.ib-bar.mid {
  height: 12px;
}

.ib-bar.tall {
  height: 17px;
}

.qc-title {
  display: block;
  font-size: 17px;
  font-weight: 700;
  color: #ffffff;
}

.qc-title.dark {
  color: $ios-label;
}

.qc-desc {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.8);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qc-desc.dark {
  color: $ios-secondary;
}

.qc-cta {
  margin-top: 14px;
  display: flex;
  align-items: center;
  gap: 3px;
}

.qc-cta-txt {
  font-size: 13px;
  font-weight: 600;
  color: #ffffff;
}

.qc-cta-txt.jade,
.qc-cta-arr.jade {
  color: $mj-jade;
}

.qc-cta-arr {
  font-size: 16px;
  line-height: 1;
  color: #ffffff;
}

.ad-banner {
  margin: 0 16px 8px;
  min-height: 88px;
  padding: 16px 16px 16px 14px;
  border-radius: 18px;
  background: linear-gradient(120deg, #145c40 0%, #0f6b4a 48%, #1a7a55 100%);
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: 0 8px 20px rgba(15, 107, 74, 0.16);
}

.ad-badge {
  padding: 2px 6px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.18);
  align-self: flex-start;
  margin-top: 2px;
}

.ad-badge-txt {
  font-size: 10px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.92);
  letter-spacing: 0.5px;
}

.ad-copy {
  flex: 1;
  min-width: 0;
}

.ad-title {
  display: block;
  font-size: 16px;
  font-weight: 700;
  color: #ffffff;
}

.ad-sub {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.78);
  line-height: 1.4;
}

.ad-cta {
  padding: 7px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.95);
  flex-shrink: 0;
}

.ad-cta-txt {
  font-size: 12px;
  font-weight: 700;
  color: $mj-jade-deep;
}

.picker-mask {
  position: fixed;
  inset: 0;
  background: rgba(10, 22, 17, 0.48);
  display: flex;
  align-items: flex-end;
  z-index: 85;
}

.picker-sheet {
  width: 100%;
  padding: 10px 18px calc(20px + env(safe-area-inset-bottom));
  background: $ios-bg;
  border-radius: 24px 24px 0 0;
}

.grabber {
  width: 38px;
  height: 4px;
  border-radius: 2px;
  background: rgba(17, 25, 21, 0.16);
  margin: 0 auto 14px;
}

.p-title {
  display: block;
  text-align: center;
  font-size: 18px;
  font-weight: 700;
  color: $ios-label;
}

.p-sub {
  display: block;
  margin-top: 4px;
  margin-bottom: 12px;
  text-align: center;
  font-size: 12px;
  color: $ios-secondary;
}

.p-list {
  max-height: 280px;
}

.p-row {
  padding: 13px 14px;
  margin-bottom: 8px;
  border-radius: 14px;
  background: #ffffff;
  border: 1px solid $ios-card-border;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.p-left {
  flex: 1;
  min-width: 0;
}

.p-name {
  display: block;
  font-size: 15px;
  font-weight: 700;
  color: $ios-label;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.p-time {
  display: block;
  margin-top: 3px;
  font-size: 12px;
  color: $ios-secondary;
}

.p-badge {
  padding: 5px 10px;
  border-radius: 9px;
  background: $mj-jade-soft;
  color: $mj-jade;
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
}

.p-badge.done {
  background: $ios-surface-subtle;
  color: $ios-secondary;
}

.create-sub-btn {
  margin-top: 8px;
  height: 46px;
  line-height: 46px;
  border-radius: 13px;
  background: #ffffff;
  border: 1px solid $mj-jade-border;
  color: $mj-jade;
  font-size: 14px;
  font-weight: 600;
}
</style>
