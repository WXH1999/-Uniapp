<template>
  <view class="page">
    <!-- 顶部牌局信息与自动收局状态栏 -->
    <view class="top-meta">
      <view class="meta-left">
        <text class="m-title">{{ match.title || "线下牌局" }}</text>
        <text class="m-sub">
          房号 {{ shareId }} · {{ match.seatedCount }}/4 入座{{ match.ended ? " · 已结束" : "" }}
        </text>
      </view>
      <view class="code-chip" @tap="copyShareCode">
        <text class="code-txt">复制房号</text>
      </view>
    </view>

    <view class="seat-bar">
      <view
        v-for="(seat, index) in seats"
        :key="seat.userId || 'empty-' + index"
        class="seat-cell"
      >
        <template v-if="!seat.empty">
          <view
            class="avatar-hit"
            @tap="onSeatTap(seat)"
            @longpress="onSeatLongPress(seat)"
          >
            <view class="avatar-ring" :class="seat.marked ? 'red' : 'green'">
              <text class="av-char">{{ seat.avatarText }}</text>
            </view>
            <view v-if="isMe(seat)" class="me-tag">
              <text class="me-tag-txt">我</text>
            </view>
          </view>
          <text class="seat-name">{{ seat.nickname }}</text>
          <text
            v-if="scoreMode === 'all' || isMe(seat)"
            class="seat-score num-tabular"
            :class="seat.score > 0 ? 'pos' : seat.score < 0 ? 'neg' : 'zero'"
          >
            {{ formatScore(seat.score) }}
          </text>
          <text v-else class="seat-score hidden">—</text>
        </template>
        <template v-else>
          <view class="empty-seat">
            <text class="empty-plus">+</text>
          </view>
          <text class="seat-name muted">空位</text>
        </template>
      </view>
    </view>

    <!-- 计分显示模式：只显示自己 / 显示全部 -->
    <ios-segment
      :model-value="scoreMode"
      :items="scoreModeItems"
      @update:model-value="onScoreModeChange"
    />

    <!-- 本局给分明细 -->
    <view class="sec-head">
      <text class="sec-title">
        {{ scoreMode === "self" ? "本局计分明细（仅显示自己相关）" : "本局计分明细（仅同桌可见）" }}
      </text>
      <text class="sec-sub">
        {{
          scoreMode === "self"
            ? `与我相关 ${myActiveTransferCount} 笔有效给分`
            : `共 ${match.activeTransferCount} 笔有效给分`
        }}
      </text>
    </view>

    <ios-card v-if="visibleTransfers.length">
      <view v-for="(log, idx) in visibleTransfers" :key="log.id">
        <view class="log-row" :class="{ revoked: log.revoked }">
          <text class="log-time num-tabular">{{ log.timeText }}</text>
          <view class="log-body">
            <text class="log-actor">{{ log.fromNickname }}</text>
            <text class="log-verb">给</text>
            <text class="log-actor">{{ log.toNickname }}</text>
            <text class="log-pts num-tabular">{{ log.points }}分</text>
          </view>
          <view
            v-if="log.canRevoke"
            class="revoke-btn"
            @tap="confirmRevoke(log)"
          >
            <text class="revoke-txt">撤回</text>
          </view>
          <text v-else-if="log.revoked" class="revoked-tag">已撤回</text>
        </view>
        <view v-if="idx < visibleTransfers.length - 1" class="line" />
      </view>
    </ios-card>
    <ios-card v-else>
      <view class="log-empty">
        <text class="le-title">
          {{
            scoreMode === "self" && match.transfers && match.transfers.length
              ? "暂无与你相关的计分记录"
              : "本局暂无给分记录"
          }}
        </text>
        <text class="le-sub">
          {{
            scoreMode === "self" && match.transfers && match.transfers.length
              ? "当前为「只显示自己」模式，切换为「显示全部」可查看同桌所有给分，或点同桌头像给分。"
              : "点同桌头像即可给分。长按头像可举报。"
          }}
        </text>
      </view>
    </ios-card>

    <text class="foot-note">{{ complianceNote }}</text>

    <!-- 给分弹层 -->
    <mj-transfer-sheet
      :visible="transferVisible"
      :target="selectedTarget"
      :points="transferPoints"
      :submitting="transferring"
      @update:points="transferPoints = $event"
      @confirm="submitTransfer"
      @cancel="transferVisible = false"
    />

  </view>
</template>

<script setup>
import { computed, ref } from "vue";
import { onLoad, onShareAppMessage, onShow } from "@dcloudio/uni-app";
import { formatScore, normalizeMatch, refreshMatches } from "@/mock/data";
import { demoState, isDemoEnabled } from "@/mock/demo";
import { api } from "@/utils/request";
import { ensureLoggedIn, getCachedUser, isLoggedIn, setCachedUser } from "@/utils/auth";
import {
  filterTransfersByMode,
  getScoreViewMode,
  isTransferRelatedToUser,
  SCORE_VIEW_MODES,
  setScoreViewMode
} from "@/utils/scoreMode";
import { SCORE_COMPLIANCE_NOTE } from "@/legal/content";

function resolveInitialMeId() {
  const cachedId = Number(getCachedUser().userId);
  if (Number.isFinite(cachedId) && cachedId > 0) {
    return cachedId;
  }
  return isDemoEnabled() ? Number(demoState.me.userId || 1) : null;
}

const shareId = ref("");
const rawServer = ref(null);
const meId = ref(resolveInitialMeId());
const myNickname = ref(getCachedUser().nickname || "我");
const complianceNote = SCORE_COMPLIANCE_NOTE;
const joining = ref(false);
const loginPrompted = ref(false);
const scoreMode = ref(getScoreViewMode());

const transferVisible = ref(false);
const selectedTargetId = ref(null);
const transferPoints = ref("");
const transferring = ref(false);

const match = computed(() => {
  if (!rawServer.value) {
    return normalizeMatch({ shareId: shareId.value, seats: [] });
  }
  return normalizeMatch(rawServer.value);
});

const seats = computed(() => match.value.seats || []);

const myActiveTransferCount = computed(() =>
  (match.value.transfers || []).filter(
    (t) => !t.revoked && isTransferRelatedToUser(t, meId.value)
  ).length
);

const visibleTransfers = computed(() =>
  filterTransfersByMode(match.value.transfers, scoreMode.value, meId.value)
);

const scoreModeItems = computed(() => [
  { label: "只显示自己", value: SCORE_VIEW_MODES.SELF, count: myActiveTransferCount.value },
  { label: "显示全部", value: SCORE_VIEW_MODES.ALL, count: match.value.activeTransferCount }
]);

const selectedTarget = computed(() =>
  seats.value.find(
    (s) => !s.empty && Number(s.userId) === Number(selectedTargetId.value)
  ) || null
);

function isMe(seat) {
  return !seat.empty && meId.value !== null && Number(seat.userId) === Number(meId.value);
}

function onScoreModeChange(mode) {
  scoreMode.value = setScoreViewMode(mode);
}

async function syncCurrentUser() {
  if (!isLoggedIn()) {
    if (isDemoEnabled()) {
      meId.value = Number(demoState.me.userId || 1);
      myNickname.value = demoState.me.nickname || "我";
    } else {
      meId.value = null;
    }
    return;
  }
  try {
    const me = await api({ url: "/users/me" });
    if (me && me.userId) {
      meId.value = Number(me.userId);
      myNickname.value = me.nickname || "我";
      setCachedUser(me);
    }
  } catch (e) {
    // ignore
  }
}

async function loadTable() {
  if (!shareId.value) {
    return;
  }
  await syncCurrentUser();
  let data = await api({ url: `/matches/${shareId.value}` });
  const view = normalizeMatch(data);
  if (!view.ended && !view.full && !view.seated) {
    if (!isLoggedIn()) {
      if (!loginPrompted.value) {
        loginPrompted.value = true;
        ensureLoggedIn("进入房间将自动入座，需先绑定手机号");
      }
    } else if (!joining.value) {
      joining.value = true;
      try {
        data = await api({ url: `/matches/${shareId.value}/join`, method: "POST" });
      } finally {
        joining.value = false;
      }
    }
  }
  rawServer.value = data;
  await refreshMatches();
}

onLoad((query) => {
  shareId.value = (query && (query.id || query.shareId)) || "";
});

onShow(() => {
  scoreMode.value = getScoreViewMode();
  if (shareId.value) {
    loadTable().catch(() => {});
  }
  uni.showShareMenu({
    withShareTicket: true,
    menus: ["shareAppMessage"]
  });
});

onShareAppMessage(() => ({
  title: `邀你入座「${match.value.title}」看标记 · 同桌计分`,
  path: `/pages/match/detail?id=${shareId.value}`
}));

function copyShareCode() {
  uni.setClipboardData({
    data: shareId.value,
    success: () => {
      uni.showToast({ title: `房号 ${shareId.value} 已复制`, icon: "none" });
    }
  });
}

function onSeatTap(seat) {
  if (seat.empty) {
    return;
  }
  if (isMe(seat)) {
    editMyNickname();
    return;
  }
  openTransferTo(seat);
}

function onSeatLongPress(seat) {
  if (seat.empty || isMe(seat)) {
    return;
  }
  if (!ensureLoggedIn("举报同桌需绑定手机号")) {
    return;
  }
  uni.navigateTo({
    url: `/pages/match/report?shareId=${shareId.value}&userId=${seat.userId}`
  });
}

function editMyNickname() {
  if (!ensureLoggedIn("修改昵称需绑定手机号")) {
    return;
  }
  uni.showModal({
    title: "修改昵称",
    editable: true,
    placeholderText: myNickname.value || "输入 1~12 字昵称",
    confirmColor: "#0F6B4A",
    success: async (res) => {
      if (!res.confirm || !res.content || !res.content.trim()) {
        return;
      }
      const nextName = res.content.trim().slice(0, 12);
      const updated = await api({
        url: "/users/me",
        method: "PUT",
        data: { nickname: nextName }
      });
      setCachedUser(updated);
      myNickname.value = updated.nickname || nextName;
      await loadTable();
      uni.showToast({ title: "昵称已更新", icon: "none" });
    }
  });
}

function openTransferTo(seat) {
  if (match.value.ended) {
    uni.showToast({ title: "对局已结束，不能再给分", icon: "none" });
    return;
  }
  if (!ensureLoggedIn("局内给分需绑定手机号")) {
    return;
  }
  selectedTargetId.value = seat.userId;
  transferPoints.value = "";
  transferVisible.value = true;
}

async function submitTransfer() {
  const pts = Number.parseInt(transferPoints.value, 10);
  if (!selectedTargetId.value || !Number.isFinite(pts) || pts < 1) {
    return;
  }
  transferring.value = true;
  try {
    const data = await api({
      url: `/matches/${shareId.value}/transfers`,
      method: "POST",
      data: {
        toUserId: selectedTargetId.value,
        points: pts
      }
    });
    rawServer.value = data;
    transferVisible.value = false;
    await refreshMatches();
    uni.showToast({ title: `已记给分 ${pts}分`, icon: "none" });
  } finally {
    transferring.value = false;
  }
}

function confirmRevoke(log) {
  uni.showModal({
    title: "撤回这笔给分？",
    content: `撤回「${log.fromNickname} 给 ${log.toNickname} ${log.points}分」后，双方本局累计分将自动回退。`,
    confirmText: "确认撤回",
    confirmColor: "#DC2626",
    success: async (res) => {
      if (!res.confirm) return;
      const data = await api({
        url: `/matches/${shareId.value}/transfers/${log.id}/revoke`,
        method: "POST"
      });
      rawServer.value = data;
      await refreshMatches();
      uni.showToast({ title: "已撤回并回退本局分数", icon: "none" });
    }
  });
}

</script>

<style lang="scss" scoped>
.page {
  padding: 10px 0 38px;
}

.top-meta {
  margin: 0 18px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.meta-left {
  flex: 1;
  min-width: 0;
}

.m-title {
  display: block;
  font-size: 20px;
  font-weight: 800;
  color: $ios-label;
}

.m-sub {
  display: block;
  margin-top: 2px;
  font-size: 12px;
  color: $ios-secondary;
}

.code-chip {
  height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  background: #ffffff;
  border: 1px solid $ios-card-border;
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

.code-txt {
  font-size: 12px;
  font-weight: 600;
  color: $mj-jade;
}

.status-banner {
  margin: 0 16px 14px;
  padding: 9px 12px;
  border-radius: 12px;
  background: $mj-jade-soft;
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.status-banner .sb-dot {
  width: 7px;
  height: 7px;
  margin-top: 5px;
  border-radius: 50%;
  background: $mj-jade;
  flex-shrink: 0;
}

.status-banner .sb-txt {
  flex: 1;
  font-size: 12px;
  color: $mj-jade-deep;
  line-height: 1.45;
}

.status-banner.ended {
  background: $ios-surface-subtle;
}

.status-banner.ended .sb-dot {
  background: $ios-tertiary;
}

.status-banner.ended .sb-txt {
  color: $ios-secondary;
}

.seat-bar {
  margin: 0 16px 12px;
  padding: 10px 6px 8px;
  border-radius: 16px;
  background: linear-gradient(145deg, #1b4332 0%, #0d2b1f 100%);
  display: flex;
}

.seat-cell {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.avatar-hit {
  position: relative;
}

.avatar-ring {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 2px solid #22c55e;
  background: $mj-ivory;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-ring.red {
  border-color: #ef4444;
  background: #fff5f5;
}

.av-char {
  font-size: 14px;
  font-weight: 800;
  color: $ios-label;
}

.me-tag {
  position: absolute;
  right: -6px;
  bottom: -2px;
  padding: 0 4px;
  border-radius: 999px;
  background: $mj-gold;
}

.me-tag-txt {
  font-size: 9px;
  font-weight: 700;
  color: #ffffff;
}

.seat-name {
  margin-top: 4px;
  max-width: 100%;
  padding: 0 2px;
  font-size: 11px;
  font-weight: 600;
  color: #ffffff;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.seat-name.muted {
  color: rgba(255, 255, 255, 0.55);
  font-weight: 500;
}

.seat-score {
  margin-top: 1px;
  font-size: 12px;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.85);
}

.seat-score.pos {
  color: #86efac;
}

.seat-score.neg {
  color: #fca5a5;
}

.seat-score.hidden {
  color: rgba(255, 255, 255, 0.42);
  font-weight: 600;
}

.give-link {
  margin-top: 2px;
  font-size: 11px;
  font-weight: 700;
  color: #fde68a;
}

.empty-seat {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1.5px dashed rgba(255, 255, 255, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-seat.disabled {
  opacity: 0.45;
}

.empty-plus {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.75);
  line-height: 1;
}

.table-actions {
  margin: 0 16px 20px;
  display: flex;
  gap: 10px;
}

.action-primary {
  flex: 1;
  height: 48px;
  line-height: 48px;
  border-radius: 14px;
  background: $mj-jade;
  color: #ffffff;
  font-size: 15px;
  font-weight: 700;
}

.action-primary[disabled] {
  opacity: 0.45;
}

.action-share {
  width: 92px;
  height: 48px;
  line-height: 48px;
  border-radius: 14px;
  background: #ffffff;
  border: 1px solid $mj-jade-border;
  color: $mj-jade;
  font-size: 14px;
  font-weight: 700;
}

.sec-head {
  margin: 0 20px 8px;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.sec-title {
  font-size: 14px;
  font-weight: 700;
  color: $ios-secondary;
}

.sec-sub {
  font-size: 12px;
  color: $ios-tertiary;
}

.drift-bar,
.sync-prompt {
  padding: 13px 16px;
  border-bottom: 1px solid $ios-separator;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.drift-bar {
  background: $ios-amber-soft;
}

.sync-prompt {
  background: $mj-jade-soft;
}

.drift-copy {
  flex: 1;
  min-width: 0;
}

.drift-title {
  display: block;
  font-size: 14px;
  font-weight: 700;
  color: $ios-amber;
}

.sp-title {
  display: block;
  font-size: 14px;
  font-weight: 700;
  color: $mj-jade-deep;
}

.drift-sub {
  display: block;
  margin-top: 2px;
  font-size: 12px;
  color: $ios-secondary;
}

.drift-btn,
.sp-btn {
  height: 34px;
  padding: 0 12px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.drift-btn {
  background: $ios-amber;
}

.sp-btn {
  background: $mj-jade;
}

.drift-btn-txt,
.sp-btn-txt {
  font-size: 12px;
  font-weight: 700;
  color: #ffffff;
}

.log-row {
  min-height: 48px;
  padding: 11px 16px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.log-row.revoked {
  opacity: 0.48;
}

.log-time {
  font-size: 12px;
  color: $ios-tertiary;
  width: 38px;
  flex-shrink: 0;
}

.log-body {
  flex: 1;
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 5px;
}

.log-actor {
  font-size: 15px;
  font-weight: 600;
  color: $ios-label;
}

.log-verb {
  font-size: 13px;
  color: $ios-secondary;
}

.log-pts {
  font-size: 15px;
  font-weight: 800;
  color: $mj-jade;
}

.log-row.revoked .log-pts {
  text-decoration: line-through;
}

.revoke-btn {
  min-height: 30px;
  padding: 0 10px;
  border-radius: 8px;
  background: $ios-red-soft;
  display: flex;
  align-items: center;
}

.revoke-txt {
  font-size: 12px;
  font-weight: 600;
  color: $ios-red;
}

.revoked-tag {
  font-size: 12px;
  color: $ios-tertiary;
}

.line {
  height: 1px;
  margin-left: 16px;
  background: $ios-separator;
}

.log-empty {
  padding: 20px 16px;
}

.le-title {
  display: block;
  font-size: 15px;
  font-weight: 600;
  color: $ios-label;
}

.le-sub {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: $ios-secondary;
  line-height: 1.45;
}

.foot-note {
  display: block;
  margin: 18px 24px 0;
  font-size: 11px;
  color: $ios-tertiary;
  text-align: center;
  line-height: 1.5;
}
</style>
