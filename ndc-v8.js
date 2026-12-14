"use strict";
document.querySelector('.edition').remove();
const lockDetails=character.querySelector('details'),lockSection=document.createElement('section');lockSection.className='fixed-locks';lockDetails.querySelector('summary').remove();lockSection.append(Object.assign(document.createElement('h3'),{textContent:'Закрепить'}),...lockDetails.childNodes);lockDetails.replaceWith(lockSection);
for(const id of ['random-category','synth-category'])for(const option of $(id).options)option.textContent=option.value[0].toUpperCase()+option.value.slice(1);
const extraProfiles={ambient:{brightness:35,noise:15,atonality:15,length:95,hardness:12,movement:35,complexity:55,mood:45},dark:{brightness:12,noise:32,atonality:25,length:90,hardness:25,movement:30,complexity:65,mood:5},bright:{brightness:90,noise:5,atonality:12,length:55,hardness:60,movement:20,complexity:45,mood:95},dreamy:{brightness:48,noise:10,atonality:30,length:96,hardness:8,movement:65,complexity:60,mood:65},experimental:{brightness:80,noise:85,atonality:95,length:65,hardness:55,movement:90,complexity:95,mood:25}};
Object.assign(profiles,extraProfiles);for(const key of Object.keys(extraProfiles))for(const id of ['random-category','synth-category'])$(id).add(new Option(key[0].toUpperCase()+key.slice(1),key));
const randomBeforeV8=randomVoice;randomVoice=function(base,c,locked,rng=Math.random){const v=randomBeforeV8(base,c,locked,rng),r=(a,b)=>Math.round(a+rng()*(b-a)),wild=c.category==='experimental',moving=c.movement/99;
 if(!locked.envelopes){v.pr=Array.from({length:4},()=>r(wild?10:35,99));const depth=wild?40:['percussion','bell','texture'].includes(c.category)?18:5;v.pl=[r(50-depth,50+depth),r(50-depth,50+depth),50,r(50-depth,50+depth)];}
 if(!locked.movement){v.lfoSpeed=r(2,wild?99:75);v.lfoDelay=r(0,75);v.pmd=r(0,Math.max(2,Math.round(moving*(wild?80:12))));v.amd=r(0,Math.max(3,Math.round(moving*85)));v.pms=r(1,wild?7:3);v.lfoWave=r(0,5);v.lfoSync=r(0,1);}else for(const key of ['lfoSpeed','lfoDelay','pmd','amd','pms','lfoWave','lfoSync'])v[key]=base[key];
 if(!locked.tuning){v.osync=r(0,1);v.transpose=24;}if(locked.envelopes){v.pr=[...base.pr];v.pl=[...base.pl];}
 if(wild&&!locked.tuning)for(const op of v.ops){op.coarse=r(0,24);op.fine=r(0,99);op.detune=r(0,14);}
 for(const n of carriers(v.alg))if(v.ops[n-1].on)v.ops[n-1].level=99;return v;};FM2Live.randomVoice=randomVoice;
// Restore operator role colours after the monochrome iteration.
diagram=diagramMono;
const colourDiagram=diagram;diagram=function(){colourDiagram();const cs=carriers(patch.alg);for(const node of $('routing').querySelectorAll('g[data-op]')){const n=+node.dataset.op,rect=node.querySelector('rect');if(!rect)continue;rect.setAttribute('fill',patch.ops[n-1].on?(cs.includes(n)?'#a6d6ce':'#c5b28d'):'#303840');node.querySelectorAll('text').forEach(t=>t.setAttribute('fill','#05090b'));}};
const scope=document.createElement('section');scope.className='scope-panel';scope.innerHTML='<div class="scope-heading"><h3>Waveform</h3><button id="scope-monitor" aria-pressed="false">Monitor</button></div><canvas id="wave-scope" width="640" height="250" aria-label="Звуковая волна браузерной модели"></canvas><small id="scope-caption">Браузерная модель · нажми Play или Monitor</small>';
character.prepend(scope);let scopeAnalyser=null,monitorEnabled=false,scopeRefreshTimer=null,scopeHash='';
const playSoundBeforeV8=playSound;playSound=async function(){await playSoundBeforeV8();if(!source)return;scopeAnalyser??=audio.createAnalyser();scopeAnalyser.fftSize=2048;scopeAnalyser.smoothingTimeConstant=0;scopeAnalyser.disconnect();scopeAnalyser.connect(audio.destination);source.disconnect();source.connect(scopeAnalyser);const node=source,ended=node.onended;node.onended=()=>{ended?.();if(monitorEnabled&&source===node)refreshScopeAudio();};};FM2.playSound=playSound;
async function refreshScopeAudio(){if(!monitorEnabled)return;try{await playSound();$('scope-caption').textContent='Live · браузерная модель';}catch(e){monitorEnabled=false;$('scope-monitor').setAttribute('aria-pressed','false');$('scope-caption').textContent=e.message;}}
$('scope-monitor').onclick=()=>{monitorEnabled=!monitorEnabled;$('scope-monitor').setAttribute('aria-pressed',String(monitorEnabled));if(monitorEnabled){scopeHash=JSON.stringify(patch);refreshScopeAudio();}else{clearTimeout(scopeRefreshTimer);stopSound();$('scope-caption').textContent='Браузерная модель · остановлено';}};
const observeBeforeV8=observePatch;observePatch=function(){observeBeforeV8();const hash=JSON.stringify(patch);if(hash!==scopeHash){scopeHash=hash;if(monitorEnabled){clearTimeout(scopeRefreshTimer);scopeRefreshTimer=setTimeout(refreshScopeAudio,160);}}};
const scopeContext=$('wave-scope').getContext('2d'),scopeData=new Float32Array(2048);
function drawScope(){const ctx=scopeContext,w=640,h=250;ctx.fillStyle='#121112';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#554a48';ctx.lineWidth=1;ctx.beginPath();for(let i=1;i<8;i++){ctx.moveTo(i*w/8,0);ctx.lineTo(i*w/8,h);}for(let i=1;i<4;i++){ctx.moveTo(0,i*h/4);ctx.lineTo(w,i*h/4);}ctx.stroke();if(scopeAnalyser)scopeAnalyser.getFloatTimeDomainData(scopeData);else scopeData.fill(0);let start=0;for(let i=1;i<512;i++)if(scopeData[i-1]<0&&scopeData[i]>=0){start=i;break;}ctx.beginPath();ctx.strokeStyle='#a6d6ce';ctx.lineWidth=2;for(let i=0;i<1024;i++){const x=i/1023*w,y=h/2-scopeData[start+i]*h*3.4;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();requestAnimationFrame(drawScope);}drawScope();
window.addEventListener('pagehide',()=>{monitorEnabled=false;clearTimeout(scopeRefreshTimer);stopSound();});
diagram();charts();

// One persistent switch controls both explanatory popovers and native hover hints.
let hintsEnabled=false;try{hintsEnabled=localStorage.getItem('ndc-hints-enabled')==='true';}catch{}
const hintsToggle=document.createElement('button');hintsToggle.id='hints-toggle';hintsToggle.type='button';hintsToggle.textContent='i';hintsToggle.className='hints-toggle';
const scopeButtons=document.createElement('div');scopeButtons.className='scope-buttons';$('scope-monitor').before(scopeButtons);scopeButtons.append(hintsToggle,$('scope-monitor'));
const showTipWithHints=showTip;showTip=function(el){if(hintsEnabled)showTipWithHints(el);else hideTip();};
function syncNativeHints(){for(const el of document.querySelectorAll('[title],[data-hover-hint]')){if(el.localName==='title')continue;if(!hintsEnabled&&el.hasAttribute('title')){el.dataset.hoverHint=el.getAttribute('title');el.removeAttribute('title');}else if(hintsEnabled&&el.hasAttribute('data-hover-hint')){el.setAttribute('title',el.dataset.hoverHint);el.removeAttribute('data-hover-hint');}}for(const title of document.querySelectorAll('svg title')){if(!hintsEnabled&&title.textContent){title.dataset.hoverHint=title.textContent;title.textContent='';}else if(hintsEnabled&&title.dataset.hoverHint){title.textContent=title.dataset.hoverHint;delete title.dataset.hoverHint;}}}
function syncHintsToggle(){hintsToggle.setAttribute('aria-pressed',String(hintsEnabled));hintsToggle.setAttribute('aria-label',hintsEnabled?'Подсказки включены — выключить':'Подсказки выключены — включить');hideTip();syncNativeHints();}
hintsToggle.onclick=()=>{hintsEnabled=!hintsEnabled;try{localStorage.setItem('ndc-hints-enabled',String(hintsEnabled));}catch{}syncHintsToggle();};
new MutationObserver(syncNativeHints).observe(document.body,{childList:true,subtree:true});syncHintsToggle();

const noteInputField=$('note-input').closest('label');noteInputField.classList.add('field');$('midi-output').closest('label').after(noteInputField);$('note-input').options[0].textContent='Нет MIDI IN';
notePanel.querySelector(':scope>small')?.remove();notePanel.classList.add('scope-note');scope.querySelector('canvas').before(notePanel);$('note-detail').textContent='Нет нажатых нот';

scope.after(character.querySelector('.character-actions'),character.querySelector('.fixed-locks'));
