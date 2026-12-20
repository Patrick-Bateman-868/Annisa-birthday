// Звёздное небо: мерцающие звёзды + падающие звёзды. Анимация идёт через gsap.ticker.
(function () {
  const canvas = document.getElementById("sky");
  const ctx = canvas.getContext("2d");
  let w, h, stars = [], shooters = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.floor((w * h) / 2400);
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: Math.random() * 1.3 + 0.2,
      a: Math.random() * Math.PI * 2,
      s: Math.random() * 0.02 + 0.004,
      hue: Math.random() < 0.15 ? 45 : Math.random() < 0.3 ? 230 : 0,
      depth: Math.random() * 0.3 + 0.05,
    }));
  }

  function shoot(x, y) {
    const angle = Math.PI / 4 + (Math.random() - 0.5) * 0.4;
    const speed = 9 + Math.random() * 5;
    shooters.push({
      x: x ?? Math.random() * w * 0.8, y: y ?? Math.random() * h * 0.4,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1,
    });
  }

  let scrollY = 0;
  window.addEventListener("scroll", () => { scrollY = window.scrollY; }, { passive: true });

  function frame() {
    ctx.clearRect(0, 0, w, h);
    for (const st of stars) {
      st.a += st.s;
      const tw = 0.5 + Math.sin(st.a) * 0.5;
      let y = (st.y - scrollY * st.depth) % h;
      if (y < 0) y += h;
      ctx.beginPath();
      ctx.arc(st.x, y, st.r * (0.7 + tw * 0.5), 0, Math.PI * 2);
      const c = st.hue ? `hsla(${st.hue},80%,85%,${0.25 + tw * 0.75})` : `rgba(255,255,255,${0.25 + tw * 0.75})`;
      ctx.fillStyle = c;
      if (st.r > 1.1) { ctx.shadowBlur = 8; ctx.shadowColor = c; } else ctx.shadowBlur = 0;
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    shooters = shooters.filter((s) => s.life > 0);
    for (const s of shooters) {
      const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 18, s.y - s.vy * 18);
      g.addColorStop(0, `rgba(255,248,220,${s.life})`);
      g.addColorStop(1, "rgba(255,248,220,0)");
      ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 18, s.y - s.vy * 18); ctx.stroke();
      s.x += s.vx; s.y += s.vy; s.life -= 0.012;
    }
  }

  resize();
  window.addEventListener("resize", resize);
  gsap.ticker.add(frame);
  gsap.delayedCall(2, function loop() { shoot(); gsap.delayedCall(4 + Math.random() * 6, loop); });

  window.Sky = { shoot };
})();
