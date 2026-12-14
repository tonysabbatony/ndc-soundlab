"use strict";
/* v16.0: non-destructive folder-backed library, manual library backup,
   previous/next algorithm and compact graph headings. No existing FM engines touched. */
(() => {
  const $ = id => document.getElementById(id);
  const ready = fn => document.readyState==='loading' ? document.addEventListener('DOMContentLoaded', fn, {once:true}) : fn();
  ready(() => {
    document.title='NDC SoundLab v16.0';
    const select=$('quick-presets'), algorithm=$('algorithm'), save=$('save-patch-library');
    const bar=document.querySelector('#synthesis .command-bar');
    if(!select || !algorithm || !save || !bar) return;
    const msg=text=>{ const st=$('file-status'); if(st) st.textContent=text; const s=$('ndc-library-path-status'); if(s) s.textContent=text; };
    const clone = obj=>typeof structuredClone==='function'?structuredClone(obj):JSON.parse(JSON.stringify(obj));
    const valid = v=>{validateVoice(v);return v;};
    const fileName=(name)=>String(name||'FM-PATCH').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,40)||'FM-PATCH';
    const voicesSeen=()=>new Set(savedPatches.map(v=>JSON.stringify(v)));
    // Existing Library remains in localStorage. Connecting a folder only MERGES content.
    let folderHandle=null;
    const sync=()=>{drawSaved();};
    const merge=(incoming)=>{
      const existing=voicesSeen(); let added=0,skipped=0;
      for(const voice of incoming){
        try { valid(voice); const key=JSON.stringify(voice);
          if(existing.has(key)){skipped++;continue;}
          if(savedPatches.length>=2000){skipped++;continue;}
          savedPatches.push(clone(voice));existing.add(key);added++;
        }catch{skipped++;}
      }
      if(added){persistSaved();sync();}
      return {added,skipped};
    };
    const loadFiles=async files=>{
      let result=[],errors=0;
      for(const file of files){try{
        const name=file.name.toLowerCase();
        if(name.endsWith('.json')){
          const parsed=JSON.parse(await file.text());
          const list=Array.isArray(parsed)?parsed:Array.isArray(parsed.presets)?parsed.presets:(parsed.voice?[parsed.voice]:[parsed]);
          for(const voice of list){try{valid(voice);result.push(voice);}catch{errors++;}}
        }else if(name.endsWith('.syx')){
          const data=Array.from(new Uint8Array(await file.arrayBuffer()));
          const voices=parseSyx(data);for(const voice of voices)result.push(valid(voice));
        }
      }catch{errors++;}}
      const count=merge(result);
      msg(`Library: добавлено ${count.added}, пропущено ${count.skipped}, ошибки файлов: ${errors}. Существующие пресеты сохранены.`);
    };
    const path=document.createElement('button');path.id='ndc-library-path';path.type='button';path.className='ndc-path-button';path.textContent='Library Path';path.title='Выбрать постоянную папку с пресетами';
    const importButton=document.createElement('button');importButton.type='button';importButton.className='ndc-path-aux';importButton.textContent='Import';importButton.title='Импорт .json и .syx без удаления текущих пресетов';
    const exportButton=document.createElement('button');exportButton.type='button';exportButton.className='ndc-path-aux';exportButton.textContent='Backup';exportButton.title='Скачать резервную копию Library (.json)';
    const input=document.createElement('input');input.type='file';input.multiple=true;input.accept='.json,.syx';input.hidden=true;
    input.onchange=async()=>{if(input.files?.length)await loadFiles([...input.files]);input.value='';};
    importButton.onclick=()=>input.click();
    exportButton.onclick=()=>{
      const data=JSON.stringify({format:'ndc-soundlab-library-v1',exportedAt:new Date().toISOString(),presets:savedPatches},null,2);
      const blob=new Blob([data],{type:'application/json'}),url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;a.download='NDC-Library-Backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
      msg(`Резервная копия сохранена: ${savedPatches.length} пресетов.`);
    };
    path.onclick=async()=>{
      if(typeof window.showDirectoryPicker!=='function'){
        msg('Браузер не разрешает доступ к папке. Используй Import и Backup; для Library Path открой приложение в Chrome/Edge через localhost (или HTTPS).');
        return;
      }
      try{
        const handle=await window.showDirectoryPicker({id:'ndc-library',mode:'readwrite'});
        if(await handle.queryPermission({mode:'readwrite'})!=='granted'){
          if(await handle.requestPermission({mode:'readwrite'})!=='granted')throw new Error('Нет разрешения на запись в папку');
        }
        const files=[];
        for await(const entry of handle.values())if(entry.kind==='file'&&/\.(json|syx)$/i.test(entry.name))files.push(await entry.getFile());
        await loadFiles(files);folderHandle=handle;path.classList.add('ndc-path-active');
        path.title='Подключена папка: '+handle.name;
        msg(`Library Path: «${handle.name}» подключена. ${files.length} файлов просмотрено; последующие сохранения пишутся туда.`);
      }catch(e){if(e.name!=='AbortError')msg('Library Path: '+e.message);}
    };
    async function writeFolder(voice){
      if(!folderHandle)return;
      try{
        const stamp=new Date().toISOString().replace(/[-:.TZ]/g,'').slice(0,14);
        const rootName=fileName(voice.name)+'-'+stamp+'-'+Math.random().toString(36).slice(2,7);
        const json=await folderHandle.getFileHandle(rootName+'.json',{create:true});
        const jw=await json.createWritable();await jw.write(JSON.stringify({format:'ndc-soundlab-voice-v1',voice},null,2));await jw.close();
        const syx=await folderHandle.getFileHandle(rootName+'.syx',{create:true});
        const sw=await syx.createWritable();await sw.write(packSingle(voice));await sw.close();
        msg(`«${voice.name}»: сохранено в браузере и папке «${folderHandle.name}» (.json + .syx).`);
      }catch(e){msg(`Папка не записана: ${e.message}. Проверь права доступа; пресет остаётся в Library браузера. Создай Backup.`);}
    }
    const originalSave=save.onclick;
    save.onclick=function(event){const voice=clone(patch);originalSave?.call(this,event);void writeFolder(voice);};
    // Save from the Experiment toolbar also targets the selected folder.
    document.querySelectorAll('#randomizer .random-actions button').forEach(button=>{
      if(!/Сохранить в Library/.test(button.textContent))return;
      const old=button.onclick;button.onclick=function(ev){const voice=clone(patch);old?.call(this,ev);void writeFolder(voice);};
    });
    select.after(path,importButton,exportButton,input);
    // Existing preset previous/next arrows continue using quick-presets' change handler.
    const note=document.createElement('span');note.id='ndc-library-path-status';note.setAttribute('role','status');note.className='ndc-library-status';note.title='Статус доступа к папке и библиотеке';
    bar.after(note);
    // Keep original Algorithm select / onChange and MIDI observePatch behavior.
    const algLabel=algorithm.closest('label');
    if(algLabel&&!$('ndc-alg-prev')){
      const prev=document.createElement('button'),next=document.createElement('button');
      for(const [button,id,text,dir] of [[prev,'ndc-alg-prev','‹',-1],[next,'ndc-alg-next','›',1]]){
        button.type='button';button.id=id;button.textContent=text;button.className='ndc-alg-nav';
        button.title=dir===-1?'Предыдущий алгоритм':'Следующий алгоритм';
        button.setAttribute('aria-label',button.title);
        button.onclick=()=>{algorithm.value=String((Number(algorithm.value)-1+dir+32)%32+1);
          algorithm.dispatchEvent(new Event('change',{bubbles:true}));};
      }
      const wrapper=document.createElement('span');wrapper.className='ndc-alg-controls';
      algorithm.before(wrapper);wrapper.append(algorithm,prev,next);
    }
    // Tighten headings without resizing or relocating the panels.
    const eg=document.querySelector('#synthesis .analysis-panel[data-analyzer="eg-chart"] .section-heading > span');
    if(eg)eg.textContent='';
    const pitch=document.querySelector('#synthesis .analysis-panel[data-analyzer="pitch-chart"] .section-heading > span');
    if(pitch)pitch.textContent='Pitch · All';
    // On subsequent browser openings user reselects folder for safety.
    // The browser never has unrestricted filesystem access.
  });
})();
