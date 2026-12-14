'use strict';
(() => {
  const ready = fn => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn, {once:true}) : fn();
  ready(() => {
    const rack=document.getElementById('synth-character');
    const direction=document.getElementById('synth-category');
    const hiddenDirection=document.getElementById('random-category');
    if(!rack || !direction || !hiddenDirection)return;
    document.title='NDC SoundLab v17.0';
    const model=createNDCCharacter163({init,carriers,setRatio:setFamilyRatio});
    const generator=window.ndcArchiveGenerator=createNDCArchiveGenerator170({stats:window.NDCArchiveStats,init,carriers,setRatio:setFamilyRatio});
    for(const select of [direction,hiddenDirection]){
      select.replaceChildren();
      for(const section of ['Cinematic','Pads','Orchestral','Keys','Acoustic FM','Synth','Percussive','Textures','Nature']){
        const optgroup=document.createElement('optgroup');optgroup.label=section;
        for(const group of generator.groups.filter(g=>g.section===section))optgroup.append(new Option(group.label,group.id));
        select.append(optgroup);
      }
    }
    direction.value=hiddenDirection.value='dream_pad';
    // Keep legacy controls for the existing sync/render code, outside the visible panel.
    const legacy=document.createElement('div');legacy.hidden=true;legacy.className='ndc-legacy-character';
    for(const element of rack.querySelectorAll(':scope > .character-knobs, :scope > .ndc-extra-macros'))legacy.append(element);
    rack.append(legacy);
    const panel=document.createElement('div');panel.className='ndc-character-controls';
    const definitions=[
      ['brightness','Brightness','Глубина FM и яркость частичных тонов','levels'],
      ['texture','Texture','Плотность спектра и длительность модуляции','levels'],
      ['warmth','Warmth','Мягкость и гармоничность модуляции','levels'],
      ['metal','Metal','Негармонические частоты и feedback','tuning'],
      ['complexity','Complexity','Вклад разных слоёв модуляции','levels'],
      ['hit','Hit','Начальный акцент и спад после удара','envelopes'],
      ['attack','Attack','Скорость появления звука','envelopes'],
      ['duration','Duration','Затухание и удержание тела ноты','envelopes'],
      ['release','Release','Длительность после отпускания ноты','envelopes'],
      ['detune','Detune','Расстройка и ширина слоёв','tuning'],
      ['motion','Motion','Глубина LFO: амплитуда и лёгкое вибрато','movement'],
      ['evolution','Evolution','Разные траектории огибающих модуляторов','envelopes']
    ];
    const values=Object.fromEntries(definitions.map(([key])=>[key,50]));
    const inputs={};
    const endpoints={brightness:'Темнее → ярче',texture:'Гладко → насыщенно',warmth:'Острее → мягче',metal:'Гармонично → металлически',complexity:'Просто → многослойно',hit:'Ровно → ударно',attack:'Быстрее → медленнее',duration:'Коротко → протяжно',release:'Короче → длиннее',detune:'Точнее → шире',motion:'Спокойнее → подвижнее',evolution:'Ровнее → изменчивее'};
    const note=document.createElement('p');note.className='ndc-character-note';note.textContent='50 — исходная основа · R — новый звук в той же группе · настройки сохраняются';
    for(const [key,label,help,lock] of definitions){
      const field=document.createElement('label');field.className='ndc-character-field';
      const heading=document.createElement('span');heading.textContent=label;
      const output=document.createElement('output');output.textContent='50';output.id='ndc-character-value-'+key;
      const input=document.createElement('input');input.type='range';input.min='0';input.max='100';input.value='50';input.id='ndc-character-'+key;input.setAttribute('aria-label',label);input.title=help;input.dataset.lockGroup=lock;
      const caption=document.createElement('small');caption.textContent=endpoints[key];
      heading.append(output);field.append(heading,input,caption);panel.append(field);inputs[key]={input,output};
      input.addEventListener('pointerdown',()=>pushUndo());
      input.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key))pushUndo();});
      input.addEventListener('input',()=>{values[key]=Number(input.value);output.textContent=String(values[key]);applyCharacter();});
    }
    panel.append(note);rack.append(panel);
    const generation=document.createElement('div');generation.className='ndc-generation-controls';
    const variationLabel=document.createElement('label');variationLabel.className='ndc-character-field';
    const variationTitle=document.createElement('span');variationTitle.textContent='Разброс новых звуков';
    const variationValue=document.createElement('output');variationValue.textContent='40%';variationTitle.append(variationValue);
    const variation=document.createElement('input');variation.id='ndc-generation-variety';variation.type='range';variation.min='0';variation.max='100';variation.value='40';variation.setAttribute('aria-label','Разброс новых звуков');variation.title='0% — одна основа, 100% — разные тембры внутри группы. Влияет на следующий Randomize.';
    variation.addEventListener('input',()=>variationValue.textContent=variation.value+'%');
    const variationHint=document.createElement('small');variationHint.textContent='Похожие ↔ разные внутри группы';variationLabel.append(variationTitle,variation,variationHint);
    const reset=document.createElement('button');reset.type='button';reset.textContent='Сброс Character';reset.id='ndc-character-reset';
    reset.onclick=()=>{pushUndo();resetValues();applyCharacter();};generation.append(variationLabel,reset);rack.append(generation);
    let baseline=structuredClone(patch),lastHash=JSON.stringify(patch),applying=false;
    function resetValues(){for(const [key] of definitions){values[key]=50;inputs[key].input.value='50';inputs[key].output.textContent='50';}}
    function updateLocks(){
      const locked=locks(),modulators=patch.ops.some(o=>o.on&&!carriers(patch.alg).includes(o.n));
      for(const [key,,,group]of definitions){
        const noModulators=['brightness','texture','warmth','metal','complexity','evolution'].includes(key)&&!modulators;
        inputs[key].input.disabled=!!locked[group]||noModulators;
        inputs[key].input.setAttribute('aria-description',noModulators?'В этом алгоритме нет активных модуляторов.':locked[group]?'Параметры закреплены.':endpoints[key]);
      }
    }
    function applyCharacter(){
      const voice=model.transform(baseline,values,patch,locks());
      validateVoice(voice);previous=structuredClone(patch);patch=voice;soloState=null;
      lastHash=JSON.stringify(patch);applying=true;
      try{stopSound();render();observePatch();}finally{applying=false;}
      updateLocks();
    }
    const priorRender=render;
    render=function(...args){
      if(!applying&&JSON.stringify(patch)!==lastHash){baseline=structuredClone(patch);lastHash=JSON.stringify(patch);resetValues();}
      const result=priorRender.apply(this,args);updateLocks();return result;
    };
    // Fresh generation keeps the visible direction and the user's Character values.
    generateCharacter=function(fresh=true){
      const category=direction.value;
      hiddenDirection.value=category;
      const percent=Number(variation.value);
      const old=structuredClone(patch);
      if(fresh){morphSeed=(Math.random()*0xffffffff)>>>0;pushUndo();}
      const rng=seeded(morphSeed),locked=locks();
      const voice=generator.generate(category,old,locked,rng,percent);
      voice.name=fresh?('R'+String(++randomCounter).padStart(3,'0')+' '+direction.selectedOptions[0].textContent.toUpperCase()).slice(0,10):old.name;
      stopPlayback();baseline=structuredClone(voice);currentRecipe=null;
      document.getElementById('recipe-work').hidden=true;
      document.getElementById('patch-title').textContent=voice.name;
      applyCharacter();compareA=old;compareB=structuredClone(patch);showDiff(old,patch);captureBlockOrigin();
      document.getElementById('file-status').textContent='Новый звук · '+direction.selectedOptions[0].textContent+' · Character сохранён.';
    };
    direction.onchange=()=>{
      hiddenDirection.value=direction.value;
      for(const [key]of descriptors){const input=document.getElementById('random-'+key);if(input)input.value=profiles[direction.value]?.[key]??50;}
      document.getElementById('midi-note').value='60';
      resetValues();generateCharacter(true);
    };
    document.getElementById('synthesis-randomize').onclick=()=>generateCharacter(true);
    // Capture before the native select handles R as type-ahead (Rain/Rubber/etc.).
    document.addEventListener('keydown',event=>{
      if(event.code!=='KeyR'&&event.key.toLowerCase()!=='r')return;
      if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||event.isComposing)return;
      const target=event.target;
      if(target?.isContentEditable||target?.closest('textarea,input:not([type="range"]):not([type="checkbox"]),[contenteditable="true"]'))return;
      event.preventDefault();event.stopImmediatePropagation();
      if(!event.repeat)generateCharacter(true);
    },true);
    rack.addEventListener('change',updateLocks);
    document.getElementById('synthesis-randomize').setAttribute('aria-keyshortcuts','R');
    syncCharacter();updateLocks();
    if(patch.name==='01 SINE')generateCharacter(true);
  });
})();
