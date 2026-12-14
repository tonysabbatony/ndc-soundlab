'use strict';
/* v15.3: actual three-band browser audition EQ. The DX7 .syx voice does not encode EQ. */
(() => {
  const selected = document.querySelector('#synthesis .selected-operator');
  if (!selected) return;
  const panel=document.createElement('section');
  panel.className='ndc-tone-panel';
  panel.setAttribute('aria-label','Three-band audition equalizer');
  panel.innerHTML=`<div class="ndc-tone-heading"><strong>TONE · EQ</strong><span>Только звук в браузере · не .syx</span></div>
  <div class="ndc-tone-eq">
    <label>Low <output id="ndc-low-val">0 dB</output><input type="range" id="ndc-low" min="-18" max="12" step="1" value="0" aria-label="Low frequency gain"></label>
    <label>Mid <output id="ndc-mid-val">0 dB</output><input type="range" id="ndc-mid" min="-18" max="12" step="1" value="0" aria-label="Mid frequency gain"></label>
    <label>High <output id="ndc-high-val">0 dB</output><input type="range" id="ndc-high" min="-18" max="12" step="1" value="0" aria-label="High frequency gain"></label>
  </div><small class="ndc-eq-help">Low ≈ 180 Hz · Mid ≈ 850 Hz · High ≈ 3.4 kHz</small>`;
  selected.append(panel);
  const ids=['low','mid','high'];
  const $=id=>document.getElementById(id);
  const state={low:0,mid:0,high:0};
  try {const saved=JSON.parse(localStorage.getItem('ndc-lab-tone-eq-v15')||'{}'); for(const k of ids)if(Number.isFinite(+saved[k]))state[k]=Math.max(-18,Math.min(12,+saved[k]));} catch(e){}
  let chain=null;
  function apply(){
    for(const k of ids){$('ndc-'+k).value=state[k];$('ndc-'+k+'-val').textContent=(state[k]>0?'+':'')+state[k]+' dB';}
    if(chain){const t=chain.ctx.currentTime;ids.forEach((k,i)=>chain.eq[i].gain.setTargetAtTime(state[k],t,.012));}
  }
  for(const k of ids)$('ndc-'+k).addEventListener('input',e=>{state[k]=+e.target.value;apply();try{localStorage.setItem('ndc-lab-tone-eq-v15',JSON.stringify(state));}catch(e){}});
  apply();
  window.ndcGetFxInput=function(ctx){
    if(chain&&chain.ctx===ctx)return chain.input;
    try{chain?.input.disconnect();}catch(e){}
    const input=ctx.createGain();
    const low=ctx.createBiquadFilter(),mid=ctx.createBiquadFilter(),high=ctx.createBiquadFilter();
    low.type='lowshelf';low.frequency.value=180;
    mid.type='peaking';mid.frequency.value=850;mid.Q.value=.8;
    high.type='highshelf';high.frequency.value=3400;
    input.connect(low);low.connect(mid);mid.connect(high);high.connect(ctx.destination);
    chain={ctx,input,eq:[low,mid,high]};apply();return input;
  };
})();
