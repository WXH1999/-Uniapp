<template>
  <view class="page">
    <ios-card>
      <ios-row
        title="牌桌昵称"
        :value="me.nickname || '麻将玩家'"
        @click="editNickname"
      />
      <view class="line" />
      <ios-row
        title="绑定手机号"
        subtitle="唯一账号识别，全程脱敏展示"
        :value="me.maskedPhone || '—'"
        :show-arrow="false"
        :clickable="false"
      />
      <view class="line" />
      <ios-row
        title="当前头像框状态"
        :value="me.marked ? '红框 · 已被标记' : '绿框 · 未被标记'"
        :value-tone="me.marked ? 'lose' : 'win'"
        :show-arrow="false"
        :clickable="false"
      />
      <view class="line" />
      <picker
        mode="date"
        :value="birthDate || '1995-06-15'"
        start="1940-01-01"
        :end="adultEnd"
        @change="onPickBirth"
      >
        <ios-row
          title="出生年月日"
          subtitle="须满 18 周岁，用于生成今日娱乐运势"
          :value="birthLabel || '去设置'"
          value-tone="jade"
        />
      </picker>
    </ios-card>

    <text class="hint">
      入桌后头像、绿/红框色、本局实时累计分及已生效的「跑路（未履约）/ 盒子牌（有合作嫌疑）」对本局同桌可见；系统绝不向他人展示你的跨局历史战绩流水。
    </text>

    <ios-card>
      <ios-row title="申诉中心" value="每年 2 次配额" @click="goAppeal" />
      <view class="line" />
      <ios-row title="进度查询" value="我的举报 / 申诉" @click="goReview" />
    </ios-card>
  </view>
</template>

<script setup>
import { computed, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { api } from "@/utils/request";
import { setCachedUser } from "@/utils/auth";
import {
  adultBirthEnd,
  formatBirthLabel,
  getBirthDate,
  isAdultBirth,
  saveBirthDate
} from "@/utils/fortune";

const adultEnd = adultBirthEnd();
const birthDate = ref(getBirthDate());
const birthLabel = computed(() => formatBirthLabel(birthDate.value));

const me = ref({
  nickname: "",
  maskedPhone: "",
  marked: false
});

onShow(async () => {
  birthDate.value = getBirthDate();
  try {
    me.value = await api({ url: "/users/me" });
    setCachedUser(me.value);
  } catch (e) {
    me.value = { nickname: "麻将玩家", maskedPhone: "", marked: false };
  }
});

function editNickname() {
  uni.showModal({
    title: "修改牌桌昵称",
    editable: true,
    placeholderText: me.value.nickname || "输入 2~12 字昵称",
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
      me.value = updated;
      setCachedUser(updated);
      uni.showToast({ title: "昵称已更新", icon: "none" });
    }
  });
}

function onPickBirth(e) {
  const value = e.detail.value;
  if (!isAdultBirth(value)) {
    uni.showToast({ title: "须年满 18 周岁", icon: "none" });
    return;
  }
  saveBirthDate(value);
  birthDate.value = value;
  uni.showToast({ title: "出生日期已保存", icon: "none" });
}

function goAppeal() {
  uni.navigateTo({ url: "/pages/mine/appeal" });
}

function goReview() {
  uni.navigateTo({ url: "/pages/mine/review" });
}
</script>

<style lang="scss" scoped>
.page {
  padding: 12px 0 36px;
}

.line {
  height: 1px;
  margin-left: 16px;
  background: $ios-separator;
}

.hint {
  display: block;
  margin: 14px 20px 16px;
  font-size: 12px;
  color: $ios-secondary;
  line-height: 1.5;
}
</style>
