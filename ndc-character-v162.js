'use strict';
(() => {
  const ready = fn => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn, {once:true}) : fn();
  ready(() => {
    const rack=document.getElementById('synth-character');
    const direction=document.getElementById('synth-category');
    const hiddenDirection=document.getElementById('random-category');
    if(!rack || !direction || !hiddenDirection)return;
    document.title='NDC SoundLab v16.2';
    const allowed=new Set(['electric_piano','organ','bell','pluck','pad','percussion','liquid_fm','crystal_fm','machines_fm','alien_fm','vocal_fm','wood_fm','digital_fm','hybrid_waterglass','hybrid_choirdrone','hybrid_circuitlife','hybrid_pianoglass','hybrid_alienrain','hybrid_woodigital']);
    for(const select of [direction,hiddenDirection]){
      for(const option of [...select.options])if(!allowed.has(option.value))option.remove();
      for(const group of [...select.querySelectorAll('optgroup')])if(!group.children.length)group.remove();
      const ep=select.querySelector('option[value="electric_piano"]');
      if(ep?.parentElement.tagName==='OPTGROUP')ep.parentElement.label='FM Keys';
    }
    direction.value=hiddenDirection.value='electric_piano';
    // Keep legacy controls for the existing sync/render code, outside the visible panel.
    const legacy=document.createElement('div');legacy.hidden=true;legacy.className='ndc-legacy-character';
    for(const element of rack.querySelectorAll(':scope > .character-knobs, :scope > .ndc-extra-macros'))legacy.append(element);
    rack.append(legacy);
    const panel=document.createElement('div');panel.className='ndc-character-controls';
    const definitions=[
      ['brightness','Яркость','Темнее ↔ ярче: глубина FM у модуляторов','levels'],
      ['attack','Атака','Быстрее ↔ медленнее: начало огибающей','envelopes'],
      ['decay','Затухание','Короче ↔ длиннее: спад после атаки','envelopes'],
      ['release','Хвост','Короче ↔ длиннее: отпускание ноты','envelopes'],
      ['harmonics','Гармоничность','Необычные частичные тоны ↔ целые отношения частот','tuning'],
      ['detune','Расстройка','Точнее ↔ шире: расстройка операторов','tuning'],
      ['motion','Движение','Спокойнее ↔ подвижнее: глубина LFO','movement']
    ];
    const values=Object.fromEntries(definitions.map(([key])=>[key,50]));
    const inputs={};
    const endpoints={brightness:'Темнее → ярче',attack:'Быстрее → медленнее',decay:'Короче → длиннее',release:'Короче → длиннее',harmonics:'Негармонично → гармонично',detune:'Точнее → шире',motion:'Меньше → больше'};
    const note=document.createElement('p');note.className='ndc-character-note';note.textContent='Текущий патч · 0 = исходный тембр · без новой генерации';
    for(const [key,label,help,lock] of definitions){
      const field=document.createElement('label');field.className='ndc-character-field';
      const heading=document.createElement('span');heading.textContent=label;
      const output=document.createElement('output');output.textContent='0';output.id='ndc-character-value-'+key;
      const input=document.createElement('input');input.type='range';input.min='0';input.max='100';input.value='50';input.id='ndc-character-'+key;input.setAttribute('aria-label',label);input.title=help;input.dataset.lockGroup=lock;
      const caption=document.createElement('small');caption.textContent=endpoints[key];
      heading.append(output);field.append(heading,input,caption);panel.append(field);inputs[key]={input,output};
      input.addEventListener('pointerdown',()=>pushUndo());
      input.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key))pushUndo();});
      input.addEventListener('input',()=>{values[key]=Number(input.value);output.textContent=String(values[key]-50);applyCharacter();});
    }
    panel.append(note);rack.append(panel);
    const generation=document.createElement('div');generation.className='ndc-generation-controls';
    const variationLabel=document.createElement('label');variationLabel.className='ndc-character-field';
    const variationTitle=document.createElement('span');variationTitle.textContent='Разброс новых звуков';
    const variationValue=document.createElement('output');variationValue.textContent='40';variationTitle.append(variationValue);
    const variation=document.createElement('input');variation.id='ndc-generation-variety';variation.type='range';variation.min='0';variation.max='99';variation.value='40';variation.setAttribute('aria-label','Разброс новых звуков');variation.title='Влияет на следующий Randomize. Текущий звук не меняется.';
    variation.addEventListener('input',()=>variationValue.textContent=variation.value);
    variationLabel.append(variationTitle,variation);
    const reset=document.createElement('button');reset.type='button';reset.textContent='Сброс Character';reset.id='ndc-character-reset';
    reset.onclick=()=>{pushUndo();resetValues();applyCharacter();};generation.append(variationLabel,reset);rack.append(generation);
    let baseline=structuredClone(patch),lastHash=JSON.stringify(patch),applying=false;
    const limit=(v,min=0,max=99)=>Math.max(min,Math.min(max,Math.round(v)));
    function resetValues(){for(const [key] of definitions){values[key]=50;inputs[key].input.value='50';inputs[key].output.textContent='0';}}
    function updateLocks(){
      const locked=locks(),modulators=patch.ops.some(o=>o.on&&!carriers(patch.alg).includes(o.n));
      for(const [key,,,group]of definitions){
        const noModulators=['brightness','harmonics'].includes(key)&&!modulators;
        inputs[key].input.disabled=!!locked[group]||noModulators;
        inputs[key].input.setAttribute('aria-description',noModulators?'В этом алгоритме нет активных модуляторов.':locked[group]?'Параметры закреплены.':endpoints[key]);
      }
    }
    function applyCharacter(){
      const voice=structuredClone(baseline),locked=locks();
      const amount=key=>(values[key]-50)/50;
      const carrierIds=new Set(carriers(voice.alg));
      voice.ops.forEach((op,i)=>{
        const original=baseline.ops[i],carrier=carrierIds.has(op.n);
        if(!locked.levels&&!carrier)op.level=limit(original.level+amount('brightness')*28);
        if(!locked.envelopes){
          op.r[0]=limit(original.r[0]-amount('attack')*40);
          op.r[1]=limit(original.r[1]-amount('decay')*30);
          op.r[2]=limit(original.r[2]-amount('decay')*24);
          op.r[3]=limit(original.r[3]-amount('release')*35);
        }
        if(!locked.tuning){
          const spread=amount('detune');
          op.detune=limit(7+(original.detune-7)*(spread<0?1+spread:1)+Math.max(0,spread)*[-4,3,-2,4,-3,2][i],0,14);
          const harmonic=amount('harmonics');
          if(!carrier&&!original.mode&&harmonic!==0){
            const ratio=(original.coarse||.5)*(1+original.fine/100);
            const target=harmonic>0?Math.max(.5,Math.round(ratio)):ratio*(1+[.21,-.17,.29,-.23,.13,-.31][i]);
            setFamilyRatio(op,Math.max(.5,Math.min(31.99,ratio+(target-ratio)*Math.abs(harmonic))));
          }
        }
        // A lock preserves the current edited values, including earlier Character moves.
        const current=patch.ops[i];
        if(locked.envelopes){op.r=[...current.r];op.l=[...current.l];}
        if(locked.levels){op.level=current.level;op.on=current.on;}
        if(locked.tuning)for(const key of ['mode','coarse','fine','detune'])op[key]=current[key];
        if(locked.movement)for(const key of ['ams','kvs'])op[key]=current[key];
      });
      if(!locked.movement){
        const movement=amount('motion');
        voice.pmd=limit(movement<0?baseline.pmd*(1+movement):baseline.pmd+movement*20);
        voice.amd=limit(movement<0?baseline.amd*(1+movement):baseline.amd+movement*40);
        if(movement>0&&voice.pmd>0)voice.pms=Math.max(2,baseline.pms);
      }
      if(locked.envelopes){voice.pr=[...patch.pr];voice.pl=[...patch.pl];}
      if(locked.tuning){voice.transpose=patch.transpose;voice.osync=patch.osync;}
      if(locked.movement)for(const key of ['lfoSpeed','lfoDelay','pmd','amd','pms','lfoWave','lfoSync'])voice[key]=patch[key];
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
      const config={...profiles[category],category,variety:Number(variation.value)};
      const old=structuredClone(patch);
      if(fresh){morphSeed=(Math.random()*0xffffffff)>>>0;pushUndo();}
      const voice=randomVoice(old,config,locks(),seeded(morphSeed));
      if(!fresh){voice.name=old.name;randomCounter--;}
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
  });
})();
