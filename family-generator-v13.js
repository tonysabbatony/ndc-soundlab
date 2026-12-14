"use strict";
// NDC generator: authored family templates with bounded variation, no Synthmata calls.
const familyControls=[['brightness','Brightness'],['metal','Metal'],['attack','Attack'],['duration','Duration'],['motion','Motion'],['variety','Variety']];
const familyDefaults={pad:[30,0,74,85,20,35],ambient:[30,8,88,96,35,40],drone:[25,8,90,99,30,40],bass:[35,0,3,35,0,30],pluck:[58,40,0,38,0,35],bell:[65,65,0,75,5,40],percussion:[55,30,0,12,0,45],dark:[12,10,72,90,25,30],bright:[80,20,28,60,12,35],dreamy:[48,25,85,95,25,35],evolving:[40,25,88,98,55,45],texture:[58,65,35,80,50,60],experimental:[75,85,40,70,75,85]};
// Each voice is a pair: carrier ratio, modulator ratio, modulator level, detune offset.
const familyTemplates={
 pad:[{name:'Warm',pairs:[[1,1,34,-1],[1,2,26,1]]},{name:'Air',pairs:[[1,2,30,-1],[2,1,20,1]]},{name:'Soft',pairs:[[1,1,40,0],[2,3,24,0]]}],
 ambient:[{name:'Cloud',pairs:[[1,1,30,-1],[2,2,24,1]]},{name:'Mist',pairs:[[1,2,34,-1],[1,3,22,1]]},{name:'Halo',pairs:[[1,1.5,26,-1],[2,3,20,1]]}],
 drone:[{name:'Deep',octave:12,pairs:[[1,1,36,-1],[1,2,24,1]]},{name:'Air',octave:12,pairs:[[1,2,30,-1],[2,3,22,1]]},{name:'Slow',octave:12,pairs:[[1,1,42,-1],[1,3,28,1]]}],
 bass:[{name:'Sub',octave:12,pairs:[[0.5,1,28,0]]},{name:'Round',octave:12,pairs:[[1,1,46,0]]},{name:'Punch',octave:12,pairs:[[1,2,50,0]]}],
 pluck:[{name:'Glass',pairs:[[1,2.76,48,0]]},{name:'Crystal',pairs:[[1,1.5,44,0],[2,3,25,0]]},{name:'Hollow',pairs:[[1,3.5,46,0]]}],
 bell:[{name:'Chime',pairs:[[1,1.41,58,0]]},{name:'Tubular',pairs:[[1,2.76,62,0]]},{name:'Glass',pairs:[[1,3.5,54,0],[2,5,28,0]]}],
 percussion:[{name:'Kick',octave:12,pairs:[[0.5,1,45,0]]},{name:'Wood',pairs:[[1,2.5,54,0]]},{name:'Tick',pairs:[[4,7.41,62,0]]}],
 dark:[{name:'Shadow',octave:12,pairs:[[1,1,34,-1],[1,2,22,1]]},{name:'Depth',octave:12,pairs:[[0.5,1,40,0],[1,3,24,0]]},{name:'Weight',octave:12,pairs:[[1,2,40,-1],[1,1,28,1]]}],
 bright:[{name:'Shine',pairs:[[1,2,48,0],[2,4,30,0]]},{name:'Spark',pairs:[[1,3,50,0],[2,6,26,0]]},{name:'Glass',pairs:[[1,1.5,44,0],[2,3,30,0]]}],
 dreamy:[{name:'Silk',pairs:[[1,1.5,26,-1],[2,3,22,1]]},{name:'Float',pairs:[[1,2,30,-1],[1,1,24,1]]},{name:'Halo',pairs:[[1,2.76,28,-1],[2,1,18,1]]}],
 evolving:[{name:'Bloom',pairs:[[1,1,36,-1],[2,3,30,1]]},{name:'Veil',pairs:[[1,2,30,-1],[1,1.5,28,1]]},{name:'Shimmer',pairs:[[1,1.5,34,-1],[2,4,26,1]]}],
 texture:[{name:'Grain',pairs:[[1,3.41,56,0],[2,7.13,48,0]]},{name:'Rust',pairs:[[1,5.67,62,0]]},{name:'Dust',pairs:[[2,7.41,54,0],[1,1.73,44,0]]}],
 experimental:[{name:'Noise',pairs:[[1,9.41,75,0],[3,13.73,70,0]]},{name:'Scrape',pairs:[[1,7.13,80,0]]},{name:'Alien',pairs:[[0.5,15.67,72,0],[2,11.41,68,0]]}]
};
for(const key of Object.keys(profiles))delete profiles[key];for(const [key,values]of Object.entries(familyDefaults))profiles[key]=Object.fromEntries(familyControls.map(([k],i)=>[k,values[i]]));
descriptors.splice(0,descriptors.length,...familyControls);
for(const id of ['random-category','synth-category']){$(id).replaceChildren(...Object.keys(familyDefaults).map(key=>new Option(key[0].toUpperCase()+key.slice(1),key)));$(id).value='pad';}
$('randomizer').querySelector('.random-sliders').replaceChildren();character.querySelector('.character-knobs').replaceChildren();
const familyControlHelp={brightness:'Количество гармоник и глубина модуляции в пределах выбранной категории.',metal:'Дробные отношения частот и металлическая окраска. У Pad диапазон ограничен гармоничными частотами.',attack:'Время появления звука: больше — медленнее и мягче.',duration:'Длительность затухания и отпускания. Характер категории сохраняется.',motion:'Медленное движение амплитуды и окраски. Ноль отключает движение.',variety:'Разброс внутри семейства тембра. Ноль — первая основа без случайных отклонений.'};
for(const[k,label]of descriptors){const value=profiles.pad[k];paramHelp['random-'+k]=[label,familyControlHelp[k]];const field=document.createElement('label');field.className='field';field.innerHTML=`${label}<output id="value-${k}">${value}</output><input id="random-${k}" type="range" min="0" max="99" value="${value}">`;$('randomizer').querySelector('.random-sliders').append(field);const cell=document.createElement('div');cell.className='character-control';cell.innerHTML=`<label for="char-${k}">${label}</label><button type="button" class="character-dial" role="slider" data-key="${k}" aria-label="${label}" aria-valuemin="0" aria-valuemax="99"></button><input id="char-${k}" type="range" min="0" max="99" value="${value}" aria-label="${label}"><output id="char-value-${k}"></output>`;character.querySelector('.character-knobs').append(cell);$('char-'+k).oninput=e=>{$('random-'+k).value=e.target.value;syncCharacter();generateCharacter(false);};$('random-'+k).oninput=syncCharacter;cell.querySelector('button').onkeydown=e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const input=$('char-'+k);input.value=e.key==='Home'?0:e.key==='End'?99:clamp(+input.value+(['ArrowUp','ArrowRight'].includes(e.key)?1:-1),0,99);input.dispatchEvent(new Event('input',{bubbles:true}));};}
function setFamilyRatio(o,ratio){if(ratio<=.5){o.coarse=0;o.fine=0;}else{o.coarse=clamp(Math.floor(ratio),1,31);o.fine=clamp(Math.round((ratio/o.coarse-1)*100),0,99);}o.mode=0;}
randomVoice=function(base,config,locked={},rng=Math.random){const family=familyTemplates[config.category]?config.category:'pad',q={};for(const[k]of descriptors)q[k]=clamp(Number.isFinite(+config[k])?+config[k]:profiles[family][k],0,99);const spread=q.variety/99,jitter=n=>(rng()*2-1)*n*spread,b=n=>clamp(Math.round(n),0,99),ri=(a,z)=>Math.floor(a+rng()*(z-a+1)),templates=familyTemplates[family],template=templates[q.variety===0?0:ri(0,templates.length-1)],v=init(),soft=['pad','ambient','drone','dark','dreamy','evolving'].includes(family),wild=family==='experimental',glass=['pluck','bell','bright','dreamy'].includes(family);
 v.alg=5;v.transpose=template.octave??24;v.ops.forEach(o=>{o.on=false;o.level=0;});
 for(let pair=0;pair<template.pairs.length;pair++){const[cr,mr,depth,detune]=template.pairs[pair],carrier=v.ops[pair*2],mod=v.ops[pair*2+1];carrier.on=mod.on=true;carrier.level=99;setFamilyRatio(carrier,cr);setFamilyRatio(mod,mr);carrier.detune=clamp(7+detune,0,14);mod.detune=7;
  const safe=family==='pad'||family==='bass'||family==='dark',brightnessDelta=(q.brightness-profiles[family].brightness)*(safe?.18:.25);mod.level=clamp(b(depth+brightnessDelta+jitter(safe?3:7)),0,safe?52:family==='texture'?78:wild?95:72);
  if(safe){mod.level=clamp(b(mod.level+q.metal*.04),0,52);mod.fine=0;mod.coarse=clamp(mod.coarse+Math.floor(q.metal/40),1,family==='bass'?4:6);}else if(!glass&&q.metal>40){setFamilyRatio(mod,mr*(1+jitter(.08)*q.metal/99));}else if(glass){const harmonic=Math.max(1,Math.round(mr)),blend=clamp(q.metal/Math.max(20,profiles[family].metal),0,1.35);setFamilyRatio(mod,harmonic+(mr-harmonic)*blend);}
  const attack=clamp(b(99-q.attack*.85+jitter(3)),15,soft?55:99),release=b(92-q.duration*.72+jitter(3));let r2,r3,l2,l3;
  if(soft){r2=b(50-q.duration*.18+jitter(3));r3=b(42-q.duration*.2+jitter(3));l2=b(94+jitter(3));l3=family==='drone'?98:b(72+q.duration*.18+jitter(4));}
  else if(family==='bass'){r2=b(86-q.duration*.25+jitter(4));r3=65;l2=55;l3=30;}
  else if(family==='percussion'){r2=b(98-q.duration*.2+jitter(3));r3=90;l2=20;l3=0;}
  else if(family==='pluck'){r2=b(88-q.duration*.4+jitter(4));r3=b(72-q.duration*.2);l2=36;l3=0;}
  else if(family==='bell'||family==='bright'){r2=b(68-q.duration*.34+jitter(3));r3=b(60-q.duration*.28);l2=60;l3=0;}
  else{r2=b(80-q.duration*.4+jitter(10));r3=b(60-q.duration*.25);l2=b(65+jitter(15));l3=b(30+jitter(20));}
  carrier.r=[attack,r2,r3,release];carrier.l=[99,l2,l3,0];mod.r=[b(attack+(soft?-3:0)),b(r2+(soft?-4:12)),r3,release];mod.l=[99,soft?b(l2-5):family==='bass'?30:family==='pluck'?20:45,soft?b(l3-10):0,0];
  if(family==='evolving')mod.r[1]=b(22+jitter(5));carrier.ams=0;mod.ams=q.motion?1:0;carrier.kvs=family==='bass'||family==='pluck'||family==='percussion'?1:0;
 }
 v.feedback=wild?clamp(b(4+jitter(3)),0,7):family==='texture'?clamp(Math.round(q.metal/30),0,3):0;v.lfoSpeed=b(8+q.motion*.2+jitter(3));v.lfoWave=4;v.lfoDelay=soft?35:0;v.lfoSync=soft?0:1;v.pms=q.motion&&soft?1:0;v.pmd=q.motion&&soft?b(q.motion*.045):0;v.amd=q.motion?b(q.motion*.4):0;
 if(wild){v.pl=[b(70+jitter(25)),b(35+jitter(25)),b(50+jitter(20)),b(50+jitter(25))];v.pr=[b(80+jitter(15)),b(70+jitter(20)),b(60+jitter(20)),b(65+jitter(20))];v.lfoWave=q.variety===0?4:ri(0,5);v.lfoSpeed=b(50+jitter(45));v.pms=q.motion?clamp(b(4+jitter(3)),1,7):0;v.pmd=q.motion?b(q.motion*.8):0;}
 if(locked.algorithm)v.alg=base.alg;
 if(locked.algorithm&&v.alg!==5){const cs=carriers(v.alg);for(const o of v.ops){o.on=true;o.level=cs.includes(o.n)?99:clamp(b(30+q.brightness*.2),0,55);setFamilyRatio(o,1);const ref=v.ops[cs.includes(o.n)?0:1];o.r=[...ref.r];o.l=[...ref.l];}}
 for(let i=0;i<6;i++){const o=v.ops[i],old=base.ops[i];if(locked.tuning)for(const k of ['mode','coarse','fine','detune'])o[k]=old[k];if(locked.envelopes){o.r=[...old.r];o.l=[...old.l];}if(locked.levels){o.on=old.on;o.level=old.level;}if(locked.movement)for(const k of ['ams','kvs'])o[k]=old[k];}
 if(locked.tuning){v.transpose=base.transpose;v.osync=base.osync;}if(locked.envelopes){v.pr=[...base.pr];v.pl=[...base.pl];}if(locked.movement)for(const k of ['lfoSpeed','lfoDelay','pmd','amd','pms','lfoWave','lfoSync'])v[k]=base[k];for(const n of carriers(v.alg))if(v.ops[n-1].on)v.ops[n-1].level=99;
 v.name=('R'+String(++randomCounter).padStart(3,'0')+' '+template.name.toUpperCase()).slice(0,10);validateVoice(v);return v;
};FM2Live.randomVoice=randomVoice;
function markOperatorStates(){for(const node of $('routing').querySelectorAll('g[data-op]')){const on=patch.ops[+node.dataset.op-1].on;node.classList.toggle('operator-muted',!on);node.setAttribute('aria-label',`OP${node.dataset.op} · ${on?'ON':'OFF'}`);}for(const [i,card]of [...$('op-overview').children].entries()){card.classList.toggle('operator-muted',!patch.ops[i].on);card.dataset.enabled=String(patch.ops[i].on);}}
const diagramBeforeMute=diagram;diagram=function(){diagramBeforeMute();markOperatorStates();};const overviewBeforeMute=overview;overview=function(){overviewBeforeMute();markOperatorStates();};
for(const button of document.querySelectorAll('.block-restore'))button.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M6 7.2a7.2 7.2 0 1 1-1 8.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M6.2 3.5v4.8H11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
syncCharacter();captureBlockOrigin();render();

const creditLink=document.querySelector('.source-attribution');if(creditLink)creditLink.innerHTML=' · <a href="THIRD-PARTY-NOTICES.txt">Source & license</a>';

$('op-overview').addEventListener('contextmenu',event=>{const card=event.target.closest('.op-mini');if(!card)return;event.preventDefault();event.stopPropagation();const n=+card.querySelector('[data-select]').dataset.select;pushUndo();changed(()=>patch.ops[n-1].on=!patch.ops[n-1].on);soloState=null;render();});
