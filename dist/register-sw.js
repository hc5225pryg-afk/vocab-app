// 註冊 Service Worker 以支援離線快取和 PWA 安裝
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker
      .register('./sw.js')
      .then(function (reg) {
        console.log('Service Worker 註冊成功:', reg.scope);
      })
      .catch(function (err) {
        console.log('Service Worker 註冊失敗:', err);
      });
  });
}
