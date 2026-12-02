<template>
  <view class="page">
    <view class="profile-card" @tap="onHeaderTap">
      <view class="p-top">
        <view class="avatar-ring" :class="{ red: loggedIn && me.marked }">
          <text class="av">{{ loggedIn ? (me.nickname || "我").slice(0, 1) : "麻" }}</text>
        </view>
        <view class="meta">
          <view class="name-row">
            <text class="name">{{ loggedIn ? me.nickname || "麻将玩家" : "点击登录绑定手机号" }}</text>
            <view v-if="loggedIn" class="frame-tag" :class="{ red: me.marked }">
              <text class="ft-txt">{{ me.marked ? "红框标记" : "绿框正常" }}</text>
            </view>
          </view>
          <text class="phone num-tabular">
            {{ loggedIn ? me.maskedPhone || "已绑定唯一手机号" : "绑定后同步对局计分、战绩与海报" }}
          </text>
        </view>
        <text class="chevron" aria-hidden="true">›</text>
      </view>

      <view class="p-metrics" @tap.stop="go('/pages/mine/records')">
        <view class="pm-item">
          <text class="pm-val num-tabular">{{ overview.validCount }}</text>
          <text class="pm-lab">有效对局</text>
        </view>
        <view class="pm-sep" />
        <view class="pm-item">
          <text
            class="pm-val num-tabular"
            :class="overview.net > 0 ? 'win' : overview.net < 0 ? 'lose' : ''"
          >
            {{ formatScore(overview.net) || "+0分" }}
          </text>
          <text class="pm-lab">累计净分</text>
        </view>
        <view class="pm-sep" />
        <view class="pm-item" @tap.stop="go('/pages/mine/appeal')">
          <text class="pm-val num-tabular">{{ me.appealRemain ?? 2 }}/{{ me.appealLimit ?? 2 }}</text>
          <text class="pm-lab">本年申诉配额</text>
        </view>
      </view>
    </view>

    <text class="sec-label">牌局与传播</text>
    <ios-card>
      <ios-row
        title="我的战绩"
        subtitle="按周 / 月 / 全部筛选"
        value="仅有效对局"
        @click="goAuth('/pages/mine/records')"
      />
      <view class="line" />
      <ios-row
        title="我的对局"
        subtitle="查看桌面计分明细，事后补同步战绩"
        :value="overview.invalidCount > 0 ? `${overview.invalidCount} 场待归档` : '全部已归档'"
        :value-tone="overview.invalidCount > 0 ? 'amber' : ''"
        @click="goAuth('/pages/mine/matches')"
      />
      <view class="line" />
      <ios-row
        title="我的海报"
        subtitle="生成个人有效战绩分享图"
        value="去生成"
        value-tone="jade"
        @click="goAuth('/pages/mine/poster')"
      />
    </ios-card>

    <text class="sec-label">账号与规则治理</text>
    <ios-card>
      <ios-row
        title="我的资料"
        subtitle="昵称、出生年月日、脱敏手机号"
        @click="goAuth('/pages/mine/profile')"
      />
      <view class="line" />
      <ios-row
        title="申诉中心"
        subtitle="仅针对当前已生效红框"
        :value="`余 ${me.appealRemain ?? 2} 次/年`"
        @click="goAuth('/pages/mine/appeal')"
      />
      <view class="line" />
      <ios-row
        title="进度查询"
        subtitle="我提交的举报与申诉状态"
        @click="goAuth('/pages/mine/review')"
      />
      <view class="line" />
      <ios-row
        title="设置"
        subtitle="提醒开关、隐私协议、未成年保护与注销"
        @click="go('/pages/mine/settings')"
      />
    </ios-card>
  </view>
</template>

<script setup>
import { computed, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { formatScore, overviewStats, refreshMatches } from "@/mock/data";
import { api } from "@/utils/request";
import { ensureLoggedIn, getCachedUser, isLoggedIn, setCachedUser } from "@/utils/auth";

const loggedIn = ref(isLoggedIn());
const me = ref({
  nickname: getCachedUser().nickname || "麻将玩家",
  maskedPhone: getCachedUser().maskedPhone || "",
  marked: false,
  appealRemain: 2,
  appealLimit: 2
});

const overview = computed(() => overviewStats());

onShow(async () => {
  loggedIn.value = isLoggedIn();
  await refreshMatches();
  if (loggedIn.value) {
    try {
      const data = await api({ url: "/users/me" });
      me.value = data;
      setCachedUser(data);
    } catch (e) {
      // ignore
    }
  }
});

function onHeaderTap() {
  if (!loggedIn.value) {
    uni.navigateTo({ url: "/pages/login/login" });
    return;
  }
  uni.navigateTo({ url: "/pages/mine/profile" });
}

function go(url) {
  uni.navigateTo({ url });
}

function goAuth(url) {
  if (!ensureLoggedIn("查看个人数据需先登录手机号")) {
    return;
  }
  uni.navigateTo({ url });
}
</script>

<style lang="scss" scoped>
.page {
  padding: 12px 0 36px;
}

.profile-card {
  margin: 4px 16px 20px;
  padding: 18px 16px 14px;
  background: linear-gradient(155deg, #ffffff 0%, #f3f8f5 100%);
  border-radius: 22px;
  border: 1px solid $mj-jade-border;
  box-shadow: 0 6px 20px rgba(15, 107, 74, 0.06);
}

.p-top {
  display: flex;
  align-items: center;
}

.avatar-ring {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  border: 3px solid $ios-green;
  background: $mj-jade;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.avatar-ring.red {
  border-color: $ios-red;
  background: $ios-red;
}

.av {
  color: #ffffff;
  font-size: 23px;
  font-weight: 800;
}

.meta {
  flex: 1;
  min-width: 0;
  margin-left: 14px;
}

.name-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.name {
  font-size: 20px;
  font-weight: 800;
  color: $ios-label;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.frame-tag {
  padding: 2px 8px;
  border-radius: 999px;
  background: $ios-green-soft;
  flex-shrink: 0;
}

.frame-tag .ft-txt {
  font-size: 11px;
  font-weight: 700;
  color: $ios-green;
}

.frame-tag.red {
  background: $ios-red-soft;
}

.frame-tag.red .ft-txt {
  color: $ios-red;
}

.phone {
  display: block;
  margin-top: 4px;
  font-size: 13px;
  color: $ios-secondary;
}

.chevron {
  font-size: 22px;
  color: $ios-tertiary;
}

.p-metrics {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid $ios-separator;
  display: flex;
  align-items: center;
}

.pm-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.pm-sep {
  width: 1px;
  height: 24px;
  background: $ios-separator;
}

.pm-val {
  font-size: 18px;
  font-weight: 800;
  color: $ios-label;
}

.pm-val.win {
  color: $ios-green;
}

.pm-val.lose {
  color: $ios-red;
}

.pm-lab {
  margin-top: 3px;
  font-size: 11px;
  color: $ios-secondary;
}

.sec-label {
  display: block;
  margin: 0 20px 8px;
  font-size: 13px;
  font-weight: 700;
  color: $ios-secondary;
}

.sec-label + .card + .sec-label,
.page > .sec-label:nth-of-type(2) {
  margin-top: 20px;
}

.line {
  height: 1px;
  margin-left: 16px;
  background: $ios-separator;
}
</style>
