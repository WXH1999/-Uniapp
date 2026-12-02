<template>
  <view class="page">
    <view class="profile-hero">
      <view class="avatar-ring" :class="{ red: detail.marked }">
        <text class="av">{{ (detail.nickname || "友").slice(0, 1) }}</text>
      </view>
      <text class="name">{{ detail.nickname || "同桌牌友" }}</text>
      <view class="mark-pill" :class="{ red: detail.marked }">
        <view class="mp-dot" />
        <text class="mp-txt">
          {{ detail.marked ? "已被标记（红框）" : "未被标记（绿框）" }}
        </text>
      </view>
    </view>

    <view class="sec-head">
      <text class="sec-title">已生效风险记录（仅限以下两项）</text>
    </view>

    <ios-card v-if="shownTypes.length">
      <view v-for="(item, index) in shownTypes" :key="item.key">
        <view class="risk-row">
          <view class="risk-left">
            <text class="risk-name">{{ item.displayName }}</text>
            <text class="risk-desc">{{ item.desc }}</text>
          </view>
          <view class="count-badge">
            <text class="count-txt num-tabular">{{ item.count }} 次已生效</text>
          </view>
        </view>
        <view v-if="index < shownTypes.length - 1" class="line" />
      </view>
    </ios-card>
    <ios-card v-else>
      <view class="empty-box">
        <text class="empty-title">暂无举报详情</text>
        <text class="empty-sub">无举报不代表一定顺利，请自行判断是否继续本局。</text>
      </view>
    </ios-card>

    <ios-card class="privacy-card">
      <view class="privacy-box">
        <text class="p-item">· 仅展示经平台人工审核通过、且满 2 个不同账号计票的类型与次数</text>
        <text class="p-item">· 绝不展示跨局历史输赢流水、举报人身份、茶楼房间号与举证原图</text>
        <text class="p-item">· 不设牌品差举报；盒子牌仅代表同桌陈述有合作嫌疑</text>
      </view>
    </ios-card>

    <view v-if="!isSelf" class="pad">
      <button class="report-btn" @tap="goReport">举报该同桌用户</button>
    </view>

    <text class="disclaimer">{{ disclaimer }}</text>
  </view>
</template>

<script setup>
import { computed, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { api } from "@/utils/request";
import { reportTypeName } from "@/utils/ticket";
import { TABLE_DETAIL_DISCLAIMER } from "@/legal/content";

const shareId = ref("");
const userId = ref("");
const isSelf = ref(false);
const disclaimer = TABLE_DETAIL_DISCLAIMER;

const detail = ref({
  nickname: "",
  marked: false,
  types: []
});

onLoad(async (query) => {
  shareId.value = (query && query.shareId) || "";
  userId.value = (query && query.userId) || "";
  isSelf.value = Boolean(query && query.isSelf === "1");
  if (!shareId.value || !userId.value) {
    return;
  }
  try {
    detail.value = await api({
      url: `/matches/${shareId.value}/users/${userId.value}/report-detail`
    });
  } catch (e) {
    detail.value = {
      nickname: "牌友",
      marked: query && query.marked === "1",
      types: []
    };
  }
});

const shownTypes = computed(() =>
  (detail.value.types || [])
    .filter((t) => Number(t.count) > 0 && t.key !== "attitude")
    .map((t) => {
      const isBox =
        t.key === "box_tile" ||
        t.key === "BOX_TILE" ||
        String(t.name || "").includes("盒子");
      return {
        key: t.key,
        count: t.count,
        displayName: isBox ? "盒子牌（有合作嫌疑）" : reportTypeName("RUNAWAY"),
        desc: isBox ? "疑似与他人配合做牌、通牌" : "约定后未到场或中途离开"
      };
    })
);

function goReport() {
  uni.navigateTo({
    url: `/pages/match/report?shareId=${shareId.value}&userId=${userId.value}`
  });
}
</script>

<style lang="scss" scoped>
.page {
  padding-bottom: 40px;
}

.profile-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 26px 20px 20px;
}

.avatar-ring {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  border: 4px solid $ios-green;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: $ios-card-shadow;
}

.avatar-ring.red {
  border-color: $ios-red;
  background: #fff5f5;
}

.av {
  font-size: 30px;
  font-weight: 800;
  color: $ios-label;
}

.name {
  margin-top: 12px;
  font-size: 22px;
  font-weight: 800;
  color: $ios-label;
}

.mark-pill {
  margin-top: 8px;
  padding: 4px 12px;
  border-radius: 999px;
  background: $ios-green-soft;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.mark-pill .mp-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: $ios-green;
}

.mark-pill .mp-txt {
  font-size: 12px;
  font-weight: 700;
  color: $ios-green;
}

.mark-pill.red {
  background: $ios-red-soft;
}

.mark-pill.red .mp-dot {
  background: $ios-red;
}

.mark-pill.red .mp-txt {
  color: $ios-red;
}

.sec-head {
  margin: 0 20px 8px;
}

.sec-title {
  font-size: 13px;
  font-weight: 700;
  color: $ios-secondary;
}

.risk-row {
  padding: 14px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.risk-left {
  flex: 1;
}

.risk-name {
  display: block;
  font-size: 16px;
  font-weight: 700;
  color: $ios-label;
}

.risk-desc {
  display: block;
  margin-top: 3px;
  font-size: 12px;
  color: $ios-secondary;
}

.count-badge {
  padding: 5px 10px;
  border-radius: 9px;
  background: $ios-red-soft;
}

.count-txt {
  font-size: 13px;
  font-weight: 700;
  color: $ios-red;
}

.empty-box {
  padding: 20px 16px;
}

.empty-title {
  display: block;
  font-size: 16px;
  font-weight: 700;
  color: $ios-label;
}

.empty-sub {
  display: block;
  margin-top: 4px;
  font-size: 13px;
  color: $ios-secondary;
  line-height: 1.45;
}

.privacy-card {
  margin-top: 14px;
}

.privacy-box {
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.p-item {
  font-size: 12px;
  color: $ios-secondary;
  line-height: 1.45;
}

.line {
  height: 1px;
  margin-left: 16px;
  background: $ios-separator;
}

.pad {
  padding: 20px 16px 8px;
}

.report-btn {
  height: 50px;
  line-height: 50px;
  border-radius: 14px;
  background: #ffffff;
  border: 1.5px solid rgba(220, 38, 38, 0.35);
  color: $ios-red;
  font-size: 16px;
  font-weight: 700;
}

.disclaimer {
  display: block;
  margin: 12px 24px 0;
  font-size: 12px;
  color: $ios-tertiary;
  line-height: 1.55;
}
</style>
