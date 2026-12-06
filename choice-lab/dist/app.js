import {score,leaders,sensitivity} from './engine.js';
const $=s=>document.querySelector(s), schema=1, key='choice-lab-v1';
const example=(title,criteria,options)=>({title,criteria:criteria.map(([name,dir,weight,limit],i)=>({name,dir,weight,limit,id:'c'+i})),options:options.map(([name,...values],i)=>({name,id:'o'+i,values:Object.fromEntries(values.map((v,j)=>['c'+j,v]))}))});
const examples={
 travel:example('週末兩天去哪裡？',[['花費 NT$','min',45,4500],['移動分鐘','min',20,180],['想去程度 1–10','max',35,6]],[['宜蘭慢遊',2800,95,7],['台中散步',3600,65,8],['花蓮看海',4200,155,10],['離島走走',6200,220,10]]),
 build:example('新工具怎麼做？',[['上線天數','min',40,10],['維護工時／月','min',30,8],['彈性 1–10','max',30,4]],[['純靜態前端',2,1,5],['小型後端',6,4,9],['試算表原型',1,2,4],['完整平台',15,9,10]]),
 workspace:example('找一個工作空間',[['月費 NT$','min',35,8000],['通勤分鐘','min',40,45],['安靜度 1–10','max',25,6]],[['社區圖書館',0,30,7],['共享辦公室',6200,18,8],['獨立辦公室',9600,12,10],['新開的共享空間',5500,22,'']])
};
const reset=k=>structuredClone(examples[k]);
let data=reset('travel');
try{let saved=JSON.parse(localStorage.getItem(key)||'null');if(saved?.schema===schema&&saved.data?.criteria?.length&&saved.data?.options?.length)data=saved.data}catch{}
let selected=data.criteria[0].id;
const set=(tag,attrs={},txt)=>{const el=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>{if(k==='class')el.className=v;else el.setAttribute(k,String(v))});if(txt!==undefined)el.textContent=txt;return el};
const fmt=n=>new Intl.NumberFormat('zh-TW',{maximumFractionDigits:1}).format(n);
function save(){try{localStorage.setItem(key,JSON.stringify({schema,data}))}catch{}}
function field(label,value,attrs,onInput){let wrap=set('label',{class:'field'},label);let el=set('input',attrs);el.value=value;el.addEventListener('input',()=>onInput(el.value));wrap.append(el);return wrap}
function choose(label,entries,value,change){let wrap=set('label',{class:'field'},label), el=set('select');entries.forEach(([v,l])=>el.append(set('option',{value:v},l)));el.value=value;el.addEventListener('change',()=>change(el.value));wrap.append(el);return wrap}
function del(label,cb,disabled){let el=set('button',{type:'button',class:'del','aria-label':label},'×');el.disabled=disabled;el.onclick=cb;return el}
function paint(){
 $('#title').value=data.title;
 const cr=$('#criteria'),op=$('#options');cr.replaceChildren();op.replaceChildren();
 data.criteria.forEach((c,i)=>{
   const node=set('div',{class:'row'});node.append(
    field('名稱',c.name,{maxlength:48,'aria-label':'標準 '+(i+1)+' 名稱'},v=>{c.name=v;refreshLabels();update()}),
    choose('方向',[['min','越低越好'],['max','越高越好']],c.dir,v=>{c.dir=v;update()}),
    field('權重',c.weight,{type:'number',min:0,max:100,step:1,'aria-label':'標準 '+(i+1)+' 權重'},v=>{c.weight=v===''?0:Math.min(100,Math.max(0,+v));update()}),
    field('門檻',c.limit,{type:'number',step:'any','aria-label':'標準 '+(i+1)+' 門檻'},v=>{c.limit=v;update()}),
    del('移除標準 '+(i+1),()=>{data.criteria=data.criteria.filter(x=>x!==c);data.options.forEach(o=>delete o.values[c.id]);paint()},data.criteria.length===1));
   cr.append(node);
 });
 data.options.forEach((a,i)=>{
  const node=set('div',{class:'option'}),head=set('div',{class:'opt'}),nums=set('div',{class:'numbers'});
  head.append(field('選項 '+(i+1),a.name,{maxlength:55},v=>{a.name=v;update()}),del('移除選項 '+(i+1),()=>{data.options=data.options.filter(x=>x!==a);paint()},data.options.length===1));
  data.criteria.forEach((c,j)=>{const w=field(c.name||'標準 '+(j+1),a.values[c.id]??'',{type:'number',step:'any'},v=>{a.values[c.id]=v;update()});w.dataset.id=c.id;nums.append(w)});
  node.append(head,nums);op.append(node);
 });
 refreshLabels();update();
}
function refreshLabels(){
 const select=$('#sensitivity');if(!data.criteria.some(c=>c.id===selected))selected=data.criteria[0].id;
 select.replaceChildren(...data.criteria.map((c,i)=>set('option',{value:c.id},c.name||'標準 '+(i+1))));select.value=selected;
 document.querySelectorAll('#options label[data-id]').forEach(label=>{let i=data.criteria.findIndex(c=>c.id===label.dataset.id);label.firstChild.textContent=data.criteria[i].name||'標準 '+(i+1)});
}
function displayData(){return {...data,criteria:data.criteria.map((c,i)=>({...c,name:c.name.trim()||'標準 '+(i+1)})),options:data.options.map((o,i)=>({...o,name:o.name.trim()||'選項 '+(i+1)}))}}
function update(){
 const normalized=displayData(), r=score(normalized), top=leaders(r.ranked);
 const root=$('#results');root.replaceChildren();
 if(!r.ranked.length)root.append(set('p',{class:'result'},'目前沒有資料完整且符合門檻的選項。'));
 else if(!r.total)root.append(set('p',{class:'result'},'權重全為 0；仍可看門檻結果，但不排名。'));
 r.ranked.forEach(a=>{
  let div=set('div',{class:'result'+(top.includes(a.id)?' winner':'')}), head=set('div',{class:'titleline'});
  head.append(set('span',{},a.name),set('span',{class:'num'},a.score===null?'未計分':fmt(a.score)+' / 100'));div.append(head);
  if(a.score!==null){let bar=set('div',{class:'bar','aria-hidden':'true'});let p=set('span');p.style.width=a.score+'%';bar.append(p);div.append(bar,set('p',{class:'pieces'},a.parts.map(k=>k.name+' ＋'+fmt(k.contribution)).join(' · ')));}
  root.append(div);
 });
 r.rejected.forEach(a=>root.append(set('p',{class:'unranked'},'不符門檻｜'+a.name+'：'+a.reasons.join('、'))));
 r.pending.forEach(a=>root.append(set('p',{class:'unranked'},'資料不足｜'+a.name+'：'+a.reasons.join('、'))));
 const sim=$('#simulation');sim.replaceChildren();
 if(r.ranked.length<2)sim.append(set('p',{class:'hint'},'至少要有兩個合格選項才比較得出差異。'));
 else sensitivity(normalized,selected).forEach(run=>sim.append(set('div',{class:'segment'},(run.from===run.to?run.from:run.from+'–'+run.to)+' 點：'+(run.names.join('、')||'未計分'))));
 save();
}
$('#title').addEventListener('input',e=>{data.title=e.target.value;save()});
$('#sensitivity').addEventListener('change',e=>{selected=e.target.value;update()});
document.querySelectorAll('[data-example]').forEach(el=>el.addEventListener('click',()=>{data=reset(el.dataset.example);selected=data.criteria[0].id;paint()}));
const uid=()=>window.crypto?.randomUUID?.()??String(Date.now())+Math.random();
$('#add-c').onclick=()=>{data.criteria.push({id:uid(),name:'新標準',dir:'max',weight:0,limit:''});paint();$('#criteria .row:last-child input').focus()};
$('#add-o').onclick=()=>{data.options.push({id:uid(),name:'新選項',values:{}});paint();$('#options .option:last-child input').focus()};
$('#save').onclick=()=>{const d=displayData(),r=score(d);const txt=[d.title||'未命名決策','由選擇實驗室匯出','',...d.criteria.map(c=>c.name+'：'+(c.dir==='min'?'越低越好':'越高越好')+'；權重 '+c.weight+'；門檻 '+(c.limit===''?'不限':c.limit)),'',...r.ranked.map(x=>x.name+'：'+(x.score===null?'未計分':fmt(x.score)+' / 100')),...r.rejected.map(x=>'淘汰 '+x.name+'：'+x.reasons.join('、')),...r.pending.map(x=>'待補資料 '+x.name+'：'+x.reasons.join('、'))].join('\n');let u=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));let a=set('a',{href:u,download:'choice-lab-summary.txt'});a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
paint();
