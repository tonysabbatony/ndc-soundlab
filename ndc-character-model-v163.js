'use strict';
/* Pure FM voice operations, shared by the browser editor and regression checks. */
function createNDCCharacter163({init,carriers,setRatio}) {
  const copy=voice=>structuredClone(voice);
  const clamp=(n,min=0,max=99)=>Math.max(min,Math.min(max,Math.round(n)));
  function preserve(voice,current,locks={}) {
    if(locks.algorithm)voice.alg=current.alg;
    voice.ops.forEach((op,i)=>{
      const old=current.ops[i];
      if(locks.levels){op.level=old.level;op.on=old.on;}
      if(locks.envelopes){op.r=[...old.r];op.l=[...old.l];}
      if(locks.tuning)for(const key of ['mode','coarse','fine','detune'])op[key]=old[key];
      if(locks.movement)for(const key of ['ams','kvs'])op[key]=old[key];
    });
    if(locks.envelopes){voice.pr=[...current.pr];voice.pl=[...current.pl];}
    if(locks.tuning){voice.transpose=current.transpose;voice.osync=current.osync;}
    if(locks.movement)for(const key of ['lfoSpeed','lfoDelay','pmd','amd','pms','lfoWave','lfoSync'])voice[key]=current[key];
    return voice;
  }
  function generate(category,current,locks={},rng=Math.random,variety=40) {
    const voice=init(),dream=category==='dream_pad',spread=Math.max(0,Math.min(1,variety/100));
    const jitter=span=>(rng()*2-1)*span*spread;
    const pool=dream?[5,6,19,20,21,28,7,14]:[5,6,7,19,20,21,14,18];
    voice.alg=locks.algorithm?current.alg:spread===0?pool[0]:pool[Math.min(pool.length-1,Math.floor(rng()*Math.max(1,Math.ceil(pool.length*spread))))];
    const cs=new Set(carriers(voice.alg));let c=0,m=0;
    voice.ops.forEach(op=>{
      op.on=true;const carrier=cs.has(op.n),index=carrier?c++:m++;
      setRatio(op,carrier?(dream&&index===2?2:1):(dream?[1,2,3,2,4,1]:[1,.5,2,1,3,2])[index]);
      if(!carrier&&rng()<spread*spread){
        const ratios=dream?[.5,1,1.5,2,2.76,3,4,5.5,7]:[.5,1,1.33,2,2.5,3,4,5,7,9];
        const target=ratios[Math.min(ratios.length-1,Math.floor(rng()*ratios.length))];
        setRatio(op,target*(1+jitter(.08)));
      }
      op.level=carrier?clamp(94+jitter(5)):clamp((dream?43:48)-index*4+jitter(27));
      op.detune=clamp(7+[-2,2,-1,1,-2,2][op.n-1]*(dream?1:.5)+jitter(1),0,14);
      if(carrier){
        op.r=[clamp((dream?49:37)+jitter(19)),clamp(42+jitter(18)),clamp(27+jitter(16)),clamp((dream?43:34)+jitter(17))];
        op.l=[99,clamp((dream?90:96)+jitter(12)),clamp((dream?78:94)+jitter(24)),0];
      }else{
        op.r=[clamp((dream?56:43)+jitter(25)),clamp(48+jitter(29)),clamp(34+jitter(25)),clamp(45+jitter(23))];
        op.l=[clamp(85+jitter(18)),clamp((dream?64:76)+jitter(30)),clamp((dream?45:68)+jitter(32)),0];
      }
      op.ams=carrier?0:1;op.kvs=dream?1:0;
    });
    voice.feedback=clamp((dream?0:1)+jitter(3),0,5);voice.osync=0;voice.transpose=24;
    voice.lfoSpeed=clamp((dream?20:12)+jitter(17));voice.lfoDelay=clamp((dream?35:18)+jitter(20));
    voice.amd=clamp((dream?9:15)+jitter(24));voice.pmd=clamp((dream?3:2)+jitter(4),0,7);voice.pms=1;voice.lfoSync=0;
    if(spread>.7&&rng()<spread*.5)voice.lfoWave=[0,4,5][Math.floor(rng()*3)];
    return preserve(voice,current,locks);
  }
  function diversifyElectric(voice,current,locks={},rng=Math.random,variety=40){
    const v=copy(voice),spread=Math.max(0,Math.min(1,variety/100)),wide=spread*spread;
    const cs=new Set(carriers(v.alg));
    v.ops.forEach((op,i)=>{
      if(!cs.has(op.n)){
        if(wide>0&&!op.mode){const ratio=(op.coarse||.5)*(1+op.fine/100);setRatio(op,Math.max(.5,Math.min(31.99,ratio*(1+(rng()*2-1)*wide*.65))));}
        op.level=clamp(op.level+(rng()*2-1)*wide*24);
        op.r[1]=clamp(op.r[1]+(rng()*2-1)*wide*24);
        op.l[1]=clamp(op.l[1]+(rng()*2-1)*wide*25);
      }else{
        op.r[0]=Math.max(85,op.r[0]);
        op.l[2]=Math.min(35,op.l[2]);
        op.r[3]=clamp(op.r[3]+(rng()*2-1)*wide*20);
      }
    });
    v.feedback=clamp(v.feedback+(rng()*2-1)*wide*3,0,7);
    return preserve(v,current,locks);
  }
  function transform(baseline,values,current=baseline,locks={}) {
    const voice=copy(baseline),a=key=>(Math.max(0,Math.min(100,Number(values[key]??50)))-50)/50;
    const cs=new Set(carriers(voice.alg));let modIndex=0;
    voice.ops.forEach((op,i)=>{
      const old=baseline.ops[i],carrier=cs.has(op.n),mi=carrier?0:modIndex++;
      if(!carrier){
        const layers=a('complexity');
        const thinning=layers<0?1+layers*(mi%2?.95:.5):1;
        op.level=clamp((old.level+a('brightness')*42+a('texture')*26-a('warmth')*24+a('metal')*12+Math.max(0,layers)*(mi%2?25:12))*thinning);
      }
      op.r[0]=clamp(old.r[0]-a('attack')*43+(carrier?0:a('hit')*13));
      op.r[1]=clamp(old.r[1]-a('duration')*24+(carrier?0:a('evolution')*(mi%2?-23:19))+a('hit')*12);
      op.r[2]=clamp(old.r[2]-a('duration')*20+(carrier?0:a('evolution')*(mi%2?17:-21)));
      op.r[3]=clamp(old.r[3]-a('release')*37);
      op.l[1]=clamp(old.l[1]-a('hit')*(carrier?23:35)+(carrier?0:a('texture')*23+a('evolution')*18));
      op.l[2]=clamp(old.l[2]+a('duration')*(carrier?14:10)+(carrier?0:a('texture')*28+a('evolution')*(mi%2?-27:23)));
      const spread=a('detune');
      op.detune=clamp(7+(old.detune-7)*(spread<0?1+spread:1)+Math.max(0,spread)*[-5,4,-3,5,-4,3][i],0,14);
      if(!carrier&&!old.mode){
        const ratio=(old.coarse||.5)*(1+old.fine/100),metal=a('metal'),warm=a('warmth');
        let target=ratio*(1+metal*[.67,-.29,.43,-.37,.19,-.23][i]);
        if(warm>0)target+=(Math.max(.5,Math.round(target))-target)*warm*.9;
        // Avoid quantization drift at the neutral position.
        if(metal!==0||warm>0)setRatio(op,Math.max(.5,Math.min(31.99,target)));
      }
    });
    const motion=a('motion');
    voice.amd=clamp(motion<0?baseline.amd*(1+motion):baseline.amd+motion*65);
    voice.pmd=clamp(motion<0?baseline.pmd*(1+motion):baseline.pmd+motion*18);
    if(motion>0&&voice.pmd>0)voice.pms=Math.max(2,baseline.pms);
    voice.feedback=clamp(baseline.feedback+a('metal')*4+a('texture')*2-a('warmth')*2,0,7);
    // Feedback belongs to LFO/movement in the existing generator's lock model.
    if(locks.movement)voice.feedback=current.feedback;
    return preserve(voice,current,locks);
  }
  return {generate,transform,diversifyElectric};
}
if(typeof module==='object'&&module.exports)module.exports=createNDCCharacter163;
