<template>
  <view class="page">
    <view v-if="item" class="head">
      <text class="kind">{{ appealReasonName(item.reason) }}</text>
      <view class="status-pill" :class="ticketTone(item.status)">
        <text class="sp-txt">{{ ticketStatusName(item.status, "appeal") }}</text>
      </view>
    </view>

    <ios-card v-if="item">
      <ios-row
        title="当前状态"
        :value="ticketStatusName(item.status, 'appeal')"
        :show-arrow="false"
        :clickable="false"
      />
      <view v-if="item.rejectReason" class="line" />
      <ios-row
        v-if="item.rejectReason"
        title="处理说明"
        :value="item.rejectReason"
        :show-arrow="false"
        :clickable="false"
      />
    </ios-card>

    <text class="hint">
      申诉期间红框不摘除，不向同桌提示正在申诉。审核成立后将撤销对应有效票效力并重新计算框色。
    </text>

    <view v-if="item && item.status === 'PENDING'" class="pad">
      <button class="ghost" @tap="withdraw">撤回申诉并退回年度次数</button>
    </view>
  </view>
</template>

<script setup>
import { ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { api } from "@/utils/request";
import { appealReasonName, ticketStatusName, ticketTone } from "@/utils/ticket";

const id = ref("");
const item = ref(null);

onLoad(async (query) => {
  id.value = (query && query.id) || "";
  if (!id.value) return;
  item.value = await api({ url: `/appeals/mine/${id.value}` });
});

function withdraw() {
  uni.showModal({
    title: "撤回申诉？",
    content: "审核尚未开始前主动撤回，将退回本次申诉年度配额。",
    confirmColor: "#0F6B4A",
    success: async (res) => {
      if (!res.confirm) return;
      await api({ url: `/appeals/${id.value}/withdraw`, method: "POST" });
      uni.showToast({ title: "已撤回，配额已退回", icon: "none" });
      item.value = await api({ url: `/appeals/mine/${id.value}` });
    }
  });
}
</script>

<style lang="scss" scoped>
.page {
  padding: 16px 0 36px;
}

.head {
  margin: 4px 20px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.kind {
  font-size: 22px;
  font-weight: 800;
  color: $ios-label;
}

.status-pill {
  padding: 5px 12px;
  border-radius: 999px;
  background: $ios-surface-subtle;
}

.sp-txt {
  font-size: 12px;
  font-weight: 700;
  color: $ios-secondary;
}

.status-pill.pending {
  background: $ios-amber-soft;
}
.status-pill.pending .sp-txt {
  color: $ios-amber;
}
.status-pill.ok {
  background: $ios-green-soft;
}
.status-pill.ok .sp-txt {
  color: $ios-green;
}
.status-pill.bad {
  background: $ios-red-soft;
}
.status-pill.bad .sp-txt {
  color: $ios-red;
}

.line {
  height: 1px;
  margin-left: 16px;
  background: $ios-separator;
}

.hint {
  display: block;
  margin: 14px 20px 0;
  font-size: 12px;
  color: $ios-secondary;
  line-height: 1.5;
}

.pad {
  padding: 18px 16px;
}

.ghost {
  height: 48px;
  line-height: 48px;
  border-radius: 14px;
  background: #ffffff;
  border: 1px solid $mj-jade-border;
  color: $mj-jade;
  font-size: 15px;
  font-weight: 700;
}
</style>
