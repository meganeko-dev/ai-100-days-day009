MiniApp.mount(
  {
    id: "day09-bomb",
    title: "BOMB DEFUSER",
    description: "3桁のコードを推理して爆弾を解除せよ！",
    durationSec: 30,
    meta: "Day09: Final Debug"
  },
  {
    DEBUG_MODE: false,

    // ログ記録と表示
    addLog(ctx, message) {
      const { state } = ctx;
      if (!state.bag.logs) state.bag.logs = [];
      const timestamp = new Date().toLocaleTimeString();
      const logEntry = `[${timestamp}] ${message}`;
      state.bag.logs.push(logEntry);
      console.log(logEntry);
      this.renderLog(ctx);
    },

    renderLog({ el, state }) {
      if (!this.DEBUG_MODE) return;
      let logArea = document.getElementById('debugLog');
      if (!logArea) {
        logArea = document.createElement('div');
        logArea.id = 'debugLog';
        logArea.style = "margin-top:10px; font-size:10px; background:#f0f0f0; padding:8px; max-height:120px; overflow-y:auto; width:100%; color:#333; text-align:left; white-space:pre-wrap; border:1px solid #ccc; font-family:monospace;";
        el.area.after(logArea);
        
        const copyBtn = document.createElement('button');
        copyBtn.textContent = "ログをコピー";
        copyBtn.className = "btn";
        copyBtn.style = "font-size:10px; margin-top:5px; padding:4px 8px;";
        copyBtn.onclick = () => {
          navigator.clipboard.writeText(state.bag.logs.join('\n'));
          alert("ログをコピーしました");
        };
        logArea.after(copyBtn);
      }
      logArea.textContent = state.bag.logs.join('\n');
      logArea.scrollTop = logArea.scrollHeight;
    },

    onReset(ctx) {
      const { el, state } = ctx;
      state.bag.logs = [];
      state.bag.lastInput = "000";
      
      const debugDisplay = document.getElementById('debugLog');
      const debugBtn = debugDisplay?.nextElementSibling;
      if (debugDisplay) debugDisplay.remove();
      if (debugBtn && debugBtn.tagName === 'BUTTON') debugBtn.remove();

      this.addLog(ctx, "SYSTEM: RESET");
      el.area.innerHTML = `<div class="bomb-display">000</div><p>READY... PRESS START</p>`;
    },

    onStart(ctx) {
      const { el, state, setMessage } = ctx;
      state.bag.logs = [];
      state.bag.trials = 0;
      state.bag.maxTrials = 5;
      state.bag.lastInput = "000";
      
      const code = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
      state.bag.answer = code;
      state.bag.hint = "ヒント: 数字を入力してください";

      this.addLog(ctx, `GAME START - 正解コード: ${code}`);
      setMessage(this.DEBUG_MODE ? `DEBUG: 正解は ${code}` : "解除コードを入力してください");
      this.updateUI(ctx);
    },

    onTick(ctx) {
      if (ctx.state.timeLeft <= 10) ctx.el.time.classList.add('is-danger');
    },

    updateUI(ctx) {
      const { el, state } = ctx;
      el.area.innerHTML = `
        <div class="bomb-display">${state.bag.lastInput}</div>
        <input type="number" id="bombInput" class="code-input" placeholder="000" inputmode="numeric" autofocus>
        <div class="bomb-info">
          <p>試行: <span class="trial-count">${state.bag.trials} / ${state.bag.maxTrials}</span></p>
          <p id="hintText">${state.bag.hint}</p>
        </div>
      `;
      
      const input = document.getElementById('bombInput');
      input.focus();
      
      // Enterキーイベント：MiniAppが提供するctxをそのまま利用
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          this.checkCode(ctx);
        }
      });
    },

    checkCode(ctx) {
      const { el, state, endGame } = ctx;
      const inputEl = document.getElementById('bombInput');
      if (!inputEl || !state.running) return;

      const val = inputEl.value.padStart(3, '0').slice(-3);
      if (inputEl.value === "" || isNaN(val)) return;

      state.bag.trials++;
      state.bag.lastInput = val;
      this.addLog(ctx, `TRY ${state.bag.trials}: ${val}`);

      if (val === state.bag.answer) {
        state.score = state.timeLeft * 100;
        this.addLog(ctx, `SYSTEM: SUCCESS DETECTED`);
        endGame(); // 即座にonEndを呼び出す
      } else {
        // ミス演出
        el.area.classList.remove('shake');
        void el.area.offsetWidth;
        el.area.classList.add('shake');

        if (state.bag.trials >= state.bag.maxTrials) {
          this.addLog(ctx, `SYSTEM: MAX TRIALS REACHED`);
          endGame();
        } else {
          state.bag.hint = this.generateHint(val, state.bag.answer);
          this.addLog(ctx, `HINT: ${state.bag.hint}`);
          this.updateUI(ctx);
          this.renderLog(ctx);
        }
      }
    },

    generateHint(input, answer) {
      let hits = 0;
      for (let i = 0; i < 3; i++) if (input[i] === answer[i]) hits++;
      const range = parseInt(input) > parseInt(answer) ? "もっと小さい" : "もっと大きい";
      return `${hits}箇所一致 (${range})`;
    },

    // UIの「START」ボタン以外のエリアクリック時も動作させる（スマホ用）
    onClick(e, ctx) {
      if (e.target.id !== 'bombInput' && ctx.state.running) {
        this.checkCode(ctx);
      }
    },

    onEnd(ctx) {
      const { el, state, setMessage } = ctx;
      el.time.classList.remove('is-danger');
      
      if (state.bag.lastInput === state.bag.answer) {
        const resultLog = `解除成功！ コード: ${state.bag.answer}, Score: ${state.score}`;
        this.addLog(ctx, `RESULT: ${resultLog}`);
        setMessage(`SUCCESS!`);
        el.area.innerHTML = `
          <div class="bomb-display" style="color:#00ff41">${state.bag.answer}</div>
          <h2 style="color:#00ff41">SAFE</h2>
          <p>爆弾の解除に成功しました</p>
          <p style="font-size:1.4rem; font-weight:bold;">SCORE: ${state.score}</p>
        `;
      } else {
        const failReason = state.timeLeft <= 0 ? "TIME UP" : "MAX TRIALS";
        this.addLog(ctx, `RESULT: 解除失敗 (${failReason}) - 正解: ${state.bag.answer}`);
        setMessage(`FAILED...`);
        el.area.innerHTML = `
          <div class="bomb-display" style="color:#ff3e3e">BOOM</div>
          <h2 style="color:#ff3e3e">GAME OVER</h2>
          <p>正解は [${state.bag.answer}] でした</p>
        `;
      }
      this.renderLog(ctx);
    }
  }
);