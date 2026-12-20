(function () {
  gsap.registerPlugin(ScrollTrigger);
  const T = window.Tracker;
  const cfg = window.SITE_CONFIG || {};
  const name = (window.TG_CONFIG || {}).NAME || "Гость";
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  // ---------------------------------------------------------- Открытие сайта
  const ua = navigator.userAgent;
  const device = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "другое устройство";
  T.track(`🌙 ${name} открыла сайт!\n📱 ${device}, экран ${screen.width}×${screen.height}`);

  function toast(text) {
    const t = $("#toast");
    t.textContent = text;
    gsap.timeline().fromTo(t, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4 }).to(t, { opacity: 0, y: -10, duration: 0.4, delay: 2 });
  }

  // ---------------------------------------------------------- Луна
  const moon = $("#moon");
  gsap.from(moon, { scale: 0.3, opacity: 0, duration: 2.2, ease: "power3.out" });
  gsap.to(".moon", { y: -8, duration: 3.2, repeat: -1, yoyo: true, ease: "sine.inOut" });
  gsap.to(".moon-glow", { scale: 1.12, opacity: 0.75, duration: 2.6, repeat: -1, yoyo: true, ease: "sine.inOut" });
  gsap.to(".crater", { opacity: 0.6, duration: 4, stagger: 0.4, repeat: -1, yoyo: true, ease: "sine.inOut" });

  // ---------------------------------------------------------- Экраны
  let current = $("#lock");
  function showScreen(id, after) {
    const next = $(id);
    gsap.to(current, {
      opacity: 0, y: -30, duration: 0.6, ease: "power2.in",
      onComplete: () => {
        current.classList.remove("active");
        gsap.set(current, { clearProps: "opacity,transform" });
        next.classList.add("active");
        next.scrollTop = 0;
        current = next;
        gsap.from(next.querySelectorAll(".fx"), { opacity: 0, y: 30, filter: "blur(8px)", duration: 0.9, stagger: 0.12, ease: "power3.out" });
        after && after();
      },
    });
  }

  // Вступление замка
  gsap.from("#lock .fx", { opacity: 0, y: 30, filter: "blur(10px)", duration: 1.2, stagger: 0.18, delay: 0.6, ease: "power3.out" });
  gsap.set("#hint", { opacity: 0 });
  gsap.to("#hint", { opacity: 1, delay: 5, duration: 1.2 });

  // ---------------------------------------------------------- 1. Замок
  let attempts = 0;
  function checkCode(raw) {
    const v = raw.trim();
    let d, m;
    if (/\D/.test(v)) { const p = v.split(/\D+/).filter(Boolean); d = p[0]; m = p[1]; }
    else { d = v.slice(0, 2); m = v.slice(2, 4); }
    return d && m && String(+d) === String(+cfg.CODE_DAY) && String(+m) === String(+cfg.CODE_MONTH);
  }

  $("#lockForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const val = $("#codeInput").value;
    if (!val.trim()) return;
    attempts++;
    if (!checkCode(val)) {
      T.track(`🔒 Неверный код (попытка ${attempts}): «${val}»`);
      $("#lockMsg").textContent = attempts < 3 ? "Не открывается… подумай о своей ночи ✦" : "Самая длинная ночь в году — и это твоя 🙂";
      gsap.fromTo("#padlock", { x: -10 }, { x: 0, duration: 0.6, ease: "elastic.out(1,0.25)" });
      gsap.to("#hint", { opacity: 1, scale: 1.08, duration: 0.3, yoyo: true, repeat: 1 });
      return;
    }
    T.track(`🔓 Ввела верный код «${val}» с ${attempts}-й попытки`);
    window.Music.start();
    $("#lockMsg").textContent = "";
    $("#codeInput").blur();
    gsap.timeline()
      .to(".shackle", { rotate: 35, y: -10, duration: 0.5, ease: "back.out(3)" })
      .to("#padlock", { scale: 1.3, opacity: 0, duration: 0.5 }, "+=0.2")
      .add(() => { for (let i = 0; i < 5; i++) gsap.delayedCall(i * 0.2, () => window.Sky.shoot()); })
      .to(moon, { top: "1.5vh", scale: 0.5, duration: 1.4, ease: "power3.inOut" }, "<")
      .add(() => showScreen("#hub", () => T.track("🎮 Открыла экран с мини-играми")), "<0.2");
  });

  // ---------------------------------------------------------- 2. Игры + прогресс
  const done = new Set();
  const modal = $("#modal"), area = $("#gameArea"), status = $("#gameStatus");
  let cleanup = null, openedAt = 0, activeGame = null;

  function setProgress() {
    const pct = done.size * 25;
    gsap.to("#progressFill", { width: pct + "%", duration: 1.2, ease: "power2.out" });
    gsap.to("#progressMoon", { left: pct + "%", duration: 1.2, ease: "power2.out" });
    const obj = { v: parseInt($("#progressText").textContent, 10) || 0 };
    gsap.to(obj, { v: pct, duration: 1.2, onUpdate: () => { $("#progressText").textContent = Math.round(obj.v) + "%"; } });
    if (pct === 100) unlockEnvelope();
  }

  function openGame(key) {
    const g = window.Games.list[key];
    activeGame = key;
    openedAt = Date.now();
    $("#gameTitle").textContent = g.title;
    area.innerHTML = ""; area.className = "game-area";
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    gsap.fromTo(".modal-box", { scale: 0.85, opacity: 0, y: 30 }, { scale: 1, opacity: 1, y: 0, duration: 0.5, ease: "back.out(1.6)" });
    T.track(`▶️ Начала игру «${g.title}»${done.has(key) ? " (повторно)" : ""}`);
    cleanup = g.build(area, status, (detail) => onWin(key, detail));
  }

  function closeGame(silent) {
    if (!modal.classList.contains("open")) return;
    gsap.to(".modal-box", {
      scale: 0.9, opacity: 0, duration: 0.3, onComplete: () => {
        modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true");
        cleanup && cleanup(); cleanup = null; area.innerHTML = "";
      },
    });
    if (!silent && activeGame && !done.has(activeGame)) T.track(`⏸ Закрыла игру «${window.Games.list[activeGame].title}», не доиграв`);
    activeGame = null;
  }

  function onWin(key, detail) {
    const g = window.Games.list[key];
    const secs = Math.round((Date.now() - openedAt) / 1000);
    const first = !done.has(key);
    T.track(`🏆 Прошла «${g.title}» за ${secs} с. ${detail}`);
    const r = area.getBoundingClientRect();
    window.Games.burst(area, r.width / 2, Math.min(r.height / 2, 200), 24);
    const msg = document.createElement("div");
    msg.innerHTML = `<p class="win-msg">${detail.split(".")[0]}</p><button class="btn" style="margin-top:12px">${first ? "забрать +25% ✦" : "готово ✦"}</button>`;
    area.appendChild(msg);
    gsap.from(msg, { opacity: 0, y: 20, duration: 0.7, delay: 0.3 });
    msg.querySelector("button").addEventListener("click", () => {
      closeGame(true);
      if (!first) return;
      done.add(key);
      const card = $(`.game-card[data-game="${key}"]`);
      card.classList.add("done");
      gsap.to(card.querySelector(".g-done"), { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(3)", delay: 0.3 });
      setProgress();
      T.track(`📈 Прогресс подарка: ${done.size * 25}%`);
    });
  }

  $$(".game-card").forEach((c) => c.addEventListener("click", () => openGame(c.dataset.game)));
  $("#modalClose").addEventListener("click", () => closeGame());
  modal.addEventListener("click", (e) => { if (e.target === modal) closeGame(); });

  // ---------------------------------------------------------- Конверт
  const env = $("#envelope");
  let envReady = false, envOpened = false;
  gsap.to(env, { y: -6, duration: 2, repeat: -1, yoyo: true, ease: "sine.inOut" });

  function unlockEnvelope() {
    envReady = true;
    env.classList.remove("locked");
    $("#envNote").textContent = "конверт ждёт тебя — нажми ♡";
    gsap.fromTo(env, { rotate: -4 }, { rotate: 4, duration: 0.12, repeat: 7, yoyo: true, delay: 1.3, onComplete: () => gsap.set(env, { rotate: 0 }) });
    gsap.to("#envSeal", { scale: 1.15, repeat: -1, yoyo: true, duration: 0.8, ease: "sine.inOut" });
    gsap.delayedCall(1.2, () => {
      const top = $("#envZone").offsetTop - 80;
      gsap.to($("#hub"), { scrollTop: top, duration: 1.2, ease: "power2.inOut" });
      toast("Подарок открыт на 100% ✦");
    });
    T.track("🎁 Прошла все 4 игры — конверт разблокирован!");
  }

  function openEnvelope() {
    if (!envReady) {
      gsap.fromTo(env, { x: -6 }, { x: 0, duration: 0.5, ease: "elastic.out(1,0.3)" });
      toast(`Ещё ${100 - done.size * 25}% до конверта`);
      return;
    }
    if (envOpened) return;
    envOpened = true;
    T.track("💌 Открыла конвертик");
    gsap.killTweensOf(env); gsap.killTweensOf("#envSeal");
    gsap.timeline()
      .to("#envSeal", { scale: 0, rotate: 180, duration: 0.4, ease: "back.in(2)" })
      .to("#envFlap", { rotateX: 180, duration: 0.8, ease: "power2.inOut" })
      .set("#envFlap", { zIndex: 0 })
      .to("#letter", { y: -110, duration: 0.9, ease: "power2.out" })
      .to("#letter", { scale: 1.6, opacity: 0, duration: 0.6, ease: "power2.in" }, "+=0.3")
      .add(() => showScreen("#poem", playPoem));
  }
  env.addEventListener("click", openEnvelope);
  env.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") openEnvelope(); });

  // ---------------------------------------------------------- 3. Стихотворение
  function splitChars(el) {
    el.innerHTML = el.textContent.trim().split(/\s+/)
      .map((w) => `<span class="pw">${[...w].map((ch) => `<span class="ch">${ch}</span>`).join("")}</span>`)
      .join(" ");
    return el.querySelectorAll(".ch");
  }
  function playPoem() {
    gsap.to(moon, { top: "50%", yPercent: -50, scale: 1.8, opacity: 0.18, duration: 2, ease: "power2.inOut" });
    const lines = $$("#poemText p:not(.gap)");
    const tl = gsap.timeline({ delay: 0.4 });
    lines.forEach((p) => {
      const chars = splitChars(p);
      tl.from(chars, {
        opacity: 0, y: 14, filter: "blur(10px)", scale: 1.4, color: "#b9a6ff",
        duration: 0.7, stagger: 0.028, ease: "power2.out",
      }, "-=0.35");
    });
    tl.add(() => T.track("📜 Стихотворение проявилось полностью"));
    tl.fromTo("#poemText",
      { filter: "brightness(1) drop-shadow(0px 0px 2px rgba(255,210,122,0.3))" },
      { filter: "brightness(1.3) drop-shadow(0px 0px 14px rgba(255,210,122,0.8))", duration: 1.6, repeat: -1, yoyo: true, ease: "sine.inOut" });
    tl.to("#toCongrats", { autoAlpha: 1, duration: 0.8 }, "<");
    // мерцание отдельных букв — «магия»
    tl.add(() => {
      const all = $$("#poemText .ch");
      gsap.to({}, {
        duration: 0.25, repeat: -1, onRepeat: () => {
          const c = all[Math.floor(Math.random() * all.length)];
          gsap.fromTo(c, { color: "#ffffff", textShadow: "0 0 20px #fff, 0 0 40px #ffd27a" }, { color: "#fff3cf", textShadow: "0 0 6px rgba(255,230,170,0.9)", duration: 1.2 });
        },
      });
    }, "<");
  }

  // ---------------------------------------------------------- 4. Поздравление
  $("#toCongrats").addEventListener("click", () => {
    T.track("💛 Перешла к поздравлению");
    gsap.to(current, {
      opacity: 0, duration: 0.8, onComplete: () => {
        current.classList.remove("active");
        $("#congrats").classList.remove("hidden");
        document.body.classList.remove("locked");
        window.scrollTo(0, 0);
        gsap.to(moon, { top: "6vh", yPercent: 0, scale: 0.6, opacity: 0.9, duration: 1.4, ease: "power2.inOut" });
        setupCongrats();
      },
    });
  });

  function splitWords(el) {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" ");
    return el.querySelectorAll(".w");
  }

  function setupCongrats() {
    const heroWords = splitWords($(".c-hero .split"));
    gsap.timeline()
      .from(".c-hero .eyebrow", { opacity: 0, y: 20, duration: 0.8 })
      .from(heroWords, { opacity: 0, y: 40, rotateX: -80, filter: "blur(8px)", stagger: 0.12, duration: 1, ease: "back.out(1.6)" }, "-=0.3")
      .from(".scroll-cue", { opacity: 0, duration: 0.6 });
    gsap.to(".scroll-cue", { y: 10, repeat: -1, yoyo: true, duration: 1, ease: "sine.inOut" });

    $$(".c-text").forEach((p, i) => {
      const words = splitWords(p);
      gsap.fromTo(words, { opacity: 0.08, y: 12, filter: "blur(6px)" }, {
        opacity: 1, y: 0, filter: "blur(0px)", stagger: 0.05, ease: "none",
        scrollTrigger: { trigger: p, start: "top 85%", end: "bottom 45%", scrub: 1 },
      });
      ScrollTrigger.create({ trigger: p, start: "top 50%", once: true, onEnter: () => T.track(`👀 Читает поздравление: абзац ${i + 1} из 4`) });
    });

    gsap.from("#finalLine", {
      scale: 0.4, opacity: 0, rotate: -6, ease: "back.out(1.7)", duration: 1.4,
      scrollTrigger: { trigger: "#finalLine", start: "top 80%", toggleActions: "play none none reverse", onEnter: () => {
        for (let i = 0; i < 6; i++) gsap.delayedCall(i * 0.15, () => window.Sky.shoot());
        window.Games.Fireworks.launch(7);
      } },
    });
    gsap.to("#finalLine", { scale: 1.06, repeat: -1, yoyo: true, duration: 1.2, ease: "sine.inOut" });
    ScrollTrigger.create({ trigger: "#finalLine", start: "top 60%", once: true, onEnter: () => T.track("🎉 Дочитала поздравление до конца!") });

    // Луна уплывает и уменьшается по мере прокрутки
    gsap.to(moon, { x: () => window.innerWidth * 0.35, opacity: 0.5, ease: "none",
      scrollTrigger: { trigger: "#congrats", start: "top top", end: "bottom bottom", scrub: 1.5 } });

    gsap.from(".date-card", {
      opacity: 0, y: 80, scale: 0.9, duration: 1.1, ease: "power3.out",
      scrollTrigger: { trigger: "#dateBlock", start: "top 75%", onEnter: () => T.track("☕ Дошла до выбора даты для эспрессо") },
    });
    gsap.from(".cup-big", { rotate: -20, repeat: -1, yoyo: true, duration: 1.4, ease: "sine.inOut" });
    ScrollTrigger.refresh();
  }

  // ---------------------------------------------------------- 5. Дата для эспрессо
  const today = new Date();
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $("#dateInput").min = iso(today);

  let dateSent = false;
  $("#dateForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const d = $("#dateInput").value;
    if (!d) return;
    const t = $("#timeInput").value || "—";
    const note = $("#noteInput").value.trim();
    const pretty = new Date(d + "T12:00").toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" });
    T.track(`☕☕ ${name} выбрала дату для двойного эспрессо!\n📅 ${pretty}, ${t}${note ? `\n📝 «${note}»` : ""}`);
    $("#dateDone").textContent = dateSent ? `Обновила: ${pretty}, ${t} ✦` : `Договорились: ${pretty}, ${t} ☕`;
    dateSent = true;
    gsap.from("#dateDone", { opacity: 0, y: 10, scale: 1.2, duration: 0.7, ease: "back.out(2)" });
    const r = $(".date-card").getBoundingClientRect();
    for (let i = 0; i < 4; i++) gsap.delayedCall(i * 0.2, () => window.Sky.shoot(r.left, r.top - 100));
    $("#dateForm .btn").textContent = "изменить дату ✦";
  });
  $("#laterBtn").addEventListener("click", () => {
    T.track("🤔 Нажала «пока не знаю, напишу позже» на выборе даты");
    $("#dateDone").textContent = "Хорошо, жду твоего сообщения ✦";
    gsap.from("#dateDone", { opacity: 0, y: 10, duration: 0.6 });
  });

  // ---------------------------------------------------------- Падающие звёзды по клику на небо
  let skyClicks = 0;
  document.addEventListener("click", (e) => {
    if (e.target.closest("button, input, form, .envelope, .modal, .game-card")) return;
    window.Sky.shoot(e.clientX - 120, e.clientY - 120);
    skyClicks++;
    if (skyClicks === 3 || skyClicks % 15 === 0) T.track(`🌌 Запускает падающие звёзды по небу (уже ${skyClicks})`);
  });

  // ---------------------------------------------------------- Уход со страницы
  let leftOnce = false;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      T.beacon(`🚪 ${leftOnce ? "Снова свернула" : "Свернула или закрыла"} сайт (прогресс ${done.size * 25}%)`);
      leftOnce = true;
    } else if (leftOnce) {
      T.track("🔁 Вернулась на сайт");
    }
  });
})();
