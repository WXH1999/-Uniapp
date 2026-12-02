<template>
  <view v-if="visible" class="mask" @tap="$emit('cancel')">
    <view class="sheet" @tap.stop>
      <view class="grabber" />
      <text class="title">给{{ targetName }}记分</text>

      <view class="input-box">
        <input
          class="inp"
          type="number"
          maxlength="4"
          :value="points"
          placeholder="1~9999"
          @input="onInput"
        />
        <text class="unit">分</text>
      </view>

      <button
        class="primary"
        :disabled="!target || validPoints < 1 || submitting"
        @tap="$emit('confirm')"
      >
        确认给分
      </button>
      <view class="cancel-hit" @tap="$emit('cancel')">
        <text class="cancel-t">取消</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  visible: { type: Boolean, default: false },
  target: { type: Object, default: null },
  points: { type: String, default: "" },
  submitting: { type: Boolean, default: false }
});

const emit = defineEmits(["cancel", "confirm", "update:points"]);

const targetName = computed(() => (props.target && props.target.nickname) || "对方");

const validPoints = computed(() => {
  const n = Number.parseInt(props.points, 10);
  return Number.isFinite(n) && n >= 1 && n <= 9999 ? n : 0;
});

function onInput(e) {
  const digits = String(e.detail.value || "").replace(/[^\d]/g, "").slice(0, 4);
  emit("update:points", digits);
}
</script>

<style lang="scss" scoped>
.mask {
  position: fixed;
  inset: 0;
  background: rgba(10, 22, 17, 0.5);
  display: flex;
  align-items: flex-end;
  z-index: 95;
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

.title {
  display: block;
  margin-bottom: 16px;
  text-align: center;
  font-size: 18px;
  font-weight: 700;
  color: $ios-label;
}

.input-box {
  display: flex;
  align-items: center;
  background: #ffffff;
  border-radius: 16px;
  border: 1.5px solid $mj-jade-border;
  padding: 0 16px;
  margin-bottom: 16px;
}

.inp {
  flex: 1;
  height: 54px;
  font-size: 26px;
  font-weight: 700;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.unit {
  font-size: 17px;
  font-weight: 700;
  color: $mj-jade;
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
  opacity: 0.4;
}

.cancel-hit {
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 4px;
}

.cancel-t {
  font-size: 16px;
  color: $ios-secondary;
}
</style>
