import { computed, ref } from "vue";
import { formatScore, matchStore, saveMatchRecord } from "@/mock/data";
import { ensureLoggedIn } from "@/utils/auth";

/**
 * 双轨个人战绩录入 Composable：
 * 轨道一：若所选对局已有本局计分记录，支持一键同步当前本局累计净分
 * 轨道二：手动选择 赢 / 输 / 和，赢或输仅需输入正整数（系统自动冠正负号及单位「分」）
 */
export function useMatchScore(onSavedCallback) {
  const sheetVisible = ref(false);
  const targetMatchId = ref("");
  const resultKind = ref("win"); // 'win' | 'lose' | 'draw'
  const amount = ref("");
  const saving = ref(false);

  const targetMatch = computed(() =>
    matchStore.matches.find((m) => m.shareId === targetMatchId.value) || null
  );

  function openRecordSheet(matchOrId) {
    if (!ensureLoggedIn("记录个人战绩需绑定手机号账号")) {
      return;
    }
    const shareId = typeof matchOrId === "object" ? matchOrId.shareId : matchOrId;
    targetMatchId.value = shareId;
    const m = matchStore.matches.find((item) => item.shareId === shareId);
    if (m && m.valid) {
      if (m.score > 0) {
        resultKind.value = "win";
        amount.value = String(m.score);
      } else if (m.score < 0) {
        resultKind.value = "lose";
        amount.value = String(Math.abs(m.score));
      } else {
        resultKind.value = "draw";
        amount.value = "";
      }
    } else if (m && m.activeTransferCount > 0) {
      if (m.myTableScore > 0) {
        resultKind.value = "win";
        amount.value = String(m.myTableScore);
      } else if (m.myTableScore < 0) {
        resultKind.value = "lose";
        amount.value = String(Math.abs(m.myTableScore));
      } else {
        resultKind.value = "draw";
        amount.value = "";
      }
    } else {
      resultKind.value = "win";
      amount.value = "";
    }
    sheetVisible.value = true;
  }

  function closeRecordSheet() {
    sheetVisible.value = false;
  }

  async function confirmSyncTable() {
    const m = targetMatch.value;
    if (!m || saving.value) {
      return;
    }
    saving.value = true;
    try {
      const updated = await saveMatchRecord(m.shareId, m.myTableScore, "SYNC");
      sheetVisible.value = false;
      uni.showToast({
        title: `已同步本局战绩 ${formatScore(updated.score)}`,
        icon: "none"
      });
      if (onSavedCallback) {
        onSavedCallback(updated);
      }
    } finally {
      saving.value = false;
    }
  }

  async function confirmManual() {
    if (!targetMatchId.value || saving.value) {
      return;
    }
    let finalScore = 0;
    if (resultKind.value !== "draw") {
      const n = Number.parseInt(amount.value, 10);
      if (!Number.isFinite(n) || n < 1 || n > 99999) {
        uni.showToast({ title: "请输入 1~99999 的正整数分数", icon: "none" });
        return;
      }
      finalScore = resultKind.value === "win" ? n : -n;
    }
    saving.value = true;
    try {
      const updated = await saveMatchRecord(targetMatchId.value, finalScore, "MANUAL");
      sheetVisible.value = false;
      uni.showToast({
        title: `已归档有效战绩 ${formatScore(finalScore)}`,
        icon: "none"
      });
      if (onSavedCallback) {
        onSavedCallback(updated);
      }
    } finally {
      saving.value = false;
    }
  }

  return {
    sheetVisible,
    targetMatch,
    targetMatchId,
    resultKind,
    amount,
    saving,
    openRecordSheet,
    closeRecordSheet,
    confirmSyncTable,
    confirmManual
  };
}
