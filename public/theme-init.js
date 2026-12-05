// 在 Angular 啟動前套用使用者選過的主題，避免畫面閃一下。
// 獨立成檔案（不 inline），CSP 的 script-src 才能只允許 'self'。
try {
  const t = localStorage.getItem('pron-theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch {}
