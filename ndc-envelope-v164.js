'use strict';
(() => {
  const ready=fn=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',fn,{once:true}):fn();
  ready(()=>{
    document.title='NDC SoundLab v'+(window.NDCArchiveStats?.version||'16.4');
    const model=NDCEnvelope164;
    const stages=['Атака','Спад','Удержание','Отпускание'];
    let drag=null;
    const arrays=pitch=>pitch?{rates:patch.pr,levels:patch.pl}:{rates:patch.ops[selected-1].r,levels:patch.ops[selected-1].l};
    envelopeSvg=function(r,l,oldR,oldL,pitch){
      const shape=model.layout(r,l),old=oldR?model.layout(oldR,oldL):null;
      const maxTime=Math.max(shape.maxTime,drag?.pitch===pitch?drag.maxTime:0);
      const x=time=>58+time/maxTime*477,y=level=>215-level*1.85;
      let svg=svgBase(pitch?'Pitch Level · 50 = нейтраль':'EG Level · уровень','Этапы · время схематично').replace('role="img"','role="group"');
      if(pitch)svg+='<path d="M58 122.5 H535" stroke="#a6d6ce" stroke-dasharray="4 4" opacity=".4"/>';
      const path=graph=>{
        const startLevel=graph===shape?l[3]:oldL[3];
        const points=[[0,startLevel],...graph.points.slice(0,3).map(p=>[p.time,p.level]),[graph.keyOff,graph.points[2].level],[graph.end,graph.points[3].level],[maxTime,graph.points[3].level]];
        return points.map(([t,v],i)=>(i?'L':'M')+x(t)+' '+y(v)).join(' ');
      };
      if(old)svg+=`<path d="${path(old)}" fill="none" stroke="#a2b0bf" stroke-width="2" stroke-dasharray="4 4" opacity=".5"/>`;
      svg+=`<path d="M${x(shape.keyOff)} 28 V220" stroke="#c5b28d" stroke-dasharray="4 4"/><text x="${Math.min(490,x(shape.keyOff)+5)}" y="27" fill="#c5b28d" font-size="11">Key Off</text>`;
      svg+=`<path d="${path(shape)}" fill="none" stroke="${pitch?'#a6d6ce':'#c5b28d'}" stroke-width="3"/>`;
      svg+=`<circle cx="58" cy="${y(l[3])}" r="3" fill="#a2b0bf"/><text x="58" y="234" fill="#a2b0bf" font-size="10">Key On · L4</text>`;
      for(const point of shape.points){
        const i=point.stage,cx=x(point.time),cy=y(point.level);
        svg+=`<g class="ndc-envelope-point" data-stage="${i}" data-pitch="${pitch?1:0}" tabindex="0" role="slider" aria-label="${pitch?'Pitch':'EG'} точка ${i+1}: ${stages[i]}" aria-valuemin="0" aria-valuemax="99" aria-valuenow="${l[i]}" aria-valuetext="Rate ${r[i]}, Level ${l[i]}" aria-description="Влево — быстрее, вправо — медленнее; вверх и вниз — уровень. Shift — шаг 10."><circle class="ndc-envelope-hit" cx="${cx}" cy="${cy}" r="15"/><circle class="ndc-envelope-dot" cx="${cx}" cy="${cy}" r="8"/><text x="${cx}" y="${cy+3}" text-anchor="middle" class="ndc-envelope-number">${i+1}</text></g>`;
      }
      return svg+'</svg>';
    };
    for(const [pitch,chartId,knobsId]of [[false,'eg-chart','eg-knobs'],[true,'pitch-chart','pitch-knobs']]){
      const chart=document.getElementById(chartId),host=document.getElementById(knobsId);
      const details=document.createElement('details');details.className='ndc-envelope-precise';
      const summary=document.createElement('summary');summary.textContent='Точные параметры · Rate / Level';details.append(summary);host.before(details);details.append(host);
      const help=document.createElement('p');help.className='ndc-envelope-help';help.textContent='Потяни точки: ↔ скорость, ↕ уровень · 1 атака · 2 спад · 3 удержание · 4 отпускание';
      details.before(help);
      const readout=document.createElement('p');readout.className='ndc-envelope-readout';readout.setAttribute('role','status');details.before(readout);
      const commit=(index,rates,levels,before)=>{
        previous=before;
        if(pitch){patch.pr=rates;patch.pl=levels;}else{patch.ops[selected-1].r=rates;patch.ops[selected-1].l=levels;}
        selectedParam={type:pitch?'pl':'el',key:index,name:(pitch?'Pitch':'EG')+' Level '+(index+1),code:(pitch?'PtL':'EGL')+(index+1)};
        readout.textContent=`${index+1}. ${stages[index]} · Rate ${rates[index]} · Level ${levels[index]}${index===3?' · L4 также задаёт начальный уровень':''}`;
        readout.dataset.stage=String(index);
        stopSound();render();
      };
      chart.addEventListener('pointerdown',event=>{
        const handle=event.target.closest('.ndc-envelope-point');if(!handle||event.button!==0)return;
        event.preventDefault();pushUndo();stopPlayback();
        const index=Number(handle.dataset.stage),before=structuredClone(patch),start=arrays(pitch),shape=model.layout(start.rates,start.levels);
        const inverse=handle.ownerSVGElement.getScreenCTM()?.inverse();if(!inverse)return;
        const grabbed=new DOMPoint(event.clientX,event.clientY).matrixTransform(inverse);
        const offsetX=grabbed.x-(58+shape.points[index].time/shape.maxTime*477),offsetY=grabbed.y-(215-start.levels[index]*1.85);
        const initialRates=[...start.rates],initialLevels=[...start.levels],operator=selected;
        drag={pitch,maxTime:shape.maxTime};chart.setPointerCapture(event.pointerId);
        const move=next=>{
          if(next.pointerId!==event.pointerId||selected!==operator)return;
          const point=new DOMPoint(next.clientX,next.clientY).matrixTransform(inverse);
          const updated=model.edit(initialRates,initialLevels,index,{x:point.x-offsetX,y:point.y-offsetY,maxTime:shape.maxTime,startTime:shape.starts[index]});
          commit(index,updated.rates,updated.levels,before);
        };
        const finish=next=>{
          if(next.pointerId!==event.pointerId)return;
          chart.removeEventListener('pointermove',move);chart.removeEventListener('pointerup',finish);chart.removeEventListener('pointercancel',finish);chart.removeEventListener('lostpointercapture',finish);
          drag=null;render();
        };
        chart.addEventListener('pointermove',move);chart.addEventListener('pointerup',finish);chart.addEventListener('pointercancel',finish);chart.addEventListener('lostpointercapture',finish);
      });
      chart.addEventListener('keydown',event=>{
        const handle=event.target.closest('.ndc-envelope-point');if(!handle||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
        event.preventDefault();event.stopPropagation();pushUndo();stopPlayback();
        const index=Number(handle.dataset.stage),before=structuredClone(patch),current=arrays(pitch),r=[...current.rates],l=[...current.levels],step=event.shiftKey?10:1;
        if(event.key==='ArrowLeft')r[index]=model.clamp(r[index]+step);
        else if(event.key==='ArrowRight')r[index]=model.clamp(r[index]-step);
        else l[index]=event.key==='Home'?0:event.key==='End'?99:model.clamp(l[index]+(event.key==='ArrowUp'?step:-step));
        commit(index,r,l,before);chart.querySelector(`[data-stage="${index}"]`)?.focus();
      });
    }
    // Keep fine-edit dials usable even when controls or chart SVG are rebuilt during input.
    document.addEventListener('pointerdown',event=>{
      const dial=event.target.closest('#eg-knobs .dial,#pitch-knobs .dial');if(!dial||event.button!==0)return;
      event.preventDefault();event.stopImmediatePropagation();pushUndo();stopPlayback();
      const slider=dial.parentElement.querySelector('input[type="range"]');if(!slider)return;
      const id=slider.id,start=Number(slider.value),x=event.clientX,y=event.clientY;
      slider.focus();
      const move=next=>{
        if(next.pointerId!==event.pointerId)return;
        const input=document.getElementById(id);if(!input)return;
        input.value=model.clamp(start+((next.clientX-x)-(next.clientY-y))*(next.shiftKey?.12:.65));
        input.dispatchEvent(new Event('input',{bubbles:true}));
      };
      const finish=next=>{
        if(next.pointerId!==event.pointerId)return;
        document.removeEventListener('pointermove',move,true);document.removeEventListener('pointerup',finish,true);document.removeEventListener('pointercancel',finish,true);
      };
      document.addEventListener('pointermove',move,true);document.addEventListener('pointerup',finish,true);document.addEventListener('pointercancel',finish,true);
    },true);
    const previousCharts=charts;
    charts=function(...args){
      const result=previousCharts.apply(this,args);
      for(const [pitch,id]of [[false,'eg-chart'],[true,'pitch-chart']]){
        const readout=document.getElementById(id).closest('.analysis-panel').querySelector('.ndc-envelope-readout');
        const selectedHere=(pitch?['pr','pl']:['er','el']).includes(selectedParam.type);
        const index=selectedHere?Number(selectedParam.key):Number(readout.dataset.stage??0),current=arrays(pitch);
        readout.textContent=`${index+1}. ${stages[index]} · Rate ${current.rates[index]} · Level ${current.levels[index]}${index===3?' · L4 также задаёт начальный уровень':''}`;
      }
      return result;
    };
    render();
  });
})();
