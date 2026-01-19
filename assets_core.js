(function () {
  const el = {
    title: document.getElementById("title"),
    desc: document.getElementById("desc"),
    time: document.getElementById("time"),
    score: document.getElementById("score"),
    best: document.getElementById("best"),
    msg: document.getElementById("message"),
    area: document.getElementById("gameArea"),
    start: document.getElementById("startBtn"),
    reset: document.getElementById("resetBtn"),
    meta: document.getElementById("meta"),
  };

  const state = {
    running: false,
    score: 0,
    timeLeft: 0,
    timerId: null,
    config: null,
    game: null,
    bag: {}, // ゲーム側が自由に使える領域
  };

  const setMessage = (t) => (el.msg.textContent = t || "");
  const setScore = (v) => { state.score = v; el.score.textContent = String(v); };
  const setTime  = (v) => { state.timeLeft = v; el.time.textContent = String(v); };

  const bestKey = () => `best:${state.config.id}`;
  const loadBest = () => {
    const v = localStorage.getItem(bestKey());
    return v ? Number(v) : null;
  };
  const saveBest = () => {
    const cur = loadBest();
    if (cur === null || state.score > cur) localStorage.setItem(bestKey(), String(state.score));
    el.best.textContent = String(loadBest() ?? "--");
  };

  const stopTimer = () => {
    if (state.timerId) clearInterval(state.timerId);
    state.timerId = null;
  };

  const endGame = () => {
    if (!state.running) return;
    state.running = false;
    stopTimer();
    try { state.game.onEnd?.(ctx()); } catch {}
    saveBest();
  };

  const tick = () => {
    if (!state.running) return;
    setTime(state.timeLeft - 1);
    try { state.game.onTick?.(ctx()); } catch {}
    if (state.timeLeft <= 0) endGame();
  };

  const resetGame = () => {
    state.running = false;
    stopTimer();
    state.bag = {};
    setScore(0);
    setTime("--");
    setMessage("");
    el.area.replaceChildren();
    try { state.game.onReset?.(ctx()); } catch {}
  };

  const startGame = () => {
    if (state.running) return;
    state.running = true;
    setMessage("");
    setScore(0);
    setTime(state.config.durationSec);
    try { state.game.onStart?.(ctx()); } catch {}
    stopTimer();
    state.timerId = setInterval(tick, 1000);
  };

  function ctx() {
    return { el, state, setMessage, setScore, setTime, endGame };
  }

  window.MiniApp = {
    mount(config, game) {
      state.config = config;
      state.game = game;

      // ページ属性（ゲーム別CSS切替）
      document.documentElement.dataset.game = config.id;

      el.title.textContent = config.title;
      el.desc.textContent = config.description;
      el.meta.textContent = config.meta || "";
      el.best.textContent = String(loadBest() ?? "--");

      resetGame();
      el.start.onclick = startGame;
      el.reset.onclick = resetGame;

      el.area.onclick = (e) => { if (state.running) state.game.onClick?.(e, ctx()); };
      el.area.addEventListener("touchstart", (e) => {
        if (state.running) state.game.onTouchStart?.(e, ctx());
      }, { passive: true });
      window.addEventListener("keydown", (e) => {
        if (state.running) state.game.onKeyDown?.(e, ctx());
      });
    }
  };
})();
