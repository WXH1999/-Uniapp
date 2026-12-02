<template>
  <view class="page">
    <view class="doc-card">
      <text class="updated">生效与更新日期：{{ doc.updated }}</text>
      <view v-for="block in doc.sections" :key="block.heading" class="block">
        <text class="h">{{ block.heading }}</text>
        <text class="p">{{ block.body }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { legalDocs } from "@/legal/content";

const type = ref("terms");

onLoad((query) => {
  const key = (query && query.type) || "terms";
  type.value = legalDocs[key] ? key : "terms";
  uni.setNavigationBarTitle({ title: legalDocs[type.value].title });
});

const doc = computed(() => legalDocs[type.value]);
</script>

<style lang="scss" scoped>
.page {
  padding: 14px 16px 40px;
}

.doc-card {
  padding: 20px 18px;
  border-radius: 20px;
  background: #ffffff;
  border: 1px solid $ios-card-border;
}

.updated {
  display: block;
  margin-bottom: 18px;
  font-size: 12px;
  color: $ios-tertiary;
}

.block {
  margin-bottom: 18px;
}

.block:last-child {
  margin-bottom: 0;
}

.h {
  display: block;
  font-size: 16px;
  font-weight: 700;
  color: $mj-jade-deep;
  margin-bottom: 6px;
}

.p {
  display: block;
  font-size: 14px;
  color: $ios-label;
  line-height: 1.6;
}
</style>
