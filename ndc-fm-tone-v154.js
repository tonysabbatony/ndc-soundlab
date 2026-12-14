"use strict";
/* NDC LAB v15.4: Low / Mid / High are FM-voice macros, not browser EQ.
   DX7 voice data is the source of truth. No additional audio-filter chain. */
(() => {
  const $id=id=>document.getElementById(id);
  const selectedPanel=document.querySelector('#synthesis .selected-operator');
  if(!selectedPanel)return;
  // Remove the redundant pitch-level/status display, while keeping its internal values
  // in the DX7 editor and SysEx export.
  document.querySelector('#synthesis .operator-screen .display')?.classList.add('ndc-v154-hidden-display');
  const label=selectedPanel.querySelector('.selected-heading');
  label?.classList.add('ndc-v154-operator-heading');
  // Replace old browser-only EQ with three reversible DX7 voice macros.
  const panel=document.createElement('section');
  panel.className='ndc-tone-panel ndc-fm-macros';
  panel.setAttribute('aria-label','FM Tone macros');
  panel.innerHTML=`<div class="ndc-tone-heading"><strong>FM TONE</strong><span>Редактирует патч · .syx</span></div>
  <div class="ndc-tone-eq">
  ${[['low','Low','Плотность основного тона'],['mid','Mid','Тело и глубина FM-модуляции'],['high','High','Звонкость и верхние обертоны']].map(([key,name,hint])=>
    `<label for="tone-${key}" title="${hint}"><span>${name} <output id="tone-${key}-value">0</output></span><input id="tone-${key}" type="range" min="0" max="100" value="50" step="1" aria-label="${name}: тембр FM"/></label>`
  ).join('')}</div><small class="ndc-tone-tip">50 — исходный тембр · перемещение изменяет OP и EG</small>`;
  selectedPanel.append(panel);
  const names=['low','mid','high'];
  const state={low:50,mid:50,high:50};
  let baseline=structuredClone(patch),lastHash=JSON.stringify(patch),applying=false;
  const limit=x=>Math.max(0,Math.min(99,Math.round(x)));
  const relative=(base,weight,delta)=>limit(base * Math.max(.05,1 + delta * weight));
  const toneWeight=(op)=>{
    // Frequency ratios are used only to distribute edits among actual FM operators.
    // Neither this function nor the macros pretend to be a real spectral equalizer.
    if(op.mode) return Math.max(.5,Math.min(8,Math.pow(10,(op.coarse%4)+op.fine/100)));
    return Math.max(.5,(op.coarse||.5)*(1+op.fine/100));
  };
  function syncView(){for(const k of names){$id('tone-'+k).value=state[k];const v=state[k]-50;$id('tone-'+k+'-value').textContent=(v>0?'+':'')+v;}}
  function resetBase(){baseline=structuredClone(patch);lastHash=JSON.stringify(patch);for(const k of names)state[k]=50;syncView();}
  const priorRender=render;
  render=function(...args){
    if(!applying){const h=JSON.stringify(patch);if(h!==lastHash)resetBase();}
    const result=priorRender(...args);
    // The renderer recreates operator UI from current FM data, ensuring visible knob/EG sync.
    return result;
  };
  function applyTone(){
    // Always calculate from a clean baseline. This prevents cumulative drift and guarantees
    // all sliders at 50 reproduce the untouched randomized or manually edited voice.
    const voice=structuredClone(baseline);
    const low=(state.low-50)/50, mid=(state.mid-50)/50, high=(state.high-50)/50;
    const cs=new Set(carriers(voice.alg));
    const modulated=new Set(ALGS[voice.alg-1].map(edge=>edge[0]));
    voice.ops.forEach(op=>{
      if(!op.on)return;
      const isCarrier=cs.has(op.n),ratio=toneWeight(op);
      const lowWeight=isCarrier?(.6+(ratio<=1.5?.4:.08)):.12;
      const midWeight=(!isCarrier?.52:(ratio>1.4?.20:.06))+(ratio>1.5&&ratio<5?.23:0);
      const highWeight=(!isCarrier?.32:(ratio>3?.17:0))+(ratio>=4?.48:ratio>=2?.18:0);
      const levelFactor=(1+low*.65*lowWeight)*(1+mid*.83*midWeight)*(1+high*1.00*highWeight);
      op.level=relative(op.level,1,levelFactor-1);
      // EG slopes shape spectral evolution, rather than adding any post-filter.
      // Lower levels on modulators in later envelope stages tame long resonances.
      if(!isCarrier){
        op.l[1]=relative(op.l[1],.36,mid*.58+high*.52*(ratio>=3?1:.35));
        op.l[2]=relative(op.l[2],.34,mid*.48+high*.60*(ratio>=3?1:.35));
        op.r[1]=limit(op.r[1]+mid*7+high*9*(ratio>=3?1:.35));
        op.r[2]=limit(op.r[2]+mid*6+high*8*(ratio>=3?1:.35));
      } else {
        // DX7 R4 is release rate; stronger low energy can lengthen its tail.
        op.r[3]=limit(op.r[3]+low*9*lowWeight);
        op.l[1]=relative(op.l[1],.12,low*.3);
      }
    });
    // Feedback is a real DX7 patch value. Increase it for brighter FM with a
    // feedback-loop algorithm; avoid forcing it to maximum for every patch.
    if(high!==0 && modulated.has(FB[voice.alg-1]))voice.feedback=Math.max(0,Math.min(7,Math.round(baseline.feedback+high*2.0)));
    // The current patch is replaced by the new DX7 voice; output and .syx see exactly it.
    previous=structuredClone(patch);
    patch=voice;
    lastHash=JSON.stringify(patch);
    applying=true;
    try {stopSound();render();observePatch();} finally {applying=false;}
  }
  names.forEach(k=>$id('tone-'+k).addEventListener('input',e=>{state[k]=Number(e.target.value);syncView();applyTone();}));
  syncView();
})();
