const W=DATA.workflows,B=DATA.blocks;
const esc=s=>String(s??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const HAND={"briefs":1,"adds context":4,"invents":10,"picks":17,"sends back":9,"tests in reality":12,"questions":14,"decides":16,"unlocks":22,"lets it run":13,"sends":20};
const own={you:'You',together:'Together',ai:'AI'};const who=k=>own[k.who]?k.who:'together';
const base=v=>String(v||'').replace(/^(\w+?)s\b/,'$1');
const hand=k=>who(k)==='together'?5:who(k)==='you'?(HAND[k.you]||1):null;
const vline=k=>who(k)==='ai'?'AI '+(k.ai||''):who(k)==='together'?'you '+base(k.you)+' · AI '+(k.ai||''):'you '+base(k.you);
const strip=ks=>'<div class="mini">'+ks.map(k=>{const h=hand(k);return h?'<img src="assets/'+h+'.png">':'<i></i>'}).join('')+'</div>';
function cardHtml(o){
const rows=(o.steps||[]).map((k,i)=>{const h=hand(k);const t=k.together;const lp=who(k)==='together'&&t?'<div class="lp"><b>You give</b><span>'+esc(t.you_give)+'</span><b>AI returns</b><span>'+esc(t.ai_returns)+'</span><b>Rounds</b><span>'+esc(t.rounds)+'</span><b>Done when</b><span>'+esc(t.done_when)+'</span></div>':'';
const d=(k.desc||lp)&&!o.noDetail;
return '<li class="'+(who(k)==='ai'?'a':who(k)==='together'?'sp':'')+'"><div class="row"><div class="ic">'+(h?'<img src="assets/'+h+'.png">':'<div class="ai"></div>')+'</div><div><div class="n">'+(i+1)+' · '+own[who(k)]+'</div><b>'+esc(k.name)+'</b><small>'+esc(vline(k))+'</small></div><span class="ar">'+(d?'›':'')+'</span></div>'+(d?'<div class="dt">'+esc(k.desc||'')+lp+'</div>':'')+'</li>'}).join('');
return '<div class="card"><div class="cl"><div class="t"><div class="k">'+esc(o.kick||'Workflow')+'</div><h1>'+esc(o.name)+'</h1><p>'+esc(o.when||'')+'</p></div>'+(o.human&&o.human.length?'<div class="hum"><h3>What a human holds</h3>'+o.human.map(x=>'<p>'+esc(x)+'</p>').join('')+'</div>':'')+'<img class="logo" src="assets/logo.png"></div><div class="cr"><ol>'+rows+'</ol>'+(o.trap?'<p class="past"><b>Trap</b>'+esc(o.trap)+'</p>':'')+'</div></div>'}
function wireCard(root){root.querySelectorAll('.cr li').forEach(li=>{if(li.querySelector('.dt'))li.querySelector('.row').onclick=()=>li.classList.toggle('open')})}

let mode='wf',cur=0,curP=null;
const nb=n=>n+(n===1?' block':' blocks');
const blocksOf=i=>(W[i].blocks||[]).map(n=>B[n]).filter(Boolean);
const projects=()=>{const m={};B.forEach(b=>{(m[b.project]||=[]).push(b)});return Object.entries(m).sort((a,b)=>b[1].length-a[1].length)};
const link=b=>'<a href="blocks.html#c'+b.i+'" target="_blank">'+esc(b.title)+'</a><small>'+esc(b.date)+'</small>';
function nav(){let h='';
if(mode==='wf'){h+='<div class="typ">Workflows</div>';W.forEach((w,i)=>{h+='<button class="it'+(i===cur?' on':'')+'" data-w="'+i+'"><span>'+esc(w.name)+'<em>'+blocksOf(i).length+'</em></span>'+strip(w.steps||[])+'</button>'})}
else{h+='<div class="typ">Projects</div>';projects().forEach(([p,bs])=>{h+='<button class="it'+(p===curP?' on':'')+'" data-p="'+esc(p)+'"><span>'+esc(p)+'<em>'+bs.length+'</em></span></button>'})}
document.getElementById('nav').innerHTML=h;
document.querySelectorAll('.it[data-w]').forEach(b=>b.onclick=()=>{cur=+b.dataset.w;render()});
document.querySelectorAll('.it[data-p]').forEach(b=>b.onclick=()=>{curP=b.dataset.p;render()});
document.getElementById('t-wf').className=mode==='wf'?'on':'';document.getElementById('t-p').className=mode==='p'?'on':''}
function detWf(){if(!W.length)return '<p class="empty">Not enough work yet to find workflows. Run Imprint over more days.</p>';const w=W[cur];
const bs=blocksOf(cur);const m={};bs.forEach(b=>{(m[b.project]||=[]).push(b)});
const proj=bs.length?'<div class="proj"><h2>From your projects</h2>'+Object.entries(m).map(([p,l])=>'<div class="pg"><b><button class="plink" data-p="'+esc(p)+'">'+esc(p)+'</button><span>'+nb(l.length)+'</span></b><ul>'+l.map(b=>'<li>'+link(b)+'</li>').join('')+'</ul></div>').join('')+'</div>':'';
return cardHtml({kick:'Workflow · '+nb(bs.length),name:w.name,when:w.when,steps:w.steps,human:(w.without_ai||[]).map(x=>x.what),trap:w.trap})
+'<div class="below"><div><h2>From your work</h2><p>'+esc(w.example)+'</p></div><div>'+proj+'</div></div>'}
function detP(){const ps=projects();if(!ps.length)return '';if(!curP)curP=ps[0][0];const bs=B.filter(b=>b.project===curP);
const used=W.map((w,i)=>[i,blocksOf(i).filter(b=>b.project===curP)]).filter(x=>x[1].length);
const inWf=new Set(used.flatMap(x=>x[1].map(b=>b.i)));const rest=bs.filter(b=>!inWf.has(b.i));
return '<div class="kick">Project</div><h1>'+esc(curP)+'</h1><p class="kdy">'+nb(bs.length)+'. Workflows you use here, and the blocks they come from.</p>'
+used.map(([i,l])=>'<div class="vzl" data-w="'+i+'"><div><b>'+esc(W[i].name)+'</b><small>'+nb(l.length)+'</small></div>'+strip(W[i].steps||[])+'</div><div class="pg" style="border:0;padding:0 0 14px 14px"><ul>'+l.map(b=>'<li>'+link(b)+'</li>').join('')+'</ul></div>').join('')
+(rest.length?'<div class="pg"><b>Outside workflows<span>'+rest.length+'</span></b><ul>'+rest.map(b=>'<li>'+link(b)+'</li>').join('')+'</ul></div>':'')}
function render(){nav();const d=document.getElementById('det');d.innerHTML=mode==='wf'?detWf():detP();wireCard(d);
document.querySelectorAll('.plink').forEach(b=>b.onclick=()=>{mode='p';curP=b.dataset.p;render()});
document.querySelectorAll('.vzl').forEach(b=>b.onclick=()=>{mode='wf';cur=+b.dataset.w;render()});
document.querySelector('main').scrollTop=0}
document.getElementById('t-wf').onclick=()=>{mode='wf';render()};document.getElementById('t-p').onclick=()=>{mode='p';render()};
render();