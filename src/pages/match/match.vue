<template>
  <view class="page">
    <ios-large-title
      title="对局"
      caption="建局拉人看同桌绿/红框 · 桌面记谁给谁多少分 · 静默4小时自动收局"
    />

    <!-- 顶部主操作双按钮 -->
    <view class="hero-actions">
      <button class="create-btn" :disabled="creating" @tap="createRoom">
        <text class="cb-plus">+</text>
        <text class="cb-txt">{{ creating ? "正在创建…" : "创建对局" }}</text>
      </button>
      <button class="join-btn" @tap="openJoinModal">
        <text class="jb-txt">口令/分享码入桌</text>
      </button>
    </view>

    <view class="list-head">
      <text class="lh-title">我参与的对局</text>
      <text class="lh-note">有效/无效仅取决于本人是否保存战绩</text>
    </view>

    <ios-segment v-model="filter" :items="filterItems" />

    <ios-card v-if="filtered.length">
      <view v-for="(item, index) in filtered" :key="item.shareId">
        <ios-match-row
          :item="item"
          @click="openDetail(item.shareId)"
          @fill="openRecordSheet(item)"
        />
        <view v-if="index < filtered.length - 1" class="line" />
      </view>
    </ios-card>

    <view v-else class="empty-card">
      <view class="empty-icon" aria-hidden="true">
        <view class="ei-dot" />
        <view class="ei-dot" />
        <view class="ei-dot" />
        <view class="ei-dot" />
      </view>
      <text class="empty-t">
        {{
          filter === "valid"
            ? "还没有已归档的有效对局"
            : filter === "invalid"
            ? "没有待填写战绩的对局"
            : "还没有参与过对局"
        }}
      </text>
      <text class="empty-s">
        {{
          filter === "invalid"
            ? "你参加过的对局都已归档为有效战绩"
            : "点击上方「创建对局」发给牌友，入桌先看框色再计分"
        }}
      </text>
    </view>

    <!-- 输入分享码入局弹层 -->
    <view v-if="joinVisible" class="mask" @tap="joinVisible = false">
      <view class="sheet" @tap.stop>
        <view class="grabber" />
        <text class="s-title">输入分享码查看牌桌</text>
        <text class="s-sub">输入好友发来的分享码（如 882910），先看同桌标记再入座</text>

        <view class="field">
          <text class="f-label">分享码</text>
          <input
            class="f-inp num-tabular"
            maxlength="32"
            :value="joinCode"
            placeholder="输入 6 位或完整分享码"
            @input="joinCode = $event.detail.value"
          />
        </view>

        <button class="primary" :disabled="!joinCode.trim()" @tap="confirmJoinCode">
          进入对局桌面
        </button>
        <view class="cancel-hit" @tap="joinVisible = false">
          <text class="cancel-t">取消</text>
        </view>
      </view>
    </view>

    <ios-score-sheet
      :visible="sheetVisible"
      :match="targetMatch"
      :kind="resultKind"
      :model-value="amount"
      :saving="saving"
      @update:kind="resultKind = $event"
      @update:model-value="amount = $event"
      @sync="confirmSyncTable"
      @confirm="confirmManual"
      @cancel="closeRecordSheet"
    />
  </view>
</template>

<script setup>
import { computed, ref } from "vue";
import { onShareAppMessage, onShow } from "@dcloudio/uni-app";
import { matchStore, refreshMatches } from "@/mock/data";
import { useMatchScore } from "@/composables/useMatchScore";
import { api } from "@/utils/request";
import { ensureLoggedIn } from "@/utils/auth";

const filter = ref("all");
const joinVisible = ref(false);
const joinCode = ref("");
const creating = ref(false);

const {
  sheetVisible,
  targetMatch,
  resultKind,
  amount,
  saving,
  openRecordSheet,
  closeRecordSheet,
  confirmSyncTable,
  confirmManual
} = useMatchScore();

const allMatches = computed(() => {
  matchStore.rev;
  return matchStore.matches;
});

const validMatches = computed(() => allMatches.value.filter((m) => m.valid));
const invalidMatches = computed(() => allMatches.value.filter((m) => !m.valid));

const filterItems = computed(() => [
  { label: "全部", value: "all", count: allMatches.value.length },
  { label: "有效", value: "valid", count: validMatches.value.length },
  { label: "无效", value: "invalid", count: invalidMatches.value.length }
]);

const filtered = computed(() => {
  if (filter.value === "valid") return validMatches.value;
  if (filter.value === "invalid") return invalidMatches.value;
  return allMatches.value;
});

onShow(() => {
  refreshMatches();
  uni.showShareMenu({
    withShareTicket: true,
    menus: ["shareAppMessage"]
  });
});

onShareAppMessage(() => {
  const first = allMatches.value[0];
  const id = first ? first.shareId : "";
  return {
    title: "邀你入桌看同桌标记 · 随手计分",
    path: id ? `/pages/match/detail?id=${id}` : "/pages/home/home"
  };
});

async function createRoom() {
  if (!ensureLoggedIn("创建对局需绑定手机号")) {
    return;
  }
  if (creating.value) {
    return;
  }
  creating.value = true;
  try {
    const data = await api({ url: "/matches", method: "POST" });
    await refreshMatches();
    uni.navigateTo({ url: `/pages/match/detail?id=${data.shareId}` });
  } finally {
    creating.value = false;
  }
}

function openJoinModal() {
  if (!ensureLoggedIn("加入对局需绑定手机号")) {
    return;
  }
  joinCode.value = "";
  joinVisible.value = true;
}

function confirmJoinCode() {
  const raw = joinCode.value.trim();
  const matched = raw.match(/id=([A-Za-z0-9_-]+)/);
  const code = matched ? matched[1] : raw;
  if (!code) {
    return;
  }
  joinVisible.value = false;
  uni.navigateTo({ url: `/pages/match/detail?id=${encodeURIComponent(code)}` });
}

function openDetail(shareId) {
  uni.navigateTo({ url: `/pages/match/detail?id=${shareId}` });
}
</script>

<style lang="scss" scoped>
.page {
  padding-bottom: 36px;
}

.hero-actions {
  margin: 0 16px 20px;
  display: flex;
  gap: 10px;
}

.create-btn {
  flex: 1.35;
  height: 50px;
  border-radius: 15px;
  background: linear-gradient(145deg, $mj-jade 0%, $mj-jade-deep 100%);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  box-shadow: 0 6px 16px rgba(15, 107, 74, 0.2);
}

.create-btn[disabled] {
  opacity: 0.6;
}

.cb-plus {
  font-size: 20px;
  font-weight: 700;
  line-height: 1;
}

.cb-txt {
  font-size: 16px;
  font-weight: 700;
}

.join-btn {
  flex: 1;
  height: 50px;
  border-radius: 15px;
  background: #ffffff;
  border: 1px solid $mj-jade-border;
  display: flex;
  align-items: center;
  justify-content: center;
}

.jb-txt {
  font-size: 14px;
  font-weight: 600;
  color: $mj-jade;
}

.list-head {
  margin: 0 20px 8px;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.lh-title {
  font-size: 14px;
  font-weight: 700;
  color: $ios-secondary;
}

.lh-note {
  font-size: 11px;
  color: $ios-tertiary;
}

.line {
  height: 1px;
  margin-left: 16px;
  background: $ios-separator;
}

.empty-card {
  margin: 12px 16px;
  padding: 36px 24px;
  border-radius: 20px;
  background: #ffffff;
  border: 1px solid $ios-card-border;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.empty-icon {
  width: 44px;
  height: 44px;
  padding: 11px;
  border-radius: 14px;
  background: $mj-jade-soft;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.ei-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: $mj-jade;
}

.empty-t {
  font-size: 16px;
  font-weight: 700;
  color: $ios-label;
}

.empty-s {
  margin-top: 6px;
  font-size: 13px;
  color: $ios-secondary;
  line-height: 1.45;
}

.mask {
  position: fixed;
  inset: 0;
  background: rgba(10, 22, 17, 0.48);
  display: flex;
  align-items: flex-end;
  z-index: 88;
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

.s-title {
  display: block;
  text-align: center;
  font-size: 18px;
  font-weight: 700;
  color: $ios-label;
}

.s-sub {
  display: block;
  margin: 4px 0 14px;
  text-align: center;
  font-size: 12px;
  color: $ios-secondary;
}

.field {
  height: 48px;
  padding: 0 14px;
  margin-bottom: 10px;
  border-radius: 14px;
  background: #ffffff;
  border: 1px solid $ios-card-border;
  display: flex;
  align-items: center;
}

.f-label {
  width: 72px;
  font-size: 14px;
  font-weight: 600;
  color: $ios-secondary;
}

.f-inp {
  flex: 1;
  height: 48px;
  font-size: 15px;
  color: $ios-label;
}

.primary {
  margin-top: 6px;
  height: 50px;
  line-height: 50px;
  border-radius: 14px;
  background: $mj-jade;
  color: #ffffff;
  font-size: 16px;
  font-weight: 600;
}

.primary[disabled] {
  opacity: 0.42;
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
