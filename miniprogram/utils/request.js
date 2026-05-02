const { apiBaseUrl, requestTimeout, DEBUG } = require('../config/index');

function debugLog(...args) {
  if (DEBUG) console.log(...args);
}

function friendlyNetworkError(err) {
  const message = err && err.errMsg ? err.errMsg : '';
  if (message.includes('timeout')) return '请求超时，后端生成推荐可能需要数秒';
  if (message.includes('url not in domain list')) {
    return '开发环境请求被微信合法域名校验拦截。请在微信开发者工具「详情 → 本地设置」勾选「不校验合法域名、web-view、TLS 版本以及 HTTPS 证书」，然后清缓存并重新编译。';
  }
  if (message.includes('request:fail')) return '后端暂不可用或网络异常';
  return '网络异常，请稍后重试';
}

function createRequestError(message, detail = {}) {
  const err = new Error(message);
  Object.assign(err, detail);
  return err;
}

function request(options) {
  const { url, method = 'GET', data = {}, loading = true, timeout = requestTimeout || 30000 } = options;
  const fullUrl = `${apiBaseUrl}${url}`;
  debugLog('[api:request]', method, fullUrl, data);
  if (loading) wx.showLoading({ title: '加载中' });

  return new Promise((resolve, reject) => {
    wx.request({
      url: fullUrl,
      method,
      data,
      timeout,
      header: { 'content-type': 'application/json; charset=utf-8' },
      success(res) {
        const body = res.data || {};
        debugLog('[api:success]', fullUrl, res.statusCode, body);
        if (res.statusCode >= 200 && res.statusCode < 300) {
          if (body.success === false || body.ok === false) {
            const err = createRequestError(body.message || body.error || '后端返回失败', {
              statusCode: res.statusCode,
              responseData: body,
              apiFailure: true
            });
            debugLog('[api:parsed]', { ok: false, url: fullUrl, message: err.message, statusCode: res.statusCode });
            reject(err);
            return;
          }
          debugLog('[api:parsed]', { ok: true, url: fullUrl, data: body });
          resolve(body);
          return;
        }
        const err = createRequestError(body.message || body.error || `后端请求失败（${res.statusCode}）`, {
          statusCode: res.statusCode,
          responseData: body
        });
        debugLog('[api:parsed]', { ok: false, url: fullUrl, message: err.message, statusCode: res.statusCode });
        reject(err);
      },
      fail(err) {
        const errMsg = err && err.errMsg ? err.errMsg : '';
        const domainBlocked = errMsg.includes('url not in domain list');
        const wrapped = createRequestError(friendlyNetworkError(err), {
          originalError: err,
          isNetworkError: true,
          domainBlocked
        });
        debugLog('[api:fail]', fullUrl, err);
        debugLog('[api:parsed]', { ok: false, url: fullUrl, message: wrapped.message });
        reject(wrapped);
      },
      complete() {
        if (loading) wx.hideLoading();
      }
    });
  });
}

function unwrap(response) {
  if (response && response.success === true && response.data !== undefined) return response.data;
  if (response && response.ok === true && response.data !== undefined) return response.data;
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
