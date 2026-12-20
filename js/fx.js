// Эффекты: текстура Луны, облака, бумажное конфетти, салют, «выглядывающие» картинки.
(function () {
  const rand = (a, b) => a + Math.random() * (b - a);

  // ------------------------------------------------------------ Луна: процедурная текстура
  function moonTexture(size = 512) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const x = c.getContext("2d");
    const R = size / 2;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    x.save();
    x.beginPath(); x.arc(R, R, R, 0, Math.PI * 2); x.clip();

    // основа
    let g = x.createRadialGradient(R * 0.85, R * 0.8, R * 0.1, R, R, R);
    g.addColorStop(0, "#f1ece0"); g.addColorStop(0.7, "#dcd5c4"); g.addColorStop(1, "#bdb5a2");
    x.fillStyle = g; x.fillRect(0, 0, size, size);

    // мелкая зернистость
    for (let i = 0; i < 9000; i++) {
      x.fillStyle = rnd() < 0.5 ? `rgba(90,85,75,${rnd() * 0.06})` : `rgba(255,255,250,${rnd() * 0.07})`;
      x.fillRect(rnd() * size, rnd() * size, 1 + rnd() * 2, 1 + rnd() * 2);
    }

    // «моря» — тёмные пятна примерно как на видимой стороне Луны
    const maria = [
      [0.36, 0.30, 0.20], [0.22, 0.50, 0.24], [0.55, 0.33, 0.12], [0.66, 0.47, 0.14],
      [0.78, 0.60, 0.09], [0.45, 0.62, 0.11], [0.38, 0.75, 0.10], [0.70, 0.30, 0.08], [0.30, 0.18, 0.08],
    ];
    for (const [mx, my, mr] of maria) {
      for (let k = 0; k < 22; k++) {
        const px = (mx + (rnd() - 0.5) * mr * 0.9) * size;
        const py = (my + (rnd() - 0.5) * mr * 0.9) * size;
        const pr = mr * size * (0.35 + rnd() * 0.5);
        const mg = x.createRadialGradient(px, py, 0, px, py, pr);
        mg.addColorStop(0, "rgba(105,106,108,0.13)"); mg.addColorStop(0.7, "rgba(105,106,108,0.07)"); mg.addColorStop(1, "rgba(105,106,108,0)");
        x.fillStyle = mg; x.beginPath(); x.arc(px, py, pr, 0, Math.PI * 2); x.fill();
      }
    }

    // кратеры: мягкая чаша + светлый вал со стороны света (едва заметные, как в бинокль)
    for (let i = 0; i < 110; i++) {
      const cr = Math.pow(rnd(), 4) * size * 0.035 + 1;
      const cx = rnd() * size, cy = rnd() * size;
      const cg = x.createRadialGradient(cx - cr * 0.3, cy - cr * 0.3, 0, cx, cy, cr);
      cg.addColorStop(0, "rgba(95,90,80,0.1)"); cg.addColorStop(0.8, "rgba(95,90,80,0.04)"); cg.addColorStop(1, "rgba(95,90,80,0)");
      x.fillStyle = cg; x.beginPath(); x.arc(cx, cy, cr, 0, Math.PI * 2); x.fill();
      x.strokeStyle = `rgba(255,252,240,${0.05 + rnd() * 0.07})`; x.lineWidth = Math.max(0.5, cr * 0.15);
      x.beginPath(); x.arc(cx, cy, cr * 0.9, Math.PI * 0.15, Math.PI * 0.85); x.stroke();
    }

    // Тихо и его лучи
    const tx = size * 0.43, ty = size * 0.86;
    for (let i = 0; i < 26; i++) {
      const a = rnd() * Math.PI * 2, l = size * (0.15 + rnd() * 0.35);
      const lg = x.createLinearGradient(tx, ty, tx + Math.cos(a) * l, ty + Math.sin(a) * l);
      lg.addColorStop(0, "rgba(255,255,248,0.16)"); lg.addColorStop(1, "rgba(255,255,248,0)");
      x.strokeStyle = lg; x.lineWidth = 1 + rnd() * 2;
      x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx + Math.cos(a) * l, ty + Math.sin(a) * l); x.stroke();
    }
    g = x.createRadialGradient(tx, ty, 0, tx, ty, size * 0.025);
    g.addColorStop(0, "rgba(255,255,250,0.8)"); g.addColorStop(1, "rgba(255,255,250,0)");
    x.fillStyle = g; x.beginPath(); x.arc(tx, ty, size * 0.025, 0, Math.PI * 2); x.fill();

    // потемнение к краю диска
    g = x.createRadialGradient(R, R, R * 0.55, R, R, R);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.85, "rgba(40,35,30,0.18)"); g.addColorStop(1, "rgba(30,25,20,0.45)");
    x.fillStyle = g; x.fillRect(0, 0, size, size);
    x.restore();
    return c.toDataURL("image/png");
  }

  // ------------------------------------------------------------ Облака, медленно плывущие мимо Луны
  function clouds(container) {
    const defs = [
      { top: "4vh", w: 520, h: 90, o: 0.55, dur: 140, delay: -30 },
      { top: "15vh", w: 380, h: 70, o: 0.4, dur: 180, delay: -120 },
      { top: "24vh", w: 640, h: 110, o: 0.3, dur: 220, delay: -60 },
    ];
    defs.forEach((d) => {
      const el = document.createElement("div");
      el.className = "cloud";
      el.style.cssText = `top:${d.top};width:${d.w}px;height:${d.h}px;opacity:${d.o}`;
      container.appendChild(el);
      const tl = gsap.fromTo(el, { x: -d.w }, { x: () => innerWidth + d.w, duration: d.dur, ease: "none", repeat: -1 });
      tl.progress(Math.abs(d.delay) / d.dur);
    });
  }

  // ------------------------------------------------------------ Общий полноэкранный холст
  let cv, ctx, running = false;
  const confetti = [], sparks = [], rockets = [];
  function ensure() {
    if (cv) return;
    cv = document.createElement("canvas");
    cv.className = "fx-canvas";
    document.body.appendChild(cv);
    ctx = cv.getContext("2d");
    const rs = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      cv.width = innerWidth * d; cv.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    rs(); addEventListener("resize", rs);
  }
  function start() { if (!running) { running = true; gsap.ticker.add(tick); } }

  function tick() {
    const W = innerWidth, H = innerHeight;
    ctx.clearRect(0, 0, W, H);

    // ракеты
    for (const r of rockets) {
      r.vy += 0.06; r.x += r.vx; r.y += r.vy;
      r.trail.push([r.x, r.y]); if (r.trail.length > 10) r.trail.shift();
      ctx.strokeStyle = "rgba(255,220,170,0.6)"; ctx.lineWidth = 1.5; ctx.beginPath();
      r.trail.forEach(([tx, ty], i) => (i ? ctx.lineTo(tx, ty) : ctx.moveTo(tx, ty))); ctx.stroke();
      if (r.vy >= -0.6) { r.dead = true; explode(r.x, r.y, r.hue); }
    }
    for (let i = rockets.length - 1; i >= 0; i--) if (rockets[i].dead) rockets.splice(i, 1);

    // искры салюта
    ctx.globalCompositeOperation = "lighter";
    for (const s of sparks) {
      s.px = s.x; s.py = s.y;
      s.vx *= 0.975; s.vy = s.vy * 0.975 + 0.035;
      s.x += s.vx; s.y += s.vy; s.life -= s.decay;
      let a = Math.max(0, s.life);
      if (s.life < 0.35) a *= Math.random() < 0.5 ? 0.2 : 1; // мерцание в конце
      ctx.strokeStyle = `hsla(${s.hue},90%,${60 + s.life * 25}%,${a})`;
      ctx.lineWidth = s.w;
      ctx.beginPath(); ctx.moveTo(s.px, s.py); ctx.lineTo(s.x, s.y); ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].life <= 0) sparks.splice(i, 1);

    // бумажное конфетти: вращение, «переворот», сопротивление воздуха
    for (const p of confetti) {
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.11;
      p.phase += p.spin;
      p.x += p.vx + Math.sin(p.phase * 0.7) * 0.6; p.y += p.vy;
      p.rot += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      const flip = Math.cos(p.phase);
      ctx.scale(1, flip);
      ctx.fillStyle = flip > 0 ? p.c : p.c2;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
      if (p.y > H + 30) p.dead = true;
    }
    for (let i = confetti.length - 1; i >= 0; i--) if (confetti[i].dead) confetti.splice(i, 1);

    if (!rockets.length && !sparks.length && !confetti.length) { running = false; gsap.ticker.remove(tick); ctx.clearRect(0, 0, W, H); }
  }

  const PAPER = [["#f3d58c", "#d9b866"], ["#f2b3bf", "#d98f9d"], ["#cbbdf0", "#a898d4"], ["#fbf3e3", "#e2d6bf"], ["#a8d8cc", "#86bcae"]];
  function burstConfetti(x, y, n = 90, spread = 1) {
    ensure();
    for (let i = 0; i < n; i++) {
      const [c, c2] = PAPER[i % PAPER.length];
      const a = -Math.PI / 2 + rand(-0.9, 0.9) * spread, sp = rand(5, 12);
      confetti.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, w: rand(6, 10), h: rand(10, 16), rot: rand(0, 6), vr: rand(-0.15, 0.15), phase: rand(0, 6), spin: rand(0.08, 0.2), c, c2 });
    }
    start();
  }
  function rainConfetti(n = 140) {
    ensure();
    for (let i = 0; i < n; i++) {
      const [c, c2] = PAPER[i % PAPER.length];
      confetti.push({ x: rand(0, innerWidth), y: rand(-innerHeight * 0.6, -20), vx: rand(-1, 1), vy: rand(1, 3), w: rand(6, 10), h: rand(10, 16), rot: rand(0, 6), vr: rand(-0.1, 0.1), phase: rand(0, 6), spin: rand(0.06, 0.16), c, c2 });
    }
    start();
  }

  function explode(x, y, hue) {
    const n = 90;
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), sp = Math.sqrt(Math.random()) * 5.5 + 0.5;
      sparks.push({ x, y, px: x, py: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, hue: hue + rand(-12, 12), life: 1, decay: rand(0.009, 0.016), w: rand(1, 2) });
    }
    // белая вспышка в центре
    for (let i = 0; i < 12; i++) {
      const a = rand(0, Math.PI * 2), sp = rand(0.5, 2);
      sparks.push({ x, y, px: x, py: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, hue: 45, life: 0.7, decay: 0.03, w: 2.5 });
    }
  }
  const HUES = [40, 350, 275, 200, 20, 140];
  function fireworks(count = 5) {
    ensure();
    for (let i = 0; i < count; i++) {
      gsap.delayedCall(i * rand(0.35, 0.6), () => {
        const x = rand(innerWidth * 0.15, innerWidth * 0.85);
        const apex = rand(innerHeight * 0.12, innerHeight * 0.4);
        const vy = -Math.sqrt(2 * 0.06 * (innerHeight - apex));
        rockets.push({ x, y: innerHeight + 5, vx: rand(-0.6, 0.6), vy, hue: HUES[i % HUES.length], trail: [] });
        start();
      });
    }
  }
  function boomAt(x, y, hue = 40) { ensure(); explode(x, y, hue); start(); }

  // ------------------------------------------------------------ Картинка выглядывает из-за края экрана
  function peek(src, { side = "bottom", caption = "", hold = 2.2, size = 150 } = {}) {
    const wrap = document.createElement("div");
    wrap.className = `peek peek-${side}`;
    wrap.innerHTML = `<img src="${src}" alt="" style="width:${size}px">${caption ? `<span>${caption}</span>` : ""}`;
    document.body.appendChild(wrap);
    const from = side === "bottom" ? { yPercent: 110, rotate: 0 } : side === "left" ? { xPercent: -110, rotate: -14 } : { xPercent: 110, rotate: 14 };
    const to = side === "bottom" ? { yPercent: 8, rotate: rand(-4, 4) } : side === "left" ? { xPercent: -18, rotate: 8 } : { xPercent: 18, rotate: -8 };
    gsap.timeline({ onComplete: () => wrap.remove() })
      .fromTo(wrap, from, { ...to, duration: 0.55, ease: "power3.out" })
      .to(wrap, { rotate: `+=${side === "left" ? -3 : 3}`, duration: 0.25, yoyo: true, repeat: 1, ease: "sine.inOut" })
      .to(wrap, { ...from, duration: 0.45, ease: "power2.in" }, `+=${hold}`);
    return wrap;
  }

  window.FX = { moonTexture, clouds, burstConfetti, rainConfetti, fireworks, boomAt, peek };
})();
