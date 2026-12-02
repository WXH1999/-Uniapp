<template>
  <view class="page">
    <ios-large-title
      title="进度查询"
      caption="查看你本人提交的举报与申诉记录。待审核及未通过记录绝不对同桌展示。"
    />
    <ios-segment v-model="tab" :items="tabs" />

    <ios-card v-if="rows.length">
      <view v-for="(item, index) in rows" :key="item.id" @tap="open(item)">
        <view class="cell" hover-class="cell-hover" :hover-stay-time="70">
          <view class="main">
            <text class="title">{{ item.title }}</text>
            <text class="sub">{{ item.sub }}</text>
          </view>
          <view class="badge-pill" :class="item.tone">
            <text class="badge-txt">{{ item.statusText }}</text>
          </view>
        </view>
        <view v-if="index < rows.length - 1" class="line" />
      </view>
    </ios-card>
    <view v-else class="empty">
      <text class="empty-t">{{ emptyText }}</text>
      <text class="empty-s">{{ emptyHint }}</text>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from "vue";
import { onLoad, onShow } from "@dcloudio/uni-app";
import { api } from "@/utils/request";
import {
  appealReasonName,
  reportTypeName,
  ticketStatusName,
  ticketTone
} from "@/utils/ticket";

const tab = ref("report");
const reports = ref([]);
const appeals = ref([]);

const tabs = computed(() => [
  { label: "我的举报", value: "report", count: reports.value.length },
  { label: "我的申诉", value: "appeal", count: appeals.value.length }
]);

const rows = computed(() => {
  if (tab.value === "appeal") {
    return appeals.value.map((item) => ({
      id: item.id,
      title: appealReasonName(item.reason),
      sub: `提交于 ${formatTime(item.createdAt)}`,
      statusText: ticketStatusName(item.status, "appeal"),
      tone: ticketTone(item.status)
    }));
  }
  return reports.value.map((item) => ({
    id: item.id,
    title: reportTypeName(item.reportType),
    sub: `${item.teahouse} · ${item.roomNo} · ${formatTime(item.createdAt)}`,
    statusText: ticketStatusName(item.status, "report"),
    tone: ticketTone(item.status)
  }));
});

const emptyText = computed(() =>
  tab.value === "appeal" ? "暂无申诉记录" : "暂无举报记录"
);
const emptyHint = computed(() =>
  tab.value === "appeal"
    ? "被标记红框后可在「申诉中心」提交举证"
    : "在对局桌面点击同桌头像可提交跑路（未履约）或盒子牌（有合作嫌疑）举报"
);

onLoad((query) => {
  if (query && (query.tab === "appeal" || query.tab === "report")) {
    tab.value = query.tab;
  }
});

onShow(() => {
  load().catch(() => {});
});

async function load() {
  const [reportPage, appealPage] = await Promise.all([
    api({ url: "/reports/mine?page=0&size=50" }),
    api({ url: "/appeals/mine?page=0&size=50" })
  ]);
  reports.value = (reportPage && reportPage.records) || [];
  appeals.value = (appealPage && appealPage.records) || [];
}

function open(item) {
  if (tab.value === "appeal") {
    uni.navigateTo({ url: `/pages/mine/review-appeal?id=${item.id}` });
    return;
  }
  uni.navigateTo({ url: `/pages/mine/review-report?id=${item.id}` });
}

function formatTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}
</script>

<style lang="scss" scoped>
.page {
  padding-bottom: 36px;
}

.cell {
  padding: 14px 16px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.cell-hover {
  background: rgba(15, 107, 74, 0.04);
}

.main {
  flex: 1;
  min-width: 0;
}

.title {
  display: block;
  font-size: 16px;
  font-weight: 700;
  color: $ios-label;
}

.sub {
  display: block;
  margin-top: 3px;
  font-size: 12px;
  color: $ios-secondary;
}

.badge-pill {
  padding: 4px 10px;
  border-radius: 8px;
  background: $ios-surface-subtle;
  flex-shrink: 0;
}

.badge-txt {
  font-size: 12px;
  font-weight: 700;
  color: $ios-secondary;
}

.badge-pill.pending {
  background: $ios-amber-soft;
}

.badge-pill.pending .badge-txt {
  color: $ios-amber;
}

.badge-pill.ok {
  background: $ios-green-soft;
}

.badge-pill.ok .badge-txt {
  color: $ios-green;
}

.badge-pill.bad {
  background: $ios-red-soft;
}

.badge-pill.bad .badge-txt {
  color: $ios-red;
}

.line {
  height: 1px;
  margin-left: 16px;
  background: $ios-separator;
}

.empty {
  margin: 20px 16px;
  padding: 28px 20px;
  border-radius: 18px;
  background: #ffffff;
  border: 1px solid $ios-card-border;
  text-align: center;
}

.empty-t {
  display: block;
  font-size: 15px;
  font-weight: 700;
  color: $ios-label;
}

.empty-s {
  display: block;
  margin-top: 6px;
  font-size: 12px;
  color: $ios-secondary;
  line-height: 1.45;
}
</style>
