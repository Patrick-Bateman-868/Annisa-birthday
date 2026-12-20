(function () {
  gsap.registerPlugin(ScrollTrigger);
  const T = window.Tracker;
  const cfg = window.SITE_CONFIG || {};
  const name = (window.TG_CONFIG || {}).NAME || "Гость";
  const IMG = "assets/img/";
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  // ---------------------------------------------------------- Открытие сайта
  const ua = navigator.userAgent;
  const device = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "другое устройство";
  T.track(`🌙 ${name} открыла сайт!\n📱 ${device}, экран ${screen.width}×${screen.height}`);

  function toast(text) {
    const t = $("#toast");
    t.textContent = text;
    gsap.timeline().fromTo(t, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }).to(t, { opacity: 0, duration: 0.5, delay: 2.2 });
  }

  // ---------------------------------------------------------- Луна и облака
  window.MOON_TEX = window.FX.moonTexture(512);
  $(".moon").style.backgroundImage = `url(${window.MOON_TEX})`;
  const moon = $("#moon");
  // Луна медленно «восходит» и проявляется, как из-за дымки
  gsap.fromTo(moon, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 3.5, ease: "power2.out" });
  // почти незаметное дыхание ореола
  gsap.to(".moon-halo", { opacity: 0.75, scale: 1.04, duration: 6, repeat: -1, yoyo: true, ease: "sine.inOut" });
  window.FX.clouds($("#clouds"));

  // ---------------------------------------------------------- Экраны
  let current = $("#lock");
  function showScreen(id, after) {
    const next = $(id);
    gsap.to(current, {
      opacity: 0, duration: 0.6, ease: "power1.in",
      onComplete: () => {
        current.classList.remove("active");
        gsap.set(current, { clearProps: "opacity" });
        next.classList.add("active");
        next.scrollTop = 0;
        current = next;
        gsap.fromTo(next.querySelectorAll(".fx"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1, stagger: 0.08, ease: "power2.out" });
        after && after();
      },
    });
  }

  gsap.fromTo("#lock .fx", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1.4, stagger: 0.15, delay: 1.2, ease: "power2.out" });
  gsap.to("#hint", { opacity: 1, delay: 5, duration: 1.5 });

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
      $("#lockMsg").textContent = attempts < 3 ? "Не открывается. Подумай о своей ночи" : "Самая длинная ночь в году — и она твоя";
      // замок дёргается, как настоящий: короткие затухающие толчки
      gsap.timeline()
        .to("#padlock", { x: -7, rotate: -4, duration: 0.06 })
        .to("#padlock", { x: 6, rotate: 3, duration: 0.07 })
        .to("#padlock", { x: -3, rotate: -1.5, duration: 0.07 })
        .to("#padlock", { x: 0, rotate: 0, duration: 0.1 });
      gsap.fromTo("#hint", { opacity: 0.5 }, { opacity: 1, duration: 0.8 });
      if (attempts === 1) window.FX.peek(IMG + "roblox.png", { side: "right", caption: "неа", hold: 1.4, size: 120 });
      if (attempts === 3) window.FX.peek(IMG + "cola.png", { side: "bottom", caption: "ну подумай ещё", hold: 1.8, size: 150 });
      return;
    }
    T.track(`🔓 Ввела верный код «${val}» с ${attempts}-й попытки`);
    window.Music.start();
    $("#lockMsg").textContent = "";
    $("#codeInput").blur();
    gsap.timeline()
      .to(".shackle", { y: -9, duration: 0.18, ease: "power2.out" })
      .to(".shackle", { rotateY: 180, duration: 0.5, ease: "power2.inOut" })
      .to("#padlock", { y: 20, opacity: 0, duration: 0.6, ease: "power2.in" }, "+=0.25")
      .to(moon, { top: "2vh", scale: 0.55, duration: 1.8, ease: "power2.inOut" }, "<")
      .add(() => showScreen("#hub", () => T.track("🎮 Открыла экран с мини-играми")), "<0.2");
  });

  // ---------------------------------------------------------- 2. Игры + прогресс
  const done = new Set();
  const modal = $("#modal"), area = $("#gameArea"), status = $("#gameStatus");
  let cleanup = null, openedAt = 0, activeGame = null;

  function setProgress() {
    const pct = done.size * 25;
    gsap.to("#progressFill", { width: pct + "%", duration: 1.4, ease: "power2.inOut" });
    $("#progressPhase").style.setProperty("--lit", 100 - pct + "%");
    const obj = { v: parseInt($("#progressText").textContent, 10) || 0 };
    gsap.to(obj, { v: pct, duration: 1.4, ease: "power2.inOut", onUpdate: () => { $("#progressText").textContent = Math.round(obj.v) + "%"; } });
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
    gsap.fromTo(modal, { opacity: 0 }, { opacity: 1, duration: 0.3 });
    gsap.fromTo(".modal-box", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "power3.out" });
    T.track(`▶️ Начала игру «${g.title}»${done.has(key) ? " (повторно)" : ""}`);
    cleanup = g.build(area, status, (detail) => onWin(key, detail));
  }

  function closeGame(silent) {
    if (!modal.classList.contains("open")) return;
    gsap.to(".modal-box", { y: 20, opacity: 0, duration: 0.3, ease: "power2.in" });
    gsap.to(modal, {
      opacity: 0, duration: 0.35, onComplete: () => {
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
    const msg = document.createElement("div");
    msg.innerHTML = `<p class="win-msg">${detail.split(".")[0]}</p><button class="btn" style="margin-top:14px">${first ? "забрать +25%" : "готово"}</button>`;
    area.appendChild(msg);
    gsap.fromTo(msg, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.4, ease: "power2.out" });
    msg.querySelector("button").addEventListener("click", () => {
      closeGame(true);
      if (!first) return;
      done.add(key);
      const card = $(`.game-card[data-game="${key}"]`);
      gsap.delayedCall(0.3, () => card.classList.add("done"));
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

  function unlockEnvelope() {
    envReady = true;
    T.track("🎁 Прошла все 4 игры — конверт разблокирован!");
    gsap.delayedCall(1.2, () => {
      gsap.to($("#hub"), { scrollTop: $("#envZone").offsetTop - 60, duration: 1.4, ease: "power2.inOut" });
      env.classList.remove("locked");
      $("#envNote").textContent = "конверт твой — открой его";
      // Hello Kitty выглядывает из-за конверта
      gsap.timeline({ delay: 1.2 })
        .set("#envKitty", { opacity: 1 })
        .fromTo("#envKitty", { y: 0, rotate: 0 }, { y: -78, rotate: -6, duration: 0.7, ease: "power3.out" })
        .to("#envKitty", { rotate: 4, duration: 0.5, yoyo: true, repeat: 3, ease: "sine.inOut" });
      // конверт будто кладут на стол
      gsap.fromTo(env, { rotate: -2 }, { rotate: 0, duration: 1.2, ease: "elastic.out(1,0.5)", delay: 1 });
    });
  }

  function openEnvelope() {
    if (!envReady) {
      gsap.timeline().to(env, { x: -5, duration: 0.06 }).to(env, { x: 4, duration: 0.07 }).to(env, { x: 0, duration: 0.1 });
      toast(`ещё ${100 - done.size * 25}% до конверта`);
      return;
    }
    if (envOpened) return;
    envOpened = true;
    T.track("💌 Открыла конвертик");
    gsap.timeline()
      .to("#envKitty", { y: 0, duration: 0.4, ease: "power2.in" })
      // печать отрывается и падает с вращением
      .to("#envSeal", { y: -6, rotate: -8, duration: 0.15, ease: "power1.out" })
      .to("#envSeal", { y: 260, x: 40, rotate: 140, opacity: 0, duration: 0.9, ease: "power2.in" })
      // клапан открывается в 3D, на полпути темнеет от тени
      .to("#envFlap", { rotateX: 90, filter: "brightness(0.75)", duration: 0.35, ease: "power1.in" }, "-=0.7")
      .set("#envFlap", { zIndex: 0 })
      .to("#envFlap", { rotateX: 180, filter: "brightness(0.9)", duration: 0.4, ease: "power1.out" })
      // письмо выезжает с лёгким поворотом
      .to("#letter", { y: -120, rotate: -2, duration: 1, ease: "power2.out" })
      .to("#letter", { y: -140, scale: 1.4, opacity: 0, duration: 0.7, ease: "power2.in" }, "+=0.4")
      .add(() => showScreen("#poem", playPoem));
  }
  env.addEventListener("click", openEnvelope);
  env.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") openEnvelope(); });

  // ---------------------------------------------------------- 3. Стихотворение: слова проступают, как чернила
  function splitWords(el, cls = "pw") {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="${cls}">${w}</span>`).join(" ");
    return el.querySelectorAll("." + cls);
  }
  function playPoem() {
    gsap.to(moon, { top: "50%", yPercent: -50, scale: 2, opacity: 0.12, duration: 2.5, ease: "power2.inOut" });
    const lines = $$("#poemText p:not(.gap)");
    const tl = gsap.timeline({ delay: 0.6 });
    lines.forEach((p) => {
      const words = splitWords(p);
      tl.fromTo(words, { opacity: 0, y: 4 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.16, ease: "sine.out" }, "-=0.5");
    });
    tl.add(() => T.track("📜 Стихотворение проявилось полностью"));
    tl.to("#toCongrats", { autoAlpha: 1, duration: 1 });
    // медленное, едва заметное «дыхание» свечения
    tl.fromTo("#poemText", { filter: "brightness(1)" }, { filter: "brightness(1.18)", duration: 3, repeat: -1, yoyo: true, ease: "sine.inOut" }, "<");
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
        gsap.to(moon, { top: "7vh", yPercent: 0, scale: 0.7, opacity: 1, duration: 2, ease: "power2.inOut" });
        setupCongrats();
      },
    });
  });

  function setupCongrats() {
    gsap.timeline()
      .fromTo(".c-hero .kicker", { opacity: 0 }, { opacity: 1, duration: 1 })
      .fromTo("#heroLine", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.6, ease: "power2.out" }, "-=0.4")
      .fromTo(".scroll-cue", { scaleY: 0 }, { scaleY: 1, duration: 1, ease: "power2.out" });

    $$(".c-text").forEach((p, i) => {
      gsap.fromTo(p, { opacity: 0, y: 26 }, {
        opacity: 1, y: 0, duration: 1.3, ease: "power2.out",
        scrollTrigger: { trigger: p, start: "top 80%", once: true, onEnter: () => T.track(`👀 Читает поздравление: абзац ${i + 1} из 4`) },
      });
    });

    // полароиды «падают» на стол: сверху, с поворотом и лёгкой отдачей
    $$(".polaroid").forEach((ph, i) => {
      const finalRot = i % 2 ? 3 : -4;
      gsap.fromTo(ph, { y: -80, rotate: finalRot + (i % 2 ? 14 : -14), opacity: 0, scale: 1.08 }, {
        y: 0, rotate: finalRot, opacity: 1, scale: 1, duration: 1.1, ease: "back.out(1.1)",
        scrollTrigger: { trigger: ph, start: "top 78%", once: true, onEnter: () => T.track(`🖼 Увидела фото «${ph.querySelector("figcaption").textContent}»`) },
      });
      gsap.to(ph.parentElement, { yPercent: -6, ease: "none", scrollTrigger: { trigger: ph, start: "top bottom", end: "bottom top", scrub: true } });
    });

    gsap.fromTo("#finalLine", { opacity: 0, scale: 0.94 }, {
      opacity: 1, scale: 1, duration: 1.6, ease: "power2.out",
      scrollTrigger: { trigger: "#finalLine", start: "top 75%", once: true, onEnter: () => {
        window.FX.fireworks(8);
        gsap.delayedCall(1.2, () => window.FX.rainConfetti(160));
        T.track("🎉 Дочитала поздравление до конца!");
      } },
    });

    // Луна смещается по мере прокрутки
    gsap.to(moon, { x: () => window.innerWidth * 0.3, y: 40, ease: "none",
      scrollTrigger: { trigger: "#congrats", start: "top top", end: "bottom bottom", scrub: 1.5 } });

    gsap.fromTo(".date-card", { opacity: 0, y: 40 }, {
      opacity: 1, y: 0, duration: 1.2, ease: "power2.out",
      scrollTrigger: { trigger: "#dateBlock", start: "top 75%", once: true, onEnter: () => T.track("☕ Дошла до выбора даты для эспрессо") },
    });
    // пар над чашками
    $$(".steam i").forEach((s, i) => {
      gsap.timeline({ repeat: -1, delay: i * 0.5 })
        .fromTo(s, { y: 0, opacity: 0, scaleX: 1 }, { y: -14, opacity: 0.6, scaleX: 1.3, duration: 1.1, ease: "sine.out" })
        .to(s, { y: -30, opacity: 0, scaleX: 1.8, duration: 1.3, ease: "sine.in" });
    });
    ScrollTrigger.refresh();
  }

  // ---------------------------------------------------------- 5. Дата для эспрессо
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $("#dateInput").min = iso(new Date());

  let dateSent = false;
  $("#dateForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const d = $("#dateInput").value;
    if (!d) return;
    const t = $("#timeInput").value || "—";
    const note = $("#noteInput").value.trim();
    const pretty = new Date(d + "T12:00").toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" });
    T.track(`☕☕ ${name} выбрала дату для двойного эспрессо!\n📅 ${pretty}, ${t}${note ? `\n📝 «${note}»` : ""}`);
    $("#dateDone").textContent = dateSent ? `Обновила: ${pretty}, ${t}` : `Договорились: ${pretty}, ${t}`;
    gsap.fromTo("#dateDone", { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" });
    if (!dateSent) {
      window.FX.peek(IMG + "oke.png", { side: "bottom", caption: "оке, записал", hold: 2.4, size: 150 });
      const r = $(".date-card").getBoundingClientRect();
      window.FX.burstConfetti(r.left + r.width / 2, r.top + 60, 90);
    }
    dateSent = true;
    $("#dateForm .btn").textContent = "изменить дату";
  });
  $("#laterBtn").addEventListener("click", () => {
    T.track("🤔 Нажала «пока не знаю, напишу позже» на выборе даты");
    $("#dateDone").textContent = "Хорошо, жду твоего сообщения";
    gsap.fromTo("#dateDone", { opacity: 0 }, { opacity: 1, duration: 0.8 });
  });

  // ---------------------------------------------------------- Падающие звёзды по клику на небо
  let skyClicks = 0;
  document.addEventListener("click", (e) => {
    if (e.target.closest("button, input, form, .envelope, .modal, .game-card, .polaroid")) return;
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
