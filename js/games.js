// Четыре простые мини-игры. Каждая: build(area, status, win) → функция очистки.
(function () {
  const rand = (a, b) => a + Math.random() * (b - a);
  const IMG = "assets/img/";
  const centerOf = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  // ============================================================ 1. Задуй свечи
  function candles(area, status, win) {
    const icing = Array.from({ length: 9 }, (_, i) => `<i style="left:${8 + i * 25}px;height:${rand(8, 20)}px"></i>`).join("");
    area.innerHTML = `
      <div class="cake-scene">
        <div class="cake-light"></div>
        <div class="candles">${Array.from({ length: 5 }, () => '<div class="candle"><div class="flame"></div><div class="wick"></div></div>').join("")}</div>
        <div class="cake"><div class="cake-icing">${icing}</div></div>
      </div>
      <button class="btn" id="micBtn">подуть в микрофон</button>
      <p class="tiny">или просто нажимай на огоньки</p>`;
    status.textContent = "Загадай желание и задуй все свечи";
    const flames = [...area.querySelectorAll(".flame")];
    const light = area.querySelector(".cake-light");

    // живое пламя: случайные колебания, каждый раз новые значения
    const flick = flames.map((f) => gsap.to(f, {
      scaleY: "random(0.88, 1.12)", scaleX: "random(0.9, 1.05)", skewX: "random(-4, 4)", opacity: "random(0.88, 1)",
      duration: "random(0.07, 0.16)", repeat: -1, repeatRefresh: true, ease: "none",
    }));
    const lightFlick = gsap.to(light, { opacity: "random(0.8, 1)", scale: "random(0.97, 1.03)", duration: 0.12, repeat: -1, repeatRefresh: true, ease: "none" });

    let left = flames.length, stream = null, raf = null, viaMic = false, over = false;

    function blow(i) {
      const f = flames[i];
      if (!f || f.dataset.out) return;
      f.dataset.out = "1"; flick[i].kill(); left--;
      gsap.timeline()
        .to(f, { skewX: -30, scaleY: 0.6, duration: 0.08 })
        .to(f, { scale: 0, opacity: 0, duration: 0.18, ease: "power2.in" });
      gsap.to(light, { opacity: 0.2 + 0.8 * (left / flames.length), duration: 0.4, overwrite: "auto" });
      // струйка дыма поднимается и рассеивается
      for (let k = 0; k < 3; k++) {
        const smoke = document.createElement("div");
        smoke.className = "smoke";
        f.parentElement.appendChild(smoke);
        gsap.fromTo(smoke, { y: 0, x: 0, opacity: 0.55, scale: 0.4 },
          { y: -70 - k * 12, x: rand(-14, 14), opacity: 0, scale: 2.2, duration: 1.8 + k * 0.3, delay: k * 0.15, ease: "power1.out", onComplete: () => smoke.remove() });
      }
      status.textContent = left ? `Осталось свечей: ${left}` : "";
      if (!left) finish();
    }
    function finish() {
      over = true; stop(); lightFlick.kill();
      gsap.to(light, { opacity: 0, duration: 0.6 });
      const [cx, cy] = centerOf(area.querySelector(".cake"));
      window.FX.burstConfetti(cx, cy - 40, 110);
      win(viaMic ? "Задула свечи по-настоящему — в микрофон!" : "Все свечи задуты. Желание уже в пути");
    }
    flames.forEach((f, i) => f.parentElement.addEventListener("pointerdown", () => blow(i)));

    area.querySelector("#micBtn").addEventListener("click", async (e) => {
      const b = e.currentTarget;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch (err) { b.textContent = "микрофон недоступен — нажимай на огоньки"; b.disabled = true; return; }
      b.textContent = "дуй сильнее"; b.disabled = true;
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const an = ac.createAnalyser(); an.fftSize = 512;
      ac.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.fftSize);
      let loud = 0;
      (function loop() {
        if (over) return;
        an.getByteTimeDomainData(buf);
        let sum = 0; for (const v of buf) sum += ((v - 128) / 128) ** 2;
        const rms = Math.sqrt(sum / buf.length);
        if (rms > 0.15) {
          loud++;
          // огоньки клонятся от ветра
          flames.forEach((f) => { if (!f.dataset.out) gsap.to(f, { skewX: -18 - rms * 40, duration: 0.08, overwrite: "auto" }); });
          if (loud % 8 === 0) { viaMic = true; blow(flames.findIndex((f) => !f.dataset.out)); }
        } else loud = 0;
        raf = requestAnimationFrame(loop);
      })();
    });
    function stop() { cancelAnimationFrame(raf); stream && stream.getTracks().forEach((t) => t.stop()); }
    return () => { over = true; stop(); flick.forEach((t) => t.kill()); lightFlick.kill(); };
  }

  // ============================================================ 2. Сотри облака
  function scratch(area, status, win) {
    area.innerHTML = `
      <div class="scratch-wrap">
        <div class="scratch-secret">
          <span class="secret-small">луна просила передать:</span>
          <span class="secret-big">ты — самый солнечный человек этой зимы</span>
          <span class="secret-small">и это научный факт</span>
        </div>
        <canvas class="scratch-cv"></canvas>
      </div>`;
    status.textContent = "Под облаками что-то спрятано. Сотри их пальцем";
    const wrap = area.querySelector(".scratch-wrap");
    const cv = area.querySelector(".scratch-cv");
    const W = wrap.clientWidth, H = wrap.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext("2d");
    ctx.scale(dpr, dpr);
    // ночные облака: много мягких слоёв
    ctx.fillStyle = "#2a3150"; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      const x = rand(-20, W + 20), y = rand(-20, H + 20), r = rand(25, 70);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const l = rand(70, 120);
      g.addColorStop(0, `rgba(${l},${l + 8},${l + 35},0.5)`); g.addColorStop(1, `rgba(${l},${l + 8},${l + 35},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    ctx.fillStyle = "rgba(230,232,245,0.7)"; ctx.font = "italic 20px 'Cormorant Garamond', serif"; ctx.textAlign = "center";
    ctx.fillText("сотри облака", W / 2, H / 2 + 6);
    ctx.globalCompositeOperation = "destination-out";

    let down = false, last = null, moves = 0, done = false;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    function dab(x, y) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, 30);
      g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.6, "rgba(0,0,0,0.8)"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.fill();
    }
    function draw(p) {
      // мягкая кисть, точки через каждые 6px, чтобы линия была сплошной
      const from = last || p;
      const steps = Math.max(1, Math.ceil(Math.hypot(p[0] - from[0], p[1] - from[1]) / 6));
      for (let s = 1; s <= steps; s++) dab(from[0] + (p[0] - from[0]) * s / steps, from[1] + (p[1] - from[1]) * s / steps);
      last = p;
      if (++moves % 10 === 0) check();
    }
    function check() {
      if (done) return;
      const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0, total = 0;
      for (let i = 3; i < d.length; i += 64) { total++; if (d[i] < 60) clear++; }
      if (clear / total > 0.5) {
        done = true;
        gsap.to(cv, { opacity: 0, duration: 1.2, ease: "power1.out" });
        const [cx, cy] = centerOf(wrap);
        window.FX.burstConfetti(cx, cy, 70, 0.8);
        win("Облака разогнаны — секрет луны раскрыт");
      }
    }
    cv.addEventListener("pointerdown", (e) => { down = true; last = null; cv.setPointerCapture(e.pointerId); draw(pos(e)); });
    cv.addEventListener("pointermove", (e) => { if (down) draw(pos(e)); });
    cv.addEventListener("pointerup", () => { down = false; check(); });
    return () => {};
  }

  // ============================================================ 3. Подарок-убегашка
  function runaway(area, status, win) {
    area.innerHTML = `<div class="run-field"><button class="run-gift" aria-label="Подарок"><div class="gift-box"></div><div class="gift-lid"></div><div class="gift-bow"></div></button></div>`;
    status.textContent = "Просто нажми на подарок. Это же легко… правда?";
    const field = area.querySelector(".run-field"), gift = area.querySelector(".run-gift");
    const taunts = ["Не так быстро", "Мимо", "Ну почти…", "Ещё чуть-чуть", "Ладно-ладно, сдаюсь"];
    let escapes = 0, opened = false;
    const idle = gsap.to(gift, { y: -4, duration: 1.4, repeat: -1, yoyo: true, ease: "sine.inOut" });

    function escape(e) {
      if (opened) return;
      e.preventDefault();
      if (escapes < 4) {
        const fw = field.clientWidth - 90, fh = field.clientHeight - 90;
        const nx = rand(0, fw), ny = rand(0, fh);
        status.textContent = taunts[escapes];
        escapes++;
        // прыжок по дуге, с наклоном по направлению и «приземлением»
        const cur = gift.offsetLeft;
        gsap.timeline()
          .to(gift, { left: nx, top: ny, rotate: nx > cur ? 18 : -18, duration: 0.32, ease: "power2.out" })
          .to(gift, { rotate: 0, duration: 0.5, ease: "elastic.out(1,0.4)" });
        if (escapes === 2) window.FX.peek(IMG + "roblox.png", { side: "right", caption: "хи-хи", hold: 1.2, size: 120 });
        if (escapes === 4) {
          status.textContent = taunts[4];
          gsap.to(gift, { left: (field.clientWidth - 90) / 2, top: (field.clientHeight - 90) / 2, duration: 0.9, ease: "power2.inOut", delay: 0.5 });
        }
        return;
      }
      open();
    }
    function open() {
      opened = true; idle.kill();
      gsap.timeline()
        .to(gift, { rotate: 6, duration: 0.06, repeat: 7, yoyo: true, ease: "none" })
        .set(gift, { rotate: 0 })
        .to(gift.querySelector(".gift-lid"), { y: -70, x: -40, rotate: -50, opacity: 0, duration: 0.6, ease: "power2.out" })
        .to(gift.querySelector(".gift-bow"), { y: -90, x: 30, rotate: 80, opacity: 0, duration: 0.6, ease: "power2.out" }, "<")
        .add(() => {
          const [cx, cy] = centerOf(gift);
          window.FX.burstConfetti(cx, cy, 120);
        }, "<")
        .to(gift, { y: 40, opacity: 0, duration: 0.5, ease: "power2.in" }, "+=0.1")
        .add(() => {
          const c = document.createElement("div");
          c.className = "coupon";
          c.innerHTML = `<span class="coupon-tag">купон · бессрочный</span><b>Одно любое желание</b><span>исполню без вопросов и отговорок</span>`;
          field.appendChild(c);
          gsap.fromTo(c, { y: 60, rotate: -8, opacity: 0 }, { y: 0, rotate: -2, opacity: 1, duration: 0.9, ease: "power3.out" });
          status.textContent = "Сделай скриншот — купон действителен";
        }, "-=0.2")
        .add(() => win("Подарок пойман. Внутри — купон на одно желание"), "+=0.7");
    }
    gift.addEventListener("pointerdown", escape);
    gift.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && escapes < 3) escape(e); });
    return () => gsap.killTweensOf(gift);
  }

  // ============================================================ 4. Заряди луну
  function charge(area, status, win) {
    area.innerHTML = `
      <div class="charge-scene">
        <div class="charge-moon"><div class="cm-glow"></div><div class="cm-body"></div><div class="cm-heat"></div></div>
        <div class="charge-ring"><div class="charge-fill"></div></div>
      </div>
      <p class="tiny">зажми луну и держи</p>`;
    status.textContent = "Зажми луну пальцем и не отпускай";
    const moon = area.querySelector(".charge-moon");
    area.querySelector(".cm-body").style.backgroundImage = `url(${window.MOON_TEX})`;
    const fill = area.querySelector(".charge-fill");
    let done = false, fails = 0;
    const tl = gsap.timeline({ paused: true, onComplete: boom })
      .to(moon, { scale: 1.5, duration: 2.6, ease: "power1.in" }, 0)
      .to(area.querySelector(".cm-glow"), { opacity: 1, scale: 1.6, duration: 2.6, ease: "power1.in" }, 0)
      .to(area.querySelector(".cm-heat"), { opacity: 0.85, duration: 2.6, ease: "power2.in" }, 0)
      .to(fill, { width: "100%", duration: 2.6, ease: "none" }, 0);
    let shake, msgTimer;
    const msgs = ["Держи…", "Луна нагревается", "Ещё немного", "Сейчас будет…"];

    function press(e) {
      if (done) return;
      e.preventDefault();
      tl.timeScale(1).play();
      // дрожь нарастает вместе с зарядом
      shake = gsap.to(moon, { x: () => rand(-1, 1) * 6 * tl.progress(), y: () => rand(-1, 1) * 6 * tl.progress(), duration: 0.04, repeat: -1, repeatRefresh: true, ease: "none" });
      let k = 0;
      status.textContent = msgs[0];
      msgTimer = setInterval(() => { status.textContent = msgs[Math.min(++k, msgs.length - 1)]; }, 650);
    }
    function release() {
      if (done || !shake) return;
      clearInterval(msgTimer);
      shake.kill(); shake = null; gsap.to(moon, { x: 0, y: 0, duration: 0.2 });
      if (tl.progress() > 0 && tl.progress() < 1) {
        tl.timeScale(2.5).reverse();
        fails++;
        status.textContent = "Отпустила — луна остыла. Держи дольше";
        if (fails === 1) window.FX.peek(IMG + "cola.png", { side: "bottom", caption: "луна остыла…", hold: 1.6, size: 150 });
      }
    }
    function boom() {
      done = true; clearInterval(msgTimer); shake && shake.kill();
      const [cx, cy] = centerOf(moon);
      gsap.to(moon, { scale: 2.4, opacity: 0, duration: 0.35, ease: "power3.out" });
      const flash = document.createElement("div");
      flash.className = "flash";
      document.body.appendChild(flash);
      gsap.fromTo(flash, { opacity: 0.85 }, { opacity: 0, duration: 1.4, ease: "power2.out", onComplete: () => flash.remove() });
      window.FX.boomAt(cx, cy, 40);
      window.FX.fireworks(7);
      status.textContent = "Это салют в твою честь";
      gsap.delayedCall(1, () => win("Луна взорвалась салютом в твою честь"));
    }
    moon.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    moon.addEventListener("contextmenu", (e) => e.preventDefault());
    return () => {
      done = true; clearInterval(msgTimer); tl.kill(); shake && shake.kill();
      window.removeEventListener("pointerup", release); window.removeEventListener("pointercancel", release);
    };
  }

  window.Games = {
    list: {
      candles: { title: "Задуй свечи", build: candles },
      scratch: { title: "Сотри облака", build: scratch },
      runaway: { title: "Поймай подарок", build: runaway },
      charge: { title: "Заряди луну", build: charge },
    },
  };
})();
