// Музыка: mp3 из папки music/ или (запасной вариант) YouTube-плеер.
(function () {
  const cfg = window.SITE_CONFIG || {};
  const audio = document.getElementById("audio");
  const btn = document.getElementById("musicBtn");
  let mode = null; // "audio" | "yt" | null
  let yt = null, ytReady = false, playing = false, wantPlay = false;

  function setBtn() { btn.classList.toggle("off", !playing); }
  setBtn();

  function loadYouTube() {
    if (!cfg.YOUTUBE_ID) return;
    mode = "yt";
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
    window.onYouTubeIframeAPIReady = function () {
      yt = new YT.Player("yt", {
        width: 1, height: 1, videoId: cfg.YOUTUBE_ID,
        playerVars: { autoplay: 0, controls: 0, loop: 1, playlist: cfg.YOUTUBE_ID, playsinline: 1 },
        events: { onReady: () => { ytReady = true; if (wantPlay) play(); } },
      });
    };
  }

  // Проверяем, есть ли mp3
  if (cfg.MUSIC_FILE) {
    audio.src = cfg.MUSIC_FILE;
    audio.addEventListener("canplay", () => { if (!mode) mode = "audio"; if (wantPlay && !playing) play(); }, { once: true });
    audio.addEventListener("error", () => {
      if (cfg.YOUTUBE_ID) { if (mode !== "yt") loadYouTube(); }
      else { mode = "none"; btn.classList.add("hidden"); }
    }, { once: true });
  } else {
    loadYouTube();
  }

  function play() {
    wantPlay = true;
    if (mode === "audio") {
      audio.volume = 0;
      audio.play().then(() => {
        playing = true; setBtn();
        gsap.to(audio, { volume: 0.6, duration: 3 });
      }).catch(() => {});
    } else if (mode === "yt" && ytReady) {
      yt.setVolume(60); yt.playVideo(); playing = true; setBtn();
    }
  }
  function pause() {
    wantPlay = false; playing = false; setBtn();
    if (mode === "audio") audio.pause();
    else if (mode === "yt" && ytReady) yt.pauseVideo();
  }

  btn.addEventListener("click", () => {
    if (playing) { pause(); window.Tracker.track("🔇 Выключила музыку"); }
    else { play(); window.Tracker.track("🔊 Включила музыку"); }
  });

  // Вызывается при первом жесте пользователя (открытие замка)
  function start() {
    if (mode === "none") return;
    btn.classList.remove("hidden");
    gsap.from(btn, { scale: 0, rotate: -180, duration: 0.8, ease: "back.out(2)" });
    if (mode === "yt") { play(); return; }
    // audio.play() вызывается прямо в обработчике клика — так браузер разрешит звук
    wantPlay = true;
    audio.volume = 0;
    audio.play().then(() => {
      mode = "audio"; playing = true; setBtn();
      gsap.to(audio, { volume: 0.6, duration: 3 });
    }).catch(() => {});
  }

  window.Music = { start, play, pause };
})();
