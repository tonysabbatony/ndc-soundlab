
'use strict';
(() => {
  const $ = (sel, root=document) => root.querySelector(sel);
  const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));
  const ready = (fn) => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, {once:true});
    else fn();
  };

  ready(() => {
    const synth = document.getElementById('synthesis');
    const commandBar = synth?.querySelector('.command-bar');
    const presetSelect = document.getElementById('quick-presets');
    const liveLabel = document.getElementById('midi-live')?.closest('label');
    const scope = synth?.querySelector('.ndc-scope');
    const charRack = document.getElementById('synth-character');
    if (!synth || !commandBar || !presetSelect || !charRack) return;

    /* 1) Preset previous / next buttons */
    if (!document.getElementById('preset-prev')) {
      const wrap = document.createElement('span');
      wrap.className = 'preset-nav-group';
      const prev = document.createElement('button');
      prev.type = 'button';
      prev.id = 'preset-prev';
      prev.className = 'preset-nav-btn';
      prev.title = 'Предыдущий пресет';
      prev.setAttribute('aria-label', 'Предыдущий пресет');
      prev.textContent = '←';
      const next = document.createElement('button');
      next.type = 'button';
      next.id = 'preset-next';
      next.className = 'preset-nav-btn';
      next.title = 'Следующий пресет';
      next.setAttribute('aria-label', 'Следующий пресет');
      next.textContent = '→';

      const cyclePreset = (step) => {
        const options = Array.from(presetSelect.options || []);
        if (options.length <= 1) return;
        const valid = options.slice(1);
        let idx = valid.findIndex(o => o.value === presetSelect.value);
        if (idx < 0) idx = step > 0 ? -1 : 0;
        idx = (idx + step + valid.length) % valid.length;
        presetSelect.value = valid[idx].value;
        presetSelect.dispatchEvent(new Event('change', {bubbles:true}));
      };
      prev.addEventListener('click', () => cyclePreset(-1));
      next.addEventListener('click', () => cyclePreset(1));
      presetSelect.after(wrap);
      wrap.append(prev, next);
    }

    /* 2) Make the top-right utilities cleaner: move scope info near Live */
    const liveTools = document.createElement('div');
    liveTools.className = 'command-live-tools';
    if (liveLabel && !commandBar.querySelector('.command-live-tools')) {
      liveLabel.before(liveTools);
    }
    const infoCandidate = scope ? Array.from(scope.querySelectorAll('button,[role="button"],summary')).find(el => {
      const t = (el.textContent || '').trim();
      const aria = (el.getAttribute('aria-label') || '') + ' ' + (el.title || '');
      return t === 'i' || t === 'I' || /info|инфо|help|как влияет/i.test(aria);
    }) : null;
    if (infoCandidate && liveTools && !liveTools.querySelector('[data-moved-scope-info]')) {
      const moved = infoCandidate.cloneNode(true);
      moved.dataset.movedScopeInfo = '1';
      moved.classList.add('command-info-btn');
      liveTools.append(moved);
      infoCandidate.remove();
    }
    // Fallback compact info button if no obvious source icon was found.
    if (liveTools && !liveTools.querySelector('.command-info-btn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'command-info-btn';
      btn.textContent = 'i';
      btn.title = 'Подсказка по Waveform / Spectrum';
      btn.setAttribute('aria-label', 'Подсказка по Waveform / Spectrum');
      btn.addEventListener('click', () => {
        const help = scope?.querySelector('.scope-note, small');
        if (!help) return;
        const text = (help.textContent || '').trim();
        if (typeof status === 'function' && text) status(text, false);
        else alert(text || 'Waveform: время. Spectrum: частота.');
      });
      liveTools.append(btn);
    }

    /* 3) Remove Play from Sound Character */
    document.getElementById('synthesis-play')?.remove();

    /* 4) Rename heading to Sound Character */
    const h2 = charRack.querySelector(':scope > h2');
    if (h2) h2.textContent = 'Sound Character';

    /* 5) Add missing Warmth and Metal controls as extra sound-character macros */
    const knobHost = charRack.querySelector('.character-knobs');
    if (knobHost && !document.getElementById('char-warmth')) {
      const defs = [
        { key:'warmth', label:'Warmth', initial:50 },
        { key:'metal', label:'Metal', initial:50 }
      ];

      const macroState = { warmth:50, metal:50 };
      let baseline = typeof structuredClone === 'function' ? structuredClone(patch) : JSON.parse(JSON.stringify(patch));
      let baselineHash = JSON.stringify(patch);
      let applying = false;
      const clamp = (v, min, max) => Math.max(min, Math.min(max, Math.round(v)));
      const carrierSet = (voice) => new Set(carriers(voice.alg));
      const currentHash = () => JSON.stringify(patch);
      const resetMacroBase = () => {
        baseline = typeof structuredClone === 'function' ? structuredClone(patch) : JSON.parse(JSON.stringify(patch));
        baselineHash = currentHash();
        macroState.warmth = 50;
        macroState.metal = 50;
        for (const {key} of defs) {
          const input = document.getElementById('char-' + key);
          const out = document.getElementById('char-value-' + key);
          if (input) input.value = 50;
          if (out) out.textContent = '50';
        }
      };
      const syncDial = (key, value) => {
        const input = document.getElementById('char-' + key);
        const out = document.getElementById('char-value-' + key);
        const dial = knobHost.querySelector(`.character-dial[data-key="${key}"]`);
        if (input) input.value = value;
        if (out) out.textContent = value;
        if (dial) {
          dial.style.setProperty('--rotation', (value / 99 * 270 - 135) + 'deg');
          dial.setAttribute('aria-valuenow', String(value));
        }
      };

      defs.forEach(({key,label,initial}) => {
        const cell = document.createElement('div');
        cell.className = 'character-control ndc-v156-extra';
        cell.innerHTML = `<label for="char-${key}">${label}</label><button type="button" class="character-dial" role="slider" data-key="${key}" aria-label="${label}" aria-valuemin="0" aria-valuemax="99" aria-valuenow="${initial}"></button><input id="char-${key}" type="range" min="0" max="99" value="${initial}" aria-label="${label}"><output id="char-value-${key}">${initial}</output>`;
        knobHost.append(cell);
      });

      const priorRender = render;
      render = function(...args){
        if (!applying) {
          const h = currentHash();
          if (h !== baselineHash) resetMacroBase();
        }
        return priorRender.apply(this, args);
      };

      const applyMacros = () => {
        const voice = typeof structuredClone === 'function' ? structuredClone(baseline) : JSON.parse(JSON.stringify(baseline));
        const warmth = (macroState.warmth - 50) / 50;
        const metal = (macroState.metal - 50) / 50;
        const carriersNow = carrierSet(voice);
        const fbOp = FB[voice.alg - 1];
        voice.ops.forEach(op => {
          if (!op.on) return;
          const isCarrier = carriersNow.has(op.n);
          const harmonicRatio = op.mode ? Math.pow(10, (op.coarse % 4) + op.fine / 100) : Math.max(0.5, (op.coarse || 0.5) * (1 + (op.fine || 0) / 100));
          if (isCarrier) {
            op.level = clamp(op.level + warmth * 15 - metal * 5, 0, 99);
            op.r[0] = clamp(op.r[0] - warmth * 5, 0, 99);
            op.r[3] = clamp(op.r[3] + warmth * 7, 0, 99);
            op.l[1] = clamp(op.l[1] + warmth * 4, 0, 99);
          } else {
            op.level = clamp(op.level + metal * (harmonicRatio >= 2 ? 28 : 20) - warmth * 13, 0, 99);
            op.r[1] = clamp(op.r[1] + metal * 15 - warmth * 4, 0, 99);
            op.r[2] = clamp(op.r[2] + metal * 12 - warmth * 4, 0, 99);
            op.l[1] = clamp(op.l[1] + metal * 14 - warmth * 5, 0, 99);
            op.l[2] = clamp(op.l[2] + metal * 11 - warmth * 4, 0, 99);
            if (!op.mode) {
              op.fine = clamp(op.fine + metal * 30 - warmth * 12, 0, 99);
              if (metal > 0.25 && harmonicRatio < 2) op.coarse = clamp(op.coarse + (metal > 0.65 ? 2 : 1), 0, 31);
            }
          }
        });
        voice.feedback = clamp((baseline.feedback || 0) + metal * 3 - warmth * 2, 0, 7);
        voice.amd = clamp((baseline.amd || 0) + metal * 3, 0, 99);
        voice.pmd = clamp((baseline.pmd || 0) + metal * 4 - warmth * 1, 0, 99);
        if (metal > 0 && fbOp) {
          const op = voice.ops[fbOp - 1];
          if (op) op.level = clamp(op.level + metal * 4, 0, 99);
        }

        previous = typeof structuredClone === 'function' ? structuredClone(patch) : JSON.parse(JSON.stringify(patch));
        patch = voice;
        baselineHash = currentHash();
        applying = true;
        try { stopSound(); render(); observePatch(); }
        finally { applying = false; }
      };

      defs.forEach(({key}) => {
        const input = document.getElementById('char-' + key);
        const dial = knobHost.querySelector(`.character-dial[data-key="${key}"]`);
        const onChange = () => {
          macroState[key] = Number(input.value);
          syncDial(key, macroState[key]);
          applyMacros();
        };
        input.addEventListener('input', onChange);
        dial?.addEventListener('keydown', (e) => {
          if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
          e.preventDefault();
          if (e.key === 'Home') input.value = 0;
          else if (e.key === 'End') input.value = 99;
          else input.value = clamp(Number(input.value) + (['ArrowUp','ArrowRight'].includes(e.key) ? 1 : -1), 0, 99);
          input.dispatchEvent(new Event('input', {bubbles:true}));
        });
      });

      document.addEventListener('pointerdown', (e) => {
        const dial = e.target.closest('.ndc-v156-extra .character-dial');
        if (!dial) return;
        e.preventDefault();
        const key = dial.dataset.key;
        const input = document.getElementById('char-' + key);
        const start = Number(input.value);
        const x = e.clientX, y = e.clientY;
        const pointer = e.pointerId;
        const move = (ev) => {
          if (ev.pointerId !== pointer) return;
          input.value = clamp(start + ((ev.clientX - x) - (ev.clientY - y)) * (ev.shiftKey ? 0.22 : 0.6), 0, 99);
          input.dispatchEvent(new Event('input', {bubbles:true}));
        };
        const end = (ev) => {
          if (ev.pointerId !== pointer) return;
          document.removeEventListener('pointermove', move);
          document.removeEventListener('pointerup', end);
          document.removeEventListener('pointercancel', end);
        };
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', end);
        document.addEventListener('pointercancel', end);
      });

      defs.forEach(({key}) => syncDial(key, 50));
    }
  });
})();
