import {score,leaders,sensitivityDetails} from './engine.js?v=maintenance-1';
const $=s=>document.querySelector(s), schema=1, key='choice-lab-en-v1';
const example=(title,criteria,options)=>({title,criteria:criteria.map(([name,dir,weight,limit],i)=>({name,dir,weight,limit,id:'c'+i})),options:options.map(([name,...values],i)=>({name,id:'o'+i,values:Object.fromEntries(values.map((v,j)=>['c'+j,v]))}))});
const examples={
 travel:example('Where should we go for the weekend?',[['Cost (NT$)','min',45,4500],['Travel time (min)','min',20,180],['Appeal (1–10)','max',35,6]],[['Yilan day trip',2800,95,7],['Taichung city break',3600,65,8],['Hualien coast',4200,155,10],['Island getaway',6200,220,10]]),
 build:example('How should we build a new tool?',[['Days to launch','min',40,10],['Maintenance hours per month','min',30,8],['Flexibility (1–10)','max',30,4]],[['Static web app',2,1,5],['Small backend',6,4,9],['Spreadsheet prototype',1,2,4],['Full platform',15,9,10]]),
 workspace:example('Find a place to work',[['Monthly cost (NT$)','min',35,8000],['Commute (min)','min',40,45],['Quietness (1–10)','max',25,6]],[['Local library',0,30,7],['Coworking space',6200,18,8],['Private office',9600,12,10],['New coworking space',5500,22,'']])
};
const reset=k=>structuredClone(examples[k]);
let data=reset('build');
try{let saved=JSON.parse(localStorage.getItem(key)||'null');if(saved?.schema===schema&&saved.data?.criteria?.length&&saved.data?.options?.length)data=saved.data}catch{}
let selected=data.criteria[0].id;
const set=(tag,attrs={},txt)=>{const el=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>{if(k==='class')el.className=v;else el.setAttribute(k,String(v))});if(txt!==undefined)el.textContent=txt;return el};
const fmt=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:1}).format(n);
function save(){try{localStorage.setItem(key,JSON.stringify({schema,data}))}catch{}}
function field(label,value,attrs,onInput){let wrap=set('label',{class:'field'},label);let el=set('input',attrs);el.value=value;el.addEventListener('input',()=>onInput(el.value));wrap.append(el);return wrap}
function choose(label,entries,value,change){let wrap=set('label',{class:'field'},label), el=set('select');entries.forEach(([v,l])=>el.append(set('option',{value:v},l)));el.value=value;el.addEventListener('change',()=>change(el.value));wrap.append(el);return wrap}
function del(label,cb,disabled){let el=set('button',{type:'button',class:'del','aria-label':label},'×');el.disabled=disabled;el.onclick=cb;return el}
function paint(){
 $('#title').value=data.title;
 const cr=$('#criteria'),op=$('#options');cr.replaceChildren();op.replaceChildren();
 data.criteria.forEach((c,i)=>{
   const node=set('div',{class:'row'});node.append(
    field('Name',c.name,{maxlength:48,'aria-label':'Criterion '+(i+1)+' name'},v=>{c.name=v;refreshLabels();update()}),
    choose('Direction',[['min','Lower is better'],['max','Higher is better']],c.dir,v=>{c.dir=v;update()}),
    field('Weight',c.weight,{type:'number',min:0,max:100,step:1,'aria-label':'Criterion '+(i+1)+' weight'},v=>{c.weight=v===''?0:Math.min(100,Math.max(0,+v));update()}),
    field('Limit',c.limit,{type:'number',step:'any','aria-label':'Criterion '+(i+1)+' limit'},v=>{c.limit=v;update()}),
    del('Remove criterion '+(i+1),()=>{data.criteria=data.criteria.filter(x=>x!==c);data.options.forEach(o=>delete o.values[c.id]);paint()},data.criteria.length===1));
   cr.append(node);
 });
 data.options.forEach((a,i)=>{
  const node=set('div',{class:'option'}),head=set('div',{class:'opt'}),nums=set('div',{class:'numbers'});
  head.append(field('Option '+(i+1),a.name,{maxlength:55},v=>{a.name=v;update()}),del('Remove option '+(i+1),()=>{data.options=data.options.filter(x=>x!==a);paint()},data.options.length===1));
  data.criteria.forEach((c,j)=>{const w=field(c.name||'Criterion '+(j+1),a.values[c.id]??'',{type:'number',step:'any'},v=>{a.values[c.id]=v;update()});w.dataset.id=c.id;nums.append(w)});
  node.append(head,nums);op.append(node);
 });
 refreshLabels();update();
}
function refreshLabels(){
 const select=$('#sensitivity');if(!data.criteria.some(c=>c.id===selected))selected=data.criteria[0].id;
 select.replaceChildren(...data.criteria.map((c,i)=>set('option',{value:c.id},c.name||'Criterion '+(i+1))));select.value=selected;
 document.querySelectorAll('#options label[data-id]').forEach(label=>{let i=data.criteria.findIndex(c=>c.id===label.dataset.id);label.firstChild.textContent=data.criteria[i].name||'Criterion '+(i+1)});
}
function displayData(){return {...data,criteria:data.criteria.map((c,i)=>({...c,name:c.name.trim()||'Criterion '+(i+1)})),options:data.options.map((o,i)=>({...o,name:o.name.trim()||'Option '+(i+1)}))}}
function update(){
 const normalized=displayData(), r=score(normalized), top=leaders(r.ranked);
 const root=$('#results');root.replaceChildren();
 if(!r.ranked.length)root.append(set('p',{class:'result'},'No options both meet the limits and have enough data to rank.'));
 else if(!r.total)root.append(set('p',{class:'result'},'All weights are zero. Limits still apply, but there is no ranking.'));
 r.ranked.forEach(a=>{
  let div=set('div',{class:'result'+(top.includes(a.id)?' winner':'')}), head=set('div',{class:'titleline'});
  head.append(set('span',{},a.name),set('span',{class:'num'},a.score===null?'Not scored':fmt(a.score)+' / 100'));div.append(head);
  if(a.score!==null){let bar=set('div',{class:'bar','aria-hidden':'true'});let p=set('span');p.style.width=a.score+'%';bar.append(p);div.append(bar,set('p',{class:'pieces'},a.parts.map(k=>k.name+'+'+fmt(k.contribution)).join(' · ')));}
  root.append(div);
 });
 r.rejected.forEach(a=>root.append(set('p',{class:'unranked'},'Outside limits | '+a.name+': '+a.reasons.join(', '))));
 r.pending.forEach(a=>root.append(set('p',{class:'unranked'},'Missing data | '+a.name+': '+a.reasons.join(', '))));
 const sim=$('#simulation');sim.replaceChildren();
 if(r.ranked.length<2)sim.append(set('p',{class:'hint'},'At least two eligible options are needed to compare outcomes.'));
 else {
  const {runs,missing}=sensitivityDetails(normalized,selected,r);
  if(missing.length)sim.append(set('p',{class:'hint'},'Add a value for the selected criterion to compare the same options. Missing for: '+missing.join(', ')+'.'));
  else runs.forEach(run=>sim.append(set('div',{class:'segment'},(run.from===run.to?run.from:run.from+'–'+run.to)+' weight: '+(run.names.join(', ')||'Not scored'))));
 }
 save();
}
$('#title').addEventListener('input',e=>{data.title=e.target.value;save()});
$('#sensitivity').addEventListener('change',e=>{selected=e.target.value;update()});
document.querySelectorAll('[data-example]').forEach(el=>el.addEventListener('click',()=>{data=reset(el.dataset.example);selected=data.criteria[0].id;paint()}));
const uid=()=>window.crypto?.randomUUID?.()??String(Date.now())+Math.random();
$('#add-c').onclick=()=>{data.criteria.push({id:uid(),name:'New criterion',dir:'max',weight:0,limit:''});paint();$('#criteria .row:last-child input').focus()};
$('#add-o').onclick=()=>{data.options.push({id:uid(),name:'New option',values:{}});paint();$('#options .option:last-child input').focus()};
$('#save').onclick=()=>{const d=displayData(),r=score(d);const txt=[d.title||'Untitled decision','Exported from Choice Lab','',...d.criteria.map(c=>c.name+': '+(c.dir==='min'?'Lower is better':'Higher is better')+'; weight '+c.weight+'; limit '+(c.limit===''?'None':c.limit)),'',...r.ranked.map(x=>x.name+': '+(x.score===null?'Not scored':fmt(x.score)+' / 100')),...r.rejected.map(x=>'Excluded: '+x.name+': '+x.reasons.join(', ')),...r.pending.map(x=>'Needs data: '+x.name+': '+x.reasons.join(', '))].join('\n');let u=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));let a=set('a',{href:u,download:'choice-lab-summary.txt'});a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
paint();
