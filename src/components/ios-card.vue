<template>
  <view class="card" :class="{ inset, elevated }">
    <slot />
  </view>
</template>

<script setup>
defineProps({
  inset: { type: Boolean, default: true },
  elevated: { type: Boolean, default: true }
});
</script>

<style lang="scss" scoped>
.card {
  background: $ios-card;
  overflow: hidden;
  border: 1px solid $ios-card-border;
}

.elevated {
  box-shadow: $ios-card-shadow;
}

.inset {
  margin: 0 16px;
  border-radius: $ios-radius;
}
</style>
