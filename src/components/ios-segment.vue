<template>
  <view class="seg">
    <view
      v-for="item in items"
      :key="item.value"
      class="item"
      :class="{ active: modelValue === item.value }"
      @tap="$emit('update:modelValue', item.value)"
    >
      <text class="txt" :class="{ active: modelValue === item.value }">
        {{ item.label }}
      </text>
      <text v-if="item.count !== undefined" class="cnt" :class="{ active: modelValue === item.value }">
        {{ item.count }}
      </text>
    </view>
  </view>
</template>

<script setup>
defineProps({
  modelValue: { type: String, required: true },
  items: { type: Array, required: true }
});
defineEmits(["update:modelValue"]);
</script>

<style lang="scss" scoped>
.seg {
  margin: 0 16px 12px;
  padding: 3px;
  display: flex;
  background: $ios-surface-subtle;
  border-radius: 12px;
  border: 1px solid rgba(17, 25, 21, 0.05);
}

.item {
  flex: 1;
  min-height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border-radius: 9px;
  transition: background-color 0.16s ease;
}

.item.active {
  background: #ffffff;
  box-shadow: 0 1px 4px rgba(12, 32, 24, 0.08);
}

.txt {
  font-size: 13px;
  font-weight: 500;
  color: $ios-secondary;
}

.txt.active {
  color: $mj-jade;
  font-weight: 600;
}

.cnt {
  font-size: 11px;
  font-weight: 600;
  color: $ios-tertiary;
  font-variant-numeric: tabular-nums;
}

.cnt.active {
  color: $mj-jade;
}
</style>
