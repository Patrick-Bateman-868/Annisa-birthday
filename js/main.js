(function () {
  const T = window.Tracker;
  const name = (window.TG_CONFIG || {}).NAME || "Гость";

  // ---- Открытие сайта ----
  const ua = navigator.userAgent;
  const device = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "другое устройство";
  T.track(`🌙 ${name} открыла сайт!\n📱 ${device}, экран ${screen.width}×${screen.height}`);

  document.body.classList.add("locked");

  // ---- Разбиваем фразы на слова для плавного появления ----
  document.querySelectorAll(".words").forEach((el) => {
    const delayBase = el.classList.contains("delay") ? 0.8 : 0;
    el.innerHTML = el.textContent.trim().split(/\s+/)
      .map((word, i) => `<span class="w" style="transition-delay:${(delayBase + i * 0.09).toFixed(2)}s">${word}</span>`)
      .join(" ");
  });

  // ---- Клик по луне ----
  const intro = document.getElementById("intro");
  const story = document.getElementById("story");
  const moon = document.getElementById("moon");
  let opened = false;

  function openStory() {
    if (opened) return;
    opened = true;
    T.track("✨ Нажала на луну — поздравление открылось");
    for (let i = 0; i < 4; i++) setTimeout(() => window.Sky.shoot(), i * 250);
    intro.classList.add("leaving");
    story.classList.remove("hidden");
    document.body.classList.remove("locked");
    window.scrollTo(0, 0);
    setTimeout(() => { intro.style.display = "none"; observe(); }, 1200);
  }
  moon.addEventListener("click", openStory);
  moon.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") openStory(); });

  // ---- Появление при прокрутке + отслеживание разделов ----
  const seen = new Set();
  function observe() {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("visible"); });
    }, { threshold: 0.2 });
    document.querySelectorAll(".reveal, .words").forEach((el) => io.observe(el));

    const sectionIO = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const label = e.target.dataset.section;
        if (e.isIntersecting && !seen.has(label)) {
          seen.add(label);
          if (label !== "Приветствие") T.track(`👀 Дошла до раздела «${label}»`);
          if (label === "Финал") T.track("🎉 Дочитала поздравление до конца!");
        }
      });
    }, { threshold: 0.5 });
    document.querySelectorAll("[data-section]").forEach((el) => sectionIO.observe(el));
  }

  // ---- Карточки с пожеланиями ----
  document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("click", (e) => {
      T.track(`💫 Нажала на пожелание «${card.dataset.wish}»`);
      window.Sky.shoot(e.clientX - 100, e.clientY - 100);
    });
  });

  // ---- Желание ----
  const form = document.getElementById("wishForm");
  const input = document.getElementById("wishInput");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const wish = input.value.trim();
    if (!wish) { input.focus(); return; }
    T.track(`🌠 ${name} загадала желание:\n«${wish}»`);
    form.classList.add("sent");
    document.getElementById("wishDone").classList.add("show");
    for (let i = 0; i < 6; i++) setTimeout(() => window.Sky.shoot(), i * 180);
  });

  // ---- Падающие звёзды по клику на небо ----
  let skyClicks = 0;
  document.addEventListener("click", (e) => {
    if (!opened || e.target.closest(".card, form, .moon-wrap")) return;
    window.Sky.shoot(e.clientX - 120, e.clientY - 120);
    skyClicks++;
    if (skyClicks === 1 || skyClicks % 10 === 0) T.track(`🌌 Запускает падающие звёзды (уже ${skyClicks})`);
  });

  // ---- Уход со страницы ----
  let leftOnce = false;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      T.beacon(leftOnce ? "🚪 Снова свернула сайт" : "🚪 Свернула или закрыла сайт");
      leftOnce = true;
    } else if (leftOnce) {
      T.track("🔁 Вернулась на сайт");
    }
  });
})();
