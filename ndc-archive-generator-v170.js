/* New voices sampled from coarse, anonymous parameter distributions. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory;
  else root.createNDCArchiveGenerator170=factory;
})(typeof globalThis==='object'?globalThis:this,function({stats,init,carriers,setRatio}){
  const clamp=(n,lo=0,hi=99)=>Math.max(lo,Math.min(hi,Math.round(n)));
  const copy=v=>structuredClone(v);
  const groups=stats.groups;
  function choose(hist,rng,spread,ordinal=0){
    if(!hist?.length)return 1;
    if(!spread||rng()>=spread)return hist[ordinal%Math.min(hist.length,3)][0];
    const weights=hist.map(([,n])=>Math.pow(n,1-spread*.75));
    let position=rng()*weights.reduce((a,b)=>a+b,0);
    for(let i=0;i<weights.length;i++){position-=weights[i];if(position<=0)return hist[i][0];}
    return hist[hist.length-1][0];
  }
  function sample(q,spread,latent,rng){
    if(!q)return 0;
    const t=Math.max(-1,Math.min(1,latent*.7+(rng()*2-1)*.5));
    return q[1]+spread*(t<0?q[1]-q[0]:q[2]-q[1])*t;
  }
  function preserve(voice,current,locks){
    if(locks.algorithm)voice.alg=current.alg;
    for(let i=0;i<6;i++){
      const a=voice.ops[i],b=current.ops[i];
      if(locks.levels)for(const k of ['on','level','bp','ld','rd','lc','rc'])a[k]=copy(b[k]);
      if(locks.envelopes)for(const k of ['r','l','rs'])a[k]=copy(b[k]);
      if(locks.tuning)for(const k of ['mode','coarse','fine','detune'])a[k]=b[k];
      if(locks.movement)for(const k of ['ams','kvs'])a[k]=b[k];
    }
    if(locks.tuning){voice.transpose=current.transpose;voice.osync=current.osync;}
    if(locks.envelopes){voice.pr=copy(current.pr);voice.pl=copy(current.pl);}
    if(locks.movement)for(const k of ['lfoSpeed','lfoDelay','pmd','amd','lfoSync','lfoWave','pms'])voice[k]=current[k];
    if(locks.levels)voice.feedback=current.feedback;
    return voice;
  }
  function generate(id,current,locks={},rng=Math.random,percent=50){
    const group=groups.find(g=>g.id===id)||groups.find(g=>g.id==='dream_pad');
    const spread=Math.max(0,Math.min(1,percent/100));
    // At zero, every call has exactly the same foundation, independent of seed.
    const random=spread?rng:()=>.5;
    let mode=group.profiles[0];
    if(random()<spread)mode=group.profiles[choose(group.profiles.map((p,i)=>[i,p.count]),random,spread)];
    const v=init();v.name='NDC NEW';
    v.alg=locks.algorithm?current.alg:choose(mode.algorithms,random,spread);
    // A modulating topology is essential for the Character timbre controls.
    if(!locks.algorithm&&carriers(v.alg).length===6){
      const modulated=mode.algorithms.filter(([a])=>carriers(a).length<6);
      v.alg=modulated.length?choose(modulated,random,spread):5;
    }
    const cs=carriers(v.alg),tone=random()*2-1,time=random()*2-1,motion=random()*2-1;
    const dark=/dark|noir|deep/.test(id),warm=/warm|dream|cinematic_strings|dark_strings/.test(id);
    let ci=0,mi=0;
    for(const o of v.ops){
      const carrier=cs.includes(o.n),p=carrier?mode.carrier:mode.modulator,index=carrier?ci++:mi++;
      o.on=true;o.mode=0;o.fine=0;o.rs=0;o.ams=0;o.kvs=carrier?1:0;
      let ratio=choose(p.ratios,random,spread,index);
      if(carrier){
        // Root stays at concert pitch; other carriers provide octave/fifth layers.
        ratio=index===0?1:choose([[1,8],[2,5],[.5,2],[3,1],[4,1]],random,spread,index-1);
      }else if(warm)ratio=Math.max(1,Math.round(ratio));
      if(!carrier&&spread>.65&&random()<spread*.18)ratio+=choose([[.5,4],[.25,2],[.13,1]],random,1);
      setRatio(o,Math.min(31.99,ratio));
      o.detune=clamp(sample(p.detune,spread,motion,random),0,14);
      if(carrier&&['drone','sustain','texture'].includes(group.shape))o.detune=clamp(7+(index%2?-1:1)*(1+spread*random()*4),0,14);
      o.level=clamp(sample(p.level,spread,tone,random)-(dark&&!carrier?12:0),carrier?70:28,carrier?99:94);
      // Stacked modulation otherwise turns most independent samples into noise.
      if(!carrier&&cs.length<=2)o.level=clamp(o.level-7,25,90);
      o.r=p.r.map(q=>clamp(sample(q,spread,time,random)));
      o.l=p.l.map(q=>clamp(sample(q,spread,tone,random)));
      o.l[0]=99;o.l[3]=0;
      if(carrier){
        const shaped=(rate,lo,hi)=>clamp(rate,lo,hi);
        switch(group.shape){
          case 'piano':o.r[0]=shaped(o.r[0],90,99);o.r[1]=shaped(o.r[1],40,82);o.r[2]=shaped(o.r[2],28,75);o.l[1]=shaped(o.l[1],35,80);o.l[2]=shaped(o.l[2],0,22);o.r[3]=shaped(o.r[3],45,85);break;
          case 'pluck':o.r[0]=99;o.r[1]=shaped(o.r[1],45,85);o.r[2]=shaped(o.r[2],30,70);o.l[1]=shaped(o.l[1],30,80);o.l[2]=0;o.r[3]=shaped(o.r[3],50,90);break;
          case 'bell':o.r[0]=99;o.r[1]=shaped(o.r[1],30,65);o.r[2]=shaped(o.r[2],25,55);o.l[1]=shaped(o.l[1],30,75);o.l[2]=0;o.r[3]=shaped(o.r[3],30,65);break;
          case 'organ':o.r[0]=99;o.l[1]=99;o.l[2]=99;o.r[3]=shaped(o.r[3],65,95);break;
          case 'sustain':o.r[0]=shaped(o.r[0],38,75);o.l[1]=shaped(o.l[1],72,99);o.l[2]=shaped(o.l[2],65,99);o.r[3]=shaped(o.r[3],28,60);break;
          case 'drone':o.r[0]=shaped(o.r[0],27,52);o.l[1]=shaped(o.l[1],85,99);o.l[2]=shaped(o.l[2],85,99);o.r[3]=shaped(o.r[3],22,48);break;
          case 'texture':o.r[0]=shaped(o.r[0],35,80);o.l[1]=shaped(o.l[1],55,99);o.l[2]=shaped(o.l[2],50,99);o.r[3]=shaped(o.r[3],28,65);break;
          case 'lead':o.r[0]=shaped(o.r[0],70,99);o.l[1]=shaped(o.l[1],65,99);o.l[2]=shaped(o.l[2],50,99);o.r[3]=shaped(o.r[3],50,85);break;
          case 'keys':o.r[0]=99;o.l[1]=shaped(o.l[1],45,90);o.l[2]=shaped(o.l[2],10,55);o.r[3]=shaped(o.r[3],45,85);break;
          case 'percussion':o.r[0]=99;o.r[1]=shaped(o.r[1],65,95);o.r[2]=shaped(o.r[2],55,90);o.l[1]=shaped(o.l[1],15,50);o.l[2]=0;o.r[3]=shaped(o.r[3],65,95);break;
        }
      }else{
        o.r[0]=clamp(o.r[0],['drone','texture','sustain'].includes(group.shape)?30:80,99);
        if(['piano','pluck','percussion','bell'].includes(group.shape)){o.l[2]=clamp(o.l[2],0,35);o.r[1]=clamp(o.r[1]+8,40,95);}
        if(['drone','sustain','texture'].includes(group.shape)){
          o.l[2]=clamp(o.l[2],40,99);o.r[3]=clamp(o.r[3],28,65);
          if(/evolving|space|ambient/.test(id)){o.l[1]=clamp(60+index*9+spread*(random()*30-15));o.r[1]=clamp(30+spread*random()*35);}
        }
      }
    }
    v.feedback=clamp(sample(mode.feedback,spread,tone,random),0,dark?5:7);
    v.lfoSpeed=clamp(sample(mode.lfoSpeed,spread,motion,random),5,75);
    v.lfoDelay=clamp(sample(mode.lfoDelay,spread,time,random),0,75);
    v.lfoWave=choose(mode.waves,random,spread);
    const sustained=['drone','sustain','texture'].includes(group.shape);
    v.amd=clamp(sample(mode.amd,spread,motion,random),0,sustained?45:12);
    v.pmd=clamp(sample(mode.pmd,spread,motion,random),0,group.shape==='texture'?22:sustained?12:5);
    v.pms=v.pmd?2:0;
    if(/evolving|space|ambient|wind|water/.test(id)){
      v.amd=clamp(v.amd+8+spread*random()*18,0,45);v.ops.forEach(o=>o.ams=1);
    }
    v.osync=sustained?0:1;v.lfoSync=sustained?0:1;
    return preserve(v,current,locks);
  }
  return {groups,generate,isSustained:id=>['drone','sustain','texture','organ'].includes(groups.find(g=>g.id===id)?.shape)};
});
