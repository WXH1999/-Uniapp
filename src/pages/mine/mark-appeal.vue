<template>
  <view class="page">
    <text class="hint">正在打开申诉中心</text>
  </view>
</template>

<script setup>
import { onLoad } from "@dcloudio/uni-app";

onLoad(() => {
  uni.redirectTo({ url: "/pages/mine/appeal" });
});
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

.hint {
  font-size: 14px;
  color: $ios-secondary;
}
</style>
