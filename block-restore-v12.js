"use strict";
let blockOrigin=null;
function captureBlockOrigin(){blockOrigin={patch:structuredClone(patch),character:{...settings()},category:$('random-category').value,seed:morphSeed};}
const applyBeforeRestore=applyPatch;applyPatch=function(...args){applyBeforeRestore(...args);captureBlockOrigin();};
const generateBeforeRestore=generateCharacter;generateCharacter=function(fresh=false){generateBeforeRestore(fresh);if(fresh)captureBlockOrigin();};
const recipeBeforeRestore=loadRecipe;loadRecipe=function(...args){recipeBeforeRestore(...args);captureBlockOrigin();};FM2.loadRecipe=loadRecipe;
const bankBeforeRestore=loadBank;loadBank=function(...args){bankBeforeRestore(...args);captureBlockOrigin();};
const initBeforeRestore=$('reset').onclick;$('reset').onclick=e=>{initBeforeRestore(e);captureBlockOrigin();};
function restoreBlock(kind){if(!blockOrigin)return;pushUndo();previous=structuredClone(patch);stopPlayback();const original=blockOrigin.patch,op=patch.ops[selected-1],base=original.ops[selected-1];
 if(kind==='operator'){for(const key of ['on','level','mode','coarse','fine','detune','rs','ams','kvs'])op[key]=base[key];for(const key of ['feedback','osync','pms','transpose','lfoSync'])patch[key]=original[key];}
 if(kind==='eg'){op.r=[...base.r];op.l=[...base.l];}
 if(kind==='pitch'){patch.pr=[...original.pr];patch.pl=[...original.pl];}
 if(kind==='scale')for(const key of ['bp','ld','rd','lc','rc'])op[key]=base[key];
 if(kind==='lfo')for(const key of ['lfoSpeed','lfoDelay','pmd','amd','lfoWave','pms','lfoSync'])patch[key]=original[key];
 if(kind==='seed'){patch=structuredClone(original);for(const [key,value]of Object.entries(blockOrigin.character))$('random-'+key).value=value;$('random-category').value=blockOrigin.category;morphSeed=blockOrigin.seed;syncCharacter();$('patch-title').textContent=patch.name;}
 soloState=null;render();$('file-status').textContent='Возвращено исходное состояние '+({operator:'Operator · OP'+selected,eg:'EG · OP'+selected,pitch:'Pitch EG',scale:'Level Scale · OP'+selected,lfo:'LFO',seed:'патча и Random Seed'})[kind]+'.';
}
function addRestoreButton(host,kind,name){const button=document.createElement('button');button.type='button';button.className='block-restore';button.id='restore-'+kind;button.setAttribute('aria-label','Вернуть исходное состояние '+name);button.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M5 8a8 8 0 1 1-1 7M5 3v5h5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';button.onclick=()=>restoreBlock(kind);host.append(button);paramHelp[button.id]=[name+' · вернуть','Возвращает параметры этого блока к состоянию загруженного или сгенерированного патча.'+(kind==='seed'?' Для Random Seed возвращает весь патч и характеристики.':' Для EG и Operator — только выбранный OP.')];}
addRestoreButton(selectedPanel.querySelector('.selected-heading'),'operator','Operator');for(const [id,kind,name]of [['eg-chart','eg','EG'],['pitch-chart','pitch','Pitch EG'],['scale-chart','scale','Level Scale'],['lfo-chart','lfo','LFO']])addRestoreButton($(id).closest('.panel').querySelector('.section-heading'),kind,name);addRestoreButton(character.querySelector('h2'),'seed','Random Seed');captureBlockOrigin();

$('routing').addEventListener('contextmenu',event=>{const node=event.target.closest('g[data-op]');if(!node)return;event.preventDefault();event.stopPropagation();const n=+node.dataset.op;pushUndo();changed(()=>patch.ops[n-1].on=!patch.ops[n-1].on);soloState=null;render();});
