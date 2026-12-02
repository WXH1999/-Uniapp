<template>
  <view class="row" hover-class="row-hover" :hover-stay-time="80" @tap="$emit('click')">
    <view class="main">
      <view class="top">
        <text class="title">{{ item.title }}</text>
        <view class="state-pill" :class="{ ended: item.ended }">
          <view class="dot" />
          <text class="state-txt">{{ item.ended ? "已结束" : "未结束" }}</text>
        </view>
      </view>

      <text class="meta">
        {{ item.ended ? `结束于 ${item.endedTimeText}` : `建局 ${item.time}` }}
      </text>

      <view class="bottom">
        <view class="avatars">
          <view
            v-for="(player, index) in item.players"
            :key="player.userId || index"
            class="av"
            :class="{ marked: player.marked }"
            :style="{ zIndex: 10 - index, marginLeft: index === 0 ? '0' : '-6px' }"
          >
            <text class="av-t">{{ player.text }}</text>
          </view>
          <text class="seat-cnt">{{ item.players.length }}/4 座</text>
        </view>
        <text v-if="item.activeTransferCount > 0" class="log-tag">
          本局 {{ item.activeTransferCount }} 笔计分
        </text>
      </view>
    </view>

    <view class="right" @tap.stop="$emit('fill')">
      <view class="score-pill" :class="view.tone">
        <text class="score-txt">{{ view.text }}</text>
      </view>
      <text v-if="view.subText" class="score-sub">{{ view.subText }}</text>
    </view>
  </view>
</template>

<script setup>
import { computed } from "vue";
import { matchScoreView } from "@/mock/data";

const props = defineProps({
  item: { type: Object, required: true }
});
defineEmits(["click", "fill", "share"]);

const view = computed(() => matchScoreView(props.item));
</script>

<style lang="scss" scoped>
.row {
  padding: 14px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  transition: background-color 0.12s ease;
}

.row-hover {
  background: rgba(15, 107, 74, 0.04);
}

.main {
  flex: 1;
  min-width: 0;
}

.top {
  display: flex;
  align-items: center;
  gap: 8px;
}

.title {
  font-size: 16px;
  font-weight: 700;
  color: $ios-label;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.state-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  background: $mj-jade-soft;
  flex-shrink: 0;
}

.state-pill .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: $mj-jade;
}

.state-pill .state-txt {
  font-size: 11px;
  font-weight: 600;
  color: $mj-jade;
}

.state-pill.ended {
  background: $ios-surface-subtle;
}

.state-pill.ended .dot {
  background: $ios-tertiary;
}

.state-pill.ended .state-txt {
  color: $ios-secondary;
}

.meta {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: $ios-secondary;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bottom {
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.avatars {
  display: flex;
  align-items: center;
}

.av {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid $ios-green;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.av.marked {
  border-color: $ios-red;
  background: #fff5f5;
}

.av-t {
  font-size: 11px;
  font-weight: 700;
  color: $ios-label;
}

.seat-cnt {
  margin-left: 8px;
  font-size: 12px;
  color: $ios-tertiary;
  font-variant-numeric: tabular-nums;
}

.log-tag {
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 6px;
  background: $ios-surface-subtle;
  color: $ios-secondary;
}

.right {
  min-height: 44px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  flex-shrink: 0;
}

.score-pill {
  padding: 6px 11px;
  border-radius: 10px;
  background: $ios-surface-subtle;
}

.score-txt {
  font-size: 14px;
  font-weight: 700;
  color: $ios-label;
  font-variant-numeric: tabular-nums;
}

.score-pill.win {
  background: $ios-green-soft;
}

.score-pill.win .score-txt {
  color: $ios-green;
}

.score-pill.lose {
  background: $ios-red-soft;
}

.score-pill.lose .score-txt {
  color: $ios-red;
}

.score-pill.draw {
  background: $ios-surface-subtle;
}

.score-pill.amber {
  background: $ios-amber-soft;
}

.score-pill.amber .score-txt {
  color: $ios-amber;
  font-size: 12px;
}

.score-pill.muted {
  background: $mj-jade-soft;
}

.score-pill.muted .score-txt {
  color: $mj-jade;
  font-size: 12px;
}

.score-sub {
  margin-top: 3px;
  font-size: 11px;
  color: $ios-tertiary;
}
</style>
