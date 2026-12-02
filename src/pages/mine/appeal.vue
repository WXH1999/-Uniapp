<template>
  <view class="page">
    <ios-large-title
      title="申诉中心"
      caption="每自然年 2 次配额（1月1日重置）。仅针对当前已生效红框，申诉期间红框不摘除。"
    />

    <ios-card>
      <ios-row
        title="当前头像框状态"
        :value="quota.marked ? '红框 · 已被标记' : '绿框 · 未被标记'"
        :value-tone="quota.marked ? 'lose' : 'win'"
        :show-arrow="false"
        :clickable="false"
      />
      <view class="line" />
      <ios-row
        title="本自然年剩余配额"
        :value="`${quota.remain} / ${quota.limit} 次`"
        :show-arrow="false"
        :clickable="false"
      />
    </ios-card>

    <template v-if="quota.canAppeal">
      <text class="section">选择申诉原因（单选）</text>
      <ios-card>
        <view
          v-for="(item, index) in reasons"
          :key="item.value"
          @tap="reason = item.value"
        >
          <view class="opt" :class="{ on: reason === item.value }">
            <text class="ot">{{ item.label }}</text>
            <view class="radio" :class="{ on: reason === item.value }">
              <view v-if="reason === item.value" class="r-dot" />
            </view>
          </view>
          <view v-if="index < reasons.length - 1" class="line" />
        </view>
      </ios-card>

      <text class="section">情况说明（选填，≤200 字，请一次交齐材料）</text>
      <ios-card>
        <textarea
          class="area"
          maxlength="200"
          :value="note"
          placeholder="仅供后台核实，不对同桌展示"
          @input="note = $event.detail.value"
        />
      </ios-card>

      <text class="section">举证图片（选填，最多 3 张）</text>
      <view class="photos">
        <view v-for="(p, i) in photos" :key="p.path" class="ph-wrap">
          <image class="ph" :src="p.path" mode="aspectFill" />
          <view class="ph-del" @tap="photos.splice(i, 1)">
            <text class="ph-del-txt">×</text>
          </view>
        </view>
        <view v-if="photos.length < 3" class="add" @tap="choosePhoto">+</view>
      </view>

      <view class="agree" @tap="agreed = !agreed">
        <view class="box" :class="{ on: agreed }">
          <view v-if="agreed" class="tick" />
        </view>
        <text class="agree-t">我已知悉提交即扣 1 次年度配额；申诉不保证改判，虚假陈述将限制账号</text>
      </view>

      <view class="pad">
        <button class="primary" :disabled="!canSubmit || submitting" @tap="submit">
          提交申诉
        </button>
      </view>
    </template>

    <view v-else class="closed-card">
      <text class="closed-title">{{ closedTitle }}</text>
      <text class="closed-sub">{{ closedHint }}</text>
    </view>

    <view class="link-wrap">
      <text class="link" @tap="goReview">查看我的申诉与举报进度 ›</text>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { api, uploadImage } from "@/utils/request";
import { APPEAL_REASONS } from "@/utils/ticket";

const quota = ref({
  marked: false,
  remain: 2,
  limit: 2,
  pending: false,
  canAppeal: false
});
const reason = ref("DISPUTE");
const note = ref("");
const photos = ref([]);
const agreed = ref(false);
const submitting = ref(false);
const reasons = APPEAL_REASONS;

const canSubmit = computed(() => Boolean(reason.value) && agreed.value);

const closedTitle = computed(() => {
  if (!quota.value.marked) return "当前为绿框正常状态，无需申诉";
  if (quota.value.pending) return "申诉正在审核中";
  if (quota.value.remain <= 0) return "本年申诉次数已用尽";
  return "当前红框事件已申诉过";
});

const closedHint = computed(() => {
  if (!quota.value.marked) {
    return "仅当账号累计满 2 个不同手机号有效举报票变为红框时，才需使用申诉通道。";
  }
  if (quota.value.remain <= 0) {
    return "本自然年 2 次申诉配额已用完，将于下一自然年 1 月 1 日恢复（不设付费或人工加次数通道）。";
  }
  if (quota.value.pending) {
    return "审核尚未开始前，你可在「进度查询」中主动撤回并退回本次配额。";
  }
  return "同一段已生效红框仅限申诉 1 次；剩余配额留给后续新的生效事件。";
});

onShow(() => {
  load().catch(() => {});
});

async function load() {
  quota.value = await api({ url: "/appeals/quota" });
}

function choosePhoto() {
  uni.chooseImage({
    count: 3 - photos.value.length,
    sizeType: ["compressed"],
    success: (res) => {
      (res.tempFilePaths || []).forEach((path) => photos.value.push({ path }));
    }
  });
}

async function submit() {
  if (!canSubmit.value) return;
  submitting.value = true;
  try {
    const imageIds = [];
    for (const item of photos.value) {
      imageIds.push(await uploadImage(item.path, "/appeals/images"));
    }
    const id = await api({
      url: "/appeals",
      method: "POST",
      data: {
        reason: reason.value,
        note: note.value.trim() || null,
        imageIds,
        agreed: true
      }
    });
    photos.value = [];
    note.value = "";
    agreed.value = false;
    uni.showModal({
      title: "申诉已提交",
      content: "申诉期间红框不摘除，可在进度页查看状态。",
      showCancel: false,
      success: () => {
        uni.redirectTo({ url: `/pages/mine/review-appeal?id=${id}` });
      }
    });
  } finally {
    submitting.value = false;
  }
}

function goReview() {
  uni.navigateTo({ url: "/pages/mine/review?tab=appeal" });
}
</script>

<style lang="scss" scoped>
.page {
  padding-bottom: 36px;
}

.section {
  display: block;
  margin: 18px 20px 8px;
  font-size: 13px;
  font-weight: 700;
  color: $ios-secondary;
}

.line {
  height: 1px;
  margin-left: 16px;
  background: $ios-separator;
}

.opt {
  padding: 14px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.opt.on {
  background: $mj-jade-soft;
}

.ot {
  font-size: 16px;
  font-weight: 600;
  color: $ios-label;
}

.radio {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 1.5px solid $ios-tertiary;
  display: flex;
  align-items: center;
  justify-content: center;
}

.radio.on {
  border-color: $mj-jade;
}

.r-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: $mj-jade;
}

.area {
  width: 100%;
  min-height: 88px;
  padding: 12px 16px;
  font-size: 15px;
}

.photos {
  display: flex;
  gap: 10px;
  margin: 0 16px 8px;
}

.ph-wrap {
  position: relative;
  width: 78px;
  height: 78px;
}

.ph,
.add {
  width: 78px;
  height: 78px;
  border-radius: 13px;
  background: #ffffff;
}

.ph-del {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: rgba(17, 25, 21, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
}

.ph-del-txt {
  color: #ffffff;
  font-size: 14px;
}

.add {
  border: 1.5px dashed $ios-tertiary;
  display: flex;
  align-items: center;
  justify-content: center;
  color: $ios-secondary;
  font-size: 26px;
}

.agree {
  margin: 10px 20px 0;
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.box {
  width: 18px;
  height: 18px;
  margin-top: 2px;
  border-radius: 5px;
  border: 1.5px solid $ios-tertiary;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.box.on {
  background: $mj-jade;
  border-color: $mj-jade;
}

.tick {
  width: 9px;
  height: 5px;
  border-left: 2px solid #ffffff;
  border-bottom: 2px solid #ffffff;
  transform: rotate(-45deg) translate(1px, -1px);
}

.agree-t {
  flex: 1;
  font-size: 12px;
  color: $ios-secondary;
  line-height: 1.45;
}

.pad {
  padding: 18px 16px 6px;
}

.primary {
  height: 50px;
  line-height: 50px;
  border-radius: 14px;
  background: $mj-jade;
  color: #ffffff;
  font-size: 16px;
  font-weight: 700;
}

.primary[disabled] {
  opacity: 0.42;
}

.closed-card {
  margin: 16px;
  padding: 22px 18px;
  border-radius: 18px;
  background: #ffffff;
  border: 1px solid $ios-card-border;
}

.closed-title {
  display: block;
  font-size: 16px;
  font-weight: 700;
  color: $ios-label;
}

.closed-sub {
  display: block;
  margin-top: 6px;
  font-size: 13px;
  color: $ios-secondary;
  line-height: 1.5;
}

.link-wrap {
  padding: 8px 20px 24px;
  text-align: center;
}

.link {
  font-size: 14px;
  font-weight: 600;
  color: $mj-jade;
}
</style>
