'use strict';
/* NDC Lab: v14-source-based rebuild preview. No external dependencies. */
(() => {
  const $id = id => document.getElementById(id);
  const character = $id('synth-character');
  const synth = $id('synthesis');
  const left = synth?.querySelector('.algorithm-rack');
  if (!character || !left) return;
  document.title = 'NDC LAB · Sound Character preview';
  // Preserve all synthesis internals while removing the tutorial navigation.
  document.querySelectorAll('header nav, footer, #library, #experiment').forEach(el => el.style.display='none');
  document.querySelector('header .brand')?.setAttribute('href','#synthesis');
  document.body.classList.add('ndc-compact');
  synth.classList.add('active');
  // The waveform is part of the operator workspace rather than occupying macro-control space.
  const scope = $id('wave-scope')?.closest('.scope-panel');
  if (scope) { left.append(scope); scope.classList.add('ndc-scope'); }
  const scopeHeading = scope?.querySelector('.scope-heading h3');
  if (scopeHeading) scopeHeading.textContent='Waveform · Spectrum';
  const monitor = $id('scope-monitor');
  if (monitor) { monitor.style.display='none'; monitor.setAttribute('aria-hidden','true'); }
  const hint = $id('scope-caption');
  if (hint) hint.textContent='Waveform: время (мс) · Spectrum: частота (Гц). Обновление при изменении патча.';
  const waveform=$id('wave-scope');
  if (waveform) waveform.setAttribute('aria-label','Форма волны, ось времени в миллисекундах');
  const spectrum=document.createElement('canvas');
  spectrum.id='ndc-spectrum'; spectrum.width=640; spectrum.height=125;
  spectrum.setAttribute('aria-label','Частотный спектр патча от 0 до 5 кГц');
  waveform?.after(spectrum);

  // Instrument/experimental directions retain the existing six-operator generator.
  const selector=$id('synth-category');
  const randomSelector=$id('random-category');
  const additions=[
    ['piano','Piano','pluck'],['epiano','Electric Piano','bell'],
    ['sitar','Sitar','pluck'],['tanpura','Tanpura','drone'],
    ['glass','Glass','bell'],['organic','Organic','ambient'],
    ['noise','Noise','texture'],['broken','Broken','experimental'],
    ['organ','Organ','pad'],['harp','Harp','pluck'],
    ['kalimba','Kalimba','bell'],['marimba','Marimba','percussion'],
    ['flute','Flute','pad'],['brass','Brass','bright'],
    ['strings','Strings','pad'],['guitar','Guitar','pluck']
  ];
  // Character defaults are editable by the user, and the ranges give each family a
  // distinct starting point. All ten macro controls remain compatible with every voice.
  const instrumentDefaults={
    organ:[48,90,8,0,4,34,40,8,0,14],
    harp:[57,59,1,0,17,54,38,32,4,15],
    kalimba:[63,66,0,0,42,47,42,65,3,20],
    marimba:[45,36,0,0,29,48,30,80,1,12],
    flute:[24,78,44,9,5,35,25,5,4,13],
    brass:[72,56,15,2,23,42,53,66,6,27],
    strings:[39,91,63,15,18,45,53,7,12,56],
    guitar:[57,51,1,0,26,50,43,56,5,19],
    piano:[55,62,0,0,18,41,45,67,1,20],
    epiano:[53,66,1,8,24,50,48,49,9,29],
    sitar:[67,67,0,7,76,64,58,68,12,43],
    tanpura:[39,97,10,22,45,40,40,6,18,65]
  };
  for(const [key,label,base] of additions){
    profiles[key]={...profiles[base]};
    if(instrumentDefaults[key]) Object.assign(profiles[key],Object.fromEntries(descriptors.map(([id],i)=>[id,instrumentDefaults[key][i]])));
    for(const select of [selector,randomSelector]) if(![...select.options].some(o=>o.value===key)) select.add(new Option(label,key));
  }
  function groupOptions(select){
    const originals=[...select.options].map(o=>({value:o.value,text:o.textContent}));
    const groups={Instrument:['piano','epiano','organ','harp','kalimba','marimba','flute','brass','strings','guitar','sitar','tanpura','pluck','bell','bass','pad','percussion'],Experimental:['drone','glass','organic','noise','evolving','broken','ambient','dark','bright','dreamy','texture','experimental']};
    select.replaceChildren();
    for(const [name,keys] of Object.entries(groups)){
      const group=document.createElement('optgroup');group.label=name;
      for(const key of keys){const old=originals.find(o=>o.value===key);if(old)group.append(new Option(old.text,key));}
      select.append(group);
    }
  }
  groupOptions(selector); groupOptions(randomSelector);
  // New directions vary the actual FM operator data (DX7-compatible voice).
  const oldRandomVoice=randomVoice;
  randomVoice=function(base,settings,locked={},rng=Math.random){
    const genre=settings.category;
    const baseCategory=additions.find(a=>a[0]===genre)?.[2]||genre;
    const v=oldRandomVoice(base,{...settings,category:baseCategory},locked,rng);
    // Preserve generator locks while giving every instrument its own FM topology.
    const instrumentAlgorithms={
      organ:[32,31,30],harp:[32,31,5],kalimba:[31,30,5],marimba:[32,31,5],
      flute:[32,31],brass:[31,5,19],strings:[32,31,30,29],guitar:[32,31,5]
    };
    if(instrumentAlgorithms[genre]&&!locked.algorithm){
      const pool=instrumentAlgorithms[genre];v.alg=pool[Math.floor(rng()*pool.length)];
    }
    const c=carriers(v.alg);
    const modulators=v.ops.filter(o=>!c.includes(o.n));
    const carrierOps=v.ops.filter(o=>c.includes(o.n));
    const clamp99=value=>Math.max(0,Math.min(99,Math.round(value)));
    const vary=(min,max)=>min+(max-min)*rng();
    const ratios={
      organ:[1,2,3,4,2],harp:[2,3,4,5,2],kalimba:[2.76,4.1,5.42,7.2],
      marimba:[2,3.9,5.7,7],flute:[2,3,2,4],brass:[2,3,4,5],
      strings:[1,2,3,4],guitar:[2,3,4,2.5]
    };
    if(ratios[genre]&&!locked.tuning){
      modulators.forEach((o,i)=>setFamilyRatio(o,ratios[genre][i%ratios[genre].length]*(1+vary(-.015,.015))));
      carrierOps.forEach((o,i)=>{setFamilyRatio(o,genre==='organ'&&i%3===2?2:1);o.detune=clamp99(7+vary(-1,1));});
    }
    // Rates and levels are DX7 EG values, not playback-only cosmetic effects.
    // Use distinctive attack, body and release behavior per family.
    if(!locked.envelopes){
      const shapes={
        organ:{ca:[99,95,82,70],cl:[99,99,99,0],ma:[99,91,76,65],ml:[99,96,94,0]},
        harp:{ca:[99,58,52,65],cl:[99,62,8,0],ma:[99,82,70,74],ml:[99,42,0,0]},
        kalimba:{ca:[99,73,62,69],cl:[99,65,0,0],ma:[99,90,81,82],ml:[99,34,0,0]},
        marimba:{ca:[99,84,77,80],cl:[99,39,0,0],ma:[99,96,83,85],ml:[99,26,0,0]},
        flute:{ca:[70,81,72,65],cl:[99,94,92,0],ma:[76,76,68,67],ml:[99,73,71,0]},
        brass:{ca:[91,81,72,63],cl:[99,88,85,0],ma:[93,64,60,58],ml:[99,75,62,0]},
        strings:{ca:[48,65,47,51],cl:[99,91,88,0],ma:[58,53,39,49],ml:[99,79,72,0]},
        guitar:{ca:[99,64,55,71],cl:[99,51,3,0],ma:[99,86,69,73],ml:[99,40,0,0]}
      };
      const shape=shapes[genre];
      if(shape){
        carrierOps.forEach((o,i)=>{o.r=shape.ca.map((n,j)=>clamp99(n+(j===1?vary(-8,8):0)));o.l=[...shape.cl];});
        modulators.forEach((o,i)=>{o.r=shape.ma.map((n,j)=>clamp99(n+(j===1?vary(-8,8):0)));o.l=[...shape.ml];});
      }
    }
    if(!locked.levels){
      const levels={organ:[23,19,16],harp:[46,33,25],kalimba:[63,42,30],marimba:[49,35,20],flute:[19,13,11],brass:[57,44,35],strings:[31,23,19],guitar:[52,37,23]};
      if(levels[genre]){
        modulators.forEach((o,i)=>o.level=clamp99(levels[genre][Math.min(i,2)]+vary(-8,8)));
        carrierOps.forEach(o=>o.level=99);
      }
    }
    if(!locked.movement){
      if(genre==='strings'){v.lfoSpeed=clamp99(vary(16,30));v.pmd=clamp99(vary(3,11));v.pms=2;}
      if(genre==='flute'){v.lfoSpeed=clamp99(vary(24,40));v.pmd=clamp99(vary(2,6));v.pms=1;}
      if(genre==='organ'||genre==='harp'||genre==='kalimba'||genre==='marimba'||genre==='guitar'){
        v.pmd=clamp99(vary(0,3));v.pms=v.pmd>0?1:0;
      }
    }
    if(!locked.tuning&&['harp','kalimba','marimba','guitar','flute','brass','organ','strings'].includes(genre))v.transpose=24;
    if(['flute','organ','marimba','harp'].includes(genre))v.feedback=genre==='flute'?1:0;
    if(genre==='brass')v.feedback=Math.min(v.feedback,2);
    if(!locked.tuning){
      if(genre==='piano'||genre==='epiano')modulators.forEach((o,i)=>{o.coarse=[1,2,3,4][i%4];o.fine=Math.round(rng()*12);});
      if(genre==='sitar')modulators.forEach((o,i)=>{o.coarse=[2,3,5,7][i%4];o.fine=10+Math.round(rng()*24);});
      if(genre==='tanpura')modulators.forEach((o,i)=>{o.coarse=[1,2,3,4][i%4];o.fine=Math.round(rng()*8);});
      if(genre==='glass')modulators.forEach((o,i)=>{o.coarse=[2,3,5,8][i%4];o.fine=10+Math.round(rng()*40);});
      // Bass should not transpose every audition down an additional octave.
      if(genre==='bass')v.transpose=24;
    }
    if(!locked.envelopes){
      if(genre==='piano'||genre==='epiano'){v.ops.forEach(o=>{o.r[0]=97;o.r[1]=68+Math.round(rng()*12);o.r[3]=55;o.l[2]=0;});}
      if(genre==='sitar'){v.ops.forEach(o=>{o.r[0]=99;o.r[1]=55;o.r[3]=65;o.l[2]=0;});}
      if(genre==='tanpura'){v.ops.forEach(o=>{o.r[0]=65;o.r[1]=48;o.r[3]=38;o.l[2]=85;});}
      if(genre==='bass'){v.ops.forEach(o=>{o.r[0]=97;o.r[1]=70;o.r[3]=65;});}
    }
    if(!locked.levels&&genre==='bass')modulators.forEach((o,i)=>o.level=Math.max(62,Math.min(88,o.level+8-i*2)));
    if(!locked.movement&&genre==='tanpura'){v.lfoSpeed=24;v.pmd=3;v.pms=1;}
    if(genre==='noise'&&!locked.movement)v.feedback=Math.max(4,v.feedback);
    v.name=('R'+String(randomCounter).padStart(3,'0')+' '+genre.toUpperCase()).slice(0,10);
    validateVoice(v);return v;
  };
  FM2Live.randomVoice=randomVoice;

  // Four explicit FM controls, with values derived from the actual patch.
  const extra=document.createElement('div');extra.className='ndc-extra-macros';
  const macroDefs=[
    ['lfoSpeed','LFO Speed',99],['amd','LFO Depth',99],
    ['pmd','Vibrato',99],['feedback','Feedback',7]
  ];
  for (const [key,name,max] of macroDefs){
    const field=document.createElement('label');field.className='ndc-macro';
    field.innerHTML=`<span>${name}</span><output id="ndc-macro-${key}-value"></output><input id="ndc-macro-${key}" type="range" min="0" max="${max}" value="0">`;
    extra.append(field);
    field.querySelector('input').addEventListener('input',e=>{
      patch[key]=+e.target.value;
      if(key==='amd'&&patch.amd>0) patch.ops.filter(o=>o.on).forEach(o=>o.ams=Math.max(o.ams,1));
      if(key==='pmd')patch.pms=patch.pmd?Math.max(1,patch.pms):0;
      field.querySelector('output').textContent=e.target.value;
      render();
    });
  }
  const actions=character.querySelector('.character-actions');
  character.querySelector('.character-knobs')?.after(extra);
  character.querySelector('h2').textContent='Sound Character';
  const btn=$id('synthesis-randomize')||$id('character-new');
  if(btn){btn.textContent='⤨ Randomize [R]';btn.title='R · новый патч в выбранном направлении';}
  // Bypass all UI compare/undo buttons; they are no longer part of SoundLab.
  ['compare-a','compare-b','random-undo','random-redo'].forEach(id=>$id(id)?.remove());

  // A fresh Randomize must alter the macro parameters, not merely the generated patch.
  let randomSync=false;
  function updateMacroUI(){
    for(const [key,,max] of macroDefs){
      const el=$id('ndc-macro-'+key);if(!el)continue;
      el.value=Math.max(0,Math.min(max,patch[key]||0));
      $id('ndc-macro-'+key+'-value').textContent=el.value;
    }
  }
  const oldGenerate=generateCharacter;
  generateCharacter=function(fresh=false){
    // The visible Sound Character direction is authoritative. Older editor
    // code maintains a separate hidden randomizer selector, so synchronise
    // it BEFORE the randomizer updates macro values and calls render().
    const preservedCategory=selector.value;
    if(preservedCategory && [...randomSelector.options].some(o=>o.value===preservedCategory)) {
      randomSelector.value=preservedCategory;
    }
    if(fresh&&!randomSync){
      randomSync=true;
      for(const [key] of descriptors){
        // Keep sliders within their direction's characteristic ranges, but allow variation.
        const target=profiles[selector.value]?.[key]??50;
        const next=Math.max(0,Math.min(99,Math.round(target+(Math.random()-.5)*50)));
        const slider=$id('random-'+key);
        if(slider)slider.value=next;
      }
      syncCharacter();
      randomSync=false;
    }
    const result=oldGenerate(fresh);
    // The wrapped renderer calls syncCharacter(), which reads the hidden
    // category. Never allow a keyboard randomization to switch families.
    if(preservedCategory && [...selector.options].some(o=>o.value===preservedCategory)) {
      randomSelector.value=preservedCategory;
      selector.value=preservedCategory;
    }
    updateMacroUI();
    scheduleStaticWave();
    return result;
  };
  if(btn)btn.onclick=()=>generateCharacter(true);
  document.addEventListener('keydown',e=>{
    if(e.key.toLowerCase()!=='r'||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.repeat)return;
    const target=e.target;
    if(target?.isContentEditable||target?.closest('input,textarea,select,[contenteditable="true"]'))return;
    e.preventDefault();generateCharacter(true);
  });
  // Keep two controls on the same patch: changes in Custom refresh displayed macros.
  const renderBefore=render;
  let frameRequested=false;
  render=function(...args){const result=renderBefore(...args);updateMacroUI();if(!frameRequested){frameRequested=true;requestAnimationFrame(()=>{frameRequested=false;scheduleStaticWave();});}return result;};
  updateMacroUI();

  // Draw an actual synthesis excerpt, not the audio monitoring oscilloscope.
  // x axis in milliseconds; spectrum x axis in Hz (0-5000) with explicit numeric ticks.
  drawScope=function(){};
  let spectrumTimer=null,spectrumTicket=0,lastHash='';
  function scheduleStaticWave(){
    const hash=JSON.stringify(patch);
    if(hash===lastHash)return;
    lastHash=hash;
    clearTimeout(spectrumTimer);
    const ticket=++spectrumTicket;
    spectrumTimer=setTimeout(()=>{if(playing){spectrumTimer=setTimeout(()=>drawStatic(ticket),900);}else drawStatic(ticket);},260);
  }
  function fftMagnitudes(data){
    const N=4096,re=new Float64Array(N),im=new Float64Array(N);
    for(let i=0;i<N;i++)re[i]=(data[i]||0)*(.5-.5*Math.cos(2*Math.PI*i/(N-1)));
    for(let i=1,j=0;i<N;i++){
      let bit=N>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;
      if(i<j){let t=re[i];re[i]=re[j];re[j]=t;}
    }
    for(let len=2;len<=N;len*=2){const angle=-2*Math.PI/len;
      for(let start=0;start<N;start+=len){for(let j=0;j<len/2;j++){
        const a=start+j,b=a+len/2,wr=Math.cos(angle*j),wi=Math.sin(angle*j),tr=wr*re[b]-wi*im[b],ti=wr*im[b]+wi*re[b];
        re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti;
      }}
    }
    const out=new Float64Array(N/2);
    for(let i=0;i<out.length;i++)out[i]=Math.hypot(re[i],im[i]);
    return out;
  }
  async function drawStatic(ticket){
    try{
      const sr=44100,voice=structuredClone(patch);
      const data=await renderDexed14(voice,{sampleRate:sr,note:+$id('midi-note').value||60,hold:.18,release:.08});
      if(ticket!==spectrumTicket)return;
      const ctx=waveform.getContext('2d'),w=640,h=250;
      ctx.fillStyle='#121112';ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='#554a48';ctx.lineWidth=1;ctx.font='23px sans-serif';
      const start=Math.min(Math.round(sr*.04),Math.max(0,data.length-600)),span=Math.round(sr*.012);
      let peak=.0001;for(let i=start;i<start+span;i++)peak=Math.max(peak,Math.abs(data[i]||0));
      for(let i=0;i<=6;i++){const x=40+i*(w-55)/6;ctx.beginPath();ctx.moveTo(x,15);ctx.lineTo(x,h-29);ctx.stroke();ctx.fillStyle='#b9aaa4';ctx.fillText((i*2)+'ms',x-11,h-10);}
      ctx.strokeStyle='#a6d6ce';ctx.lineWidth=2;ctx.beginPath();
      for(let x=0;x<w-55;x++){const idx=start+Math.floor(x/(w-55)*span);const y=h/2-(data[idx]||0)/peak*(h*.39);x?ctx.lineTo(40+x,y):ctx.moveTo(40+x,y);}ctx.stroke();
      const sctx=spectrum.getContext('2d'),sh=125;
      sctx.fillStyle='#121112';sctx.fillRect(0,0,w,sh);
      const startFFT=Math.min(Math.round(sr*.025),Math.max(0,data.length-4096));
      const magnitudes=fftMagnitudes(data.subarray(startFFT,startFFT+4096));
      let max=.000001;for(let i=2;i<Math.min(magnitudes.length,465);i++)max=Math.max(max,magnitudes[i]);
      const axis=f=>42+f/5000*(w-55);
      for(const hz of [0,500,1000,2000,3000,4000,5000]){const x=axis(hz);sctx.strokeStyle='#554a48';sctx.beginPath();sctx.moveTo(x,8);sctx.lineTo(x,sh-24);sctx.stroke();sctx.fillStyle='#b9aaa4';sctx.font='19px sans-serif';sctx.fillText(hz>=1000?(hz/1000)+'k':hz.toString(),x-8,sh-8);}
      sctx.strokeStyle='#c69aa4';sctx.lineWidth=1.7;sctx.beginPath();
      for(let x=42;x<w-13;x++){const f=(x-42)/(w-55)*5000,index=Math.min(magnitudes.length-1,Math.round(f*4096/sr)),db=20*Math.log10((magnitudes[index]+.000001)/max),y=sh-24-Math.max(0,Math.min(1,(db+65)/65))*(sh-37);x===42?sctx.moveTo(x,y):sctx.lineTo(x,y);}sctx.stroke();
      if(hint)hint.textContent='Waveform: 12 мс · Spectrum: 0–5 кГц (приблизительно, по тестовой ноте)';
    }catch(err){if(hint)hint.textContent='Анализ недоступен: '+err.message;}
  }
  scheduleStaticWave();
})();
