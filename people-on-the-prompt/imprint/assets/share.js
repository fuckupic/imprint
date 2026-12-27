const S=DATA.shared,N=DATA.names;const esc=s=>String(s??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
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

const LV=[['Nothing','Keep it private'],['Skeleton','Steps and who holds them'],['Skeleton and lessons','Plus what a human holds, and the trap'],['Everything','Plus one example from practice']];
let cur=0;const st=S.map(()=>({lv:0,off:{}}));
function payload(){const out=[];S.forEach((o,i)=>{const t=st[i];if(!t.lv)return;const keep=id=>!t.off[id];const w={name:o.name,when:o.when,level:LV[t.lv][0],steps:o.steps.filter((_,j)=>keep('k'+j)).map(k=>({name:k.name,who:who(k),you:k.you,ai:k.ai}))};
if(t.lv>=2){w.human_holds=(o.without_ai||[]).filter((_,j)=>keep('b'+j)).map(x=>x.what);if(keep('trap'))w.trap=o.trap}if(t.lv>=3&&keep('ex'))w.example=o.example;out.push(w)});return out}
function asText(p){return p.map(w=>w.name+'\n'+w.when+'\n'+w.steps.map((k,i)=>(i+1)+'. '+own[k.who]+': '+k.name+' ('+vline(k)+')').join('\n')+(w.human_holds&&w.human_holds.length?'\nWhat a human holds: '+w.human_holds.join('; '):'')+(w.trap?'\nTrap: '+w.trap:'')+(w.example?'\nExample: '+w.example:'')).join('\n\n')}
function render(){if(!S.length){document.getElementById('pv').innerHTML='<div class="nic">No workflows to share yet.</div>';return}
const o=S[cur],t=st[cur];
document.getElementById('tabs').innerHTML=S.map((x,i)=>'<button class="'+(i===cur?'on':'')+'" data-i="'+i+'">'+esc(x.name||N[i])+'</button>').join('');
document.getElementById('lv').innerHTML=LV.map(([a,b],i)=>'<button class="'+(i===t.lv?'on':'')+'" data-l="'+i+'"><b>'+a+'</b><small>'+b+'</small></button>').join('')+'<p class="tip">Click a step or a line to strike it out.</p>';
const pv=document.getElementById('pv');
if(!t.lv)pv.innerHTML='<div class="nic">This workflow stays yours.</div>';
else{pv.innerHTML=cardHtml({kick:'Workflow',name:o.name,when:o.when,steps:o.steps,human:t.lv>=2?(o.without_ai||[]).map(x=>x.what):[],trap:t.lv>=2?o.trap:'',noDetail:true})+(t.lv>=3?'<div class="pri"><h3>From practice</h3><p data-id="ex" class="'+(t.off.ex?'x':'')+'">'+esc(o.example)+'</p></div>':'');
pv.querySelectorAll('.cr li').forEach((li,i)=>{if(t.off['k'+i])li.classList.add('x');li.onclick=()=>{t.off['k'+i]=!t.off['k'+i];render()}});
pv.querySelectorAll('.hum p').forEach((p,i)=>{if(t.off['b'+i])p.classList.add('x');p.onclick=()=>{t.off['b'+i]=!t.off['b'+i];render()}});
const pa=pv.querySelector('.past');if(pa){if(t.off.trap)pa.classList.add('x');pa.onclick=()=>{t.off.trap=!t.off.trap;render()}}
const ex=pv.querySelector('[data-id=ex]');if(ex)ex.onclick=()=>{t.off.ex=!t.off.ex;render()}}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{cur=+b.dataset.i;render()});
document.querySelectorAll('#lv button[data-l]').forEach(b=>b.onclick=()=>{t.lv=+b.dataset.l;render()});
const p=payload();document.getElementById('dl').disabled=!p.length;document.getElementById('cp').disabled=!p.length;
document.getElementById('note').textContent=p.length?p.length+' workflow(s) selected. Saved only where you download it.':'Nothing selected. Nothing leaves this page unless you download it and send it yourself.'}
document.getElementById('dl').onclick=()=>{const p=payload();if(!p.length)return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'imprint-share/3',workflows:p},null,2)],{type:'application/json'}));a.download='my-workflows.json';a.click();document.getElementById('note').textContent='Saved as my-workflows.json. To share it, click Send to People on the Prompt and drop the file there.'};
document.getElementById('cp').onclick=async()=>{const p=payload();if(!p.length)return;await navigator.clipboard.writeText(asText(p));document.getElementById('note').textContent='Copied. Paste it wherever you want.'};

function b64(s){return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
document.getElementById('go').onclick=e=>{const p=payload();if(!p.length){e.preventDefault();document.getElementById('note').textContent='Pick a level for at least one workflow first.';return}
e.currentTarget.href='https://people-on-the-prompt.vercel.app/share.html#d='+b64(JSON.stringify({format:'imprint-share/3',workflows:p}))};
render();