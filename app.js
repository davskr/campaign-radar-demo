'use strict';
let ACC,DEMO,GEO,stories,days=30,day='',selected,mode='Email',timer;
const ASOF='2026-12-13', since=i=>new Date(Date.parse(ASOF)-864e5*i).toISOString().slice(0,10);
const allowed=p=>!p.hold&&!p.dnc&&!p.no;
const power=a=>a.contacts.find(p=>allowed(p)&&p.bull==='Power');
const first=a=>power(a)||a.contacts.find(allowed);
const owner=a=>power(a)?power(a).n+' · '+power(a).roles.join(', ')+' (likely owner, unconfirmed)':'Decision owner unknown. Ask for an introduction.';
const entry=(a,label)=>`<a href="${a.u}" data-i="${a.i}">${esc(label||a.n)}</a>`;
const option=(v,t,disabled=false)=>`<option value="${esc(v)}" ${disabled?'disabled':''}>${esc(t)}</option>`;
const val=k=>$(k).value;
function flash(s){
  $('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);
  timer=setTimeout(()=>$('toast').hidden=true,3200)
}
async function clipboard(str){
  try{await navigator.clipboard.writeText(str);flash('Copied to clipboard.')}
  catch{flash('Clipboard unavailable. Select the text and copy it manually.')}
}
function draw(){
  drawTop();drawFilters();drawMap();drawMatrix();drawFronts();drawFoot();
  $('directory').innerHTML=ACC.filter(pass).map(a=>`<div>${entry(a)}<span>${esc(a.row.offer)}</span><small>${power(a)?'Power identified':'Owner missing'}</small></div>`).join('')||'No accounts match these filters.'
}
$('filters').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  st[b.dataset.k]=b.dataset.v;keep();draw();
  [...$('filters').children].find(x=>x.dataset.k===b.dataset.k&&x.dataset.v===b.dataset.v)?.focus({preventScroll:true})
};
function facts(a,s){
  return `<p class="note">${dshort(s.date)} · ${s.source} · Synthetic</p>
  <h4>What changed</h4><p>${esc(s.text)}</p>
  <h4>Why it might matter · Hypothesis</h4><p>${esc(a.row.risk)}</p>
  <h4>What’s still unknown?</h4><p>We don’t know ${esc(a.row.decision)}.</p>
  <h4>Who owns the decision?</h4><p>${esc(owner(a))}</p>`
}
const panel=$('panel');
function openAccount(a,anchor){
  back=anchor;tip.hidden=true;
  panel.innerHTML=head(a)+`<section><p>${esc(a.row.offer)}</p>
  <button class="primary" data-draft="${a.i}">Draft outreach</button></section>
  <section>${facts(a,a.row.signals[0])}</section>
  <section><h4>Contacts · ${a.l}</h4>${people(a.contacts)}</section>`;
  $('p-x').onclick=()=>panel.close();panel.showModal();panel.scrollTop=0
}
panel.onclick=e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)panel.close()};
panel.onclose=()=>{if(back&&!back.closest('[hidden]'))back.focus({preventScroll:true});back=null;tip.hidden=true};
document.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  const link=e.target.closest('a[data-i]'),b=e.target.closest('[data-draft]');
  if(link){e.preventDefault();openAccount(ACC[link.dataset.i],link)}
  if(b){
    back=null;panel.close();setAccount(ACC[b.dataset.draft],+(b.dataset.signal||0));mode='Email';renderDraft();
    location.hash='studio'
  }
});
function news(){
  const period=stories.filter(s=>s.date>=since(days-1)), group=ACC.map(a=>[a,period.filter(s=>s.a===a).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]||b[0].s-a[0].s);
  $('total').textContent=`${period.length} signals across ${group.length} accounts · ${period.filter(s=>s.relevance==='High').length} high relevance`;
  $('period').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.days===days));
  const counts=Array.from({length:days},(_,i)=>since(days-i-1)).map(date=>[date,period.filter(s=>s.date===date)]);
  const max=Math.max(1,...counts.map(x=>x[1].length));
  $('dailyInfo').innerHTML=option('','All dates')+counts.filter(x=>x[1].length).map(([d,g])=>option(d,dshort(d)+' · '+g.length)).join('');
  $('dailyInfo').value=day;
  $('daily').innerHTML=counts.map(([date,g])=>{
    const label=dshort(date)+' · '+g.length+(g.length===1?' signal':' signals'),high=g.filter(s=>s.relevance==='High').length;
    return `<button aria-label="${label}" title="${label}" data-date="${date}" aria-pressed="${day===date}" ${g.length?'':'disabled'}><small>${g.length||''}</small><i style="height:${(g.length-high)*80/max}%"></i><b style="height:${high*80/max}%"></b></button>`
  }).join('');
  $('dates').innerHTML=`<span>${dshort(since(days-1))}</span><span>● High relevance</span><span>13 Dec</span>`;
  $('ranking').innerHTML=group.slice(0,4).map(([a,n])=>`<button data-index="${a.i}" aria-pressed="${val('company')===String(a.i)}"><span>${esc(a.n)}</span><i style="width:${100*n/group[0][1]}%"></i>${n}</button>`).join('');
  const list=period.filter(s=>(!day||s.date===day)&&(!val('company')||s.a.i===+val('company'))&&(!val('relevance')||s.relevance===val('relevance')));
  $('matches').textContent='News desk · '+list.length;
  $('clear').hidden=!(day||val('company')||val('relevance'));
  selected=list[0];
  $('feed').innerHTML=list.map((s,i)=>`<button data-item="${i}" aria-pressed="${!i}"><time>${dshort(s.date)}</time><span>${esc(s.a.n)}<small>${esc((s.text.startsWith(s.a.n+" ")?s.text.slice(s.a.n.length+1):s.text).replace(/^./,x=>x.toUpperCase()))}</small></span><i class="pill ${s.relevance==='High'?'hot':''}">${s.relevance}</i></button>`).join('')||'<p>No verified signals this week. Review last week’s watchlist.</p><button class="link" id="return">Show all 30 days</button>';
  $('feed').scrollTop=0;
  $('feed').onclick=e=>{
    if(e.target.id==='return'){days=30;clearFilters();return}
    const b=e.target.closest('button');if(!b)return;
    $('feed').querySelector('[aria-pressed=true]').setAttribute('aria-pressed',false);b.setAttribute('aria-pressed',true);
    selected=list[b.dataset.item];brief();if(innerWidth<861)$('brief').scrollIntoView()
  };
  brief()
}
function brief(){
  if(!selected){$('brief').innerHTML='';return}
  const {a,j}=selected,line=opener(a,selected);
  $('brief').innerHTML=`<div class="head"><h2>${entry(a)} ↗</h2><p>${esc(a.row.offer)}</p></div>${facts(a,selected)}
  <h4>Open with this</h4><blockquote>${esc(line)}</blockquote>
  <div class="actions"><button class="primary" id="copyLine">Copy call opener</button><button class="line" data-draft="${a.i}" data-signal="${j}">Draft outreach</button></div><p class="note">Draft only. Check ownership and opt-outs before use.</p>`;
  $('copyLine').onclick=()=>clipboard(line)
}
function clearFilters(){day='';$('company').value='';$('relevance').value='';news()}
$('clear').onclick=clearFilters;
$('company').onchange=$('relevance').onchange=news;
$('period').onclick=e=>{if(e.target.dataset.days){days=+e.target.dataset.days;clearFilters()}};
$('daily').onclick=e=>{const b=e.target.closest('button');if(b){day=b.dataset.date===day?'':b.dataset.date;news()}};
$('dailyInfo').onchange=()=>{day=val('dailyInfo');news()};
$('ranking').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  $('company').value=b.dataset.index===val('company')?'':b.dataset.index;day='';news()
};
function route(){
  if(!ACC)return;
  const a=ACC.find(a=>location.hash===a.u);
  const tab=a?'territory':['territory','studio'].includes(location.hash.slice(1))?location.hash.slice(1):'signals';
  panel.close();tip.hidden=true;
  for(const id of ['intro','signals','territory','studio'])$(id).hidden=id!==tab;
  for(const l of document.querySelectorAll('nav a'))l.setAttribute('aria-current',l.hash==='#'+tab?'page':'false');
  window.scrollTo(0,0);
  if(a)openAccount(a,null);
}
window.addEventListener('hashchange',route);
const fields=['account','contact','trigger','persona','relationship','language','minutes','tone','evidence','urgency'];
const levels={tone:['Warm','Neutral','Direct'],urgency:['Low','Medium','High'],evidence:['Tentative','Reported','Confirmed']};
const current=()=>ACC[+val('account')], person=()=>current().contacts.find(p=>p.u===val('contact'));
function setPersona(){
  const p=person(),r=p?.roles.join(' ')||'';
  $('persona').value=/Sales|Channel/.test(r)?'Commercial':/CTO|Product/.test(r)?'Technical':/CFO/.test(r)?'Finance':/COO/.test(r)?'Operations':'Executive';
  $('relationship').value=p?.st==='Connected'?'In conversation':'First contact'
}
function setAccount(a,j=0){
  $('account').value=a.i;
  $('contact').innerHTML=a.contacts.map(p=>option(p.u,`${p.n} ${p.dnc?'· Do not contact':p.hold?'· Hold':p.no?'· Not interested':p.bull==='Power'?'· Power':'· '+(p.bull||'Contact')}`,!allowed(p))).join('')||option('','Owner unknown');
  $('contact').value=first(a)?.u||'';
  $('trigger').innerHTML=a.row.signals.map((s,k)=>option(k,dshort(s.date)+' · '+s.source)).join('');
  $('trigger').value=j;setPersona();
}
function opener(a,s){
  return s.text+' '+a.row.risk+' '+(power(a)?'Have you agreed ':'Who could tell me ')+a.row.decision+'?'
}
function compose(){
  const a=current(),p=person(),r=a.row,s=r.signals[+val('trigger')],name=p?.n.split(' ')[0]||'';
  const de=val('language')==='Deutsch',m=val('minutes'),u=+val('urgency'),t=+val('tone'),e=+val('evidence'),stage=$('relationship').selectedIndex;
  const referral=p?.bull!=='Power',index=$('persona').selectedIndex;
  const lens=['sales impact','implementation risk','cost','workload','strategic fit'][index];
  const aspect=['Umsatz','Umsetzung','Kosten','Aufwand','Strategie'][index];
  const event=[`Are you reviewing ${r.offer.toLowerCase()}?`,`I read your ${dshort(s.date)} update on ${r.offer.toLowerCase()}.`,s.text][e];
  const start=mode==='Follow-up'?'One follow-up question. ':['','One question on our conversation. ','It’s been a while. '][stage];
  const timing=['when convenient','next week','this week'][u];
  const question=(referral?'Who can explain ':['Could you tell me ','Have you decided ','Do you know '][t])+r.decision+'?';
  const ask=[`Could we spend ${m} minutes on ${lens} ${timing}?`,`Would ${m} minutes on ${lens} work ${timing}?`,`Can we review ${lens} for ${m} minutes ${timing}?`][t];
  const greet=(['Hello','Hi','Hi'][t]+(name?' '+name:'')+',');
  const message=[greet,start+event+' '+r.risk+' '+question,`We can show you ${r.proof}.`,ask];
  const [topic,example]=r.de;
  const intro=mode==='Follow-up'?'Ich wollte kurz nachfragen. ':['','Zu unserem Gespräch. ','Ich melde mich wieder. '][stage];
  const when=['bei Gelegenheit','nächste Woche','diese Woche'][u];
  const context=[`Ist ${topic} derzeit ein Thema?`,`Ich beziehe mich auf Ihre Meldung vom ${s.date.split('-').reverse().join('.')}.`,`Ihre Meldung vom ${s.date.split('-').reverse().join('.')} wirft eine Frage auf.`][e];
  const inquiry=referral?`Wer entscheidet bei Ihnen über ${topic}?`:`Wie entscheiden Sie über ${topic}?`;
  const request=`${['Hätten Sie','Haben Sie','Nehmen Sie sich'][t]} ${when} ${m} Minuten für das Thema ${aspect}?`;
  const german=[`Hallo${name?' '+name:''},`,intro+context+' '+inquiry,`Wir können Ihnen ${example} zeigen.`,request];
  const source=`${s.source} · ${s.date} · Synthetic demo`;
  if(mode==='Due diligence')return [source,'What changed\n'+s.text,'Hypothesis\n'+r.risk,'Decision to verify\n'+r.decision+' · '+owner(a),'Check with the buyer\nWhat would change your assessment of '+lens+'? Who could veto this? What would make the current approach preferable?','Evidence to prepare\n'+r.proof+'. Validate assumptions and request a baseline before drawing conclusions.'].join('\n\n');
  if(mode==='Presentation')return de?
  [['Demo · '+a.n,topic,context],['Entscheidung',inquiry,'Welche Alternativen stehen zur Wahl?'],['Prüffrage',aspect,'Woran würden Sie eine Verbesserung erkennen?'],['Beispiel','Entscheidungshilfe',german[2]],['Nächster Schritt','Offene Fragen klären',request]]:
  [['Synthetic demo · '+a.n,r.offer,event],['Decision',question,'What alternatives are still on the table?'],['Hypothesis','Consider '+lens,r.risk],['Discussion aid','Compare the options',message[2]],['Next step','Agree on a test',ask]];
  if(mode==='Call')return de?[german[0],intro+context,inquiry,request].join(' '):[greet,start+event,question,ask].join(' ');
  return (de?german:message).join('\n\n')
}
let storeData={edits:{}},key,slides;
const storageKey='campaign-radar-drafts-v1';
function save(){
  storeData.last={mode,values:Object.fromEntries(fields.map(k=>[k,val(k)]))};
  try{localStorage.setItem(storageKey,JSON.stringify(storeData));$('save').textContent='Saved in this browser · '+Object.keys(storeData.edits).length+' edited drafts'}
  catch{$('save').textContent='Browser storage unavailable. Export drafts to keep a copy.'}
}
function wordCount(){
  const text=$('bodyText')?.value||'',words=text.trim().split(/\s+/).filter(Boolean).length;
  const email=['Email','Follow-up'].includes(mode);
  const invalid=email&&words>=70;
  $('count').textContent=slides?'Five editable slides · Synthetic demo':`${words} words${invalid?' · Shorten to 69 words to copy.':''}`;
  $('copy').disabled=!$('review').checked||invalid||(!slides&&!words)||!person()||!allowed(person())
}
function renderDraft(){
  const a=current(),p=person(),s=a.row.signals[+val('trigger')];
  $('review').checked=false;
  $('advice').textContent=(p?.roles.length?p.roles.join(', ')+' · ':'')+(!power(a)?'Power contact missing. ':'')+(!p?'Find an eligible contact before use.':p.bull!=='Power'?'Ask for an introduction to the decision owner.':'Confirm decision ownership before contact.');
  $('accountName').textContent=a.n.length>25?a.n:'';
  $('triggerText').textContent=s.text+' · '+s.source+' · '+s.date;
  for(const k in levels){const v=levels[k][val(k)];$(k).nextElementSibling.value=v;$(k).setAttribute('aria-valuetext',v)}
  for(const b of $('modes').children)b.setAttribute('aria-pressed',mode===b.textContent);
  key=JSON.stringify([mode,...fields.map(val)]);
  const content=storeData.edits[key]??compose();
  slides=Array.isArray(content)?content:null;
  $('draft').innerHTML=slides?slides.map(([tag,title,body],i)=>`<label>0${i+1} · ${esc(tag)}<input data-slide="${i}" aria-label="Slide ${i+1} title" value="${esc(title)}"><textarea data-slide="${i}" aria-label="Slide ${i+1} text">${esc(body)}</textarea></label>`).join(''):
    `<label>${mode==='Due diligence'?'Research questions · English':mode==='Call'?'Open with this':'Draft for '+esc(p?.n||a.n)}<textarea id="bodyText" lang="${val('language')==='Deutsch'&&mode!=='Due diligence'?'de':'en'}">${esc(content)}</textarea></label>`;
  $('copy').textContent=slides?'Download .pptx':'Copy '+({'Call':'call opener','Email':'email','Follow-up':'follow-up','Due diligence':'research notes'}[mode]);
  $('reset').hidden=!(key in storeData.edits);wordCount();save()
}
$('draft').oninput=e=>{
  const el=e.target;
  if(slides)slides[el.dataset.slide][el.tagName==='INPUT'?1:2]=el.value;
  storeData.edits[key]=slides||el.value;$('reset').hidden=false;wordCount();save()
};
$('inputs').oninput=e=>{
  if(e.target.id==='account')setAccount(current());
  if(e.target.id==='contact')setPersona();
  renderDraft()
};
$('modes').onclick=e=>{if(e.target.tagName==='BUTTON'){mode=e.target.textContent;renderDraft()}};
$('reset').onclick=()=>{delete storeData.edits[key];renderDraft()};
$('review').onchange=wordCount;
function download(file,blob){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('copy').onclick=async()=>{
  if(!slides)return clipboard(val('bodyText'));
  try{const {ppt}=await import('./deck.js');download('radar-demo.pptx',ppt(slides))}
  catch{flash('Could not load presentation tools. Try again.')}
};
$('export').onclick=()=>download('radar-drafts.json',new Blob([JSON.stringify({fields:['mode',...fields],...storeData,current:slides||val('bodyText')},null,2)],{type:'application/json'}));
function restore(){
  setAccount(ACC[0]);
  try{
    const saved=JSON.parse(localStorage.getItem(storageKey));
    if(saved?.last){
      const v=saved.last.values;
      setAccount(ACC[v.account],v.trigger);
      for(const k of fields)if($(k).type==='range'||[...$(k).options].some(o=>!o.disabled&&o.value===v[k]))$(k).value=v[k];
      mode=saved.last.mode;storeData=saved
    }
  }catch{setAccount(ACC[0])}
  renderDraft()
}
async function loadJSON(file){const r=await fetch(file);if(!r.ok)throw Error('Missing fixture');return r.json()}
async function init(){
  [DEMO,GEO]=await Promise.all(['territory-data.json','geo.json'].map(loadJSON));
  ACC=DEMO.accounts.filter(r=>r.Status!=='Disqualified').map((row,i)=>({...shape(row),i,row,contacts:DEMO.leads.filter(l=>row['All leads'].includes(l.url)).map(lead)}));
  stories=ACC.flatMap(a=>a.row.signals.map((s,j)=>({...s,a,j}))).sort((a,b)=>b.date.localeCompare(a.date)||a.relevance.localeCompare(b.relevance)||b.a.s-a.a.s);
  $('account').innerHTML=[...ACC].sort((a,b)=>a.n.localeCompare(b.n)).map(a=>option(a.i,a.n)).join('');
  $('company').innerHTML=option('','All accounts')+$('account').innerHTML;
  draw();news();restore();route()
}
init().catch(err=>{console.error(err);$('load').innerHTML='The demo could not load. <button class="line">Try again</button>';$('load').querySelector('button').onclick=()=>location.reload()});
