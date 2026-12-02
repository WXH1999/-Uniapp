<template>
  <view
    class="row"
    :hover-class="clickable ? 'row-hover' : 'none'"
    :hover-stay-time="80"
    @tap="$emit('click')"
  >
    <view class="left">
      <text class="label" :class="{ destructive }">{{ title }}</text>
      <text v-if="subtitle" class="sub">{{ subtitle }}</text>
    </view>
    <view class="right">
      <slot name="right">
        <text v-if="value" class="value" :class="valueTone">{{ value }}</text>
      </slot>
      <text v-if="showArrow" class="chevron" aria-hidden="true">›</text>
    </view>
  </view>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: "" },
  value: { type: String, default: "" },
  valueTone: { type: String, default: "" },
  showArrow: { type: Boolean, default: true },
  clickable: { type: Boolean, default: true },
  destructive: { type: Boolean, default: false }
});
defineEmits(["click"]);
</script>

<style lang="scss" scoped>
.row {
  min-height: 50px;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  transition: background-color 0.12s ease;
}

.row-hover {
  background: rgba(15, 107, 74, 0.05);
}

.left {
  flex: 1;
  min-width: 0;
}

.label {
  display: block;
  font-size: 16px;
  font-weight: 500;
  color: $ios-label;
}

.sub {
  display: block;
  margin-top: 2px;
  font-size: 12px;
  color: $ios-secondary;
  line-height: 1.4;
}

.destructive {
  color: $ios-red;
  font-weight: 600;
}

.right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.value {
  font-size: 15px;
  color: $ios-secondary;
  font-variant-numeric: tabular-nums;
}

.value.jade {
  color: $mj-jade;
  font-weight: 600;
}

.value.win {
  color: $ios-green;
  font-weight: 600;
}

.value.lose {
  color: $ios-red;
  font-weight: 600;
}

.value.amber {
  color: $ios-amber;
  font-weight: 600;
}

.chevron {
  font-size: 20px;
  color: $ios-tertiary;
  line-height: 1;
}
</style>
