"use strict";
/* v15.9: FM Hybrid. Creates new patches by operator-role-aware transfer of envelopes,
   modulation index, and motion between different real-source FM templates.
   All previously approved categories, layouts, and handlers remain unchanged. */
(() => {
  const B=window.NDCHybridSourceBank;
  const select=document.getElementById('synth-category');
  const hidden=document.getElementById('random-category');
  if(!B||!select||!hidden)return;
  const defs={
    hybrid_waterglass:{label:'Liquid Crystal',left:'liquid_fm',right:'crystal_fm',defaults:[63,65,14,27,68,58,65,67,21,58],kind:'waterglass'},
    hybrid_choirdrone:{label:'Ghost Choir',left:'vocal_fm',right:'alien_fm',defaults:[39,85,45,43,43,55,67,22,23,84],kind:'choir'},
    hybrid_circuitlife:{label:'Living Circuit',left:'machines_fm',right:'vocal_fm',defaults:[58,69,19,60,76,62,75,66,37,77],kind:'circuit'},
    hybrid_pianoglass:{label:'Glass Piano',left:'soft_piano',right:'crystal_fm',defaults:[56,69,9,17,56,51,49,67,14,56],kind:'piano'},
    hybrid_alienrain:{label:'Alien Rain',left:'alien_fm',right:'rain_fm',defaults:[58,73,26,67,75,63,71,44,37,85],kind:'rain'},
    hybrid_woodigital:{label:'Wooden Pixels',left:'wood_fm',right:'digital_fm',defaults:[66,32,4,24,64,60,57,85,21,46],kind:'woodigital'}
  };
  const macroNames=['brightness','duration','attack','wobble','texture','variety','complexity','hit','detune','evolution'];
  const clamp=(n,lo=0,hi=99)=>Math.max(lo,Math.min(hi,Math.round(Number(n)||0)));
  const pick=(list,rng)=>list[Math.min(list.length-1,Math.floor(rng()*list.length))];
  const copy=(v)=>JSON.parse(JSON.stringify(v));
  const byRole=(patch,carrier)=>patch.ops.filter(o=>carriers(patch.alg).includes(o.n)===carrier);
  const jitter=(rng,scale)=>(rng()*2-1)*scale;
  const IDs=new Set(Object.keys(defs));
  for(const [key,d] of Object.entries(defs))profiles[key]=Object.fromEntries(macroNames.map((k,i)=>[k,d.defaults[i]]));
  for(const s of [select,hidden]){
    let group=Array.from(s.querySelectorAll('optgroup')).find(g=>g.label==='FM Hybrid · New Sounds');
    if(!group){group=document.createElement('optgroup');group.label='FM Hybrid · New Sounds';s.append(group);}
    for(const [key,d] of Object.entries(defs))if(!Array.from(s.options).some(o=>o.value===key))group.append(new Option(d.label,key));
  }
  const previous=randomVoice;
  function generate(current,settings,locks={},rng=Math.random){
    const key=settings.category,d=defs[key],a=pick(B[d.left],rng),b=pick(B[d.right],rng);
    const v=init();
    v.alg=a.alg;v.feedback=clamp(a.feedback,0,7);v.transpose=clamp(a.transpose,0,48);
    v.pr=a.pr.map(x=>clamp(x));v.pl=a.pl.map(x=>clamp(x));
    const l=a.lfo;v.lfoSpeed=clamp(l[0]);v.lfoDelay=clamp(l[1]);v.pmd=clamp(l[2]);v.amd=clamp(l[3]);
    v.lfoSync=l[4]&1;v.lfoWave=clamp((l[4]>>1)&7,0,5);v.pms=clamp((l[4]>>4)&7,0,7);
    v.ops=a.ops.map(o=>({...copy(o),on:true}));
    const q={},base=profiles[key];
    for(const name of macroNames)q[name]=clamp(settings[name]===undefined?base[name]:settings[name]);
    const offset=name=>(q[name]-base[name])/99;
    const freedom=Math.max(.18,q.variety/99);
    const intensity=Math.max(.18,q.complexity/99);
    const cross=.16+ .49*intensity + (d.kind==='piano'?.03:0);
    const bCarr=byRole(b,true),bMods=byRole(b,false);
    const aCarr=new Set(carriers(v.alg));
    let ci=0,mi=0;
    // Preserve a's topology and pitch. Operator-role-aware transfer from b changes the sound's
    // behavior instead of loading either source as-is; one source contributes attack/decay,
    // the other spectral movement and articulation.
    v.ops.forEach((o,i)=>{
      const carrier=aCarr.has(o.n);
      const candidates=carrier?bCarr:bMods;
      const friend=candidates.length?candidates[(carrier?ci++:mi++)%candidates.length]:b.ops[i];
      const timbreMix=carrier?cross*.40:cross;
      if(!locks.envelopes){
        for(let j=0;j<4;j++){
          const transfer= j===0 ? cross*.46 : cross;
          o.r[j]=clamp(o.r[j]*(1-transfer)+friend.r[j]*transfer+jitter(rng,freedom*(j===0?4:8)));
          const sustainTransfer=carrier?cross*.26:cross*.8;
          o.l[j]=clamp(o.l[j]*(1-sustainTransfer)+friend.l[j]*sustainTransfer+jitter(rng,freedom*5));
        }
        o.r[0]=clamp(o.r[0]-offset('attack')*24);
        o.r[1]=clamp(o.r[1]-offset('duration')*22);
        o.r[2]=clamp(o.r[2]-offset('duration')*16+offset('evolution')*(carrier?2:12));
        o.r[3]=clamp(o.r[3]-offset('duration')*14);
        if(!carrier){o.l[1]=clamp(o.l[1]+offset('evolution')*17);o.l[2]=clamp(o.l[2]+offset('texture')*17);}
        if(d.kind==='piano'&&carrier){o.r[0]=Math.max(86,o.r[0]);o.l[2]=Math.min(55,o.l[2]);}
        if(d.kind==='woodigital'&&carrier){o.r[0]=Math.max(88,o.r[0]);o.l[2]=Math.min(28,o.l[2]);}
      }
      if(!locks.levels){
        const transfer=carrier?cross*.1:cross*.58;
        o.level=clamp(o.level*(1-transfer)+friend.level*transfer+
          offset('brightness')*(carrier?6:23)+offset('texture')*(carrier?2:25)+jitter(rng,freedom*(carrier?3:9)));
        if(carrier && o.level>0)o.level=Math.max(67,o.level);
        if(!carrier&&q.texture>75&&o.level>0)o.level=Math.max(18,o.level);
      }
      if(!locks.tuning){
        o.detune=clamp(o.detune+jitter(rng,freedom*(q.detune/99)*4),0,14);
        if(!carrier){
          // Only modulator pitch gets hybridized; carriers keep the musical root.
          if(o.mode===0 && friend.mode===0){
            const target=friend.coarse;
            if((rng()<.48*intensity)&&target>0&&target<=24){
              o.coarse=clamp(o.coarse+(Math.sign(target-o.coarse)*Math.min(5,Math.abs(target-o.coarse))),0,31);
            }
            o.fine=clamp(o.fine*(1-timbreMix*.65)+friend.fine*timbreMix*.65+
              offset('texture')*16+jitter(rng,freedom*9));
          }
        }
      }
    });
    if(!locks.envelopes){
      v.pr=v.pr.map((x,i)=>clamp(x*(1-cross*.38)+b.pr[i]*cross*.38+jitter(rng,freedom*4)));
      v.pl=v.pl.map((x,i)=>clamp(x*(1-cross*.25)+b.pl[i]*cross*.25+jitter(rng,freedom*4)));
      if(d.kind==='rain'||d.kind==='waterglass'){v.pl[0]=clamp(v.pl[0]+offset('hit')*15);v.pr[0]=clamp(v.pr[0]+offset('hit')*12);}
      if(d.kind==='piano'){v.pl=[50,50,50,50];v.pr=[99,99,99,99];}
    }
    if(!locks.movement){
      v.lfoSpeed=clamp(v.lfoSpeed*(1-cross*.5)+b.lfo[0]*cross*.5+offset('evolution')*18+jitter(rng,freedom*9));
      v.pmd=clamp(v.pmd*(1-cross*.35)+b.lfo[2]*cross*.35+offset('wobble')*(d.kind==='piano'?7:34));
      v.amd=clamp(v.amd*(1-cross*.4)+b.lfo[3]*cross*.4+offset('wobble')*23);
      if(d.kind==='piano'||d.kind==='woodigital')v.pmd=Math.min(d.kind==='piano'?9:25,v.pmd);
      if(v.pmd>0)v.pms=Math.max(1,v.pms);
      v.feedback=clamp(v.feedback+offset('texture')*3+jitter(rng,freedom*1.3),0,7);
    }
    // v15.7 lock semantics; do not alter the UI or the selected direction.
    if(locks.algorithm)v.alg=current.alg;
    if(locks.tuning){v.transpose=current.transpose;v.osync=current.osync;v.ops.forEach((o,i)=>{for(const prop of ['mode','coarse','fine','detune'])o[prop]=current.ops[i][prop];});}
    if(locks.envelopes){v.pr=[...current.pr];v.pl=[...current.pl];v.ops.forEach((o,i)=>{o.r=[...current.ops[i].r];o.l=[...current.ops[i].l];});}
    if(locks.levels)v.ops.forEach((o,i)=>{o.on=current.ops[i].on;o.level=current.ops[i].level;});
    if(locks.movement){for(const prop of ['lfoSpeed','lfoDelay','pmd','amd','pms','lfoWave','lfoSync'])v[prop]=current[prop];v.ops.forEach((o,i)=>{o.ams=current.ops[i].ams;o.kvs=current.ops[i].kvs;});}
    if(!locks.levels){const active=carriers(v.alg);if(!active.some(n=>v.ops[n-1].on&&v.ops[n-1].level>0)){v.ops[active[0]-1].on=true;v.ops[active[0]-1].level=90;}}
    v.name=('H'+String(++randomCounter).padStart(3,'0')+' '+d.label.toUpperCase().replace(/[^A-Z ]/g,'')).slice(0,10);
    validateVoice(v);
    return v;
  }
  randomVoice=function(current,settings,locks={},rng=Math.random){
    if(!settings||!IDs.has(settings.category))return previous(current,settings,locks,rng);
    return generate(current,settings,locks,rng);
  };
  if(window.FM2Live)FM2Live.randomVoice=randomVoice;
  window.NDCHybridEngine={categories:Object.keys(defs),sourceFamilies:Object.fromEntries(Object.entries(defs).map(([k,d])=>[k,[d.left,d.right]])),templateCounts:Object.fromEntries(Object.entries(defs).map(([k,d])=>[k,B[d.left].length*B[d.right].length]))};
  document.title='NDC SoundLab v15.9 · Hybrid Engine';
})();
