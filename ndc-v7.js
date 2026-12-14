"use strict";
document.querySelector('.edition').textContent='FM2 · v7';
const commandBar=document.createElement('div');commandBar.className='command-bar panel';synthHeader.before(commandBar);
commandBar.append(nameField,$('midi-connect'),$('midi-output').closest('label'),$('midi-model').closest('label'),$('midi-channel').closest('label'));
const fileToolbar=synth.querySelector('.toolbar');
for(const el of [...fileToolbar.children])if(el.id!=='file-status'&&el.id!=='preset-sort')commandBar.append(el);
commandBar.append($('midi-send'),$('midi-live').closest('label'));
const connectionStatus=document.createElement('div');connectionStatus.className='command-status';commandBar.after(connectionStatus);connectionStatus.append($('midi-status'),$('file-status'));
$('preset-sort').hidden=true;fileToolbar.hidden=true;$('midi-panel').hidden=true;synthHeader.hidden=true;
$('character-near').remove();
const operatorScreen=document.createElement('div');operatorScreen.className='operator-screen';left.prepend(operatorScreen);operatorScreen.append(display);
const levelBadge=document.createElement('div');levelBadge.className='operator-level-badge';operatorScreen.prepend(levelBadge);
const updateBeforeV7=updateDisplay;updateDisplay=function(){updateBeforeV7();levelBadge.innerHTML=`<span>OP${selected} · выбранный оператор</span><strong>Output Level <b>${patch.ops[selected-1].level}</b></strong>`;};updateDisplay();

const notePanel=document.createElement('section');notePanel.className='note-monitor';notePanel.innerHTML='<div><span>NOTE · MIDI</span><strong id="note-name">—</strong><small id="note-detail">Нажми Play или клавишу MIDI</small></div><label>MIDI IN<select id="note-input"><option value="">Подключи MIDI</option></select></label><small>Индикатор входящих нот, без пересылки в MIDI OUT. C4 = MIDI 60.</small>';
operatorScreen.after(notePanel);
const heldMonitorNotes=new Map();let monitorInput=null;
function drawMonitor(){const notes=[...heldMonitorNotes.values()];const n=notes.at(-1);$('note-name').textContent=n===undefined?'—':['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][n%12]+(Math.floor(n/12)-1);$('note-detail').textContent=n===undefined?'Нет нажатых нот':`MIDI ${n} · ${(440*2**((n-69)/12)).toFixed(1)} Hz${notes.length>1?' · нот: '+notes.length:''}`;notePanel.classList.toggle('note-active',n!==undefined);}
function monitorMessage(e){const [status,n,v]=e.data,kind=status&240,ch=status&15,key=ch+':'+n;if(kind===144&&v>0){heldMonitorNotes.delete(key);heldMonitorNotes.set(key,n);}else if(kind===128||(kind===144&&v===0))heldMonitorNotes.delete(key);else if(kind===176&&(n===120||n===123)){for(const k of heldMonitorNotes.keys())if(k.startsWith(ch+':'))heldMonitorNotes.delete(k);}drawMonitor();}
function selectMonitorInput(){if(monitorInput)monitorInput.removeEventListener('midimessage',monitorMessage);monitorInput=midiAccess?.inputs.get($('note-input').value)||null;heldMonitorNotes.clear();drawMonitor();if(monitorInput)monitorInput.addEventListener('midimessage',monitorMessage);}
function refreshMonitorInputs(){const id=monitorInput?.id,ports=[...(midiAccess?.inputs.values()||[])].filter(p=>p.state!=='disconnected');$('note-input').replaceChildren(new Option('Без MIDI IN',''),...ports.map(p=>new Option(p.name||p.id,p.id)));$('note-input').value=ports.some(p=>p.id===id)?id:ports[0]?.id||'';selectMonitorInput();}
$('note-input').onchange=selectMonitorInput;
const portsBeforeV7=refreshPorts;refreshPorts=function(){portsBeforeV7();refreshMonitorInputs();};
const playBeforeV7=playButton.onclick;playButton.onclick=async e=>{await playBeforeV7(e);if(playing)heldMonitorNotes.set('preview',+$('midi-note').value);else heldMonitorNotes.delete('preview');drawMonitor();};
new MutationObserver(()=>{if(playButton.getAttribute('aria-pressed')==='false'||playButton.textContent.includes('Play')){heldMonitorNotes.delete('preview');drawMonitor();}}).observe(playButton,{attributes:true,childList:true});
$('quick-presets').title='Сохранено в этом браузере для этого адреса. Для резервной копии скачай .syx.';

character.querySelector('.character-note')?.remove();character.querySelector('.seed-subtitle')?.remove();
Object.assign(profiles,{bell:{brightness:70,noise:5,atonality:65,length:65,hardness:95,movement:5,complexity:55,mood:65},bass:{brightness:28,noise:3,atonality:0,length:30,hardness:80,movement:0,complexity:25,mood:30},pluck:{brightness:65,noise:8,atonality:12,length:28,hardness:95,movement:10,complexity:35,mood:70},evolving:{brightness:45,noise:35,atonality:38,length:98,hardness:8,movement:85,complexity:85,mood:40}});
for(const [key,title] of [['bell','Bell · колокол'],['bass','Bass · низкий тембр'],['pluck','Pluck · щипок'],['evolving','Evolving · движущийся слой']])for(const id of ['random-category','synth-category'])$(id).add(new Option(title,key));
const envelopeBeforeV7=envelopeSvg;envelopeSvg=function(r,l,oldR,oldL,pitch){let svg=envelopeBeforeV7(r,l,oldR,oldL,pitch);const off=+$('hold-time').value||2,eg=egPoints(r,l,off),old=oldR?egPoints(oldR,oldL,off):null,maxT=Math.max(4,off+1,eg.end+.2,old?old.end+.2:0);let handles='';for(const [a,b,i]of eg.stages){if(i<3&&(b>=off||Math.abs(at(eg.points,b)-l[i])>.01))continue;handles+=`<circle class="eg-handle" data-eg-level="${i}" data-pitch="${pitch?1:0}" cx="${58+b/maxT*477}" cy="${215-l[i]*1.85}" r="8" tabindex="0" role="slider" aria-label="${pitch?'Pitch':'EG'} Level ${i+1}" aria-valuemin="0" aria-valuemax="99" aria-valuenow="${l[i]}"><title>L${i+1}: вверх/вниз — Level, влево/вправо — Rate</title></circle>`;}return svg.replace('</svg>',handles+'</svg>');};
document.addEventListener('pointerdown',e=>{const handle=e.target.closest('.eg-handle');if(!handle)return;e.preventDefault();pushUndo();stopPlayback();previous=structuredClone(patch);const i=+handle.dataset.egLevel,pitch=handle.dataset.pitch==='1',target=pitch?patch:patch.ops[selected-1],levels=pitch?target.pl:target.l,rates=pitch?target.pr:target.r,startLevel=levels[i],startRate=rates[i],x=e.clientX,y=e.clientY,scale=handle.ownerSVGElement.getScreenCTM().a,pointer=e.pointerId;const move=ev=>{if(ev.pointerId!==pointer)return;levels[i]=clamp(Math.round(startLevel-(ev.clientY-y)/scale/1.85),0,99);rates[i]=clamp(Math.round(startRate-(ev.clientX-x)/scale/3),0,99);selectedParam={type:pitch?'pl':'el',key:i,name:(pitch?'Pitch':'EG')+' Level '+(i+1),code:(pitch?'PtL':'EGL')+(i+1)};render();};const end=ev=>{if(ev.pointerId!==pointer)return;document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',end);document.removeEventListener('pointercancel',end);};document.addEventListener('pointermove',move);document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);});
charts();

$('midi-status').textContent='';$('file-status').textContent='';

const diagramMono=diagram;diagram=function(){diagramMono();const cs=carriers(patch.alg);for(const node of $('routing').querySelectorAll('g[data-op]')){const n=+node.dataset.op,rect=node.querySelector('rect');if(!rect||cs.includes(n)||!patch.ops[n-1].on)continue;rect.setAttribute('fill','#05090b');rect.setAttribute('stroke','#e5dac8');node.querySelectorAll('text').forEach(t=>t.setAttribute('fill','#e5dac8'));}};diagram();
