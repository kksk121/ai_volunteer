const { apiBaseUrl } = require('../config/index');

function request(options) {
  const { url, method = 'GET', data = {}, loading = true, timeout = 8000 } = options;
  if (loading) wx.showLoading({ title: '加载中' });

  return new Promise((resolve, reject) => {
    wx.request({
      url: `${apiBaseUrl}${url}`,
      method,
      data,
      timeout,
      header: { 'content-type': 'application/json; charset=utf-8' },
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          if (res.data && res.data.success === false) {
            const message = res.data.message || '当前数据暂不可用，请使用演示数据体验';
            reject(new Error(message));
            return;
          }
          resolve(res.data);
          return;
        }
        const message = res.data && res.data.message ? res.data.message : '请求失败，请稍后重试';
        wx.showToast({ title: message, icon: 'none' });
        reject(new Error(message));
      },
      fail(err) {
        const message = err && err.errMsg && err.errMsg.includes('url not in domain list')
          ? '开发环境请求被合法域名拦截'
          : '网络异常，请重试';
        wx.showToast({ title: message, icon: 'none' });
        reject(err);
      },
      complete() {
        if (loading) wx.hideLoading();
      }
    });
  });
}

function unwrap(response) {
  if (response && response.success === true && response.data !== undefined) return response.data;
  if (response && response.data && response.data.data && response.data.data.items) return response.data.data;
  if (response && response.data && response.data.items) return response.data;
  return response;
}

function unwrapRecommendations(response) {
  if (!response) return null;
  if (response.summary || response.groups || response.items) return response;
  if (response.data && (response.data.summary || response.data.groups || response.data.items)) return response.data;
  if (response.data && response.data.data && (response.data.data.summary || response.data.data.groups || response.data.data.items)) {
    return response.data.data;
  }
  return response;
}

module.exports = { request, unwrap, unwrapRecommendations };
