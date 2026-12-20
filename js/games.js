// Четыре простые мини-игры с эффектом. Каждая: build(area, status, win) → функция очистки.
(function () {
  const rand = (a, b) => a + Math.random() * (b - a);

  // ---------- Вспышка звёздочек внутри area ----------
  function burst(area, x, y, n = 14, chars = ["✦", "✧", "★", "♡"]) {
    for (let i = 0; i < n; i++) {
      const s = document.createElement("span");
      s.textContent = chars[i % chars.length];
      s.style.cssText = `position:absolute;left:${x}px;top:${y}px;color:#ffe7a8;pointer-events:none;font-size:${rand(12, 24)}px;text-shadow:0 0 8px #ffd27a;z-index:5`;
      area.appendChild(s);
      const a = rand(0, Math.PI * 2), d = rand(50, 140);
      gsap.fromTo(s, { x: 0, y: 0, opacity: 1, scale: 0.4 }, {
        x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: 0, scale: 1.3, rotate: rand(-180, 180),
        duration: rand(0.8, 1.4), ease: "power2.out", onComplete: () => s.remove(),
      });
    }
  }

  // ---------- Салют на весь экран ----------
  const Fireworks = (function () {
    let cv, ctx, parts = [], running = false;
    function ensure() {
      if (cv) return;
      cv = document.createElement("canvas");
      cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:35";
      document.body.appendChild(cv);
      ctx = cv.getContext("2d");
      const rs = () => { cv.width = innerWidth; cv.height = innerHeight; };
      rs(); addEventListener("resize", rs);
    }
    function tick() {
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.globalCompositeOperation = "lighter";
      for (const p of parts) {
        p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.05;
        p.x += p.vx; p.y += p.vy; p.life -= p.decay;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7);
        ctx.fillStyle = `hsla(${p.h},100%,70%,${Math.max(p.life, 0)})`; ctx.fill();
      }
      parts = parts.filter((p) => p.life > 0);
      if (!parts.length) { running = false; gsap.ticker.remove(tick); ctx.clearRect(0, 0, cv.width, cv.height); }
    }
    function boom(x, y, hue) {
      const n = 70, h = hue ?? rand(0, 360);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, sp = rand(2, 6.5);
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rand(1.2, 2.6), h: h + rand(-25, 25), life: 1, decay: rand(0.008, 0.016) });
      }
      if (!running) { running = true; gsap.ticker.add(tick); }
    }
    function launch(count = 6) {
      ensure();
      for (let i = 0; i < count; i++) {
        gsap.delayedCall(i * 0.32, () => boom(rand(innerWidth * 0.15, innerWidth * 0.85), rand(innerHeight * 0.15, innerHeight * 0.55), [45, 330, 260, 190, 15][i % 5]));
      }
    }
    return { launch, boom: (x, y, h) => { ensure(); boom(x, y, h); } };
  })();

  // ============================================================ 1. Задуй свечи
  function candles(area, status, win) {
    area.innerHTML = `
      <div class="cake-scene">
        <div class="candles">${Array.from({ length: 5 }, () => '<div class="candle"><div class="flame"></div><div class="wick"></div></div>').join("")}</div>
        <div class="cake"><div class="cake-top"></div><div class="cake-cream"></div><span class="cake-moon">☾</span></div>
      </div>
      <button class="btn" id="micBtn">🎤 подуть в микрофон</button>
      <p class="tiny">…или просто нажимай на огоньки</p>`;
    status.textContent = "Загадай желание и задуй все свечи!";
    const flames = [...area.querySelectorAll(".flame")];
    const flick = flames.map((f) => gsap.to(f, { scaleY: rand(1.1, 1.3), scaleX: rand(0.85, 0.95), skewX: rand(-6, 6), duration: rand(0.12, 0.2), repeat: -1, yoyo: true, ease: "sine.inOut" }));
    let left = flames.length, stream = null, raf = null, viaMic = false, over = false;

    function blow(i) {
      const f = flames[i];
      if (!f || f.dataset.out) return;
      f.dataset.out = "1"; flick[i].kill(); left--;
      gsap.to(f, { scale: 0, opacity: 0, duration: 0.25, ease: "power2.in" });
      // дымок
      const smoke = document.createElement("div");
      smoke.className = "smoke";
      f.parentElement.appendChild(smoke);
      gsap.fromTo(smoke, { y: 0, opacity: 0.7, scale: 0.5 }, { y: -50, x: rand(-12, 12), opacity: 0, scale: 2, duration: 1.4, ease: "power1.out", onComplete: () => smoke.remove() });
      status.textContent = left ? `Осталось свечей: ${left}` : "";
      if (!left) finish();
    }
    function finish() {
      over = true; stop();
      gsap.to(".cake-scene", { scale: 1.05, yoyo: true, repeat: 1, duration: 0.3 });
      Fireworks.launch(4);
      win(viaMic ? "Задула свечи по-настоящему — в микрофон!" : "Все свечи задуты, желание уже летит к звёздам");
    }
    flames.forEach((f, i) => f.parentElement.addEventListener("pointerdown", () => blow(i)));

    area.querySelector("#micBtn").addEventListener("click", async (e) => {
      const b = e.currentTarget;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err) {
        b.textContent = "микрофон недоступен — нажимай на огоньки"; b.disabled = true; return;
      }
      b.textContent = "дуй! 🌬"; b.disabled = true;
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
        if (rms > 0.18) {
          loud++;
          gsap.to(flames.filter((f) => !f.dataset.out), { skewX: -25, duration: 0.1 });
          if (loud % 8 === 0) { viaMic = true; blow(flames.findIndex((f) => !f.dataset.out)); }
        } else loud = 0;
        raf = requestAnimationFrame(loop);
      })();
    });
    function stop() { cancelAnimationFrame(raf); stream && stream.getTracks().forEach((t) => t.stop()); }
    return () => { over = true; stop(); flick.forEach((t) => t.kill()); };
  }

  // ============================================================ 2. Сотри облака
  function scratch(area, status, win) {
    area.innerHTML = `
      <div class="scratch-wrap">
        <div class="scratch-secret">
          <span class="secret-small">луна просила передать:</span>
          <span class="secret-big">ты — самый солнечный человек этой зимы ☀️</span>
          <span class="secret-small">(и это научный факт)</span>
        </div>
        <canvas class="scratch-cv"></canvas>
      </div>`;
    status.textContent = "Под облаками что-то спрятано. Сотри их пальцем!";
    const wrap = area.querySelector(".scratch-wrap");
    const cv = area.querySelector(".scratch-cv");
    const W = wrap.clientWidth, H = wrap.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext("2d");
    ctx.scale(dpr, dpr);
    // облака
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#5a6390"); g.addColorStop(1, "#3a4170");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      ctx.beginPath(); ctx.arc(rand(0, W), rand(0, H), rand(20, 50), 0, 7);
      ctx.fillStyle = `rgba(200,205,235,${rand(0.08, 0.22)})`; ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.font = "22px 'Marck Script', cursive"; ctx.textAlign = "center";
    ctx.fillText("☁ сотри меня ☁", W / 2, H / 2 + 8);
    ctx.globalCompositeOperation = "destination-out";

    let down = false, last = null, moves = 0, done = false;
    function pos(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function draw(p) {
      ctx.lineWidth = 46; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(...(last || p)); ctx.lineTo(...p); ctx.stroke();
      ctx.beginPath(); ctx.arc(p[0], p[1], 23, 0, 7); ctx.fill();
      last = p;
      if (++moves % 12 === 0) check();
    }
    function check() {
      const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0, total = 0;
      for (let i = 3; i < d.length; i += 64) { total++; if (d[i] < 40) clear++; }
      const pct = clear / total;
      if (pct > 0.5 && !done) {
        done = true;
        gsap.to(cv, { opacity: 0, duration: 0.8 });
        gsap.from(".secret-big", { scale: 0.6, duration: 0.9, ease: "back.out(2)" });
        burst(area, W / 2, H / 2, 24);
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
    area.innerHTML = `<div class="run-field"><button class="run-gift" aria-label="Подарок">🎁</button></div>`;
    status.textContent = "Просто нажми на подарок. Это же легко… правда?";
    const field = area.querySelector(".run-field"), gift = area.querySelector(".run-gift");
    const taunts = ["Не так быстро! 😜", "Хи-хи, мимо!", "Ну почти…", "Ещё чуть-чуть!", "Ладно-ладно, сдаюсь 🙈"];
    let escapes = 0, opened = false;
    gsap.to(gift, { y: -8, rotate: 4, duration: 0.6, repeat: -1, yoyo: true, ease: "sine.inOut" });

    function escape(e) {
      if (opened) return;
      e.preventDefault();
      if (escapes < 4) {
        const fw = field.clientWidth - 90, fh = field.clientHeight - 90;
        status.textContent = taunts[escapes];
        escapes++;
        gsap.to(gift, { left: rand(0, fw), top: rand(0, fh), rotate: rand(-30, 30), duration: 0.35, ease: "back.out(2)" });
        if (escapes === 4) {
          status.textContent = taunts[4];
          gsap.to(gift, { left: (field.clientWidth - 90) / 2, top: (field.clientHeight - 90) / 2, rotate: 0, duration: 0.8, ease: "power2.inOut", delay: 0.4 });
        }
        return;
      }
      open();
    }
    function open() {
      opened = true;
      gsap.killTweensOf(gift);
      gsap.timeline()
        .to(gift, { rotate: 12, duration: 0.07, repeat: 9, yoyo: true })
        .to(gift, { scale: 1.6, opacity: 0, duration: 0.35, ease: "power2.in" })
        .add(() => {
          const r = field.getBoundingClientRect();
          Fireworks.boom(r.left + r.width / 2, r.top + r.height / 2, 330);
          burst(field, field.clientWidth / 2, field.clientHeight / 2, 30, ["🎉", "✦", "♡", "🎊"]);
          const c = document.createElement("div");
          c.className = "coupon";
          c.innerHTML = `<span class="coupon-tag">КУПОН ✦ бессрочный</span><b>Одно любое желание</b><span>исполню без вопросов и отговорок</span>`;
          field.appendChild(c);
          gsap.from(c, { scale: 0, rotate: -20, duration: 0.9, ease: "elastic.out(1,0.5)" });
          status.textContent = "Сделай скриншот — купон действителен 😉";
        })
        .add(() => win("Подарок пойман! Внутри — купон на одно желание"), "+=0.6");
    }
    gift.addEventListener("pointerdown", escape);
    // на компьютере подарок убегает ещё от наведения курсора
    gift.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && escapes < 3) escape(e); });
    return () => gsap.killTweensOf(gift);
  }

  // ============================================================ 4. Заряди луну
  function charge(area, status, win) {
    area.innerHTML = `
      <div class="charge-scene">
        <div class="charge-moon"><div class="cm-glow"></div><div class="cm-body"></div></div>
        <div class="charge-ring"><div class="charge-fill"></div></div>
      </div>
      <p class="tiny">зажми луну и держи</p>`;
    status.textContent = "Зажми луну пальцем и не отпускай…";
    const moon = area.querySelector(".charge-moon"), fill = area.querySelector(".charge-fill");
    let done = false;
    const tl = gsap.timeline({ paused: true, onComplete: boom })
      .to(moon, { scale: 1.55, duration: 2.6, ease: "power1.in" }, 0)
      .to(".cm-glow", { opacity: 1, scale: 1.8, duration: 2.6 }, 0)
      .to(".cm-body", { background: "radial-gradient(circle at 35% 35%, #ffffff, #ffe08a 50%, #ff9f6b)", duration: 2.6 }, 0)
      .to(fill, { width: "100%", duration: 2.6, ease: "none" }, 0);
    let shake;
    const msgs = ["Держи…", "Луна заряжается ⚡", "Ещё немного!", "Сейчас будет…"];
    let msgTimer;

    function press(e) {
      if (done) return;
      e.preventDefault();
      tl.timeScale(1).play();
      shake = gsap.to(moon, { x: "random(-5,5)", y: "random(-5,5)", duration: 0.05, repeat: -1, repeatRefresh: true });
      let k = 0;
      msgTimer = setInterval(() => { status.textContent = msgs[Math.min(k++, msgs.length - 1)]; }, 650);
    }
    function release() {
      if (done) return;
      clearInterval(msgTimer);
      shake && shake.kill(); gsap.to(moon, { x: 0, y: 0, duration: 0.2 });
      if (tl.progress() > 0 && tl.progress() < 1) {
        tl.timeScale(3).reverse();
        status.textContent = "Отпустила — луна разрядилась 🙃 Держи дольше!";
      }
    }
    function boom() {
      done = true; clearInterval(msgTimer); shake && shake.kill();
      const r = moon.getBoundingClientRect();
      gsap.to(moon, { scale: 3, opacity: 0, duration: 0.4, ease: "power3.out" });
      const flash = document.createElement("div");
      flash.className = "flash";
      document.body.appendChild(flash);
      gsap.fromTo(flash, { opacity: 0.9 }, { opacity: 0, duration: 1.2, onComplete: () => flash.remove() });
      Fireworks.boom(r.left + r.width / 2, r.top + r.height / 2, 45);
      Fireworks.launch(8);
      for (let i = 0; i < 6; i++) gsap.delayedCall(i * 0.2, () => window.Sky && window.Sky.shoot());
      status.textContent = "БУМ! 🎆 Это салют в твою честь";
      gsap.delayedCall(0.8, () => win("Луна взорвалась салютом в твою честь"));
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
    burst,
    Fireworks,
  };
})();
