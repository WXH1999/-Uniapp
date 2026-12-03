import { isDemoEnabled, resolveDemo } from "@/mock/demo";

const BASE_URL =
  import.meta.env.VITE_API_BASE ||
  "https://springboot-ru80-357922-6-1547122852.sh.run.tcloudbase.com/api";

/**
 * 统一请求。业务失败看 body.code。演示模式下接口失败会回落本地持久化引擎。
 *
 * @param {object} options uni.request 参数
 * @returns {Promise<object>} 完整 Result
 */
export function request(options) {
  const token = uni.getStorageSync("satoken");
  return new Promise((resolve, reject) => {
    uni.request({
      url: BASE_URL + options.url,
      method: options.method || "GET",
      data: options.data,
      header: {
        satoken: token || "",
        "content-type": "application/json",
        ...(options.header || {})
      },
      success: (res) => {
        const body = res.data;
        if (body && body.code === 40002 && !isDemoEnabled()) {
          uni.removeStorageSync("satoken");
          uni.navigateTo({ url: "/pages/login/login" });
          reject(body);
          return;
        }
        resolve(body);
      },
      fail: reject
    });
  });
}

/**
 * 成功则返回 data。演示开启时，网络不可达自动使用本地演示状态；业务校验错误清晰提示。
 *
 * @param {object} options 同 request
 * @returns {Promise<any>} data
 */
export async function api(options) {
  let serverError = null;
  try {
    const body = await request(options);
    if (body && body.code === 200) {
      return body.data;
    }
    if (body && body.code && body.code !== 200) {
      serverError = body;
    }
  } catch (e) {
    // 网络未连后端，回落到演示引擎
  }

  if (!serverError && isDemoEnabled()) {
    try {
      const demo = resolveDemo(options);
      if (demo !== undefined) {
        return demo;
      }
    } catch (demoErr) {
      uni.showToast({
        title: (demoErr && demoErr.message) || "操作未完成",
        icon: "none"
      });
      throw demoErr;
    }
  }

  const msg = (serverError && serverError.message) || "请求失败";
  uni.showToast({
    title: msg,
    icon: "none"
  });
  throw serverError || { code: 50000, message: msg };
}

/**
 * 上传图片。演示失败时返回占位 ID。
 *
 * @param {string} filePath 本地路径
 * @param {string} url 接口路径
 * @returns {Promise<number>} 文件 ID
 */
export function uploadImage(filePath, url) {
  const token = uni.getStorageSync("satoken");
  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: BASE_URL + url,
      filePath,
      name: "file",
      header: {
        satoken: token || ""
      },
      success: (res) => {
        let body = res.data;
        if (typeof body === "string") {
          try {
            body = JSON.parse(body);
          } catch (e) {
            if (isDemoEnabled()) {
              resolve(Date.now());
              return;
            }
            reject(e);
            return;
          }
        }
        if (body && body.code === 200 && body.data && body.data.id) {
          resolve(body.data.id);
          return;
        }
        if (isDemoEnabled()) {
          resolve(Date.now());
          return;
        }
        uni.showToast({
          title: (body && body.message) || "上传失败",
          icon: "none"
        });
        reject(body);
      },
      fail: (err) => {
        if (isDemoEnabled()) {
          resolve(Date.now());
          return;
        }
        reject(err);
      }
    });
  });
}

export { BASE_URL };
