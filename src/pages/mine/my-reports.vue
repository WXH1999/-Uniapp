<template>
  <view class="page">
    <text class="hint">正在打开进度查询</text>
  </view>
</template>

<script setup>
import { onLoad } from "@dcloudio/uni-app";

onLoad(() => {
  uni.redirectTo({ url: "/pages/mine/review?tab=report" });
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
