
const make=(name,min,max,sets=3,rest=90,inc=2.5,body=false)=>({id:crypto.randomUUID(),name,min,max,sets,rest,inc,body});

const defaults=()=>({
version:1,
programmeRevision:2,
start:date(),
history:[],
draft:null,
gyms:['Commercial gym','Work gym'],
equipment:[
'Full equipment',
'Cybex Bravo dual cable trainer and pull-up bar; VR1 Lat/Row; VR1 Leg Extension/Leg Curl; VR1 Multi-Press; dumbbells; kettlebells; resistance bands; step; mats; exercise ball; 2 treadmills; 2 Arc Trainers; Concept2 RowErg; exercise bike'
],
plan:[
{
day:1,name:'Upper A',gym:0,
ex:[
make('Barbell bench press',8,10,3,120),
make('Lat pulldown',10,12),
make('Dumbbell shoulder press',8,10,3,90,1),
make('Seated cable row',10,12),
make('Dumbbell curl',10,12,2,60,1),
make('Rope pushdown',10,12,2,60)
]
},
{
day:2,name:'Lower A',gym:1,
ex:[
make('Dumbbell goblet squat',10,12,3,90,2),
make('Dumbbell Romanian deadlift',10,12,3,90,2),
make('Cybex leg extension',12,15,3,60),
make('Cybex seated leg curl',10,12,3,60),
make('Standing calf raise',12,15,3,60,1),
make('Dead bug (per side)',8,8,2,60,0,true)
]
},
{
day:3,name:'Upper B',gym:1,
ex:[
make('Cybex chest press',10,12),
make('Cybex lat pulldown',10,12),
make('Cybex seated row',10,12),
make('Cybex shoulder press',10,12,2,90),
make('Cable lateral raise (per side)',12,15,2,60,1),
make('Hammer curl',10,12,2,60,1),
make('Cable tricep pushdown',10,12,2,60)
]
},
{
day:4,name:'Lower B',gym:0,
ex:[
make('Leg press',10,12,3,120,5),
make('Hack squat',8,10,3,120,5),
make('Machine hip thrust',10,12),
make('Lying leg curl',10,12),
make('Seated calf raise',12,15,3,60),
make('Bird dog (per side)',8,8,2,60,0,true)
]
}
]
});

function date(d=new Date()){
return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

const parse=d=>new Date(d+'T12:00:00');

const monday=d=>{
let x=parse(d);
x.setDate(x.getDate()-(x.getDay()+6)%7);
return date(x)
};

const week=()=>Math.max(1,Math.floor((parse(monday(date()))-parse(monday(state.start)))/604800000+.01)+1);

let state;

try{
state=JSON.parse(localStorage.getItem('trainlog-v1'))||defaults()
}catch{
state=defaults()
}

let tab='Home',timerEnd=0;

const $=id=>document.getElementById(id);

const esc=s=>String(s).replace(/[&<>"']/g,c=>({
'&':'&amp;',
'<':'&lt;',
'>':'&gt;',
'"':'&quot;',
"'":'&#39;'
}[c]));

function save(){
try{
localStorage.setItem('trainlog-v1',JSON.stringify(state));
return true
}catch{
alert('Storage failed. Export a backup now.');
return false
}
}

const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

function go(t){
tab=t;
render()
}

function btn(t,code,secondary=false){
return `<button class="${secondary?'secondary':''}" onclick="${code}">${t}</button>`
}

function prior(e,g){
return state.history.slice().reverse().flatMap(h=>h.gym===g?h.ex:[]).find(x=>x.id===e.id)
}

function target(e,g){
let p=prior(e,g);

if(e.body)return {w:0,msg:'Bodyweight'};

if(!p)return {w:'',msg:'Choose a comfortable starting weight'};

let s=p.logs.filter(x=>x.done),w=s[0]?.w??'';

if(
s.length&&
s.every(x=>x.w===w&&x.r>=e.max&&x.rir>=2)&&
!p.pain&&
s.length>=e.sets&&
week()>2&&
week()!==12
){
return {
w:+w+e.inc,
msg:'Consider increasing weight if form and recovery are good'
}
}

return {
w,
msg:p.pain?'Previous pain: review before repeating':'Maintain weight; aim for controlled reps'
}
}

function start(i){
if(state.draft){
go('Workout');
return
}

let p=state.plan[i];

state.draft={
name:p.name,
gym:p.gym,
day:p.day,
date:date(),
started:Date.now(),
ex:p.ex.map(e=>{
let t=target(e,p.gym);

return {
...e,
msg:t.msg,
pain:false,
logs:Array.from({
length:week()<=2||week()===12?Math.min(2,e.sets):e.sets
},()=>({
w:t.w,
r:e.min,
rir:3,
done:false
}))
}
})
};

save();
go('Workout')
}

function applyRevisedPlan(){
if(state.draft){
alert('Finish or discard your active workout first.');
return
}

if(!confirm('Replace your current programme with the revised four-day plan? Your workout history and start date will be retained. Export a backup first if you want to keep custom exercises.'))return;

let fresh=defaults();

fresh.plan.forEach(p=>{
let old=state.plan.find(x=>x.name===p.name&&x.gym===p.gym);

p.ex.forEach(e=>{
let match=old?.ex.find(x=>x.name===e.name&&x.body===e.body);
if(match)e.id=match.id
})
});

state.plan=fresh.plan;
state.equipment[1]=fresh.equipment[1];
state.programmeRevision=2;

save();
render()
}

function render(){

$('nav').innerHTML=['Home','Workout','History','Progress','Plan','Settings'].map(t=>`
<button class="${tab===t?'active':''}" onclick="go('${t}')">${t}</button>
`).join('');

let h='';

if(tab==='Home'){

let recent=state.history.filter(x=>monday(x.date)===monday(date()));

h=`
<small>TRAINING BLOCK</small>
<h1>Week ${week()}${week()<=12?' of 12':''}</h1>

<p class="muted">
${week()<=2?'Return to training · 3–4 reps in reserve':week()===12?'Recovery week · lighter effort':'Build consistency · 2–3 reps in reserve'}
</p>

<div class="stats">
<section>
<small>This week</small>
<div class="big">${recent.length}/4</div>
</section>

<section>
<small>Total sessions</small>
<div class="big">${state.history.length}</div>
</section>
</div>

${state.draft?btn('Resume workout',"go('Workout')"):''}

<h2 style="margin-top:20px">Your week</h2>
`+state.plan.map((p,i)=>`
<section>
<small>${days[p.day]} · ${esc(state.gyms[p.gym])}</small>
<h2>${esc(p.name)}</h2>
<p>${p.ex.length} exercises · ${recent.some(x=>x.day===p.day)?'Completed this week':'45–60 min'}</p>
${btn('Start workout',`start(${i})`)}
</section>
`).join('')
}

if(tab==='Workout'){

let d=state.draft;

h=!d?
'<h1>No active workout</h1>'+btn('Choose workout',"go('Home')"):
`
<h1>${esc(d.name)}</h1>
<div class="timer" id="timer">Rest timer ready</div>
<p class="muted">Warm up for 5–10 minutes and perform lighter practice sets. Stop if you experience pain.</p>
`+d.ex.map((e,i)=>`
<section>
<h2>${esc(e.name)}</h2>
<p>${e.logs.length} sets × ${e.min}–${e.max} reps · ${e.rest}s rest</p>
<p class="muted">${esc(e.msg)}</p>

<small>Weight kg / Reps / Reps in reserve / Done</small>

${e.logs.map((s,j)=>`
<div class="row">
<span>${j+1}</span>

${['w','r','rir'].map(k=>`
<input
aria-label="${k==='w'?'Weight':k==='r'?'Reps':'Reps in reserve'}"
type="number"
min="0"
step="${k==='w'?'0.25':'1'}"
value="${esc(s[k])}"
${e.body&&k==='w'?'disabled':''}
onchange="update(${i},${j},'${k}',this.value)">
`).join('')}

<input
aria-label="Complete set"
type="checkbox"
${s.done?'checked':''}
onchange="complete(${i},${j},this.checked)">
</div>
`).join('')}

<label>
<input type="checkbox"
${e.pain?'checked':''}
onchange="state.draft.ex[${i}].pain=this.checked;save()">
Pain or discomfort: stop this exercise
</label>
</section>
`).join('')+
btn('Finish workout','finish()')+
btn('Discard workout','discard()',true)
}

if(tab==='History'){

h='<h1>Workout history</h1>'+

(state.history.length?

state.history.slice().reverse().map(x=>`
<section>
<small>${esc(x.date)} · ${esc(state.gyms[x.gym])}</small>
<h2>${esc(x.name)}</h2>
<p>${x.minutes} min</p>

${x.ex.map(e=>`
<p>
${esc(e.name)}:
${e.logs.filter(s=>s.done).map(s=>`${s.w} kg × ${s.r}`).join(', ')||'Skipped'}
</p>
`).join('')}

${btn('Delete session',`removeHistory('${x.id}')`,true)}
</section>
`).join(''):

'<p>No sessions recorded yet.</p>')
}

if(tab==='Progress'){

let groups={};

state.history.forEach(h=>h.ex.forEach(e=>{
let s=e.logs.filter(x=>x.done);

if(!s.length)return;

let key=h.gym+':'+e.id;

(groups[key]??={
name:e.name,
gym:h.gym,
body:e.body,
points:[]
}).points.push({
date:h.date,
v:Math.max(...s.map(x=>e.body?+x.r:+x.w))
})
}));

h='<h1>Progress</h1><p class="muted">Highest completed working weight per session (reps for bodyweight exercises).</p>'+

Object.values(groups).map(g=>{

let max=Math.max(1,...g.points.map(p=>p.v));

let pts=g.points.map((p,i)=>
`${20+i*260/Math.max(1,g.points.length-1)},${105-p.v/max*85}`
).join(' ');

return `
<section>
<small>${esc(state.gyms[g.gym])}</small>
<h2>${esc(g.name)}</h2>
<div class="big">${g.points.at(-1).v} ${g.body?'reps':'kg'}</div>

<svg viewBox="0 0 300 120" role="img" aria-label="Progress chart">

<polyline points="${pts}" fill="none" stroke="#85b0ff" stroke-width="3"/>

${pts.split(' ').map(p=>{
let [x,y]=p.split(',');
return `<circle cx="${x}" cy="${y}" r="4" fill="#85b0ff"/>`
}).join('')}

</svg>

<small>
Best: ${max===1&&g.points.every(p=>p.v===0)?0:Math.max(...g.points.map(p=>p.v))} · ${g.points.length} sessions
</small>
</section>
`
}).join('');

if(!Object.keys(groups).length)
h+='<p>Complete a workout to see your progress.</p>'
}

if(tab==='Plan'){

h=`
<h1>Edit programme</h1>

${btn('Load revised gym programme','applyRevisedPlan()',true)}

<p class="muted">Changes apply to future sessions. Replacing an exercise creates a separate progress history.</p>
`+

state.plan.map((p,i)=>`

<section>

<h2>${esc(p.name)}</h2>

<label>
Day
<select onchange="state.plan[${i}].day=+this.value;save()">

${days.map((d,j)=>`
<option value="${j}" ${p.day===j?'selected':''}>${d}</option>
`).join('')}

</select>
</label>

<label>
Gym
<select onchange="state.plan[${i}].gym=+this.value;save()">

${state.gyms.map((g,j)=>`
<option value="${j}" ${p.gym===j?'selected':''}>${esc(g)}</option>
`).join('')}

</select>
</label>

${p.ex.map((e,j)=>`

<section>

<label>
Exercise
<input type="text"
value="${esc(e.name)}"
onchange="rename(${i},${j},this.value)">
</label>

<div class="row">

${[
['sets','Sets'],
['min','Min reps'],
['max','Max reps'],
['rest','Rest sec'],
['inc','Increase kg']
].map(([k,l])=>`

<label>
${l}<br>

<input type="number"
min="${k==='inc'?0:1}"
step="${k==='inc'?.25:1}"
value="${e[k]}"
onchange="edit(${i},${j},'${k}',this.value)">
</label>

`).join('')}

</div>

<label>
<input type="checkbox"
${e.body?'checked':''}
onchange="state.plan[${i}].ex[${j}].body=this.checked;save()">
Bodyweight
</label>

${btn('Move up',`move(${i},${j})`,true)}
${btn('Remove',`removeEx(${i},${j})`,true)}

</section>

`).join('')}

${btn('Add exercise',`add(${i})`)}

</section>

`).join('')
}

if(tab==='Settings'){

h=`

<h1>Settings · v1.1</h1>

<section>

<h2>Training block</h2>

<label>
Start date
<input type="date"
value="${esc(state.start)}"
onchange="if(this.value){state.start=this.value;save()}">
</label>

</section>

<section>

<h2>Gym equipment</h2>

${state.gyms.map((g,i)=>`

<label>
Gym name
<input type="text"
value="${esc(g)}"
onchange="state.gyms[${i}]=this.value;save()">
</label>

<label>
Available equipment
<input type="text"
value="${esc(state.equipment[i])}"
onchange="state.equipment[${i}]=this.value;save()">
</label>

`).join('')}

<small>Equipment notes are for reference; update exercises in Plan.</small>

</section>

<section>

<h2>Backup and restore</h2>

<p>Records stay in this browser. Export regularly, especially before changing devices or clearing browser data.</p>

${btn('Export JSON','backup()')}

<label>
Restore backup
<input type="file"
accept=".json,application/json"
onchange="restore(this.files[0])">
</label>

</section>

`
}

$('main').innerHTML=h;

tick()
}

function update(i,j,k,v){
let s=state.draft.ex[i].logs[j];

s[k]=v===''?'':Number(v);
s.done=false;

save();
render()
}

function complete(i,j,v){

let e=state.draft.ex[i],s=e.logs[j];

if(v&&(
e.pain||
s.w===''||
s.r===''||
s.rir===''||
s.w<0||
s.r<1||
s.rir<0||
!Number.isInteger(s.r)||
!Number.isInteger(s.rir)
)){
alert('Check weight, reps, effort and pain before completing.');
render();
return
}

s.done=v;

if(v)timerEnd=Date.now()+e.rest*1000;

save();
tick()
}

function tick(){

let el=$('timer');

if(el){

let s=Math.max(0,Math.ceil((timerEnd-Date.now())/1000));

el.textContent=s?
`Rest: ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`:
'Rest timer ready'

}
}

setInterval(tick,500);

function finish(){

let d=state.draft;

if(!d.ex.some(e=>e.logs.some(s=>s.done))){
alert('Complete at least one set.');
return
}

if(!confirm('Save completed sets and finish workout?'))return;

state.history.push({
...d,
id:crypto.randomUUID(),
minutes:Math.max(1,Math.round((Date.now()-d.started)/60000))
});

state.draft=null;

save();
go('Home')
}

function discard(){

if(confirm('Discard unfinished workout?')){
state.draft=null;
save();
go('Home')
}
}

function removeHistory(id){

if(confirm('Delete this session?')){
state.history=state.history.filter(h=>h.id!==id);
save();
render()
}
}

function rename(i,j,v){

if(v.trim()){

let e=state.plan[i].ex[j];

if(e.name!==v.trim()){
e.name=v.trim();
e.id=crypto.randomUUID();
save()
}
}

render()
}

function edit(i,j,k,v){

let e=state.plan[i].ex[j],n=Number(v);

if(
v!==''&&
Number.isFinite(n)&&
n>=(k==='inc'?0:1)&&
(k==='inc'||Number.isInteger(n))&&
n<=(k==='sets'?10:k==='rest'?600:100)
){

e[k]=n;

if(e.min>e.max){
if(k==='min')e.max=n;
else e.min=n
}

save()
}

render()
}

function move(i,j){

if(j>0){

let a=state.plan[i].ex;

[a[j-1],a[j]]=[a[j],a[j-1]];

save();
render()
}
}

function removeEx(i,j){

if(confirm('Remove exercise from future workouts?')){

state.plan[i].ex.splice(j,1);

save();
render()
}
}

function add(i){

state.plan[i].ex.push(make('New exercise',8,12));

save();
render()
}

function backup(){

let a=document.createElement('a');

a.href=URL.createObjectURL(
new Blob(
[JSON.stringify(state,null,2)],
{type:'application/json'}
)
);

a.download='trainlog-'+date()+'.json';

a.click();

setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}

async function restore(f){

if(!f)return;

try{

let x=JSON.parse(await f.text());

if(
x.version!==1||
!Array.isArray(x.plan)||
!Array.isArray(x.history)||
!Array.isArray(x.gyms)||
!Array.isArray(x.equipment)||
!x.plan.every(p=>
Array.isArray(p.ex)&&
p.ex.every(e=>
typeof e.name==='string'&&
Number.isInteger(e.sets)&&
e.sets>0&&
e.sets<=10
)
)||
!x.history.every(h=>
Array.isArray(h.ex)&&
h.ex.every(e=>Array.isArray(e.logs))
)
)throw Error();

if(confirm('Replace current records with this backup?')){

state=x;

save();
go('Home')
}

}catch{
alert('Invalid backup file.')
}
}

render();

if('serviceWorker'in navigator)
navigator.serviceWorker.register('./sw.js').catch(()=>{});
