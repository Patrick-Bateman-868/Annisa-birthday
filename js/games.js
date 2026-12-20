// Четыре мини-игры. Каждая: build(area, status, win) → возвращает функцию очистки.
(function () {
  const T = () => window.Tracker;
  const rand = (a, b) => a + Math.random() * (b - a);
  const shuffle = (arr) => arr.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);

  // Вспышка звёздочек в точке (координаты внутри area)
  function burst(area, x, y, n = 14, chars = ["✦", "✧", "★", "♡"]) {
    for (let i = 0; i < n; i++) {
      const s = document.createElement("span");
      s.textContent = chars[i % chars.length];
      s.style.cssText = `position:absolute;left:${x}px;top:${y}px;color:#ffe7a8;pointer-events:none;font-size:${rand(12, 22)}px;text-shadow:0 0 8px #ffd27a`;
      area.appendChild(s);
      const a = rand(0, Math.PI * 2), d = rand(40, 120);
      gsap.fromTo(s, { x: 0, y: 0, opacity: 1, scale: 0.4 }, {
        x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: 0, scale: 1.3, rotate: rand(-180, 180),
        duration: rand(0.8, 1.4), ease: "power2.out", onComplete: () => s.remove(),
      });
    }
  }

  // ------------------------------------------------------------ 1. Звездопад
  function stars(area, status, win) {
    const GOAL = 15;
    const W = 360, H = 440;
    const cv = document.createElement("canvas");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr;
    area.appendChild(cv);
    const ctx = cv.getContext("2d");
    ctx.scale(dpr, dpr);

    let caught = 0, clouds = 0, items = [], moonX = W / 2, spawn = 0, over = false;
    const upd = () => { status.textContent = `Поймано: ${caught} / ${GOAL}`; };
    upd();

    function move(e) {
      const r = cv.getBoundingClientRect();
      const px = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      moonX = Math.max(30, Math.min(W - 30, (px / r.width) * W));
    }
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerdown", move);
    cv.addEventListener("touchmove", (e) => { e.preventDefault(); move(e); }, { passive: false });

    function drawStar(x, y, r, rot) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 ? r * 0.45 : r, a = (i * Math.PI) / 5 - Math.PI / 2;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fillStyle = "#ffe08a"; ctx.shadowBlur = 14; ctx.shadowColor = "#ffd27a"; ctx.fill(); ctx.restore();
    }
    function drawCloud(x, y) {
      ctx.save(); ctx.fillStyle = "rgba(150,160,190,0.85)"; ctx.shadowBlur = 0;
      [[0, 0, 14], [14, -6, 16], [28, 0, 13], [14, 6, 13]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(x + dx - 14, y + dy, r, 0, 7); ctx.fill(); });
      ctx.font = "13px serif"; ctx.fillText("💧", x - 6, y + 26); ctx.restore();
    }
    function drawMoon() {
      ctx.save(); ctx.shadowBlur = 24; ctx.shadowColor = "#ffe7a8";
      ctx.beginPath(); ctx.arc(moonX, H - 34, 30, 0.15 * Math.PI, 0.85 * Math.PI, false);
      ctx.arc(moonX, H - 52, 30, 0.78 * Math.PI, 0.22 * Math.PI, true);
      ctx.closePath(); ctx.fillStyle = "#fff4d0"; ctx.fill(); ctx.restore();
    }

    function tick() {
      if (over) return;
      ctx.clearRect(0, 0, W, H);
      spawn -= 1;
      if (spawn <= 0) {
        const cloud = Math.random() < 0.25;
        items.push({ x: rand(20, W - 20), y: -20, v: rand(2, 3.4) + caught * 0.08, cloud, rot: 0, vr: rand(-0.05, 0.05) });
        spawn = rand(22, 42);
      }
      for (const it of items) {
        it.y += it.v; it.rot += it.vr;
        if (it.y > H - 62 && it.y < H - 30 && Math.abs(it.x - moonX) < 40) {
          it.dead = true;
          if (it.cloud) {
            caught = Math.max(0, caught - 2); clouds++;
            gsap.fromTo(cv, { x: -6 }, { x: 0, duration: 0.4, ease: "elastic.out(1,0.3)" });
            status.textContent = "Ой, туча! −2 ☁️";
            gsap.delayedCall(0.8, upd);
          } else {
            caught++; upd();
            const r = cv.getBoundingClientRect();
            burst(area, (moonX / W) * r.width, ((H - 50) / H) * r.height, 6);
          }
        }
        if (it.y > H + 30) it.dead = true;
        if (!it.dead) it.cloud ? drawCloud(it.x, it.y) : drawStar(it.x, it.y, 11, it.rot);
      }
      items = items.filter((i) => !i.dead);
      drawMoon();
      if (caught >= GOAL) {
        over = true;
        win(`Все звёзды твои! Туч поймано: ${clouds}`);
      }
    }
    gsap.ticker.add(tick);
    return () => { over = true; gsap.ticker.remove(tick); };
  }

  // ------------------------------------------------------------ 2. Созвездие
  function constellation(area, status, win) {
    const NS = "http://www.w3.org/2000/svg";
    area.classList.add("constellation");
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 360 320");
    area.appendChild(svg);

    // Точки сердца по формуле, по часовой стрелке от верхней «ямки»
    const N = 12, pts = [];
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      const x = 16 * Math.sin(t) ** 3;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([180 + x * 8.6 + rand(-4, 4), 150 - y * 8.6 + rand(-4, 4)]);
    }
    // Фоновые «пустые» звёзды
    for (let i = 0; i < 40; i++) {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", rand(5, 355)); c.setAttribute("cy", rand(5, 315)); c.setAttribute("r", rand(0.4, 1.3));
      c.setAttribute("fill", "rgba(255,255,255,0.5)");
      svg.appendChild(c);
    }
    const lines = document.createElementNS(NS, "g");
    svg.appendChild(lines);

    let next = 0, mistakes = 0;
    status.textContent = "Нажимай на звёзды по порядку: 1 → 12";
    const nodes = pts.map(([x, y], i) => {
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "c-star");
      g.innerHTML = `<circle r="16" cx="${x}" cy="${y}" fill="transparent"/><circle class="halo" r="7" cx="${x}" cy="${y}" fill="rgba(255,210,122,0.25)"/><circle class="core" r="3.2" cx="${x}" cy="${y}"/><text x="${x + 8}" y="${y - 8}">${i + 1}</text>`;
      svg.appendChild(g);
      gsap.fromTo(g.querySelector(".halo"), { attr: { r: 5 } }, { attr: { r: 9 }, repeat: -1, yoyo: true, duration: rand(0.8, 1.4), ease: "sine.inOut" });
      g.addEventListener("pointerdown", () => tap(i, g));
      return g;
    });

    function line(a, b) {
      const l = document.createElementNS(NS, "line");
      l.setAttribute("x1", a[0]); l.setAttribute("y1", a[1]); l.setAttribute("x2", b[0]); l.setAttribute("y2", b[1]);
      l.setAttribute("stroke", "#ffe7a8"); l.setAttribute("stroke-width", "1.6"); l.setAttribute("stroke-linecap", "round");
      l.style.filter = "drop-shadow(0 0 4px #ffd27a)";
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      l.setAttribute("stroke-dasharray", len);
      lines.appendChild(l);
      gsap.fromTo(l, { attr: { "stroke-dashoffset": len } }, { attr: { "stroke-dashoffset": 0 }, duration: 0.4, ease: "power2.out" });
    }

    function tap(i, g) {
      if (next >= N) return;
      if (i !== next) {
        mistakes++;
        gsap.fromTo(g, { x: -4 }, { x: 0, duration: 0.4, ease: "elastic.out(1,0.3)" });
        status.textContent = `Не та звезда — ищи номер ${next + 1}`;
        return;
      }
      gsap.to(g.querySelector(".core"), { attr: { r: 5 }, fill: "#ffe08a", duration: 0.3 });
      if (next > 0) line(pts[next - 1], pts[next]);
      next++;
      status.textContent = next < N ? `Отлично! Дальше — ${next + 1}` : "";
      if (next === N) {
        line(pts[N - 1], pts[0]);
        const label = document.createElementNS(NS, "text");
        label.setAttribute("x", 180); label.setAttribute("y", 300); label.setAttribute("text-anchor", "middle");
        label.setAttribute("fill", "#ffe7a8"); label.setAttribute("font-family", "Marck Script, cursive"); label.setAttribute("font-size", "24");
        label.textContent = "Созвездие Аннисы · открыто 21.12";
        svg.appendChild(label);
        gsap.from(label, { opacity: 0, y: 10, duration: 1, delay: 0.4 });
        gsap.to(lines, { filter: "drop-shadow(0 0 10px #ff8aa0)", duration: 1, repeat: 3, yoyo: true });
        win(`Небо нарисовало сердце для тебя. Ошибок: ${mistakes}`);
      }
    }
    return () => gsap.killTweensOf(svg.querySelectorAll("*"));
  }

  // ------------------------------------------------------------ 3. Фазы Луны
  function phases(area, status, win) {
    const ORDER = ["🌑", "🌒", "🌓", "🌔", "🌕"];
    const pool = shuffle([...ORDER, "🌘", "🌗"]); // две «убывающие» — ловушки
    status.textContent = "Собери растущую Луну: от новолуния к полнолунию";
    area.innerHTML = `<div class="phases-slots">${ORDER.map(() => '<div class="slot"></div>').join("")}</div><div class="phases-pool"></div>`;
    const slots = [...area.querySelectorAll(".slot")];
    const poolEl = area.querySelector(".phases-pool");
    let idx = 0, mistakes = 0;
    pool.forEach((m) => {
      const b = document.createElement("button");
      b.className = "phase"; b.textContent = m;
      poolEl.appendChild(b);
      b.addEventListener("click", () => {
        if (idx >= ORDER.length) return;
        if (m === ORDER[idx]) {
          const slot = slots[idx];
          slot.textContent = m;
          b.classList.add("used");
          gsap.from(slot, { scale: 0, rotate: -90, duration: 0.5, ease: "back.out(2)" });
          gsap.to(slot, { boxShadow: "0 0 18px rgba(255,210,122,0.6)", borderColor: "rgba(255,231,168,0.6)", duration: 0.4 });
          idx++;
          status.textContent = idx < ORDER.length ? "Да! Луна растёт…" : "";
          if (idx === ORDER.length) {
            gsap.to(slots, { y: -10, stagger: 0.08, yoyo: true, repeat: 1, duration: 0.25 });
            win(`Полнолуние — как ты в свой день рождения. Ошибок: ${mistakes}`);
          }
        } else {
          mistakes++;
          gsap.fromTo(b, { x: -6 }, { x: 0, duration: 0.5, ease: "elastic.out(1,0.3)" });
          status.textContent = ORDER.includes(m)
            ? "Эта луна пока рановато 🙂"
            : "Хитрость! Эта луна убывает, а нам нужно, чтобы она росла";
        }
      });
    });
    gsap.from(poolEl.children, { y: 20, opacity: 0, stagger: 0.06, duration: 0.5 });
    return () => {};
  }

  // ------------------------------------------------------------ 4. Двойной эспрессо
  function espresso(area, status, win) {
    area.classList.add("espresso");
    area.innerHTML = `
      <div class="machine"><div class="stream"></div><div class="cup"><div class="coffee"></div></div></div>
      <div class="meter"><div class="zone"></div><div class="needle"></div></div>
      <button class="btn" id="pourBtn">налить шот ☕</button>
      <div class="shots"><span>○</span><span>○</span></div>`;
    const zone = area.querySelector(".zone"), needle = area.querySelector(".needle");
    const coffee = area.querySelector(".coffee"), stream = area.querySelector(".stream");
    const btn = area.querySelector("#pourBtn"), shotEls = area.querySelectorAll(".shots span");
    let shots = 0, tries = 0, zoneStart = 0, zoneW = 18, swing, busy = false;

    function setRound() {
      zoneW = shots === 0 ? 20 : 14;
      zoneStart = rand(10, 90 - zoneW);
      gsap.set(zone, { left: zoneStart + "%", width: zoneW + "%" });
      swing && swing.kill();
      gsap.set(needle, { left: "0%" });
      swing = gsap.to(needle, { left: "100%", duration: shots === 0 ? 1.1 : 0.8, ease: "sine.inOut", repeat: -1, yoyo: true });
    }
    status.textContent = "Жми, когда стрелка в золотой зоне. Нужно два идеальных шота!";
    setRound();

    btn.addEventListener("click", () => {
      if (busy || shots >= 2) return;
      tries++;
      const pos = parseFloat(needle.style.left);
      swing.pause();
      if (pos >= zoneStart && pos <= zoneStart + zoneW) {
        busy = true;
        shotEls[shots].textContent = "●";
        gsap.from(shotEls[shots], { scale: 2.5, duration: 0.5, ease: "back.out(3)" });
        shots++;
        status.textContent = shots === 1 ? "Идеально! Ещё один — и будет двойной" : "Двойной эспрессо готов! ☕☕";
        gsap.timeline({ onComplete: () => { busy = false; if (shots < 2) setRound(); } })
          .to(stream, { height: 132, duration: 0.3 })
          .to(coffee, { height: shots * 45 + "%", duration: 1.1, ease: "power1.inOut" }, "<")
          .to(stream, { height: 0, top: 132, duration: 0.3 })
          .set(stream, { top: 0 });
        if (shots === 2) win(`Бариста года! Попыток: ${tries}`);
      } else {
        const msgs = pos < zoneStart
          ? ["Слабовато… это уже почти латте 😅", "Недожато! Кофе грустит", "Слишком рано — зёрна ещё спят"]
          : ["Перебор! Так крепко, что луна проснулась 🌝", "Горечь уровня понедельника", "Ой, кофе убежал"];
        status.textContent = msgs[Math.floor(Math.random() * msgs.length)];
        gsap.fromTo(area.querySelector(".cup"), { rotate: -6 }, { rotate: 0, duration: 0.6, ease: "elastic.out(1,0.3)" });
        gsap.delayedCall(0.6, () => swing.resume());
      }
    });
    return () => { swing && swing.kill(); };
  }

  window.Games = {
    list: {
      stars: { title: "Звездопад", build: stars },
      constellation: { title: "Твоё созвездие", build: constellation },
      phases: { title: "Фазы Луны", build: phases },
      espresso: { title: "Двойной эспрессо", build: espresso },
    },
    burst,
  };
})();
