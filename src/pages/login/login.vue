<template>
  <view class="login">
    <view class="top-bar">
      <view class="skip-btn" @tap="goBrowse">
        <text class="skip-txt">暂不登录，先浏览</text>
      </view>
    </view>

    <view class="hero">
      <view class="tile-emblem">
        <view class="tile-inner">
          <text class="tile-char">發</text>
          <text class="tile-corner">川麻</text>
        </view>
      </view>
      <text class="title">麻将助手</text>
      <text class="sub">开局看牌运 · 入桌识风险 · 同桌随手记分</text>

      <view class="pillars">
        <view class="pillar">
          <view class="p-dot green" />
          <text class="p-txt">同桌绿/红框避险</text>
        </view>
        <view class="pillar">
          <view class="p-dot jade" />
          <text class="p-txt">一对一娱乐计分</text>
        </view>
        <view class="pillar">
          <view class="p-dot gold" />
          <text class="p-txt">有效战绩晒海报</text>
        </view>
      </view>
    </view>

    <view class="form-card">
      <text class="form-title">手机号唯一账号绑定</text>
      <text class="form-desc">同一手机号识别为同一人，界面与日志全程脱敏展示</text>

      <view class="field">
        <text class="field-label">昵称</text>
        <input
          class="field-input"
          maxlength="12"
          :value="nickname"
          placeholder="牌桌展示昵称，如 川麻老友"
          @input="nickname = $event.detail.value"
        />
      </view>

      <view class="field">
        <text class="field-label">手机号</text>
        <input
          class="field-input num-tabular"
          type="number"
          maxlength="11"
          :value="phone"
          placeholder="11 位手机号（预览联调可直接体验）"
          @input="phone = $event.detail.value"
        />
      </view>

      <view class="agree-row" @tap="agreed = !agreed">
        <view class="check" :class="{ on: agreed }">
          <view v-if="agreed" class="check-tick" />
        </view>
        <view class="agree-copy">
          <text class="legal">我确认已年满 18 周岁，已阅读并同意</text>
          <text class="link" @tap.stop="openDoc('terms')">《用户协议》</text>
          <text class="legal">、</text>
          <text class="link" @tap.stop="openDoc('privacy')">《隐私政策》</text>
          <text class="legal">及</text>
          <text class="link" @tap.stop="openDoc('minors')">《未成年限制说明》</text>
        </view>
      </view>

      <!-- #ifdef MP-WEIXIN -->
      <button
        class="primary"
        open-type="getPhoneNumber"
        :disabled="loading"
        @getphonenumber="onWechatPhone"
        @tap="checkAgreeOnly"
      >
        微信手机号一键授权登录
      </button>
      <button class="secondary" :disabled="loading" @tap="enterPreview">
        开发预览快捷进入
      </button>
      <!-- #endif -->

      <!-- #ifndef MP-WEIXIN -->
      <button class="primary" :disabled="loading" @tap="enterPreview">
        手机号快捷登录体验
      </button>
      <!-- #endif -->
    </view>
  </view>
</template>

<script setup>
import { ref } from "vue";
import { api } from "@/utils/request";
import { setCachedUser } from "@/utils/auth";

const nickname = ref("川麻老友");
const phone = ref("13800138000");
const agreed = ref(true);
const loading = ref(false);

function openDoc(type) {
  uni.navigateTo({ url: `/pages/legal/doc?type=${type}` });
}

function goBrowse() {
  const pages = getCurrentPages();
  if (pages.length > 1) {
    uni.navigateBack();
    return;
  }
  uni.switchTab({ url: "/pages/home/home" });
}

function checkAgreeOnly() {
  if (!agreed.value) {
    uni.showToast({ title: "请先确认已满 18 周岁并勾选协议", icon: "none" });
  }
}

async function onWechatPhone(e) {
  if (!agreed.value) {
    uni.showToast({ title: "请先勾选同意用户协议", icon: "none" });
    return;
  }
  const phoneCode = e && e.detail && e.detail.code;
  if (!phoneCode) {
    // 开发者工具无真实手机号权限时回落预览登录
    await enterPreview();
    return;
  }
  loading.value = true;
  try {
    const loginRes = await new Promise((resolve) => {
      uni.login({
        provider: "weixin",
        success: resolve,
        fail: () => resolve({ code: "wx_dev" })
      });
    });
    const data = await api({
      url: "/auth/wechat",
      method: "POST",
      data: {
        loginCode: loginRes.code || "wx_dev",
        phoneCode,
        nickname: nickname.value.trim() || "麻将玩家"
      }
    });
    uni.setStorageSync("satoken", data.tokenValue);
    await syncUserAndBack();
  } catch (err) {
    await enterPreview();
  } finally {
    loading.value = false;
  }
}

async function enterPreview() {
  if (!agreed.value) {
    uni.showToast({ title: "请先确认已满 18 周岁并勾选协议", icon: "none" });
    return;
  }
  const cleanPhone = (phone.value || "").trim() || "13800138000";
  if (!/^\d{11}$/.test(cleanPhone)) {
    uni.showToast({ title: "请输入 11 位手机号", icon: "none" });
    return;
  }
  loading.value = true;
  try {
    const data = await api({
      url: "/auth/dev-preview",
      method: "POST",
      data: {
        phone: cleanPhone,
        nickname: nickname.value.trim() || "川麻老友"
      }
    });
    uni.setStorageSync("satoken", data.tokenValue);
    if (nickname.value.trim()) {
      await api({
        url: "/users/me",
        method: "PUT",
        data: { nickname: nickname.value.trim() }
      }).catch(() => {});
    }
    await syncUserAndBack();
  } catch (e) {
    if (e && e.code === 40006) {
      uni.showToast({ title: "生产环境请使用微信手机号授权", icon: "none" });
    }
  } finally {
    loading.value = false;
  }
}

async function syncUserAndBack() {
  try {
    const me = await api({ url: "/users/me" });
    setCachedUser(me);
  } catch (e) {
    // ignore
  }
  uni.showToast({ title: "登录成功", icon: "none" });
  const pages = getCurrentPages();
  if (pages.length > 1) {
    uni.navigateBack();
    return;
  }
  uni.switchTab({ url: "/pages/home/home" });
}
</script>

<style lang="scss" scoped>
.login {
  min-height: 100vh;
  background: radial-gradient(circle at 50% 0%, #e4f0ea 0%, $ios-bg 52%);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: calc(48px + env(safe-area-inset-top)) 20px
    calc(28px + env(safe-area-inset-bottom));
}

.top-bar {
  display: flex;
  justify-content: flex-end;
}

.skip-btn {
  min-height: 36px;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid $ios-card-border;
  display: flex;
  align-items: center;
}

.skip-txt {
  font-size: 13px;
  color: $ios-secondary;
  font-weight: 500;
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px 0 20px;
}

.tile-emblem {
  width: 86px;
  height: 108px;
  padding: 5px;
  border-radius: 22px;
  background: linear-gradient(160deg, $mj-jade 0%, $mj-jade-deep 100%);
  box-shadow: 0 12px 28px rgba(15, 107, 74, 0.24);
  margin-bottom: 20px;
}

.tile-inner {
  width: 100%;
  height: 100%;
  border-radius: 17px;
  background: $mj-ivory;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
}

.tile-char {
  font-size: 42px;
  font-weight: 800;
  color: $mj-jade;
  line-height: 1.05;
}

.tile-corner {
  margin-top: 4px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1px;
  color: $mj-gold;
}

.title {
  font-size: 30px;
  font-weight: 800;
  color: $ios-label;
  letter-spacing: -0.3px;
}

.sub {
  margin-top: 8px;
  font-size: 14px;
  color: $ios-secondary;
  text-align: center;
}

.pillars {
  margin-top: 18px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.pillar {
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid $ios-card-border;
  display: flex;
  align-items: center;
  gap: 6px;
}

.p-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.p-dot.green {
  background: $ios-green;
}

.p-dot.jade {
  background: $mj-jade;
}

.p-dot.gold {
  background: $mj-gold;
}

.p-txt {
  font-size: 12px;
  color: $ios-secondary;
  font-weight: 500;
}

.form-card {
  padding: 20px 18px;
  border-radius: 22px;
  background: #ffffff;
  border: 1px solid $ios-card-border;
  box-shadow: 0 8px 24px rgba(12, 32, 24, 0.06);
}

.form-title {
  display: block;
  font-size: 17px;
  font-weight: 700;
  color: $ios-label;
}

.form-desc {
  display: block;
  margin-top: 3px;
  margin-bottom: 14px;
  font-size: 12px;
  color: $ios-secondary;
}

.field {
  display: flex;
  align-items: center;
  padding: 0 14px;
  height: 48px;
  margin-bottom: 10px;
  border-radius: 13px;
  background: $ios-bg;
}

.field-label {
  width: 56px;
  font-size: 14px;
  font-weight: 600;
  color: $ios-secondary;
}

.field-input {
  flex: 1;
  height: 48px;
  font-size: 15px;
  color: $ios-label;
}

.agree-row {
  margin: 8px 0 16px;
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.check {
  width: 18px;
  height: 18px;
  margin-top: 2px;
  border-radius: 5px;
  border: 1.5px solid $ios-tertiary;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.check.on {
  background: $mj-jade;
  border-color: $mj-jade;
}

.check-tick {
  width: 9px;
  height: 5px;
  border-left: 2px solid #ffffff;
  border-bottom: 2px solid #ffffff;
  transform: rotate(-45deg) translate(1px, -1px);
}

.agree-copy {
  flex: 1;
  line-height: 1.5;
}

.legal {
  font-size: 12px;
  color: $ios-secondary;
}

.link {
  font-size: 12px;
  color: $mj-jade;
  font-weight: 600;
}

.primary {
  width: 100%;
  height: 50px;
  line-height: 50px;
  border-radius: 14px;
  background: $mj-jade;
  color: #ffffff;
  font-size: 16px;
  font-weight: 600;
}

.secondary {
  width: 100%;
  height: 44px;
  line-height: 44px;
  margin-top: 8px;
  border-radius: 12px;
  background: $mj-jade-soft;
  color: $mj-jade;
  font-size: 14px;
  font-weight: 600;
}
</style>
