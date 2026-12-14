'use strict';
document.querySelector('.brand').innerHTML='NDC <span>LAB</span>';document.title='NDC LAB · FM2';document.querySelector('.edition').textContent='FM2 · v6';
const synthActions=synth.querySelector('.toolbar');synthActions.before($('midi-panel'));
character.querySelector('h2').textContent='Random Seed';
const seedActions=character.querySelector('.character-actions');$('character-new').remove();seedActions.prepend($('synthesis-randomize'),$('synthesis-play'));
paramHelp['synthesis-randomize']=['Randomize','Создаёт новую случайную основу с настройками Random Seed. При включённом Live передаёт результат в Volca. Play рядом проигрывает текущий патч.'];
const seedIntro=document.createElement('span');seedIntro.className='seed-subtitle';seedIntro.textContent='Основа и характер звука';character.querySelector('h2').after(seedIntro);
function enlargeRouting(){const svg=$('routing').querySelector('svg');if(!svg)return;const rects=[...svg.querySelectorAll('g[data-op] rect')];if(!rects.length)return;const x0=Math.min(...rects.map(r=>+r.getAttribute('x')))-18,x1=Math.max(...rects.map(r=>+r.getAttribute('x')+ +r.getAttribute('width')))+18,y0=Math.max(0,Math.min(...rects.map(r=>+r.getAttribute('y')))-20);svg.setAttribute('viewBox',`${x0} ${y0} ${x1-x0} ${322-y0}`);svg.setAttribute('preserveAspectRatio','xMidYMid meet');svg.style.height='auto';svg.style.maxHeight='235px';}
const diagramBeforeV6=diagram;diagram=function(){diagramBeforeV6();enlargeRouting();};enlargeRouting();
