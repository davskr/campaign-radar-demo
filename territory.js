const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ST=['Researched','Engaged','Connected','Meeting','R-stage'];
const TIERS=['Must Win','Tier 1','Tier 2'];
const COL={'Must Win':'var(--sun)','Tier 1':'var(--sea)','Tier 2':'var(--t2)','':'var(--mute)'};
const GOODORG=['Ex-client','Trigger','Multiple bullseyes']
const SECTORS0=[]
const secList=()=>{const k=SECTORS0.map(s=>s[0]),ex=[...new Set((ACC||[]).map(a=>a.sec).filter(s=>s&&!k.includes(s)))];return[...SECTORS0,...ex.map(s=>[s,s])]};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dshort=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||'');return m?`${+m[3]} ${MON[m[2]-1]}${m[1]!==String(new Date().getFullYear())?' '+m[1].slice(2):''}`:''};
const J=v=>{if(Array.isArray(v))return v;try{const x=JSON.parse(v||'[]');return Array.isArray(x)?x:[]}catch{return[]}};
const plain=s=>String(s??'').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/<br\s*\/?>/g,' ').replace(/<[^>]+>/g,'').replace(/\\([~*_\[\]#>-])/g,'$1').replace(/\s+/g,' ').trim();
let st={tier:'all',stage:'all',sector:'all'};try{Object.assign(st,JSON.parse(localStorage.getItem('territory-v1')||'{}'))}catch{}
const keep=()=>{try{localStorage.setItem('territory-v1',JSON.stringify(st))}catch{}};

/* ---------- places: HQ text to a spot on the map */
let PL=null;
const fold=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/ß/g,'ss').toLowerCase().trim();
const ALIAS={cologne:'koln',vienna:'wien',geneva:'geneve',lucerne:'luzern',hanover:'hannover',brunswick:'braunschweig',basle:'basel',berne:'bern',frankfurt:'frankfurt am main','frankfurt/main':'frankfurt am main',nuremberg:'nuremberg',munchen:'munich',nurnberg:'nuremberg',zurich:'zurich'};
const CTRY={de:'DE',germany:'DE',deutschland:'DE',at:'AT',austria:'AT',osterreich:'AT',ch:'CH',switzerland:'CH',schweiz:'CH',suisse:'CH',li:'LI',liechtenstein:'LI'};
function places(){
  if(PL)return PL;PL={};
  for(const c in GEO.places){const m=new Map();for(const e of GEO.places[c].split(';')){const[n,x,y]=e.split('|');const k=fold(n);if(!m.has(k))m.set(k,[+x,+y])}PL[c]=m}
  return PL;
}
function locate(hq){
  const parts=plain(hq).split(',').map(s=>s.trim()).filter(Boolean);if(!parts.length)return{none:true};
  const last=fold(parts[parts.length-1]);let cs=CTRY[last]?[CTRY[last]]:null;
  if(!cs){if(parts.length>1&&/^[a-z]{2}$/.test(last))return{out:parts[parts.length-1].toUpperCase(),city:parts[0]};if(parts.length>1&&!CTRY[last])return{out:parts[parts.length-1],city:parts[0]};cs=['DE','AT','CH','LI']}
  const P=places(),raw=fold(parts[0]),tries=[raw,ALIAS[raw],raw.replace(/\s*\(.*?\)\s*/g,' ').trim(),raw.split(/[\s/(-]/)[0]].filter(Boolean);
  for(const c of cs)for(const t of tries){const p=P[c]?.get(t)||P[c]?.get(ALIAS[t]);if(p)return{x:p[0],y:p[1],city:parts[0].replace(/^Zurich$/,'Zürich')}}
  return{lost:true,city:parts[0]};
}
function shape(r){
  const org=J(r['Org signals']),pro=J(r['Prospect signals']),researched=!!r['date:Researched on:start'];
  const go=org.some(o=>GOODORG.includes(o)),gp=pro.length>0;
  const t=r['Tier override']||(researched?(go&&gp?'Must Win':go||gp?'Tier 1':'Tier 2'):'');
  const s=typeof r.Score==='number'?r.Score:parseFloat(r.Score);
  const ns=plain(r['Next step']);
  return{u:String(r.url||''),n:plain(r.Name)||'No name',t,s:isFinite(s)?s:null,st:r.Status||'',k:Math.max(0,ST.indexOf(r.Status||'')),sec:r.Sector||'',hq:plain(r.HQ),rev:+r['Revenue*']||0,l:J(r['All leads']).length,trig:String(r['date:Trigger date:start']||''),ns,loc:locate(r.HQ)};
}
const rad=a=>!a.rev?3.4:Math.max(3.4,Math.min(11,3+8*Math.sqrt(a.rev/225e6)));
const moving=a=>a.k>=2;
const pass=a=>(st.tier==='all'||a.t===st.tier)&&(st.stage==='all'||moving(a))&&(st.sector==='all'||a.sec===st.sector);
function dot(x,y,a,r,ring){
  const c=COL[a.t]||COL[''];let o='';
  if(ring&&moving(a))o+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r+3.6).toFixed(1)}" fill="none" stroke="var(--ink)" stroke-width="1.1"/>`;
  o+=a.k===0?`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${c}" fill-opacity=".16" stroke="${c}" stroke-width="1.2"/>`
    :`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${c}" fill-opacity=".9" stroke="var(--bg)" stroke-width="1"/>`;
  return `<a href="${esc(a.u)}" data-i="${a.i}" class="${pass(a)?'':'dim'}" aria-label="${esc(a.n)}, ${esc(a.t||'untiered')}, ${esc(a.st||'no status')}. Open details">${o}</a>`;
}
const short=n=>n.replace(/\s*\(.*?\)/g,'').replace(/\b(GmbH|AG|SE|GMBH|eG|KGaA|AB|Ltd|LIMITED|Inc)\b\.?/g,'').replace(/&\s*Co\.?\s*KG/gi,'').replace(/-DE\b/,'').replace(/\s+/g,' ').trim().replace(/[\s&,.-]+$/,'')||n;
function hit(boxes,b,W,H){if(b[0]<4||b[2]>W-4||b[1]<4||b[3]>H-4)return false;for(const c of boxes)if(!(b[2]<c[0]||b[0]>c[2]||b[3]<c[1]||b[1]>c[3]))return false;return true}
function drawMap(){
  const W=GEO.W,H=GEO.H,pl=ACC.filter(a=>a.loc.x!=null),boxes=[],g=new Map();
  for(const a of pl){const k=a.loc.x+','+a.loc.y;if(!g.has(k))g.set(k,[]);g.get(k).push(a)}
  for(const grp of g.values()){grp.sort((a,b)=>(b.s??0)-(a.s??0));grp.forEach((a,i)=>{const t=i*2.39996,rr=18*Math.sqrt(i);a.px=a.loc.x+rr*Math.cos(t);a.py=a.loc.y+rr*Math.sin(t)})}
  let s=`<svg class="map" viewBox="0 0 ${W} ${H}" role="group" aria-label="Map of your accounts across Germany, Austria and Switzerland">`;
  s+=GEO.nb.map(d=>`<path d="${d}" class="nb"/>`).join('')+GEO.dach.map(d=>`<path d="${d}" class="dach"/>`).join('');
  for(const[t,x,y]of GEO.lab){s+=`<text x="${x}" y="${y}" class="cty">${t}</text>`;boxes.push([x-2,y-10,x+t.length*10.2,y+2])}
  for(const a of pl){const r=rad(a)+(moving(a)?3.6:0)+1;boxes.push([a.px-r,a.py-r,a.px+r,a.py+r])}
  const names=[],labs=[];
  const want=pl.filter(a=>pass(a)&&(a.t==='Must Win'||moving(a))).sort((a,b)=>(moving(b)-moving(a))||((b.s??0)-(a.s??0)));
  for(const a of want){
    const nm=short(a.n),w=nm.length*6.5+2,r=rad(a)+(moving(a)?4:0),x=a.px,y=a.py;
    for(const[dx,dy,an]of[[r+5,4,'s'],[-(r+5),4,'e'],[0,-(r+6),'m'],[0,r+14,'m'],[r+4,-r-2,'s'],[r+4,r+10,'s'],[-(r+4),-r-2,'e'],[-(r+4),r+10,'e'],[r+14,-r-10,'s'],[-(r+14),-r-10,'e'],[r+14,r+18,'s'],[-(r+14),r+18,'e']]){
      const bx=an==='s'?x+dx:an==='e'?x+dx-w:x+dx-w/2,by=y+dy,b=[bx,by-10,bx+w,by+3];
      if(hit(boxes,b,W,H)){boxes.push(b);names.push(`<text x="${bx.toFixed(1)}" y="${by.toFixed(1)}" class="nm${a.t==='Must Win'?' hot':''}">${esc(nm)}</text>`);break}
    }
  }
  const cc=new Map();for(const a of pl){const c=a.loc.city;cc.set(c,(cc.get(c)||0)+1)}
  for(const[city,n]of[...cc].sort((a,b)=>b[1]-a[1])){
    if(n<2)break;const grp=pl.filter(a=>a.loc.city===city),x=grp[0].loc.x,y=grp[0].loc.y,ext=Math.max(...grp.map(a=>Math.hypot(a.px-x,a.py-y)+rad(a)));
    const cn=city.replace(/ am Main$/,'').toUpperCase(),w=(cn.length+String(n).length+1)*6.6;
    for(const[bx,by]of[[x-w/2,y+ext+13],[x-w/2,y-ext-6],[x+ext+6,y+4],[x-ext-6-w,y+4]]){const b=[bx,by-9,bx+w,by+2];if(hit(boxes,b,W,H)){boxes.push(b);labs.push(`<text x="${bx.toFixed(1)}" y="${by.toFixed(1)}" class="city">${esc(cn)}<tspan> ${n}</tspan></text>`);break}}
  }
  s+=labs.join('')+'<g class="dots">'+[...pl].sort((a,b)=>(a.s??0)-(b.s??0)).map(a=>dot(a.px,a.py,a,rad(a),true)).join('')+'</g>'+names.join('')+'</svg>';
  $('map').innerHTML=s;
  const out=ACC.filter(a=>a.loc.out).length;$('maphead').textContent=`${pl.length} on the map${out?` · ${out} outside DACH`:''}`;
}
function drawMatrix(){
  const MW=660,MH=330,ml=96,mr=14,mt=18,mb=52,lh=(MH-mt-mb)/5;
  const sc=ACC.filter(a=>a.s!=null),lo=Math.min(15,...sc.map(a=>a.s)),hi=Math.max(100,...sc.map(a=>a.s));
  const X=s=>ml+(s-lo)/(hi-lo)*(MW-ml-mr),Y=k=>MH-mb-lh*(k+.5),cut=60;
  let s=`<svg class="mx" viewBox="0 0 ${MW} ${MH}" role="group" aria-label="Accounts by priority score and stage">`;
  ST.forEach((n,k)=>{const y=MH-mb-lh*(k+1);s+=`<rect x="${ml}" y="${y.toFixed(1)}" width="${MW-ml-mr}" height="${lh.toFixed(1)}" class="lane${k%2}"/><text x="${ml-12}" y="${(Y(k)+4).toFixed(1)}" class="ln" text-anchor="end">${n}</text>`});
  s+=`<line x1="${X(cut).toFixed(1)}" x2="${X(cut).toFixed(1)}" y1="${mt-6}" y2="${MH-mb}" class="cut"/>`;
  const yd=MH-mb-lh*2;s+=`<line x1="${ml}" x2="${MW-mr}" y1="${yd.toFixed(1)}" y2="${yd.toFixed(1)}" class="cut"/>`;
  for(let v=Math.ceil(lo/20)*20;v<=hi;v+=20)s+=`<text x="${X(v).toFixed(1)}" y="${MH-mb+16}" class="tk" text-anchor="middle">${v}</text>`;
  const q={push:0,door:0,warm:0,batch:0},placed=[];
  for(const a of [...sc].filter(a=>a.st&&ST.includes(a.st)).sort((a,b)=>b.s-a.s)){
    const x=X(a.s),hiS=a.s>=cut,mv=moving(a);if(pass(a))q[hiS&&mv?'push':hiS?'door':mv?'warm':'batch']++;
    const r=Math.max(3,rad(a)*.72);let best=null;
    for(let step=0;step<60&&!best;step++){const rr=step*1.3;for(let j=0;j<(step?12:1);j++){const t=j*Math.PI/6+step*.37,dx=rr*Math.cos(t)*.9,dy=rr*Math.sin(t);if(Math.abs(dy)>lh/2-r-1.5)continue;const cx=x+dx,cy=Y(a.k)+dy;if(placed.every(([px,py,pr])=>Math.hypot(cx-px,cy-py)>r+pr+.7)){best=[cx,cy];break}}}
    const[cx,cy]=best||[x,Y(a.k)];placed.push([cx,cy,r]);a.mx=cx;a.my=cy;a.mr=r;
  }
  s+='<g class="dots">'+sc.filter(a=>a.mx!=null&&ST.includes(a.st)).sort((a,b)=>a.s-b.s).map(a=>dot(a.mx,a.my,a,a.mr,false)).join('')+'</g>';
  const bx=placed.map(([px,py,pr])=>[px-pr-1,py-pr-1,px+pr+1,py+pr+1]);bx.push([X(cut)+2,mt-16,X(cut)+60,mt-4],[MW-mr-70,mt,MW-mr,mt+16],[ml,mt,ml+90,mt+16]);
  const free=b=>b[0]>=ml+2&&b[2]<=MW-mr-2&&b[1]>=mt-2&&b[3]<=MH-mb&&bx.every(c=>b[2]<c[0]||b[0]>c[2]||b[3]<c[1]||b[1]>c[3]);
  for(const a of sc.filter(a=>a.mx!=null&&moving(a)&&pass(a)).sort((a,b)=>b.s-a.s)){
    const nm=short(a.n),w=nm.length*6.5+2,x=a.mx,y=a.my,r=a.mr;
    for(const[dx,dy,an]of[[r+5,4,'s'],[-(r+5),4,'e'],[r+4,-r-3,'s'],[-(r+4),-r-3,'e'],[r+4,r+11,'s'],[-(r+4),r+11,'e']]){const b0=an==='s'?x+dx:x+dx-w,b=[b0,y+dy-10,b0+w,y+dy+3];if(free(b)){bx.push(b);s+=`<text x="${b0.toFixed(1)}" y="${(y+dy).toFixed(1)}" class="nm${a.t==='Must Win'?' hot':''}">${esc(nm)}</text>`;break}}
  }
  s+=`<text x="${MW-mr-4}" y="${mt+14}" class="q" text-anchor="end">Push <tspan>${q.push}</tspan></text><text x="${ml+8}" y="${mt+14}" class="q">Keep warm <tspan>${q.warm}</tspan></text>`;
  s+=`<text x="${MW-mr-4}" y="${MH-4}" class="q" text-anchor="end">Open the door <tspan>${q.door}</tspan> →</text><text x="${ml}" y="${MH-4}" class="q">← Batch it <tspan>${q.batch}</tspan></text>`;
  s+=`<text x="${(X(cut)+6).toFixed(1)}" y="${mt-6}" class="tk">score ${cut}</text></svg>`;
  $('mx').innerHTML=s;
}
function drawFronts(){
  const soon=new Date(Date.parse(ASOF)-28*864e5).toISOString().slice(0,10);
  const f=ACC.filter(a=>(a.t==='Must Win'||a.t==='Tier 1')&&pass(a)).sort((a,b)=>(moving(b)-moving(a))||((b.trig>=soon)-(a.trig>=soon))||((b.s??0)-(a.s??0))).slice(0,6);
  $('fronts').innerHTML=f.length?f.map((a,i)=>{const c=Math.min(a.l,5),more=a.l-c,first=a.ns.length>220?a.ns.slice(0,220)+'…':a.ns;
    return `<li><span class="no">${i+1}</span><div><a href="${esc(a.u)}" data-i="${a.i}">${esc(short(a.n))}</a><span class="pill${a.t==='Must Win'?' hot':' t1'}">${a.t}</span><span class="stg">${esc(a.st)}</span><p title="${esc(a.ns)}">${esc(first||'No next step in the demo yet.')}</p></div><div class="cov" title="${a.l} contacts">${'<i></i>'.repeat(c)}${'<i class="o"></i>'.repeat(Math.max(0,3-c))}${more>0?`<em>+${more}</em>`:''}</div><time>${dshort(a.trig)}</time></li>`}).join('')
    :'<li><span></span><p>No Must Win or Tier 1 account matches these filters.</p></li>';
}
function drawFoot(){
  const secs=[...secList().map(s=>s[0]),''],max=Math.max(1,...secs.map(s=>ACC.filter(a=>a.sec===s).length));
  $('sec').innerHTML=secs.map(s=>{const g=ACC.filter(a=>a.sec===s);if(!g.length)return'';const mw=g.filter(a=>a.t==='Must Win').length;
    const seg=[...TIERS,''].map(t=>{const n=g.filter(a=>a.t===t).length;return n?`<i style="--w:${(n/max*100).toFixed(2)}%;--c:${t?COL[t]:'var(--line)'}"></i>`:''}).join('');
    return `<li><span>${esc(s||'Not sorted yet')}</span><div class="bar2">${seg}</div><b>${g.length}</b><small>${mw?mw+' MW':''}</small></li>`}).join('');
  const out=ACC.filter(a=>a.loc.out).sort((a,b)=>(b.s??0)-(a.s??0));
  $('out').innerHTML=out.length?out.map(a=>`<li><a href="${esc(a.u)}" data-i="${a.i}">${esc(short(a.n))}</a> <span>${esc(a.loc.city)}</span></li>`).join(''):'<li><span>Every account sits in Germany, Austria or Switzerland.</span></li>';
  const gap=ACC.filter(a=>a.loc.none||a.loc.lost).sort((a,b)=>(TIERS.indexOf(a.t)+1||9)-(TIERS.indexOf(b.t)+1||9)||(b.s??0)-(a.s??0)),mw=gap.filter(a=>a.t==='Must Win').length,lost=gap.filter(a=>a.loc.lost).length;
  $('gap').innerHTML=`<h3>Not on the map yet</h3><b class="big">${gap.length}<sup> account${gap.length===1?'':'s'}</sup></b>`+(gap.length?`<p>No HQ ${DEMO?'in the data':'in the demo'} yet${lost?`, or a town the map doesn’t know (${lost})`:''}. ${mw?`<em>${mw} of them ${mw===1?'is a Must Win':'are Must Wins'}.</em>`:''}</p><details open><summary>Show accounts</summary><ul>${gap.map(a=>`<li><a href="${esc(a.u)}" data-i="${a.i}">${esc(short(a.n))}</a>${a.t==='Must Win'?' <em>MW</em>':''}</li>`).join('')}</ul></details>`:'<p>Every account has an HQ the map can place.</p>');
}
function drawTop(){
  const n=ACC.length,c=t=>ACC.filter(a=>a.t===t).length,mw=c('Must Win'),mv=ACC.filter(moving).length,cov=ACC.filter(a=>a.contacts.some(p=>p.bull==='Power' && allowed(p))).length,un=ACC.filter(a=>!a.t).length;
  $('h1').innerHTML=`${n} account${n===1?'':'s'}. <i>${mw} worth winning first.</i>`;
  $('tiles').innerHTML=`<div><b class="mw">${mw}</b><p>Must Win</p><small>Both signals</small></div><div><b class="t1">${c('Tier 1')}</b><p>Tier 1</p><small>One of the two</small></div><div><b>${c('Tier 2')}</b><p>Tier 2</p><small>${un?`Neither yet · ${un} untiered`:'Neither yet'}</small></div><div><b>${mv}</b><p>In motion</p><small>Connected, meeting or R-stage</small></div><div><b>${cov}<sup>/${n}</sup></b><p>Power coverage</p><small>Power contact identified</small></div>`;
  $('src').textContent=DEMO.note+' '+ACC.reduce((t,a)=>t+a.l,0)+' linked contacts · '+DEMO.accounts.filter(a=>a.Status==='Disqualified').length+' disqualified account excluded.';
}
function drawFilters(){
  const chip=(k,v,label,c)=>`<button type="button" class="chip" data-k="${k}" data-v="${esc(v)}" aria-pressed="${st[k]===v}">${c?`<i style="--c:${c}"></i>`:''}${esc(label)}</button>`;
  const secs=secList().filter(([s])=>ACC?.some(a=>a.sec===s));
  $('filters').innerHTML=`<span class="lbl">Tier</span>${chip('tier','all','All')}${TIERS.map(t=>chip('tier',t,t,COL[t])).join('')}<span class="lbl">Stage</span>${chip('stage','all','All')}${chip('stage','moving','In motion')}<span class="lbl">Sector</span>${chip('sector','all','All')}${secs.map(([s,l])=>chip('sector',s,l)).join('')}`;
}
const tip=$('tip');
function showTip(e){
  const a=ACC?.[e.target.closest('a[data-i]')?.dataset.i];if(!a){tip.hidden=true;return}
  tip.innerHTML=`<b>${esc(a.n)}</b><span>${esc(a.t||'Not tiered')} · ${esc(a.st||'No status')}${a.s!=null?` · score ${a.s}`:''}</span><span>${a.l} contact${a.l===1?'':'s'}${a.trig?` · trigger ${dshort(a.trig)}`:''}</span>${a.hq?`<span>${esc(a.hq)}</span>`:''}`;
  tip.hidden=false;const r=e.target.getBoundingClientRect?.()||{left:e.clientX,top:e.clientY,right:e.clientX,bottom:e.clientY};
  const x=(e.clientX??r.right)+16,y=(e.clientY??r.bottom)+16,w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=Math.min(x,innerWidth-w-12)+'px';tip.style.top=(y+h>innerHeight-8?y-h-28:y)+'px';
}
for(const id of['map','mx']){const el=$(id);el.addEventListener('pointermove',showTip);el.addEventListener('pointerleave',()=>tip.hidden=true);el.addEventListener('focusin',e=>{const r=e.target.getBoundingClientRect();showTip({target:e.target,clientX:r.right,clientY:r.bottom})});el.addEventListener('focusout',()=>tip.hidden=true)}
const MODE=/^(HOLD|PREP|RETRY|FOLLOW|CALLBACK|EXISTING|EMAIL ONLY|Draft)/i;
let cur=null,ask=0,back=null;
function lead(r){
  const t=String(r['Track 2']||''),first=plain((t.match(/^\s*<b>([\s\S]*?)<\/b>/)||[])[1]||''),mode=MODE.test(first)?first:'';
  const out=J(r.Outcome),roles=J(r.Role).filter(x=>x!=='Unverified');
  const dnc=r.Status==='DNC'||out.includes('DNC'),hold=!dnc&&(/\bHOLD\b|EMAIL ONLY|do not (cold )?call/i.test(mode));
  return{u:String(r.url||''),n:plain(r.Lead)||'No name',roles,bull:r.Bullseye||'',st:r.Status||'',out,last:String(r['date:Last call:start']||''),tries:+r['Call attempts']||0,mode,hold,dnc,no:r.Status==='Not interested'};
}
function people(list){
  if(!list.length)return'<p class="wait">No contacts linked to this account in Leads yet.</p>';
  const rank=p=>(p.dnc?20:p.no?10:0)+({Power:0,Champion:1}[p.bull]??2);
  return '<ul class="ppl">'+[...list].sort((a,b)=>rank(a)-rank(b)||a.n.localeCompare(b.n)).map(p=>{
    const flag=p.dnc?'<span class="flag dnc">Do not contact</span>':p.hold?'<span class="flag hold">Hold</span>':p.bull==='Power'?'<span class="flag pw">Power</span>':'';
    const right=`${esc(p.st&&p.st!=='N/A'?p.st:'Not started')}${(()=>{const o=p.out.slice(-1)[0]||'',oo=o===p.st?'':o;return oo||p.last?`<em>${esc(oo)}${oo&&p.last?' · ':''}${p.last?dshort(p.last):''}</em>`:''})()}`;
    const sub=[p.roles.join(', '),p.bull&&p.bull!=='Power'?p.bull:'',p.hold&&p.mode?p.mode.slice(0,90):''].filter(Boolean).join(' · ');
    return `<li class="${p.dnc||p.no?'off':''}"><span><span>${esc(p.n)}</span>${flag}</span><span class="st">${right}</span><small>${esc(sub||'Role not set')}</small></li>`}).join('')+'</ul>';
}
function head(a){
  const meta=[a.hq,a.sec,a.rev?'€'+(a.rev>=1e6?Math.round(a.rev/1e5)/10+'m':Math.round(a.rev/1e3)+'k')+' revenue':''].filter(Boolean).join(' · ');
  return `<div class="top"><span>${esc(a.t||'Not tiered')} · ${esc(a.st||'No status')}${a.s!=null?' · score '+a.s:''}</span><button class="x" id="p-x" type="button" aria-label="Close">×</button></div>
  <h2 id="p-name">${esc(a.n)}</h2><p class="meta">${esc(meta||(DEMO?'No HQ or sector in the data yet':'No HQ or sector in the demo yet'))}</p>`;
}
