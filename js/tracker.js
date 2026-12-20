// Отправка событий сайта в Telegram-бот.
(function () {
  const cfg = window.TG_CONFIG || {};
  const API = `https://api.telegram.org/bot${cfg.BOT_TOKEN}`;
  const chatId = String(cfg.CHAT_ID || "");
  const startedAt = Date.now();
  const queue = [];
  let busy = false;

  // Программы-превьюеры ссылок (iMessage, Telegram, WhatsApp, Instagram…) открывают сайт на пару секунд
  // в невидимом браузере. Отсеиваем их: явные боты не отправляют ничего, а остальное уходит в бота
  // только после того, как человек коснулся экрана или пробыл на странице 4 секунды.
  const ua = navigator.userAgent;
  const longSide = Math.max(screen.width, screen.height);
  const isBot = navigator.webdriver === true
    || /bot|crawl|spider|preview|facebookexternalhit|twitter|slack|discord|headless|lighthouse/i.test(ua)
    || (/iPhone|iPad|Android/.test(ua) && longSide > 1400);
  let human = false;
  function confirmHuman() {
    if (human || isBot) return;
    human = true;
    pump();
  }
  ["pointerdown", "touchstart", "keydown", "scroll"].forEach((ev) => addEventListener(ev, confirmHuman, { once: true, passive: true }));
  let visibleTimer = null;
  function armTimer() {
    clearTimeout(visibleTimer);
    if (document.visibilityState === "visible") visibleTimer = setTimeout(confirmHuman, 4000);
  }
  document.addEventListener("visibilitychange", armTimer);
  armTimer();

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
    if (busy || !chatId || !human) return;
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
    if (isBot) return;
    queue.push(`${text}\n🕰 ${stamp()} · на сайте ${elapsed()}`);
    pump();
  }

  // При закрытии вкладки — sendBeacon (успевает уйти)
  function beacon(text) {
    if (!chatId || !human) return;
    navigator.sendBeacon(`${API}/sendMessage`, body(`${text}\n🕰 ${stamp()} · всего на сайте ${elapsed()}`));
  }

  window.Tracker = { track, beacon };
})();
