<template>
  <view class="page">
    <text class="guide">
      参加过但尚未同步或填写本局输赢的对局归为「无效对局」。确认保存后立即计入有效对局并纳入海报统计。
    </text>

    <ios-segment v-model="filter" :items="filters" />

    <ios-card v-if="filtered.length">
      <view v-for="(item, index) in filtered" :key="item.shareId">
        <ios-match-row
          :item="item"
          @click="openDetail(item.shareId)"
          @fill="openRecordSheet(item)"
        />
        <view v-if="index < filtered.length - 1" class="line" />
      </view>
    </ios-card>

    <view v-else class="empty">
      <text class="empty-t">
        {{ filter === "invalid" ? "全部对局均已保存战绩" : "暂无对应对局记录" }}
      </text>
      <text class="empty-s">点击任意对局可查看本局给分明细与桌面状态</text>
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
import { onShareAppMessage, onShow } from "@dcloudio/uni-app";
import { matchStore, refreshMatches } from "@/mock/data";
import { useMatchScore } from "@/composables/useMatchScore";

const filter = ref("all");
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

const allList = computed(() => {
  matchStore.rev;
  return matchStore.matches;
});

const filters = computed(() => [
  { label: "全部", value: "all", count: allList.value.length },
  { label: "有效", value: "valid", count: allList.value.filter((m) => m.valid).length },
  { label: "无效", value: "invalid", count: allList.value.filter((m) => !m.valid).length }
]);

const filtered = computed(() => {
  if (filter.value === "valid") return allList.value.filter((m) => m.valid);
  if (filter.value === "invalid") return allList.value.filter((m) => !m.valid);
  return allList.value;
});

onShow(() => {
  refreshMatches();
  uni.showShareMenu({
    withShareTicket: true,
    menus: ["shareAppMessage"]
  });
});

onShareAppMessage(() => {
  const first = allList.value[0];
  return {
    title: "邀你入桌看同桌标记 · 随手计分",
    path: first ? `/pages/match/detail?id=${first.shareId}` : "/pages/home/home"
  };
});

function openDetail(shareId) {
  uni.navigateTo({ url: `/pages/match/detail?id=${shareId}` });
}
</script>

<style lang="scss" scoped>
.page {
  padding: 12px 0 36px;
}

.guide {
  display: block;
  margin: 0 20px 12px;
  font-size: 12px;
  color: $ios-secondary;
  line-height: 1.5;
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
}
</style>
