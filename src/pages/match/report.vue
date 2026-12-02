<template>
  <view class="page">
    <view class="top-notice">
      <text class="tn-txt">
        仅支持下列两项举报（不设牌品差）。提交后经人工审核通过计 1 票，累计满 2 个不同手机号账号有效票才会变红框。
      </text>
    </view>

    <text class="section">选择举报类型（必填，可多选）</text>
    <ios-card>
      <view
        v-for="(item, idx) in reportTypes"
        :key="item.value"
        @tap="toggleReason(item.value)"
      >
        <view class="opt" :class="{ on: reasons.includes(item.value) }">
          <view class="opt-body">
            <text class="ot">{{ item.label }}</text>
            <text class="os">{{ item.desc }}</text>
          </view>
          <view class="box" :class="{ on: reasons.includes(item.value) }">
            <view v-if="reasons.includes(item.value)" class="tick" />
          </view>
        </view>
        <view v-if="idx < reportTypes.length - 1" class="line" />
      </view>
    </ios-card>

    <view class="sec-row">
      <text class="section-inline">线下场所与桌号（必填）</text>
      <text class="priv-tag">仅审核与本人可见</text>
    </view>
    <ios-card>
      <view class="field-row">
        <text class="f-lbl">茶楼/地点</text>
        <input
          class="f-inp"
          maxlength="30"
          :value="teahouse"
          placeholder="2–30 字，如 顺和茶楼"
          @input="teahouse = $event.detail.value"
        />
      </view>
      <view class="line" />
      <view class="field-row">
        <text class="f-lbl">房间/桌号</text>
        <input
          class="f-inp"
          maxlength="20"
          :value="roomNo"
          placeholder="≤20 字，如 梅兰包间 / 8号桌"
          @input="roomNo = $event.detail.value"
        />
      </view>
    </ios-card>

    <text class="section">现场图片（选填，最多 3 张，不对同桌展示）</text>
    <view class="photos">
      <view v-for="(p, i) in photos" :key="p.path" class="ph-wrap">
        <image class="ph" :src="p.path" mode="aspectFill" />
        <view class="ph-del" @tap="removePhoto(i)">
          <text class="ph-del-txt">×</text>
        </view>
      </view>
      <view v-if="photos.length < 3" class="add" @tap="choosePhoto">
        <text class="add-plus">+</text>
        <text class="add-lbl">添加现场图</text>
      </view>
    </view>

    <text class="section">补充说明（选填，≤100 字，仅供审核核实）</text>
    <ios-card>
      <textarea
        class="area"
        maxlength="100"
        :value="note"
        placeholder="客观简述现场经过，请勿填写辱骂词汇或他人隐私证件"
        @input="note = $event.detail.value"
      />
    </ios-card>

    <text class="disc">{{ disclaimer }}</text>

    <view class="agree" @tap="agreed = !agreed">
      <view class="box" :class="{ on: agreed }">
        <view v-if="agreed" class="tick" />
      </view>
      <text class="agree-t">我承诺以上陈述属实，不恶意诬告、不人身攻击</text>
    </view>

    <view class="pad">
      <button class="primary" :disabled="!canSubmit || submitting" @tap="submit">
        提交举报审核
      </button>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { REPORT_DISCLAIMER } from "@/legal/content";
import { REPORT_TYPES } from "@/utils/ticket";
import { api, uploadImage } from "@/utils/request";

const reportTypes = REPORT_TYPES;
const shareId = ref("");
const targetUserId = ref("");
const reasons = ref([]);
const teahouse = ref("");
const roomNo = ref("");
const note = ref("");
const photos = ref([]);
const agreed = ref(false);
const submitting = ref(false);
const disclaimer = REPORT_DISCLAIMER;

const canSubmit = computed(
  () =>
    reasons.value.length > 0 &&
    teahouse.value.trim().length >= 2 &&
    roomNo.value.trim().length >= 1 &&
    agreed.value
);

onLoad((query) => {
  shareId.value = (query && query.shareId) || "";
  targetUserId.value = (query && query.userId) || "";
});

function toggleReason(value) {
  const index = reasons.value.indexOf(value);
  if (index >= 0) {
    reasons.value.splice(index, 1);
    return;
  }
  reasons.value.push(value);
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

function removePhoto(index) {
  photos.value.splice(index, 1);
}

function submit() {
  if (!canSubmit.value) {
    uni.showToast({ title: "请填写类型、茶楼、房间号并勾选承诺", icon: "none" });
    return;
  }
  uni.showModal({
    title: "确认提交举报？",
    content: "提交后进入待审核状态，审核通过后计 1 张有效票。恶意虚假举报将限制账号使用。",
    confirmColor: "#0F6B4A",
    success: async (res) => {
      if (!res.confirm) {
        return;
      }
      submitting.value = true;
      try {
        const imageIds = [];
        for (const item of photos.value) {
          imageIds.push(await uploadImage(item.path, "/reports/images"));
        }
        const ids = [];
        for (const reportType of reasons.value) {
          const id = await api({
            url: "/reports",
            method: "POST",
            data: {
              shareId: shareId.value,
              targetUserId: Number(targetUserId.value),
              reportType,
              teahouse: teahouse.value.trim(),
              roomNo: roomNo.value.trim(),
              note: note.value.trim() || null,
              imageIds,
              agreed: true
            }
          });
          ids.push(id);
        }
        uni.showModal({
          title: "已提交待审核",
          content: "待审核阶段同桌不可见。可在「我的 → 进度查询」查看状态。",
          showCancel: false,
          success: () => {
            if (ids.length === 1) {
              uni.redirectTo({ url: `/pages/mine/review-report?id=${ids[0]}` });
              return;
            }
            uni.redirectTo({ url: "/pages/mine/review?tab=report" });
          }
        });
      } finally {
        submitting.value = false;
      }
    }
  });
}
</script>

<style lang="scss" scoped>
.page {
  padding: 12px 0 36px;
}

.top-notice {
  margin: 0 16px 14px;
  padding: 10px 14px;
  border-radius: 12px;
  background: $mj-jade-soft;
}

.tn-txt {
  font-size: 12px;
  color: $mj-jade-deep;
  line-height: 1.45;
}

.section {
  display: block;
  margin: 16px 20px 8px;
  font-size: 13px;
  font-weight: 700;
  color: $ios-secondary;
}

.sec-row {
  margin: 16px 20px 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-inline {
  font-size: 13px;
  font-weight: 700;
  color: $ios-secondary;
}

.priv-tag {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  background: $ios-surface-subtle;
  color: $ios-secondary;
}

.opt {
  padding: 14px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.opt.on {
  background: $mj-jade-soft;
}

.opt-body {
  flex: 1;
}

.ot {
  display: block;
  font-size: 16px;
  font-weight: 700;
  color: $ios-label;
}

.os {
  display: block;
  margin-top: 3px;
  font-size: 12px;
  color: $ios-secondary;
}

.box {
  width: 20px;
  height: 20px;
  border-radius: 6px;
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

.field-row {
  height: 50px;
  padding: 0 16px;
  display: flex;
  align-items: center;
}

.f-lbl {
  width: 82px;
  font-size: 15px;
  font-weight: 600;
  color: $ios-label;
}

.f-inp {
  flex: 1;
  height: 50px;
  font-size: 15px;
  color: $ios-label;
}

.photos {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 0 16px 6px;
}

.ph-wrap {
  position: relative;
  width: 88px;
  height: 88px;
}

.ph {
  width: 88px;
  height: 88px;
  border-radius: 14px;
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
  line-height: 1;
}

.add {
  width: 88px;
  height: 88px;
  border-radius: 14px;
  background: #ffffff;
  border: 1.5px dashed $ios-tertiary;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.add-plus {
  font-size: 24px;
  color: $ios-secondary;
  line-height: 1;
}

.add-lbl {
  margin-top: 4px;
  font-size: 11px;
  color: $ios-tertiary;
}

.area {
  width: 100%;
  min-height: 88px;
  padding: 12px 16px;
  font-size: 15px;
  color: $ios-label;
}

.disc {
  display: block;
  margin: 14px 20px 10px;
  font-size: 12px;
  color: $ios-tertiary;
  line-height: 1.5;
}

.agree {
  margin: 4px 20px 0;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
}

.box {
  width: 18px;
  height: 18px;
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
  font-size: 13px;
  color: $ios-label;
}

.line {
  height: 1px;
  margin-left: 16px;
  background: $ios-separator;
}

.pad {
  padding: 18px 16px 0;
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
</style>
