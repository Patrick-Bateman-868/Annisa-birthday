// Музыка: mp3 из папки music/ (если есть) или YouTube-плеер.
// Браузеры запрещают звук до первого нажатия, поэтому музыка стартует по кнопке «открыть» в замке.
(function () {
  const cfg = window.SITE_CONFIG || {};
  const ids = (cfg.YOUTUBE_IDS || []).filter(Boolean);
  const audio = document.getElementById("audio");
  const btn = document.getElementById("musicBtn");
  let audioOk = false, audioFailed = !cfg.MUSIC_FILE;
  let yt = null, ytReady = false, ytIdx = 0, ytFailed = ids.length === 0;
  let playing = false, wantPlay = false, started = false;

  function setBtn(on) {
    playing = on;
    btn.classList.toggle("off", !on);
    if (on) gsap.killTweensOf(btn, "scale");
  }
  setBtn(false);

  // ---- mp3 ----
  if (cfg.MUSIC_FILE) {
    audio.src = cfg.MUSIC_FILE;
    audio.addEventListener("canplay", () => { audioOk = true; }, { once: true });
    audio.addEventListener("error", () => { audioFailed = true; if (wantPlay) play(); }, { once: true });
  }

  // ---- YouTube: грузим сразу, чтобы плеер был готов к моменту ввода кода ----
  if (ids.length) {
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
    window.onYouTubeIframeAPIReady = function () {
      yt = new YT.Player("yt", {
        width: 200, height: 200, videoId: ids[0],
        playerVars: { autoplay: 0, controls: 0, playsinline: 1, rel: 0 },
        events: {
          onReady: () => { ytReady = true; if (wantPlay && useYT()) play(); },
          onStateChange: (e) => {
            if (!useYT()) return;
            if (e.data === YT.PlayerState.PLAYING) setBtn(true);
            if (e.data === YT.PlayerState.PAUSED) setBtn(false);
            if (e.data === YT.PlayerState.ENDED) { yt.seekTo(0); yt.playVideo(); }
          },
          onError: () => {
            // видео запрещено встраивать или удалено — пробуем следующее
            ytIdx++;
            if (ytIdx < ids.length) { yt.loadVideoById(ids[ytIdx]); if (!wantPlay) yt.pauseVideo(); }
            else { ytFailed = true; if (audioFailed) btn.classList.add("hidden"); }
          },
        },
      });
    };
  }

  const useYT = () => !audioOk && audioFailed && !ytFailed;

  function play() {
    wantPlay = true;
    if (audioOk || (!audioFailed && cfg.MUSIC_FILE)) {
      audio.volume = 0;
      audio.play().then(() => { setBtn(true); gsap.to(audio, { volume: 0.6, duration: 3 }); }).catch(() => nudge());
    } else if (useYT() && ytReady) {
      yt.unMute(); yt.setVolume(60); yt.playVideo();
      setTimeout(() => { if (!playing) nudge(); }, 2500);
    }
  }
  function pause() {
    wantPlay = false; setBtn(false);
    audio.pause();
    if (ytReady) yt.pauseVideo();
  }

  // Если браузер всё-таки не дал включить звук — мягко подсвечиваем кнопку
  function nudge() {
    if (playing || !started) return;
    gsap.to(btn, { scale: 1.25, repeat: 7, yoyo: true, duration: 0.5, ease: "sine.inOut" });
    const t = document.getElementById("toast");
    if (t) { t.textContent = "нажми ♪, чтобы включить музыку"; gsap.timeline().to(t, { opacity: 1, duration: 0.4 }).to(t, { opacity: 0, duration: 0.4, delay: 3 }); }
  }

  btn.addEventListener("click", () => {
    if (playing) { pause(); window.Tracker.track("🔇 Выключила музыку"); }
    else { play(); window.Tracker.track("🔊 Включила музыку"); }
  });

  // Вызывается прямо в обработчике клика «открыть» — так браузер разрешает звук
  function start() {
    started = true;
    btn.classList.remove("hidden");
    gsap.from(btn, { scale: 0, rotate: -180, duration: 0.8, ease: "back.out(2)" });
    play();
  }

  window.Music = { start, play, pause };
})();
