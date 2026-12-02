<template>
  <view class="page">
    <view v-if="item" class="head">
      <text class="kind">{{ reportTypeName(item.reportType) }}</text>
      <view class="status-pill" :class="ticketTone(item.status)">
        <text class="sp-txt">{{ ticketStatusName(item.status, "report") }}</text>
      </view>
    </view>

    <ios-card v-if="item">
      <ios-row title="茶楼 / 地点" :value="item.teahouse" :show-arrow="false" :clickable="false" />
      <view class="line" />
      <ios-row title="房间 / 桌号" :value="item.roomNo" :show-arrow="false" :clickable="false" />
      <view class="line" />
      <ios-row title="补充说明" :value="item.note || '未填写'" :show-arrow="false" :clickable="false" />
    </ios-card>

    <ios-card v-if="item && item.rejectReason" class="reject-card">
      <view class="reject-box">
        <text class="rj-title">未通过原因</text>
        <text class="rj-body">{{ item.rejectReason }}</text>
      </view>
    </ios-card>

    <text class="hint">
      待审核阶段及未通过记录绝不对同桌展示。审核通过后计 1 张有效票（同一手机号对同一对象只计 1 票），累计满 2 个不同账号有效票后对方变为红框。
    </text>
  </view>
</template>

<script setup>
import { ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { api } from "@/utils/request";
import { reportTypeName, ticketStatusName, ticketTone } from "@/utils/ticket";

const item = ref(null);

onLoad(async (query) => {
  const id = query && query.id;
  if (!id) return;
  item.value = await api({ url: `/reports/mine/${id}` });
});
</script>

<style lang="scss" scoped>
.page {
  padding: 16px 0 36px;
}

.head {
  margin: 4px 20px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.kind {
  font-size: 22px;
  font-weight: 800;
  color: $ios-label;
}

.status-pill {
  padding: 5px 12px;
  border-radius: 999px;
  background: $ios-surface-subtle;
}

.sp-txt {
  font-size: 12px;
  font-weight: 700;
  color: $ios-secondary;
}

.status-pill.pending {
  background: $ios-amber-soft;
}
.status-pill.pending .sp-txt {
  color: $ios-amber;
}
.status-pill.ok {
  background: $ios-green-soft;
}
.status-pill.ok .sp-txt {
  color: $ios-green;
}
.status-pill.bad {
  background: $ios-red-soft;
}
.status-pill.bad .sp-txt {
  color: $ios-red;
}

.reject-card {
  margin-top: 14px;
}

.reject-box {
  padding: 14px 16px;
}

.rj-title {
  display: block;
  font-size: 13px;
  font-weight: 700;
  color: $ios-red;
}

.rj-body {
  display: block;
  margin-top: 4px;
  font-size: 14px;
  color: $ios-label;
}

.line {
  height: 1px;
  margin-left: 16px;
  background: $ios-separator;
}

.hint {
  display: block;
  margin: 14px 20px 0;
  font-size: 12px;
  color: $ios-secondary;
  line-height: 1.5;
}
</style>
