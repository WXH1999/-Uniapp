<template>
  <view v-if="visible" class="mask" @tap="$emit('cancel')">
    <view class="sheet" @tap.stop>
      <view class="grabber" />
      <view class="header">
        <text class="sheet-title">记录本局个人战绩</text>
        <text v-if="match" class="sheet-sub">
          {{ match.title }}
        </text>
      </view>

      <!-- 轨道一：若对局内已有给分流水，优先提供一键同步 -->
      <view v-if="hasTableScores" class="sync-box">
        <view class="sync-info">
          <text class="sync-kicker">本局桌面累计净分（{{ match.activeTransferCount }} 笔给分）</text>
          <text class="sync-score" :class="tableTone">{{ formatScore(match.myTableScore) }}</text>
        </view>
        <button class="sync-btn" :disabled="saving" @tap="$emit('sync')">
          {{ match.hasUnsyncedDiff ? "更新同步战绩" : "一键采用计分" }}
        </button>
      </view>

      <view v-if="hasTableScores" class="divider-row">
        <view class="d-line" />
        <text class="d-txt">或按线下实际清点手填</text>
        <view class="d-line" />
      </view>

      <!-- 轨道二：直接手填 赢 / 输 / 和 -->
      <view class="kind-tabs">
        <view
          class="kind-tab win"
          :class="{ active: kind === 'win' }"
          @tap="$emit('update:kind', 'win')"
        >
          <text class="kind-main">赢</text>
          <text class="kind-hint">正分 (+)</text>
        </view>
        <view
          class="kind-tab lose"
          :class="{ active: kind === 'lose' }"
          @tap="$emit('update:kind', 'lose')"
        >
          <text class="kind-main">输</text>
          <text class="kind-hint">负分 (−)</text>
        </view>
        <view
          class="kind-tab draw"
          :class="{ active: kind === 'draw' }"
          @tap="$emit('update:kind', 'draw')"
        >
          <text class="kind-main">和</text>
          <text class="kind-hint">平局 +0分</text>
        </view>
      </view>

      <template v-if="kind !== 'draw'">
        <view class="sheet-field" :class="kind">
          <text class="prefix" :class="kind">{{ kind === "win" ? "+" : "−" }}</text>
          <input
            class="sheet-input"
            type="number"
            maxlength="5"
            :value="modelValue"
            placeholder="输入正整数，如 80"
            @input="onInput"
          />
          <text class="sheet-unit">分</text>
        </view>

        <view class="quick-chips">
          <view
            v-for="preset in [20, 50, 80, 120, 200]"
            :key="preset"
            class="chip"
            @tap="$emit('update:modelValue', String(preset))"
          >
            <text class="chip-t">{{ preset }}分</text>
          </view>
        </view>
      </template>
      <view v-else class="draw-banner">
        <text class="draw-title">平局归档为 +0分</text>
        <text class="draw-sub">确认保存后，该对局同样计入你的有效对局场次</text>
      </view>

      <text class="sheet-note">只记整数娱乐分数（单位：分），不是金额。保存后纳入有效对局与海报统计。</text>

      <button class="primary" :disabled="saving" @tap="$emit('confirm')">
        保存手填战绩
      </button>
      <view class="cancel-hit" @tap="$emit('cancel')">
        <text class="sheet-cancel">取消</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed } from "vue";
import { formatScore } from "@/mock/data";

const props = defineProps({
  visible: { type: Boolean, default: false },
  match: { type: Object, default: null },
  kind: { type: String, default: "win" },
  modelValue: { type: String, default: "" },
  saving: { type: Boolean, default: false }
});

const emit = defineEmits([
  "cancel",
  "confirm",
  "sync",
  "update:modelValue",
  "update:kind"
]);

const hasTableScores = computed(
  () => Boolean(props.match && props.match.seated && props.match.activeTransferCount > 0)
);

const tableTone = computed(() => {
  if (!props.match) return "";
  if (props.match.myTableScore > 0) return "win";
  if (props.match.myTableScore < 0) return "lose";
  return "";
});

function onInput(e) {
  const digits = String(e.detail.value || "").replace(/[^\d]/g, "").slice(0, 5);
  emit("update:modelValue", digits);
}
</script>

<style lang="scss" scoped>
.mask {
  position: fixed;
  inset: 0;
  background: rgba(10, 22, 17, 0.48);
  display: flex;
  align-items: flex-end;
  z-index: 90;
}

.sheet {
  width: 100%;
  padding: 10px 18px calc(18px + env(safe-area-inset-bottom));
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

.header {
  text-align: center;
  margin-bottom: 14px;
}

.sheet-title {
  display: block;
  font-size: 18px;
  font-weight: 700;
  color: $ios-label;
}

.sheet-sub {
  display: block;
  margin-top: 4px;
  font-size: 13px;
  color: $ios-secondary;
}

.sync-box {
  padding: 14px 16px;
  border-radius: 16px;
  background: linear-gradient(135deg, #ffffff 0%, #eef6f2 100%);
  border: 1px solid $mj-jade-border;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.sync-info {
  flex: 1;
  min-width: 0;
}

.sync-kicker {
  display: block;
  font-size: 12px;
  color: $ios-secondary;
}

.sync-score {
  display: block;
  margin-top: 2px;
  font-size: 24px;
  font-weight: 700;
  color: $ios-label;
  font-variant-numeric: tabular-nums;
}

.sync-score.win {
  color: $ios-green;
}

.sync-score.lose {
  color: $ios-red;
}

.sync-btn {
  height: 42px;
  line-height: 42px;
  padding: 0 16px;
  border-radius: 12px;
  background: $mj-jade;
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  flex-shrink: 0;
}

.divider-row {
  margin: 14px 0 12px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.d-line {
  flex: 1;
  height: 1px;
  background: $ios-separator;
}

.d-txt {
  font-size: 12px;
  color: $ios-tertiary;
}

.kind-tabs {
  display: flex;
  gap: 10px;
  margin-bottom: 12px;
}

.kind-tab {
  flex: 1;
  padding: 10px 6px;
  border-radius: 14px;
  background: #ffffff;
  border: 1.5px solid $ios-card-border;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.kind-tab.win.active {
  border-color: $ios-green;
  background: $ios-green-soft;
}

.kind-tab.lose.active {
  border-color: $ios-red;
  background: $ios-red-soft;
}

.kind-tab.draw.active {
  border-color: $mj-jade;
  background: $mj-jade-soft;
}

.kind-main {
  font-size: 17px;
  font-weight: 700;
  color: $ios-label;
}

.kind-hint {
  margin-top: 2px;
  font-size: 11px;
  color: $ios-secondary;
}

.sheet-field {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
  background: #ffffff;
  border-radius: 16px;
  border: 1.5px solid $ios-card-border;
  padding: 0 16px;
}

.sheet-field.win {
  border-color: rgba(22, 163, 74, 0.35);
}

.sheet-field.lose {
  border-color: rgba(220, 38, 38, 0.35);
}

.prefix {
  font-size: 24px;
  font-weight: 700;
  color: $ios-label;
}

.prefix.win {
  color: $ios-green;
}

.prefix.lose {
  color: $ios-red;
}

.sheet-input {
  flex: 1;
  height: 54px;
  padding: 0 10px;
  background: transparent;
  font-size: 24px;
  font-weight: 700;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.sheet-unit {
  font-size: 17px;
  font-weight: 600;
  color: $ios-secondary;
}

.quick-chips {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 14px;
}

.chip {
  flex: 1;
  height: 36px;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid $ios-card-border;
  display: flex;
  align-items: center;
  justify-content: center;
}

.chip-t {
  font-size: 13px;
  font-weight: 600;
  color: $ios-secondary;
  font-variant-numeric: tabular-nums;
}

.draw-banner {
  padding: 16px;
  margin-bottom: 14px;
  border-radius: 16px;
  background: #ffffff;
  border: 1px solid $ios-card-border;
  text-align: center;
}

.draw-title {
  display: block;
  font-size: 16px;
  font-weight: 700;
  color: $ios-label;
}

.draw-sub {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: $ios-secondary;
}

.sheet-note {
  display: block;
  margin-bottom: 14px;
  text-align: center;
  font-size: 12px;
  color: $ios-secondary;
  line-height: 1.45;
}

.primary {
  height: 50px;
  line-height: 50px;
  border-radius: 14px;
  background: $mj-jade;
  color: #ffffff;
  font-size: 16px;
  font-weight: 600;
}

.primary[disabled] {
  opacity: 0.45;
}

.cancel-hit {
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 4px;
}

.sheet-cancel {
  font-size: 16px;
  color: $ios-secondary;
}
</style>
