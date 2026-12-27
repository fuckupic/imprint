const W=DATA.workflows,B=DATA.blocks;
const esc=s=>String(s??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const own={you:'You',together:'Together',ai:'AI'};const who=k=>own[k.who]?k.who:'together';
let mode='wf',cur=0,curP=null;
const nb=n=>n+(n===1?' block':' blocks');
const blocksOf=i=>(W[i].blocks||[]).map(n=>B[n]).filter(Boolean);
const projects=()=>{const m={};B.forEach(b=>{(m[b.project]||=[]).push(b)});return Object.entries(m).sort((a,b)=>b[1].length-a[1].length)};
const strip=ks=>'<div class="strip">'+ks.map(k=>'<i class="c-'+who(k)+'"></i>').join('')+'</div>';
const verbs=k=>[k.you&&k.you!=='none'?'you '+String(k.you).replace(/^(\w+?)s\b/,'$1'):'',k.ai&&k.ai!=='none'?'AI '+k.ai:''].filter(Boolean).join(' · ');
const link=b=>'<a href="blocks.html#c'+b.i+'" target="_blank">'+esc(b.title)+'</a><small>'+esc(b.date)+'</small>';
const legend='<div class="legend"><span><i class="c-you"></i>You</span><span><i class="c-together"></i>Together with AI</span><span><i class="c-ai"></i>AI alone</span></div>';
function nav(){let h='';
if(mode==='wf'){h+='<div class="typ">Workflows</div>';W.forEach((w,i)=>{h+='<button class="it'+(i===cur?' on':'')+'" data-w="'+i+'"><span>'+esc(w.name)+'<em>'+blocksOf(i).length+'</em></span>'+strip(w.steps||[])+'</button>'})}
else{h+='<div class="typ">Projects</div>';projects().forEach(([p,bs])=>{h+='<button class="it'+(p===curP?' on':'')+'" data-p="'+esc(p)+'"><span>'+esc(p)+'<em>'+bs.length+'</em></span></button>'})}
document.getElementById('nav').innerHTML=h;
document.querySelectorAll('.it[data-w]').forEach(b=>b.onclick=()=>{cur=+b.dataset.w;render()});
document.querySelectorAll('.it[data-p]').forEach(b=>b.onclick=()=>{curP=b.dataset.p;render()});
document.getElementById('t-wf').className=mode==='wf'?'on':'';document.getElementById('t-p').className=mode==='p'?'on':''}
function detWf(){if(!W.length)return '<p class="empty">Not enough work yet to find workflows. Run Imprint over more days.</p>';const w=W[cur],st=w.steps||[];
const flow='<div class="flow">'+st.map((k,i)=>'<div class="f-'+who(k)+'"><b>'+(i+1)+' · '+own[who(k)]+'</b>'+esc(k.name)+'<span class="vb">'+esc(verbs(k))+'</span></div>').join('')+'</div>';
const steps=st.map((k,i)=>{const t=k.together&&who(k)==='together'?'<div class="pk"><b>You give</b><span>'+esc(k.together.you_give)+'</span><b>AI returns</b><span>'+esc(k.together.ai_returns)+'</span><b>Rounds</b><span>'+esc(k.together.rounds)+'</span><b>Done when</b><span>'+esc(k.together.done_when)+'</span></div>':'';
return '<div class="krok"><div class="kh"><span class="n o-'+who(k)+'">'+(i+1)+'</span><span class="o o-'+who(k)+'">'+own[who(k)]+'</span><span class="t">'+esc(k.name)+'<small>'+esc(verbs(k))+'</small></span><span class="x">›</span></div><div class="kd">'+esc(k.desc)+t+'</div></div>'}).join('');
const bs=blocksOf(cur);const m={};bs.forEach(b=>{(m[b.project]||=[]).push(b)});
const proj=bs.length?'<div class="proj"><h2>From your projects</h2>'+Object.entries(m).map(([p,l])=>'<div class="pg"><b><button class="plink" data-p="'+esc(p)+'">'+esc(p)+'</button><span>'+nb(l.length)+'</span></b><ul>'+l.map(b=>'<li>'+link(b)+'</li>').join('')+'</ul></div>').join('')+'</div>':'';
return '<div class="kick">Workflow</div><h1>'+esc(w.name)+'</h1><p class="kdy">'+esc(w.when)+'</p>'+legend+flow
+'<div class="cols"><div><h2>Steps</h2>'+steps+'<p class="hint">Click a step for details.</p>'+proj+'</div><div class="side"><div class="bez"><h2>Do it without AI</h2><ul>'+(w.without_ai||[]).map(x=>'<li><b>'+esc(x.what)+'</b><small>'+esc(x.why)+'</small></li>').join('')+'</ul></div><div><h2>Trap</h2><p>'+esc(w.trap)+'</p></div><div><h2>From your work</h2><p>'+esc(w.example)+'</p></div></div></div>'}
function detP(){const ps=projects();if(!ps.length)return '';if(!curP)curP=ps[0][0];const bs=B.filter(b=>b.project===curP);
const used=W.map((w,i)=>[i,blocksOf(i).filter(b=>b.project===curP)]).filter(x=>x[1].length);
const inWf=new Set(used.flatMap(x=>x[1].map(b=>b.i)));const rest=bs.filter(b=>!inWf.has(b.i));
return '<div class="kick">Project</div><h1>'+esc(curP)+'</h1><p class="kdy">'+nb(bs.length)+'. Workflows you use here, and the blocks they come from.</p>'
+used.map(([i,l])=>'<div class="vzl" data-w="'+i+'"><div><b>'+esc(W[i].name)+'</b><small>'+nb(l.length)+'</small></div>'+strip(W[i].steps||[])+'</div><div class="pg" style="border:0;padding:0 0 14px 14px"><ul>'+l.map(b=>'<li>'+link(b)+'</li>').join('')+'</ul></div>').join('')
+(rest.length?'<div class="pg"><b>Outside workflows<span>'+rest.length+'</span></b><ul>'+rest.map(b=>'<li>'+link(b)+'</li>').join('')+'</ul></div>':'')}
function render(){nav();document.getElementById('det').innerHTML=mode==='wf'?detWf():detP();
document.querySelectorAll('.krok').forEach(k=>k.onclick=()=>k.classList.toggle('open'));
document.querySelectorAll('.plink').forEach(b=>b.onclick=()=>{mode='p';curP=b.dataset.p;render()});
document.querySelectorAll('.vzl').forEach(b=>b.onclick=()=>{mode='wf';cur=+b.dataset.w;render()});
document.querySelector('main').scrollTop=0}
document.getElementById('t-wf').onclick=()=>{mode='wf';render()};document.getElementById('t-p').onclick=()=>{mode='p';render()};
render();