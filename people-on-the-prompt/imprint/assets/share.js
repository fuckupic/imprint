const S=DATA.shared,N=DATA.names;const esc=s=>String(s??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const own={you:'You',together:'Together',ai:'AI'};const who=k=>own[k.who]?k.who:'together';
const LV=[['Nothing','Keep it private'],['Skeleton','Steps and who holds them'],['Skeleton and lessons','Plus what to do without AI, and the trap'],['Everything','Plus one example from practice']];
let cur=0;const st=S.map(()=>({lv:0,off:{}}));
const vb=k=>[k.you&&k.you!=='none'?'you '+String(k.you).replace(/^(\w+?)s\b/,'$1'):'',k.ai&&k.ai!=='none'?'AI '+k.ai:''].filter(Boolean).join(' · ');
function payload(){const out=[];S.forEach((o,i)=>{const t=st[i];if(!t.lv)return;const keep=id=>!t.off[id];const w={name:o.name,when:o.when,level:LV[t.lv][0],steps:o.steps.filter((_,j)=>keep('k'+j)).map(k=>({name:k.name,who:who(k),you:k.you,ai:k.ai}))};
if(t.lv>=2){w.without_ai=(o.without_ai||[]).filter((_,j)=>keep('b'+j)).map(x=>x.what);if(keep('trap'))w.trap=o.trap}if(t.lv>=3&&keep('ex'))w.example=o.example;out.push(w)});return out}
function asText(p){return p.map(w=>w.name+'\n'+w.when+'\n'+w.steps.map((k,i)=>(i+1)+'. '+own[k.who]+': '+k.name+(vb(k)?' ('+vb(k)+')':'')).join('\n')+(w.without_ai&&w.without_ai.length?'\nWithout AI: '+w.without_ai.join('; '):'')+(w.trap?'\nTrap: '+w.trap:'')+(w.example?'\nExample: '+w.example:'')).join('\n\n')}
function render(){if(!S.length){document.getElementById('pv').innerHTML='<div class="nic">No workflows to share yet.</div>';return}
const o=S[cur],t=st[cur];
document.getElementById('tabs').innerHTML=S.map((x,i)=>'<button class="'+(i===cur?'on':'')+'" data-i="'+i+'">'+esc(x.name||N[i])+'</button>').join('');
document.getElementById('lv').innerHTML=LV.map(([a,b],i)=>'<button class="'+(i===t.lv?'on':'')+'" data-l="'+i+'"><b>'+a+'</b><small>'+b+'</small></button>').join('')+'<p class="tip">Click any part of the card to strike it out.</p>';
const x=id=>t.off[id]?' x':'';let c='';
if(!t.lv)c='<div class="nic">This workflow stays yours.</div>';
else{c='<div class="card"><h2>'+esc(o.name)+'</h2><p class="kdy">'+esc(o.when)+'</p><div class="flow">'+o.steps.map((k,i)=>'<div class="ch f-'+who(k)+x('k'+i)+'" data-id="k'+i+'"><b>'+(i+1)+' · '+own[who(k)]+'</b><span>'+esc(k.name)+'</span><small>'+esc(vb(k))+'</small></div>').join('')+'</div>';
if(t.lv>=2)c+='<div class="les"><div class="bez"><h3>Do it without AI</h3>'+(o.without_ai||[]).map((m,i)=>'<p class="ln'+x('b'+i)+'" data-id="b'+i+'">'+esc(m.what)+'</p>').join('')+'</div><div class="past"><h3>Trap</h3><p class="ln'+x('trap')+'" data-id="trap">'+esc(o.trap)+'</p></div></div>';
if(t.lv>=3)c+='<div class="pri"><h3>From practice</h3><p class="ln'+x('ex')+'" data-id="ex">'+esc(o.example)+'</p></div>';c+='</div>'}
document.getElementById('pv').innerHTML=c;
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{cur=+b.dataset.i;render()});
document.querySelectorAll('#lv button[data-l]').forEach(b=>b.onclick=()=>{t.lv=+b.dataset.l;render()});
document.querySelectorAll('[data-id]').forEach(e=>e.onclick=()=>{t.off[e.dataset.id]=!t.off[e.dataset.id];render()});
const p=payload();document.getElementById('dl').disabled=!p.length;document.getElementById('cp').disabled=!p.length;
document.getElementById('note').textContent=p.length?p.length+' workflow(s) selected. Saved only where you download it.':'Nothing selected. Nothing leaves this page unless you download it and send it yourself.'}
document.getElementById('dl').onclick=()=>{const p=payload();if(!p.length)return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'imprint-share/2',workflows:p},null,2)],{type:'application/json'}));a.download='my-workflows.json';a.click()};
document.getElementById('cp').onclick=async()=>{const p=payload();if(!p.length)return;await navigator.clipboard.writeText(asText(p));document.getElementById('note').textContent='Copied. Paste it wherever you want.'};
render();