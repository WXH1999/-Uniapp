<script>
export default {
  onLaunch() {
    // 遵循延迟按需授权原则：未登录用户可先浏览首页界面，执行操作时再唤起授权
  }
};
</script>

<style lang="scss">
page {
  background-color: $ios-bg;
  color: $ios-label;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text",
    "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  font-size: 16px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}

view,
text,
button,
input,
textarea {
  box-sizing: border-box;
}

button {
  padding: 0;
  margin: 0;
  background: transparent;
  font-size: inherit;
  line-height: inherit;
  color: inherit;

  &::after {
    border: none;
  }
}

.num-tabular {
  font-variant-numeric: tabular-nums;
}
</style>
