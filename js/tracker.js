// Отправка событий сайта в Telegram-бот.
(function () {
  const cfg = window.TG_CONFIG || {};
  const API = `https://api.telegram.org/bot${cfg.BOT_TOKEN}`;
  const chatId = String(cfg.CHAT_ID || "");
  const startedAt = Date.now();
  const queue = [];
  let busy = false;

  function stamp() {
    return new Date().toLocaleString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit", day: "2-digit", month: "2-digit" });
  }
  function elapsed() {
    const s = Math.round((Date.now() - startedAt) / 1000);
    return s < 60 ? `${s} с` : `${Math.floor(s / 60)} мин ${s % 60} с`;
  }
  function body(text) {
    return new URLSearchParams({ chat_id: chatId, text, disable_web_page_preview: "true" });
  }

  async function pump() {
    if (busy || !chatId) return;
    busy = true;
    while (queue.length) {
      const text = queue.shift();
      try {
        // no-cors + form-urlencoded: «простой» запрос, без preflight
        await fetch(`${API}/sendMessage`, { method: "POST", mode: "no-cors", body: body(text), keepalive: true });
      } catch (e) { /* нет сети — пропускаем */ }
      await new Promise((r) => setTimeout(r, 350));
    }
    busy = false;
  }

  function track(text) {
    queue.push(`${text}\n🕰 ${stamp()} · на сайте ${elapsed()}`);
    pump();
  }

  // При закрытии вкладки — sendBeacon (успевает уйти)
  function beacon(text) {
    if (!chatId) return;
    navigator.sendBeacon(`${API}/sendMessage`, body(`${text}\n🕰 ${stamp()} · всего на сайте ${elapsed()}`));
  }

  window.Tracker = { track, beacon };
})();
