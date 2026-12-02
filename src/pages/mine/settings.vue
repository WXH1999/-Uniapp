<template>
  <view class="page">
    <text class="sec">计分显示模式</text>
    <ios-card>
      <view class="sw-row" @tap="toggleScoreMode">
        <view class="sw-copy">
          <text class="sw-title">只显示与自己相关的计分</text>
          <text class="sw-sub">
            {{
              scoreMode === "self"
                ? "当前仅显示本人累计分及与自己相关的给分明细"
                : "当前显示同桌所有人的累计分与全部给分明细"
            }}
          </text>
        </view>
        <view class="toggle" :class="{ on: scoreMode === 'self' }">
          <view class="knob" />
        </view>
      </view>
    </ios-card>

    <text class="sec">消息与提醒（克制推送）</text>
    <ios-card>
      <view class="sw-row" @tap="toggleFortuneNotify">
        <view>
          <text class="sw-title">今日运势提醒</text>
          <text class="sw-sub">每日开局前轻量提醒</text>
        </view>
        <view class="toggle" :class="{ on: fortuneNotify }">
          <view class="knob" />
        </view>
      </view>
      <view class="line" />
      <view class="sw-row" @tap="toggleRecordNotify">
        <view>
          <text class="sw-title">待归档战绩提醒</text>
          <text class="sw-sub">参加对局但尚未同步或填写输赢时提醒</text>
        </view>
        <view class="toggle" :class="{ on: recordNotify }">
          <view class="knob" />
        </view>
      </view>
    </ios-card>

    <text class="sec">合规与条款</text>
    <ios-card>
      <ios-row title="用户协议" @click="openDoc('terms')" />
      <view class="line" />
      <ios-row title="隐私政策" @click="openDoc('privacy')" />
      <view class="line" />
      <ios-row title="未成年人保护与限制说明" value="18+" @click="openDoc('minors')" />
      <view class="line" />
      <ios-row
        title="关于麻将助手"
        subtitle="线下成年娱乐辅助工具，只记娱乐分数（分），不涉赌资结算"
        value="V1.0"
        :show-arrow="false"
        :clickable="false"
      />
    </ios-card>

    <text class="sec">账号安全</text>
    <ios-card>
      <ios-row
        title="申请注销账号"
        subtitle="注销后清除个人资料与战绩记录"
        @click="requestDeleteAccount"
      />
      <view v-if="loggedIn" class="line" />
      <ios-row
        v-if="loggedIn"
        title="退出当前登录"
        :show-arrow="false"
        destructive
        @click="logout"
      />
    </ios-card>
  </view>
</template>

<script setup>
import { ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { clearAuth, isLoggedIn } from "@/utils/auth";
import { getScoreViewMode, SCORE_VIEW_MODES, setScoreViewMode } from "@/utils/scoreMode";

const FORTUNE_SW_KEY = "mj_sw_fortune";
const RECORD_SW_KEY = "mj_sw_record";

const loggedIn = ref(isLoggedIn());
const scoreMode = ref(getScoreViewMode());
const fortuneNotify = ref(Boolean(uni.getStorageSync(FORTUNE_SW_KEY)));
const recordNotify = ref(uni.getStorageSync(RECORD_SW_KEY) !== false);

onShow(() => {
  loggedIn.value = isLoggedIn();
  scoreMode.value = getScoreViewMode();
});

function toggleScoreMode() {
  const next =
    scoreMode.value === SCORE_VIEW_MODES.SELF ? SCORE_VIEW_MODES.ALL : SCORE_VIEW_MODES.SELF;
  scoreMode.value = setScoreViewMode(next);
}

function toggleFortuneNotify() {
  fortuneNotify.value = !fortuneNotify.value;
  uni.setStorageSync(FORTUNE_SW_KEY, fortuneNotify.value);
}

function toggleRecordNotify() {
  recordNotify.value = !recordNotify.value;
  uni.setStorageSync(RECORD_SW_KEY, recordNotify.value);
}

function openDoc(type) {
  uni.navigateTo({ url: `/pages/legal/doc?type=${type}` });
}

function requestDeleteAccount() {
  uni.showModal({
    title: "申请注销账号",
    content: "注销后个人战绩、资料及登录态将被清空且不可恢复。确认继续吗？",
    confirmText: "确认注销",
    confirmColor: "#DC2626",
    success: (res) => {
      if (!res.confirm) return;
      clearAuth();
      uni.removeStorageSync("mj_user_cache");
      uni.removeStorageSync("mj_birthDate");
      loggedIn.value = false;
      uni.showToast({ title: "账号已退出并提交注销", icon: "none" });
      setTimeout(() => {
        uni.switchTab({ url: "/pages/home/home" });
      }, 600);
    }
  });
}

function logout() {
  uni.showModal({
    title: "退出登录",
    content: "退出后仍可浏览首页，参与对局和计分时重新登录即可。",
    confirmColor: "#DC2626",
    success: (res) => {
      if (!res.confirm) return;
      clearAuth();
      loggedIn.value = false;
      uni.showToast({ title: "已退出登录", icon: "none" });
      uni.switchTab({ url: "/pages/home/home" });
    }
  });
}
</script>

<style lang="scss" scoped>
.page {
  padding: 12px 0 36px;
}

.sec {
  display: block;
  margin: 16px 20px 8px;
  font-size: 13px;
  font-weight: 700;
  color: $ios-secondary;
}

.sec:first-child {
  margin-top: 4px;
}

.sw-row {
  min-height: 56px;
  padding: 10px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.sw-copy {
  flex: 1;
  min-width: 0;
}

.sw-title {
  display: block;
  font-size: 16px;
  font-weight: 500;
  color: $ios-label;
}

.sw-sub {
  display: block;
  margin-top: 2px;
  font-size: 12px;
  color: $ios-secondary;
}

.toggle {
  width: 46px;
  height: 28px;
  padding: 2px;
  border-radius: 999px;
  background: $ios-tertiary;
  display: flex;
  align-items: center;
  flex-shrink: 0;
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

.line {
  height: 1px;
  margin-left: 16px;
  background: $ios-separator;
}
</style>
