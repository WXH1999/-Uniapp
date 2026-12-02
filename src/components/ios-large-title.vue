<template>
  <view class="page-pad">
    <view class="top-row">
      <view class="titles">
        <text class="large-title">{{ title }}</text>
        <text v-if="caption" class="caption">{{ caption }}</text>
      </view>
      <slot name="extra" />
    </view>
  </view>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  caption: { type: String, default: "" }
});
</script>

<style lang="scss" scoped>
.page-pad {
  padding: 10px 20px 14px;
}

.top-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.titles {
  flex: 1;
  min-width: 0;
}

.large-title {
  display: block;
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.3px;
  color: $ios-label;
  line-height: 1.18;
}

.caption {
  display: block;
  margin-top: 4px;
  font-size: 13px;
  color: $ios-secondary;
  line-height: 1.4;
}
</style>
