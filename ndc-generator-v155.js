"use strict";
/* v15.5: FM macro response independent of instrument family.
   Texture changes ONLY real DX7 voice parameters; no browser FX, no post filter.
   The same seed produces deterministic smooth macro sweeps. */
(() => {
  const earlierGenerator = randomVoice;
  const clamp99 = n => Math.max(0, Math.min(99, Math.round(n)));
  const readRatio = op => op.mode ? null : Math.max(.5,(op.coarse || .5)*(1 + op.fine / 100));
  randomVoice = function(base, config, locked = {}, rng = Math.random) {
    const voice = earlierGenerator(base, config, locked, rng);
    const cat = String(config.category || 'pad');
    const texture = Math.max(0,Math.min(99,Number(config.texture ?? 0)))/99;
    const brightness = Math.max(0,Math.min(99,Number(config.brightness ?? 50)))/99;
    const evolution = Math.max(0,Math.min(99,Number(config.evolution ?? 0)))/99;
    const carrierIds = new Set(carriers(voice.alg));
    const mods = voice.ops.filter(o => o.on && !carrierIds.has(o.n));
    const carriersOn = voice.ops.filter(o => o.on && carrierIds.has(o.n));
    const atmospheric = ['pad','ambient','drone','dreamy','tanpura','strings','flute','organ','evolving'].includes(cat);
    const struck = ['piano','epiano','pluck','harp','kalimba','marimba','guitar','sitar','bell','percussion'].includes(cat);
    const rough = ['glass','noise','broken','texture','experimental','sitar'].includes(cat);
    // Envelopes and operator levels shape the depth of modulation and harmonic content.
    // A zero Texture moves towards a nearly pure carrier; 99 creates a wide, audible spectrum.
    if (!locked.levels) {
      mods.forEach((op,i) => {
        const depth = i===0 ? 1 : Math.max(.62, 1-i*.10);
        const span = atmospheric ? 67 : struck ? 73 : 85;
        const target = (6 + texture*span + brightness*14) * depth;
        // Keep useful subtlety at the low end, without flattening every preset.
        op.level = clamp99(target);
      });
      carriersOn.forEach(op=>op.level=99);
    }
    if (!locked.envelopes) {
      mods.forEach((op,i) => {
        // High texture prolongs/modulates transient complexity; Evolution controls tail motion.
        const body = atmospheric ? .65 : struck ? .32 : .48;
        const sustain = atmospheric ? .57 : struck ? .13 : .35;
        op.l[1] = clamp99((12+texture*65)*body + evolution*(atmospheric ? 16 : 9));
        op.l[2] = clamp99((6+texture*72)*sustain + evolution*(atmospheric ? 30 : 12));
        op.r[1] = clamp99(op.r[1] + (texture-.5)*11 + evolution*7);
        op.r[2] = clamp99(op.r[2] + (texture-.5)*9);
        if(struck){ // Modulation drops quickly after a bell, string or mallet hit.
          op.r[1]=clamp99(72+texture*17-evolution*12+i*2);
          op.l[2]=clamp99(texture*15*evolution);
        }
      });
    }
    if(!locked.tuning){
      mods.forEach((op,i) => {
        const ratio=readRatio(op);
        if(ratio===null)return;
        const color=(i%2===0?1:-1);
        const amount=rough ? .28 : atmospheric ? .075 : .13;
        // Smoothly drift from harmonic towards inharmonic partials.
        const desired=Math.max(.5,Math.min(31.5,ratio*(1 + color*amount*Math.pow(texture,1.6))));
        setFamilyRatio(op,desired);
      });
    }
    if(!locked.movement){
      if(rough && texture>.5) voice.feedback=Math.min(7,Math.max(voice.feedback,Math.round((texture-.5)*10)));
    }
    // Strong bass generation must retain audible mids, while avoiding low octave transpose.
    if(cat==='bass') {
      if(!locked.tuning)voice.transpose=24;
      if(!locked.levels)mods.forEach((op,i)=>op.level=clamp99(24+texture*58+brightness*17-i*7));
      if(!locked.envelopes){
        carriersOn.forEach(op=>{op.r[0]=99;op.r[1]=clamp99(75+brightness*13);op.l[1]=clamp99(72+evolution*12);});
        mods.forEach(op=>{op.r[0]=99;op.r[1]=clamp99(76+texture*14);op.l[2]=0;});
      }
    }
    validateVoice(voice);
    return voice;
  };
  if(window.FM2Live)FM2Live.randomVoice=randomVoice;
  // Existing control handlers call generateCharacter(false) with the same RNG seed.
  // This wrapper makes the change audible for all categories, including Glass/Piano.
  document.title='NDC LAB · FM SoundLab v15.5';
})();
