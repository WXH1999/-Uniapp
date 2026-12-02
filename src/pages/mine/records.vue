<template>
  <view class="page">
    <text class="hint">严格只统计本人已确认保存战绩的有效对局。分数单位固定为「分」，不涉及金额。</text>
    <ios-segment v-model="mode" :items="modes" />

    <view v-if="mode !== 'all'" class="nav">
      <view class="nav-hit" @tap="shift(-1)">
        <text class="nav-btn">‹</text>
      </view>
      <text class="nav-label">{{ label }}</text>
      <view class="nav-hit" @tap="shift(1)">
        <text class="nav-btn" :class="{ disabled: atLatest }">›</text>
      </view>
    </view>

    <ios-card>
      <view class="stats">
        <view class="stat">
          <text class="num num-tabular" :class="netClass">{{ netText }}</text>
          <text class="lab">净分</text>
        </view>
        <view class="stat">
          <text class="num num-tabular">{{ summary.count }}</text>
          <text class="lab">有效场次</text>
        </view>
        <view class="stat">
          <text class="num num-tabular win">{{ summary.win }}</text>
          <text class="lab">赢</text>
        </view>
        <view class="stat">
          <text class="num num-tabular lose">{{ summary.lose }}</text>
          <text class="lab">输</text>
        </view>
        <view class="stat">
          <text class="num num-tabular">{{ summary.draw }}</text>
          <text class="lab">和</text>
        </view>
      </view>
    </ios-card>

    <!-- 胜负筛选胶囊 -->
    <view class="filter-chips">
      <view
        v-for="f in outcomeFilters"
        :key="f.value"
        class="f-chip"
        :class="{ active: outcome === f.value }"
        @tap="outcome = f.value"
      >
        <text class="f-chip-txt">{{ f.label }}</text>
      </view>
    </view>

    <ios-card v-if="displayRows.length">
      <view v-for="(item, index) in displayRows" :key="item.shareId">
        <view class="row" hover-class="row-hover" :hover-stay-time="70" @tap="openDetail(item.shareId)">
          <view class="r-left">
            <view class="r-title-line">
              <text class="r-title">{{ item.title }}</text>
              <text class="src-tag">{{ item.recordSource === "SYNC" ? "计分同步" : "手填" }}</text>
            </view>
            <text class="r-sub">
              {{ item.time }} · {{ item.players.length }}/4 座
            </text>
          </view>
          <text
            class="score num-tabular"
            :class="item.score > 0 ? 'win' : item.score < 0 ? 'lose' : 'draw'"
          >
            {{ formatScore(item.score) }}
          </text>
        </view>
        <view v-if="index < displayRows.length - 1" class="line" />
      </view>
    </ios-card>

    <view v-else class="empty">
      <text class="empty-t">该时间段暂无符合筛选的有效对局</text>
      <text class="empty-s">前往「我的对局」将参加过的对局同步或手填输赢后即会展示在此</text>
    </view>
  </view>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { onShow } from "@dcloudio/uni-app";
import {
  addDays,
  addMonths,
  formatScore,
  isCurrentPeriod,
  matchesInPeriod,
  periodLabel,
  refreshMatches,
  startOfMonth,
  startOfWeek,
  summarizeScores
} from "@/mock/data";

const mode = ref("all");
const outcome = ref("all");
const cursor = ref(startOfWeek(new Date()));

const modes = [
  { label: "全部", value: "all" },
  { label: "按月", value: "month" },
  { label: "按周", value: "week" }
];

const outcomeFilters = [
  { label: "全部结果", value: "all" },
  { label: "只看赢", value: "win" },
  { label: "只看输", value: "lose" },
  { label: "只看和", value: "draw" }
];

onShow(() => {
  refreshMatches();
});

watch(mode, (value) => {
  const now = new Date();
  cursor.value = value === "month" ? startOfMonth(now) : startOfWeek(now);
});

const label = computed(() => periodLabel(mode.value, cursor.value));
const atLatest = computed(() => isCurrentPeriod(mode.value, cursor.value));
const rows = computed(() => matchesInPeriod(mode.value, cursor.value));
const summary = computed(() => summarizeScores(rows.value));

const displayRows = computed(() => {
  if (outcome.value === "win") return rows.value.filter((r) => r.score > 0);
  if (outcome.value === "lose") return rows.value.filter((r) => r.score < 0);
  if (outcome.value === "draw") return rows.value.filter((r) => r.score === 0);
  return rows.value;
});

const netText = computed(() => formatScore(summary.value.net) || "+0分");
const netClass = computed(() => {
  if (summary.value.net > 0) return "win";
  if (summary.value.net < 0) return "lose";
  return "";
});

function shift(step) {
  if (step > 0 && atLatest.value) return;
  if (mode.value === "month") {
    cursor.value = addMonths(cursor.value, step);
    return;
  }
  cursor.value = addDays(cursor.value, step * 7);
}

function openDetail(id) {
  uni.navigateTo({ url: `/pages/match/detail?id=${id}` });
}
</script>

<style lang="scss" scoped>
.page {
  padding: 12px 0 36px;
}

.hint {
  display: block;
  margin: 0 20px 12px;
  font-size: 12px;
  color: $ios-secondary;
  line-height: 1.45;
}

.nav {
  margin: 0 16px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.nav-hit {
  width: 44px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.nav-btn {
  font-size: 26px;
  color: $mj-jade;
  line-height: 1;
}

.nav-btn.disabled {
  color: $ios-tertiary;
}

.nav-label {
  flex: 1;
  text-align: center;
  font-size: 15px;
  font-weight: 700;
  color: $ios-label;
}

.stats {
  display: flex;
  padding: 18px 6px;
}

.stat {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.num {
  font-size: 19px;
  font-weight: 800;
  color: $ios-label;
}

.num.win {
  color: $ios-green;
}

.num.lose {
  color: $ios-red;
}

.lab {
  margin-top: 4px;
  font-size: 11px;
  color: $ios-secondary;
}

.filter-chips {
  margin: 16px 16px 10px;
  display: flex;
  gap: 8px;
}

.f-chip {
  height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  background: #ffffff;
  border: 1px solid $ios-card-border;
  display: inline-flex;
  align-items: center;
}

.f-chip.active {
  background: $mj-jade;
  border-color: $mj-jade;
}

.f-chip-txt {
  font-size: 12px;
  font-weight: 600;
  color: $ios-secondary;
}

.f-chip.active .f-chip-txt {
  color: #ffffff;
}

.row {
  padding: 13px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.row-hover {
  background: rgba(15, 107, 74, 0.04);
}

.r-left {
  flex: 1;
  min-width: 0;
}

.r-title-line {
  display: flex;
  align-items: center;
  gap: 6px;
}

.r-title {
  font-size: 15px;
  font-weight: 700;
  color: $ios-label;
}

.src-tag {
  padding: 1px 6px;
  border-radius: 5px;
  background: $ios-surface-subtle;
  font-size: 10px;
  color: $ios-secondary;
}

.r-sub {
  display: block;
  margin-top: 3px;
  font-size: 12px;
  color: $ios-secondary;
}

.score {
  font-size: 17px;
  font-weight: 800;
}

.score.win {
  color: $ios-green;
}

.score.lose {
  color: $ios-red;
}

.score.draw {
  color: $ios-label;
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
