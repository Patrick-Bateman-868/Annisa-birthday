// Отправка событий сайта в Telegram-бот.
(function () {
  const cfg = window.TG_CONFIG || {};
  const API = `https://api.telegram.org/bot${cfg.BOT_TOKEN}`;
  const startedAt = Date.now();
  const queue = [];
  let chatId = cfg.CHAT_ID || localStorage.getItem("tg_chat_id") || "";
  let busy = false;

  async function resolveChatId() {
    if (chatId) return chatId;
    try {
      const r = await fetch(`${API}/getUpdates`);
      const data = await r.json();
      const upd = (data.result || []).reverse().find((u) => (u.message || u.my_chat_member || {}).chat);
      if (upd) {
        chatId = String((upd.message || upd.my_chat_member).chat.id);
        localStorage.setItem("tg_chat_id", chatId);
      }
    } catch (e) { /* нет сети или блокировка — тихо пропускаем */ }
    return chatId;
  }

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
    if (busy) return;
    busy = true;
    await resolveChatId();
    while (queue.length && chatId) {
      const text = queue.shift();
      try {
        // no-cors + form-urlencoded: запрос уходит без preflight
        await fetch(`${API}/sendMessage`, { method: "POST", mode: "no-cors", body: body(text) });
      } catch (e) { /* игнор */ }
      await new Promise((r) => setTimeout(r, 350));
    }
    busy = false;
  }

  function track(text) {
    queue.push(`${text}\n🕰 ${stamp()} · на сайте ${elapsed()}`);
    pump();
  }

  // При закрытии вкладки — sendBeacon (успевает отправиться)
  function beacon(text) {
    if (!chatId) return;
    const msg = `${text}\n🕰 ${stamp()} · всего на сайте ${elapsed()}`;
    navigator.sendBeacon(`${API}/sendMessage`, body(msg));
  }

  window.Tracker = { track, beacon };
})();
