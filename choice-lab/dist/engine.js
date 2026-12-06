const finite=v=>v!==''&&v!==undefined&&v!==null&&Number.isFinite(Number(v));
export function score(data, override={}) {
 const eligible=[], rejected=[], pending=[];
 for(const a of data.options){
   const fails=[], missing=[];
   data.criteria.forEach(c=>{
     const v=a.values[c.id];
     if(!finite(v)){ if(c.limit!==''||Number(override[c.id]??c.weight)>0)missing.push(c.name); return; }
     if(finite(c.limit)&&(c.dir==='min'?+v>+c.limit:+v<+c.limit))fails.push(c.name+' '+v+' '+(c.dir==='min'?'exceeds the maximum of':'falls below the minimum of')+' '+c.limit);
   });
   if(fails.length) rejected.push({...a,reasons:fails});
   else if(missing.length)pending.push({...a,reasons:missing});
   else eligible.push(a);
 }
 const weight=c=>Math.max(0,Number(override[c.id]??c.weight)||0);
 const active=data.criteria.filter(c=>weight(c)>0);
 const total=active.reduce((s,c)=>s+weight(c),0);
 const ranges=active.map(c=>{const values=eligible.map(a=>+a.values[c.id]);return {min:Math.min(...values),max:Math.max(...values)}});
 const ranked=eligible.map(a=>{const parts=active.map((c,i)=>{const v=+a.values[c.id],{min,max}=ranges[i]; const normalized=min===max?1:c.dir==='min'?(max-v)/(max-min):(v-min)/(max-min);return {name:c.name,v,contribution:100*normalized*weight(c)/total};});return {...a,parts,score:total?parts.reduce((s,p)=>s+p.contribution,0):null};}).sort((a,b)=>(b.score??0)-(a.score??0));
 return {ranked,rejected,pending,total};
}
export function leaders(ranked){return ranked.length&&ranked[0].score!==null?ranked.filter(x=>Math.abs(x.score-ranked[0].score)<1e-7).map(x=>x.id):[]}
export function sensitivityDetails(data,id,current=score(data)){
 const c=data.criteria.find(x=>x.id===id);
 if(!c)return {runs:[],missing:[]};
 const candidates=current.ranked;
 // Never compare different populations. A zero-weight criterion may not have
 // a value yet, but activating it must not silently drop a baseline option.
 const missing=candidates.filter(a=>!finite(a.values[id])).map(a=>a.name);
 if(missing.length)return {runs:[],missing};
 // Keep the candidate set and normalization constant, including at zero weight.
 const sub={criteria:data.criteria.map(x=>({...x,limit:''})),options:candidates};
 let runs=[],last='';
 for(let w=0;w<=100;w+=5){ const r=score(sub,{[id]:w}); const ids=leaders(r.ranked); const key=ids.join('|'); if(key!==last||!runs.length){runs.push({from:w,to:w,names:r.ranked.filter(x=>ids.includes(x.id)).map(x=>x.name)});last=key;}else runs.at(-1).to=w;}
 return {runs,missing};
}
export function sensitivity(data,id){return sensitivityDetails(data,id).runs}
