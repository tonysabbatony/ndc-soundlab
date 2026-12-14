'use strict';
/* A schematic, reversible rate-to-width mapping. It is not a calibrated DX7 time scale. */
const NDCEnvelope164 = (() => {
  const clamp=n=>Math.max(0,Math.min(99,Math.round(n)));
  const duration=rate=>.025+.12*2**((70-clamp(rate))/17);
  const rateForDuration=time=>clamp(70-17*Math.log2((Math.max(duration(99),time)-.025)/.12));
  function layout(rates,levels) {
    let time=0;const starts=[],points=[];
    for(let i=0;i<4;i++){
      if(i===3)time+=.35;
      starts.push(time);time+=duration(rates[i]);points.push({time,level:levels[i],stage:i});
    }
    return {starts,points,keyOff:starts[3],end:time,maxTime:time+.18};
  }
  function edit(rates,levels,index,{x,y,maxTime,startTime}) {
    const r=[...rates],l=[...levels];
    r[index]=rateForDuration((x-58)/477*maxTime-startTime);
    l[index]=clamp((215-y)/1.85);
    return {rates:r,levels:l};
  }
  return {clamp,duration,rateForDuration,layout,edit};
})();
if(typeof module==='object'&&module.exports)module.exports=NDCEnvelope164;
