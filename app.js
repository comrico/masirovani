(function(){
'use strict';

/* ================= konstanty ================= */
const SHEET=8;
const DOC={druh:'Záznam (Z)',nazev:'denní výkaz masírování',cislo:'Z-D-01-05',od:'1.1.2010',vydani:'2',zmena:'1',zmeny:'31.7.2020'};
const GROUPS={ostatni:'Ostatní výrobky',stripsy:'Stripsy'};
let MASIROVAL=[],AUTORI=[];   // jména se načítají z databáze (nastaveni → lide)
const minExtra=g=>g==='stripsy'?5:SHEET;
const FIXED=[
  {key:'voda',label:'voda v litrech'},
  {key:'sul',label:'jedlá sůl'},
  {key:'n25',label:'nástřik 25%'},
  {key:'n30',label:'nástřik 30%'},
  {key:'danine',label:'danine'},
  {key:'olej',label:'rostlinný olej'}
];
const FIXMAP=Object.assign(Object.create(null),{'voda':'voda','jedlá sůl':'sul','sůl kuchyňská':'sul',   /* starý název zůstává kvůli dřívějším mícháním */ 'nástřik 25%':'n25','nástřik 30%':'n30','danine':'danine','olej rostlinný':'olej','rostlinný olej':'olej','final 30%':'n30'});
const HIDE_STRIPSY=['sul','n25','danine','olej'];

/* ================= pomocné funkce ================= */
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const todayStr=()=>dstr(new Date());
const parseD=s=>{const p=s.split('-').map(Number);return new Date(p[0],p[1]-1,p[2]);};
const addDays=(s,n)=>{const d=parseD(s);d.setDate(d.getDate()+n);return dstr(d);};
const JE_DATUM=/^\d{4}-\d{2}-\d{2}$/;
const jeDatum=s=>typeof s==='string'&&JE_DATUM.test(s);
const fmtD=s=>{if(!jeDatum(s))return '';const p=s.split('-');return p[2]+'.'+p[1]+'.'+p[0];};   // cokoli jiného než datum se nevypíše
const txt=v=>v==null?'':String(v);
const ma=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const dayName=s=>parseD(s).toLocaleDateString('cs-CZ',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const fmtNum=n=>n==null||n===''||isNaN(n)?'—':String(Math.round(Number(n)*100)/100).replace('.',',');
const fmtIn=n=>n==null?'':String(n).replace('.',',');
const parseNum=v=>{const s=String(v==null?'':v).replace(/\s/g,'').replace(',','.');if(s==='')return NaN;const n=Number(s);return isFinite(n)?n:NaN;};
const plural=n=>'míchání';
const normName=s=>String(s).toLowerCase().replace(/\s+/g,' ').trim();
const newId=()=>Date.now()*1000+Math.floor(Math.random()*1000);
const MYS=window.matchMedia('(hover:hover) and (pointer:fine)');   // počítač s myší = kompaktní vzhled, víc karet
const viewCols=()=>{const w=window.innerWidth;   // počet karet míchání na obrazovce
  if(MYS.matches)return w>=1700?6:(w>=1400?5:(w>=1120?4:(w>=850?3:(w>=600?2:1))));
  return w>=1300?4:(w>=900?3:(w>=640?2:1));};

/* ================= ikony (inline SVG) ================= */
const IC={
 priprava:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 tiskopis:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM9 11h6M9 15h6"/>',
 historie:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h3M8 17h6"/>',
 uchyt:'<circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/>',
 suroviny:'<path d="M9 3h6M10 3v5l-5 10a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-10V3"/><path d="M7 15h10"/>',
 nastaveni:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
 tisk:'<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
 excel:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 left:'<path d="M15 5l-7 7 7 7"/>',
 right:'<path d="M9 5l7 7-7 7"/>',
 kalendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 star:'<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
 lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
 save:'<path d="M5 12l5 5 9-10"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',
 ulozit:'<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',
 nahrat:'<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
 filtr:'<path d="M4 5h16l-6 8v6l-4-2v-4z"/>',
 voda:'<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
 vaha:'<path d="M6 8h12l2 12H4z"/><circle cx="12" cy="5" r="2"/>',
 osoba:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
 pozor:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
 poznamka:'<path d="M5 4h14v16H5z"/><path d="M9 9h6M9 13h6M9 17h3"/>',
 dolu:'<path d="M6 9l6 6 6-6"/>'
};
const ic=(n,s=24)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const xBtn=(onclick,label)=>`<button type="button" class="ibtn" onclick="${onclick}" aria-label="${label}">${ic('x',24)}</button>`;

/* barva podle toho, kdo míchal (jemná, jen pro rychlé rozlišení – jméno je vždy napsané) */
const BARVY=[['#E7F4EC','#1E7A45'],['#FCEFE2','#B05A12'],['#E8EEFC','#2F5BD3'],['#F3E8FB','#7A3FB0'],['#E3F4F6','#137784'],['#FBE9EE','#B23A5B']];
function barva(jm){
  const k=normName(jm||''),p=MASIROVAL.findIndex(n=>normName(n)===k);   // lidé ze seznamu mají barvu podle pořadí v něm
  if(p>=0)return BARVY[p%BARVY.length];
  let h=0;for(const c of k)h=(h*31+c.codePointAt(0))>>>0;
  return BARVY[h%BARVY.length];
}

let tt=null;
function toast(m){
  const t=$('#toast');m=String(m);
  let icon='';
  if(/^✓\s*/.test(m)){icon='save';m=m.replace(/^✓\s*/,'');}
  else if(/^⚠\s*/.test(m)){icon='pozor';m=m.replace(/^⚠\s*/,'');}
  else if(/^🔒\s*/.test(m)){icon='lock';m=m.replace(/^🔒\s*/,'');}
  t.innerHTML=(icon?ic(icon,24):'')+'<span>'+esc(m)+'</span>';
  t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),3400);
}

const LS={
  get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){toast('⚠ Nepodařilo se uložit do paměti prohlížeče');return false;}}
};

/* ================= data (online – Supabase) ================= */
// Veřejná adresa a veřejný klíč projektu – nic tajného, data chrání hesla a pravidla v databázi.
const SB_URL='https://nphupnxuhiebfozepnyx.supabase.co';
const SB_KEY='sb_publishable_p1u9C9bkft7SoqlmmuEKpQ_-TZoT2sH';
const EMAIL={appka:'appka@masirovani.comrico.cz',nastaveni:'nastaveni@masirovani.comrico.cz'};
const sb=supabase.createClient(SB_URL,SB_KEY,{auth:{storageKey:'mas-appka',persistSession:true,autoRefreshToken:true}});
const sbA=supabase.createClient(SB_URL,SB_KEY,{auth:{storageKey:'mas-nastaveni',persistSession:false,autoRefreshToken:true}});

function ingsFor(rec,vyr){return rec.ingByVyr?(rec.ingByVyr[vyr]||[]):rec.ingredience;}
const prazdny=()=>Object.create(null);   // slovník bez zděděných klíčů (název „constructor“ apod. nic nerozbije)
let RECS=[],FAV=[],RPOR=[],SDAT=prazdny(),SPOR=prazdny(),BATCHES=[],PRIP=[],SUR=null;   // PRIP = rozpracované přípravy míchání (vlastní tabulka – do výkazu, tisku ani Excelu se nepočítají); SUR = uložený seznam surovin (Nastavení → Seznam surovin)
let READY=false,CEKA=false,ZIVE=null;
const NAME_FIX={'30%':'Nástřik 30%','Final 30%':'Nástřik 30%','Nástřík 30%':'Nástřik 30%'};

/* Vše, co přijde z databáze nebo ze souboru, se nejdřív srovná do známého tvaru:
   data jen jako RRRR-MM-DD, čísla jako čísla, skupina jen ze známých. Poškozený záznam tak appku neshodí. */
const cisla=a=>Array.isArray(a)?a.map(Number).filter(n=>isFinite(n)&&n>0):[];
const texty=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'&&x.trim()):[];
const cistaIng=a=>Array.isArray(a)?a.filter(i=>i&&typeof i==='object'&&!Array.isArray(i)).map(i=>({name:txt(i.name),unit:txt(i.unit),
  mnozstvi:(i.mnozstvi==null||i.mnozstvi===''||!isFinite(Number(i.mnozstvi)))?null:Number(i.mnozstvi),datum:jeDatum(i.datum)?i.datum:'',noDate:!!i.noDate})):[];
const rowToBatch=r=>({id:Number(r.id),datum:txt(r.datum),skupina:ma(GROUPS,r.skupina)?r.skupina:'ostatni',receptura:txt(r.receptura),vyrobek:txt(r.vyrobek),kg:Number(r.kg),
  spotreby:Array.isArray(r.spotreby)?r.spotreby.filter(jeDatum):[],masiroval:txt(r.masiroval),autor:txt(r.autor),poznamka:txt(r.poznamka),nesolena:!!r.nesolena,ingredience:cistaIng(r.ingredience)});
function cistaRecIng(l){
  return Array.isArray(l)?l.filter(i=>i&&typeof i==='object'&&typeof i.name==='string'&&i.name.trim()).map(i=>{
    const o={name:i.name.trim(),unit:i.unit==='l'?'l':'kg',per100:isFinite(Number(i.per100))&&Number(i.per100)>=0?Number(i.per100):0};
    if(i.noDate)o.noDate=true;
    if(i.fix&&typeof i.fix==='object'){const f={};Object.keys(i.fix).forEach(k=>{const kk=Number(k),n=Number(i.fix[k]);if(isFinite(kk)&&kk>0&&i.fix[k]!==''&&i.fix[k]!=null&&isFinite(n)&&n>=0)f[String(kk)]=n;});if(Object.keys(f).length)o.fix=f;}
    return o;}):[];
}
function cistaRec(q){
  if(!q||typeof q!=='object'||typeof q.name!=='string'||!q.name.trim())return null;
  const r={name:q.name.trim(),skupina:q.skupina==='stripsy'?'stripsy':'ostatni',vyrobky:texty(q.vyrobky).map(v=>v.trim()),ingredience:cistaRecIng(q.ingredience),
    fixKgs:cisla(q.fixKgs),note:txt(q.note),solNeso:Number(q.solNeso)>0?Number(q.solNeso):0,podskupina:txt(q.podskupina),kgFav:cisla(q.kgFav)};
  if(!r.vyrobky.length)r.vyrobky=[r.name];
  if(q.ingByVyr&&typeof q.ingByVyr==='object'&&!Array.isArray(q.ingByVyr)){r.ingByVyr={};r.vyrobky.forEach(v=>{r.ingByVyr[v]=cistaRecIng(ma(q.ingByVyr,v)?q.ingByVyr[v]:[]);});}
  return r;
}
const cisteRecs=l=>{const seen=prazdny();return (Array.isArray(l)?l:[]).map(cistaRec).filter(r=>{if(!r)return false;const k=r.name.toLowerCase();if(seen[k])return false;seen[k]=1;return true;});};
const cistySeznam=l=>Array.isArray(l)?l.filter(x=>x&&typeof x==='object'&&typeof x.name==='string'&&x.name.trim()).map(x=>({name:x.name.trim(),unit:x.unit==='l'?'l':'kg',noDate:!!x.noDate})):null;
function nastavLidi(d){d=d&&typeof d==='object'?d:{};MASIROVAL=texty(d.masiroval);AUTORI=texty(d.autori);}
const batchToRow=b=>({id:b.id,datum:b.datum,skupina:b.skupina,receptura:b.receptura,vyrobek:b.vyrobek,kg:b.kg,
  spotreby:b.spotreby||[],masiroval:b.masiroval||'',autor:b.autor||'',poznamka:b.poznamka||'',nesolena:!!b.nesolena,ingredience:b.ingredience||[]});

// příprava míchání: stejný tvar jako míchání, jen bez data masírování a množství masa může chybět
// datum = den, na který je příprava nachystaná; když chybí (zapsala ji starší verze), bere se den založení
const denZ=v=>{const d=new Date(v||'');return isNaN(d)?todayStr():dstr(d);};
const rowToPrip=r=>{const b=rowToBatch(r);b.vytvoreno=txt(r.vytvoreno);b.datum=jeDatum(r.datum)?r.datum:denZ(b.vytvoreno);b.kg=Number(r.kg)>0?Number(r.kg):null;return b;};
const pripToRow=b=>({id:b.id,datum:b.datum,skupina:b.skupina,receptura:b.receptura,vyrobek:b.vyrobek,kg:b.kg>0?b.kg:null,
  spotreby:b.spotreby||[],masiroval:b.masiroval||'',autor:b.autor||'',poznamka:b.poznamka||'',nesolena:!!b.nesolena,ingredience:b.ingredience||[]});

async function nactiVse(){
  const o=await sb.rpc('je_appka');if(o.error)throw o.error;
  if(o.data!==true)throw new Error('not authenticated');   // odhlášeno jinde / změněné heslo / nový den
  const all=[];
  for(let from=0;;from+=1000){
    const r=await sb.from('michani').select('*').eq('smazano',false).order('id').range(from,from+999);
    if(r.error)throw r.error;
    all.push.apply(all,r.data);
    if(r.data.length<1000)break;
  }
  BATCHES=all.map(rowToBatch);
  const pr=await sb.from('pripravy').select('*').eq('smazano',false).eq('uzavreno',false).order('id');if(pr.error)throw pr.error;
  PRIP=pr.data.map(rowToPrip);
  const n=await sb.from('nastaveni').select('klic,data');if(n.error)throw n.error;
  const m=prazdny();n.data.forEach(r=>{m[r.klic]=r.data;});
  RECS=cisteRecs(m.receptury);
  FAV=texty(m.oblibene);
  RPOR=texty(m.poradi_receptur);   // pořadí dlaždic receptur v novém míchání
  nastavLidi(m.lide);
  SUR=cistySeznam(m.suroviny);
  const s=await sb.from('suroviny_datumy').select('nazev,datum,poradi');if(s.error)throw s.error;
  SDAT=prazdny();SPOR=prazdny();s.data.forEach(r=>{if(jeDatum(r.datum))SDAT[r.nazev]=r.datum;if(r.poradi!=null&&isFinite(Number(r.poradi)))SPOR[r.nazev]=Number(r.poradi);});
}
function chyba(e){
  console.error(e);
  const m=String((e&&(e.message||e.msg))||e);
  if(/Failed to fetch|NetworkError|network|Load failed/i.test(m))return 'Chybí připojení k internetu. Nic se neuložilo – zkontroluj Wi-Fi a zkus to znovu.';
  if(/JWT|jwt|not authenticated|permission denied|row-level security|Nemáš oprávnění/i.test(m))return 'Přihlášení vypršelo nebo chybí oprávnění. Nic se neuložilo – přihlas se znovu.';
  return 'Nepodařilo se uložit: '+m;
}
const jeOdhlaseno=e=>/JWT|jwt|not authenticated|permission denied|row-level security/i.test(String((e&&(e.message||e.msg))||e));
// zápis heslem do appky; když databáze přihlášení odmítne, objeví se okno s heslem (rozepsaná práce zůstane pod ním)
async function app(q){const r=await q;if(r.error){if(jeOdhlaseno(r.error))setTimeout(vyprselo,0);throw r.error;}return r;}
// pripId = číslo přípravy, ze které míchání vzniklo; databáze podle něj přípravu sama uzavře (v jednom kroku s uložením míchání)
async function ulozMichani(b,pripId){const row=batchToRow(b);if(pripId)row.priprava_id=pripId;await app(sb.from('michani').upsert(row));}
async function smazMichani(id){
  const r=await app(sb.from('michani').update({smazano:true}).eq('id',id).select('id'));
  if(!r.data||!r.data.length){setTimeout(vyprselo,0);throw new Error('not authenticated');}   // nic se nezměnilo = databáze zápis nepustila
}
// příprava: uložení vrátí i stav – jiné zařízení ji mezitím mohlo uzavřít (udělat z ní míchání) nebo smazat
async function ulozPripravu(b){const r=await app(sb.from('pripravy').upsert(pripToRow(b)).select('id,uzavreno,smazano'));return (r.data&&r.data[0])||null;}
async function smazPripravu(id){
  const r=await app(sb.from('pripravy').update({smazano:true}).eq('id',id).select('id'));
  if(!r.data||!r.data.length){setTimeout(vyprselo,0);throw new Error('not authenticated');}
}
async function ulozSuroviny(names){
  if(!names.length)return;
  await app(sb.from('suroviny_datumy').upsert(names.map(n=>({nazev:n,datum:SDAT[n]||null}))));
}
// vlastní pořadí surovin – ukládá jen ty, kterým se pořadí změnilo
async function ulozPoradi(rows){
  if(!rows.length)return;
  await app(sb.from('suroviny_datumy').upsert(rows.map(x=>({nazev:x.n,poradi:x.p}))));
}
async function ulozNastaveni(klic,data){
  const r=await sbA.from('nastaveni').upsert({klic:klic,data:data});
  if(r.error){if(jeOdhlaseno(r.error))unlockUntil=0;throw r.error;}   // odemčení už neplatí → příští uložení se zeptá na heslo do Nastavení
}
const saveRecs=()=>ulozNastaveni('receptury',RECS);
const saveFav=()=>ulozNastaveni('oblibene',FAV);

// živé obnovování: co zapíše tablet, hned uvidí počítač (a naopak)
function prekresli(){if(DRAG||$('#overlay').style.display!=='none'){CEKA=true;return;}render();}
async function dozen(){   // načíst vše znovu (po probuzení tabletu, po výpadku Wi-Fi)
  if(!READY)return;
  try{await nactiVse();}catch(e){if(/Přihlášení/.test(chyba(e)))vyprselo();return;}
  prekresli();
}
function zive(){
  if(ZIVE)return;
  let bylo=false;
  ZIVE=sb.channel('zmeny')
    .on('postgres_changes',{event:'*',schema:'public',table:'michani'},p=>{
      const r=p.new;if(!r||r.id==null)return;
      const id=Number(r.id),i=BATCHES.findIndex(b=>b.id===id);
      if(r.smazano){if(i>=0)BATCHES.splice(i,1);}else{const b=rowToBatch(r);if(i>=0)BATCHES[i]=b;else BATCHES.push(b);}
      prekresli();
    })
    .on('postgres_changes',{event:'*',schema:'public',table:'pripravy'},p=>{
      const r=p.new;if(!r||r.id==null)return;
      const id=Number(r.id),i=PRIP.findIndex(b=>b.id===id);
      if(r.smazano||r.uzavreno){if(i>=0)PRIP.splice(i,1);}else{const b=rowToPrip(r);if(i>=0)PRIP[i]=b;else PRIP.push(b);}
      prekresli();
    })
    .on('postgres_changes',{event:'*',schema:'public',table:'suroviny_datumy'},p=>{
      const r=p.new;if(!r||!r.nazev)return;
      if(jeDatum(r.datum))SDAT[r.nazev]=r.datum;else delete SDAT[r.nazev];
      if(r.poradi!=null&&isFinite(Number(r.poradi)))SPOR[r.nazev]=Number(r.poradi);else delete SPOR[r.nazev];
      prekresli();
    })
    .on('postgres_changes',{event:'*',schema:'public',table:'nastaveni'},p=>{
      const r=p.new;if(!r)return;
      if(r.klic==='receptury')RECS=cisteRecs(r.data);else if(r.klic==='oblibene')FAV=texty(r.data);
      else if(r.klic==='poradi_receptur')RPOR=texty(r.data);
      else if(r.klic==='lide')nastavLidi(r.data);
      else if(r.klic==='suroviny')SUR=cistySeznam(r.data);
      if(ED&&ED.krok===1&&!DRAG)k1Obnov();   // otevřený výběr receptury hned ukáže nové pořadí / oblíbené z jiného zařízení
      prekresli();
    })
    .subscribe(st=>{if(st==='SUBSCRIBED'){if(bylo)dozen();bylo=true;}});   // znovu připojeno po výpadku → dohnat, co mezitím uteklo
}
function ziveStop(){if(ZIVE){try{sb.removeChannel(ZIVE);}catch(e){}ZIVE=null;}}
const dayBatches=(day,g)=>BATCHES.filter(b=>b.datum===day&&b.skupina===g).sort((a,b)=>a.id-b.id);
function splitBatch(b){
  const fixed={},extras=[];
  (b.ingredience||[]).forEach(i=>{
    const k=FIXMAP[normName(i.name)];
    if(k&&b.skupina==='stripsy'&&HIDE_STRIPSY.indexOf(k)>=0){extras.push(i);return;}
    if(k&&!fixed[k])fixed[k]=i;else extras.push(i);
  });
  return {fixed:fixed,extras:extras};
}
function r2(x){const n=Math.round(x*1e6)/1e6;return Math.ceil(n*100-0.5-1e-9)/100;}  // 2 des. místa, polovina dolů (0,195 → 0,19)
function calcQty(ing,kg){
  const f=ing.fix&&ing.fix[String(kg)];
  if(f!==undefined&&f!==null&&f!=='')return Number(f);
  return r2(ing.per100*kg/100);
}

/* ================= stav ================= */
const S={nast:'receptury',tab:'tiskopis',day:todayStr(),group:'ostatni',start:0,hist:{rec:'',off:0,sel:'',day:''}};
let ED=null,RE=null;

/* ================= tiskopis ================= */
function ingCell(i,withUnit,showName){
  return (showName?`<div class="nm">${esc(i.name)}</div>`:'')+
    `<div class="q">${fmtNum(i.mnozstvi)}${withUnit?' '+esc(i.unit):''}</div>`+
    (i.datum&&!i.noDate?`<div class="dt">${fmtD(i.datum)}</div>`:'');
}
function gridHTML(slots,nExtra,mode,group){
  const scr=mode==='screen';
  const td=(s,inner)=>{
    const c=[scr&&s.kind!=='empty'?'b':'',s.kind==='free'?'free':''].filter(Boolean).join(' ');
    return `<td${c?` class="${c}"`:''}${scr&&s.kind!=='empty'?` data-i="${s.i}"`:''}>${inner}</td>`;
  };
  const row=(cls,label,fn)=>`<tr class="${cls}"><th class="lbl">${label}</th>${slots.map(s=>td(s,fn(s))).join('')}</tr>`;
  let h='';
  if(scr)h+=`<tr class="r-num"><th class="lbl"></th>${slots.map(s=>`<th class="num">${s.kind==='batch'?'míchání '+(s.i+1):(s.kind==='free'?'volný sloupec':'&nbsp;')}</th>`).join('')}</tr>`;
  h+=row('r-vyr','výrobek',s=>s.kind==='batch'
    ?`<div class="vn">${esc(s.b.vyrobek)}</div>`+(s.b.poznamka?`<div class="nm">${esc(s.b.poznamka)}</div>`:'')
    :(s.kind==='free'&&scr?'<div class="freebtn">＋ Přidat míchání</div>':''));
  h+=row('r-spo','datum spotřeby',s=>s.kind==='batch'?(s.b.spotreby||[]).map(d=>`<div class="sp">${fmtD(d)}</div>`).join(''):'');
  h+=row('r-fix','množství masa v kg',s=>s.kind==='batch'?`<div class="q">${fmtNum(s.b.kg)}</div>`:'');
  FIXED.filter(f=>!(group==='stripsy'&&HIDE_STRIPSY.indexOf(f.key)>=0)).forEach(f=>{
    h+=row('r-fix',f.label,s=>{if(s.kind!=='batch')return '';const i=s.info.fixed[f.key];return i?ingCell(i,f.key!=='voda',false):'';});
  });
  for(let r=0;r<nExtra;r++){
    h+=row('r-ext','',s=>{if(s.kind!=='batch')return '';const i=s.info.extras[r];return i?ingCell(i,true,true):'';});
  }
  h+=row('r-pod','podpis:',s=>s.kind==='batch'?`<div class="sg">${esc(s.b.masiroval)}</div>`+(s.b.autor?`<div class="nm">zapsal: ${esc(s.b.autor)}</div>`:''):'');
  return h;
}

// karta = jedno míchání (sloupec tiskopisu); jen použité suroviny, vždy v pořadí voda, sůl, nástřiky, danine, olej, další;
// řádky mají ve všech kartách stejnou výšku
const FIX_KRATKE={voda:'voda',sul:'jedlá sůl',n25:'nástřik 25%',n30:'nástřik 30%',danine:'danine',olej:'olej'};
function mRow(label,i,isVoda){
  if(!i)return `<span class="mc-row off"><span class="mc-l"><span class="mc-n">${esc(label)}</span></span><span class="mc-v"><b>–</b></span></span>`;
  // vlevo název suroviny a pod ním její datum spotřeby (když je zadané), vpravo množství
  return `<span class="mc-row"><span class="mc-l" title="${esc(label)}"><span class="mc-n">${esc(label)}</span>${i.datum&&!i.noDate?`<span class="mc-d">do ${fmtD(i.datum)}</span>`:''}</span><span class="mc-v"><b>${fmtNum(i.mnozstvi)} ${isVoda?'l':esc(i.unit)}</b></span></span>`;
}
function mcardHTML(b,info,idx){
  const c=barva(b.masiroval);
  let rows=FIXED.filter(f=>info.fixed[f.key]).map(f=>mRow(FIX_KRATKE[f.key],info.fixed[f.key],f.key==='voda')).join('');
  info.extras.forEach(i=>{rows+=mRow(i.name,i,false);});
  return `<button type="button" class="mcard" onclick="A.edit(${b.id})">
    <span class="mc-head"><span class="mc-top"><span class="mc-num">míchání ${idx+1}</span><span class="mc-kg">${fmtNum(b.kg)}<small> kg</small></span></span>
      <span class="mc-vyr">${esc(b.vyrobek)}</span>
      <span class="mc-sp">Spotřeba masa: <b>${(b.spotreby||[]).map(fmtD).join(', ')||'–'}</b></span>${b.poznamka?`<span class="mc-pozn">${esc(b.poznamka)}</span>`:''}</span>
    <span class="mc-rows">${rows}</span>
    <span class="mc-foot" style="background:${c[0]}"><span class="dot" style="background:${c[1]}"></span><span><b>${esc(b.masiroval)}</b>${b.autor?`<small>zapsal: ${esc(b.autor)}</small>`:''}</span></span>
  </button>`;
}
// žlutá karta = příprava míchání (rozpracované); visí vlevo před mícháními, dokud ji někdo neuzavře
// příprava je vidět jen na svém dni; která zůstala neuzavřená z minulých dní, ukáže se navíc na dnešku (aby nezapadla)
const pripList=(g,day)=>{const t=todayStr();return PRIP.filter(p=>p.skupina===g&&(p.datum===day||(day===t&&p.datum<t))).sort((a,b)=>b.id-a.id);};
const dKr=s=>{if(!jeDatum(s))return '';const p=s.split('-');return Number(p[2])+'. '+Number(p[1])+'.';};   // 21. 12.
const pripKdy=p=>{const d=new Date(p.vytvoreno||'');return isNaN(d)?'':d.getDate()+'. '+(d.getMonth()+1)+'. · ';};
const pripSlovo=n=>n===1?'příprava':(n<5?'přípravy':'příprav');
function pcardHTML(p){
  const info=splitBatch(p);
  let rows=FIXED.filter(f=>info.fixed[f.key]).map(f=>mRow(FIX_KRATKE[f.key],info.fixed[f.key],f.key==='voda')).join('');
  info.extras.forEach(i=>{rows+=mRow(i.name,i,false);});
  const sp=(p.spotreby||[]).map(fmtD).filter(Boolean).join(', ');
  return `<button type="button" class="mcard prip" onclick="A.prip(${p.id})">
    <span class="mc-head"><span class="mc-top"><span class="mc-num">příprava${p.datum!==S.day?' z '+dKr(p.datum):''}</span><span class="mc-kg">${p.kg>0?fmtNum(p.kg):'–'}<small> kg</small></span></span>
      <span class="mc-vyr">${esc(p.vyrobek)}</span>
      <span class="mc-sp${sp?'':' chybi'}">Spotřeba masa: <b>${sp||'doplnit'}</b></span>${p.poznamka?`<span class="mc-pozn">${esc(p.poznamka)}</span>`:''}</span>
    <span class="mc-rows">${rows}</span>
    <span class="mc-foot"><span class="dot"></span><span><b>${p.masiroval?esc(p.masiroval):'čeká na míchání'}</b><small>${pripKdy(p)}připravil: ${esc(p.autor)}</small></span></span>
  </button>`;
}
function viewTisk(){
  const cols=viewCols();
  const list=dayBatches(S.day,S.group);
  const sheets=Math.max(1,Math.ceil(list.length/SHEET));   // listy po 8 – stejně jako v tisku
  const preps=pripList(S.group,S.day);
  // na obrazovce nejdřív přípravy (žluté), pak míchání od nejnovějšího (hned za „Přidat míchání“); tisk zůstává 1, 2, 3… zleva a přípravy v něm nejsou
  const combo=preps.map(p=>({p:p})).concat(list.map((b,i)=>({i:i})).reverse());
  const maxStart=Math.max(0,Math.floor((combo.length-1)/cols)*cols);
  S.start=Math.min(Math.floor(Math.max(0,S.start)/cols)*cols,maxStart);
  const infos=list.map(splitBatch);
  const page=combo.slice(S.start,S.start+cols);
  const shown=page.filter(x=>!x.p).map(x=>x.i);
  const lo=shown.length?Math.min.apply(null,shown):0,hi=shown.length?Math.max.apply(null,shown):0;
  const isToday=S.day===todayStr();
  const kgSum=list.reduce((s,b)=>s+(+b.kg||0),0);
  let h=`<div class="daybar">
    <button type="button" class="ibtn" onclick="A.day(-1)" aria-label="Předchozí den">${ic('left',26)}</button>
    <input type="date" value="${S.day}" aria-label="Datum tiskopisu" onchange="A.setDay(this.value)">
    <button type="button" class="ibtn" onclick="A.day(1)" aria-label="Další den">${ic('right',26)}</button>
    ${isToday?'':`<button type="button" class="btn out" onclick="A.today()">${ic('kalendar')}Dnes</button>`}
    <div class="dayname">${esc(dayName(S.day))}${isToday?'<span class="pill">dnes</span>':''}</div>
    <span class="grow"></span>
    <button type="button" class="btn" onclick="A.print()">${ic('tisk')}Tisk</button>
  </div>`;
  h+='<div class="groups">'+Object.keys(GROUPS).map(g=>{
    const l=dayBatches(S.day,g),kg=l.reduce((s,b)=>s+(+b.kg||0),0),on=g===S.group,np=pripList(g,S.day).length;
    return `<button type="button" class="tile g-${g}" aria-pressed="${on}" onclick="A.group('${g}')"><span class="tt"><span class="gname">${GROUPS[g]}</span><span class="gmeta">${l.length} ${plural(l.length)} · ${fmtNum(kg)} kg${np?` · <b class="pripn">${np} ${pripSlovo(np)}</b>`:''}</span></span>${on?`<span class="check">${ic('save',20)}</span>`:''}</button>`;
  }).join('')+'</div>';
  h+=`<div class="pager">
    <button type="button" class="btn out" onclick="A.pg(-1)"${S.start<=0?' disabled':''}>${ic('left')}zpět</button>
    <div class="info">List ${Math.floor(hi/SHEET)+1} / ${sheets} · ${list.length?(shown.length?'míchání '+(lo+1)+'–'+(hi+1):'přípravy'):'zatím žádné míchání'}</div>
    <button type="button" class="btn out" onclick="A.pg(1)"${S.start+cols>=combo.length?' disabled':''}>další${ic('right')}</button>
  </div>`;
  h+=`<div class="cards g-${S.group}" style="grid-template-columns:${cols>1?'var(--addw) repeat('+cols+',minmax(0,1fr))':'1fr'}">
    <div class="addcol"><button type="button" class="addtile" onclick="A.add()">${ic('plus',44)}Přidat míchání<small>volný sloupec</small></button>
    <button type="button" class="addtile prip" onclick="A.pripAdd()">${ic('priprava',44)}Příprava míchání<small>dokončí se později</small></button></div>
    ${page.map(x=>x.p?pcardHTML(x.p):mcardHTML(list[x.i],infos[x.i],x.i)).join('')}
  </div>`;
  h+=`<p class="tot"><b>${GROUPS[S.group]} celkem: ${list.length} ${plural(list.length)}, ${fmtNum(kgSum)} kg.</b> Klepnutím do sloupce míchání upravíš, klepnutím na „Přidat míchání“ přidáš nové.${preps.length?' <span class="pripn">Žluté karty jsou přípravy na tento den – do výkazu, tisku ani součtu se nepočítají, dokud se neuzavřou.</span>':''}</p>`;
  return h;
}

/* ================= tisk ================= */
function printSheet(g,si,sheets,list){
  const part=list.slice(si*SHEET,si*SHEET+SHEET);
  const slots=[];
  for(let k=0;k<SHEET;k++){
    const b=part[k];
    slots.push(b?{kind:'batch',i:si*SHEET+k,b:b,info:splitBatch(b)}:{kind:'empty',i:si*SHEET+k});
  }
  const nExtra=Math.max.apply(null,[minExtra(g)].concat(slots.map(s=>s.info?s.info.extras.length:0)));
  return `<section class="psheet">
    <table class="phead"><tr>
      <td><span>druh dokumentu:</span><b>${DOC.druh}</b></td>
      <td class="c"><span>název dokumentu:</span><b>${DOC.nazev}</b></td>
      <td class="r"><span>číslo dokumentu:</span><b>${DOC.cislo}</b></td></tr></table>
    <div class="ptitle"><b>Denní výkaz masírování</b><span>Datum: <b style="font-size:11pt">${fmtD(S.day)}</b></span><span>${GROUPS[g]}${sheets>1?' · list '+(si+1)+' / '+sheets:''}</span></div>
    <table class="pt"><colgroup><col style="width:34mm">${slots.map(()=>'<col>').join('')}</colgroup>${gridHTML(slots,nExtra,'print',g)}</table>
    <div class="pfoot"><span>Účinnost od: <b>${DOC.od}</b></span><span>Vydání číslo: <b>${DOC.vydani}</b></span><span>Změna číslo: <b>${DOC.zmena}</b></span><span>účinnost změny: <b>${DOC.zmeny}</b></span></div>
  </section>`;
}
function renderPrint(){
  const gs=Object.keys(GROUPS).filter(g=>dayBatches(S.day,g).length);
  const use=gs.length?gs:[S.group];
  let h='';
  use.forEach(g=>{
    const list=dayBatches(S.day,g);
    const sheets=Math.max(1,Math.ceil(list.length/SHEET));
    for(let si=0;si<sheets;si++)h+=printSheet(g,si,sheets,list);
  });
  $('#print-root').innerHTML=h;
}

/* ================= historie ================= */
const DOW=['Ne','Po','Út','St','Čt','Pá','So'];
function mondayOf(str){const d=parseD(str);return addDays(str,-((d.getDay()+6)%7));}
function isoWeek(mon){const th=parseD(addDays(mon,3)),y0=new Date(th.getFullYear(),0,1);return Math.floor(Math.round((th-y0)/864e5)/7)+1;}
const dShort=d=>{const x=parseD(d);return DOW[x.getDay()]+' '+x.getDate()+'.'+(x.getMonth()+1)+'.';};
function viewHist(){
  const f=S.hist,cur=mondayOf(todayStr());
  if(!f.sel)f.sel=cur;
  const recNames=Array.from(new Set(BATCHES.map(b=>b.receptura).concat(RECS.map(r=>r.name)))).sort((a,b)=>a.localeCompare(b,'cs'));
  const data=f.rec?BATCHES.filter(b=>b.receptura===f.rec):BATCHES;
  const inWeek=mon=>data.filter(b=>b.datum>=mon&&b.datum<=addDays(mon,6));
  let h=`<div class="card"><div class="filters">
    <div class="f"><label for="h-rec">Receptura</label><select id="h-rec" onchange="A.hf(this.value)"><option value="">Všechny receptury</option>${recNames.map(n=>`<option value="${esc(n)}"${f.rec===n?' selected':''}>${esc(n)}</option>`).join('')}</select></div>
    <button type="button" class="btn out" onclick="A.hreset()">${ic('x')}Zrušit filtr</button><button type="button" class="btn sec" onclick="A.export()">${ic('excel')}Excel</button>
  </div></div>`;
  h+=`<div class="pager"><button type="button" class="btn out" onclick="A.hoff(1)" aria-label="Starší týdny">${ic('left')}starší</button><div class="info">Týdny</div><button type="button" class="btn out" onclick="A.hoff(-1)"${f.off<=0?' disabled':''} aria-label="Novější týdny">novější${ic('right')}</button></div><div class="weeks">`;
  for(let k=0;k<3;k++){
    const n=f.off+k,mon=addDays(cur,-7*n),l=inWeek(mon),kg=l.reduce((s,b)=>s+(+b.kg||0),0);
    const title=n===0?'Tento týden':(n===1?'Minulý týden':'Týden '+isoWeek(mon));
    const sun=addDays(mon,6);
    h+=`<button type="button" class="tile col" aria-pressed="${f.sel===mon}" onclick="A.hwk('${mon}')"><span class="wname">${title}</span><span class="gmeta">týden ${isoWeek(mon)} · ${fmtD(mon).slice(0,-5)} – ${fmtD(sun).slice(0,-5)}</span><span class="gmeta"><b style="color:var(--text)">${l.length}</b> míchání · ${fmtNum(kg)} kg</span></button>`;
  }
  h+='</div>';
  const wk=inWeek(f.sel);
  const days=Array.from(new Set(wk.map(b=>b.datum))).sort();
  if(!days.length)return h+`<div class="empty">${ic('kalendar',48)}V tomto týdnu zatím nic není</div>`;
  if(days.indexOf(f.day)<0)f.day=days[days.length-1];
  h+='<div class="days">'+days.map(d=>{
    const l=wk.filter(b=>b.datum===d),kg=l.reduce((s,b)=>s+(+b.kg||0),0);
    return `<button type="button" class="dtile" aria-pressed="${f.day===d}" onclick="A.hday('${d}')"><b>${dShort(d)}</b><small>${l.length} míchání · ${fmtNum(kg)} kg</small></button>`;
  }).join('')+'</div>';
  const l=wk.filter(b=>b.datum===f.day).sort((a,b)=>a.id-b.id);
  const kg=l.reduce((s,b)=>s+(+b.kg||0),0);
  h+=`<div class="dayhead"><span>${esc(dayName(f.day))}</span><span class="sum">${l.length} míchání · ${fmtNum(kg)} kg</span><button type="button" class="btn" onclick="A.openDay('${f.day}')">${ic('tiskopis')}Otevřít tiskopis</button></div><div class="cgrid">`;
  l.forEach(b=>{
    const ing=(b.ingredience||[]).map(i=>`<span><span>${esc(i.name)}</span><span><b>${fmtNum(i.mnozstvi)} ${esc(i.unit)}</b>${i.datum&&!i.noDate?' <small>do '+fmtD(i.datum)+'</small>':''}</span></span>`).join('');
    h+=`<button type="button" class="bcard" onclick="A.edit(${b.id})">
      <span class="bt"><b>${esc(b.vyrobek)}</b><span class="kg">${fmtNum(b.kg)} kg</span></span>
      <span class="bm"><span class="badge">${esc(GROUPS[b.skupina]||'')}</span>${esc(b.receptura)}</span>
      <span class="bm">Spotřeba: ${(b.spotreby||[]).map(fmtD).join(', ')||'—'} · Masíroval: ${esc(b.masiroval)}${b.autor?' · Zapsal: '+esc(b.autor):''}</span>
      ${b.poznamka?`<span class="bm"><i>${esc(b.poznamka)}</i></span>`:''}
      <span class="bi">${ing||'<i>bez surovin</i>'}</span></button>`;
  });
  return h+'</div>';
}

/* ================= suroviny ================= */
let SURL=[];
function viewSur(){
  const info=prazdny();   // název -> {dated:bool}; všechny suroviny ze seznamu kromě těch „bez data spotřeby“
  surList().forEach(x=>{info[x.name]={dated:!x.noDate};});
  const last=prazdny();
  BATCHES.slice().sort((a,b)=>a.datum<b.datum?-1:1).forEach(b=>(b.ingredience||[]).forEach(i=>{if(i.datum&&!i.noDate)last[i.name]={d:b.datum,r:b.receptura};}));
  SURL=Object.keys(info).filter(n=>info[n].dated).map(n=>({n:n,d:SDAT[n]||'',l:last[n]}));
  // vlastní pořadí (přetažením) má přednost; suroviny bez pořadí jdou na konec, mezi sebou podle data
  const podleData=(a,b)=>a.d&&b.d?(a.d<b.d?-1:(a.d>b.d?1:a.n.localeCompare(b.n,'cs'))):(a.d?-1:(b.d?1:a.n.localeCompare(b.n,'cs')));
  const por=n=>SPOR[n]!=null?SPOR[n]:Infinity;
  SURL.sort((a,b)=>por(a.n)-por(b.n)||podleData(a,b));
  const t=todayStr(),soon=addDays(t,7);
  let h=`<div class="card"><h2>Datum spotřeby surovin</h2><p class="hint">Datum, které se předvyplní při dalším míchání. Když přijde nová dodávka, přepiš ho tady. Pořadí si urovnáš přetažením za úchyt vlevo. <b style="color:var(--exp)">Červeně</b> je po datu spotřeby, <b style="color:var(--soon)">oranžově</b> zbývá do 7 dnů.</p>`;
  if(!SURL.length)return h+'<div class="empty">Zatím nejsou žádné suroviny.</div></div>';
  h+='<div class="surlist">';
  SURL.forEach((x,i)=>{
    const st=!x.d?'':(x.d<t?'exp':(x.d<=soon?'soon':''));
    const rest=x.d?Math.round((parseD(x.d)-parseD(t))/864e5):null;
    const dn=n=>n===1?'den':(n>=2&&n<=4?'dny':'dní');
    const note=!x.d?'datum není zadané':(rest<0?'po datu spotřeby o '+(-rest)+' '+dn(-rest):(rest===0?'dnes končí':'zbývá '+rest+' '+dn(rest)));
    const tag=st==='exp'?`<span class="stag">${ic('pozor',18)}po datu</span>`:(st==='soon'?'<span class="stag">brzy končí</span>':'');
    h+=`<div class="surrow ${st}" data-n="${esc(x.n)}"><button type="button" class="grip" aria-label="Přesunout: ${esc(x.n)} (šipkami nahoru a dolů)" title="Chyť a přetáhni" onkeydown="A.surKey(event,${i})">${ic('uchyt',22)}</button><div class="surn"><div class="sh"><b>${esc(x.n)}</b>${tag}</div><small>${note}${x.l?' · naposledy '+fmtD(x.l.d)+' ('+esc(x.l.r)+')':''}</small></div>
      <span class="dwrap${x.d?'':' prazdne'}"><input type="date" value="${esc(x.d)}" aria-label="Datum spotřeby: ${esc(x.n)}" onchange="A.surDate(this,this.value)"></span>${xBtn(`A.surDate(this,'')`,'Smazat datum')}</div>`;
  });
  return h+'</div></div>';
}

// přetahování za úchyt – myš i prst (pointer events), během tahu se řádky přeskupují živě
let DRAG=null;
async function surOrder(names){
  const old=Object.assign(prazdny(),SPOR),zmeny=[];
  names.forEach((n,p)=>{if(SPOR[n]!==p){SPOR[n]=p;zmeny.push({n:n,p:p});}});
  render();
  try{await ulozPoradi(zmeny);}
  catch(e){SPOR=old;render();toast('⚠ Pořadí se neuložilo. '+chyba(e));return;}
  if(zmeny.length)toast('✓ Pořadí uloženo.');
}
function dragStart(e,grip){
  if(e.button>0||DRAG)return;
  const row=grip.closest('.surrow'),list=row&&row.parentNode;if(!list)return;
  e.preventDefault();
  // posluchače na celé stránce: přesunutím řádku v DOM by se „chycení“ úchytu ztratilo
  const start=[...list.children].map(r=>r.dataset.n);
  DRAG={row:row,list:list,id:e.pointerId,x:e.clientX,y:e.clientY,start:start,raf:0};
  row.classList.add('drag');document.body.classList.add('tahne');
  const hit=()=>{
    const el=document.elementFromPoint(DRAG.x,DRAG.y),t=el&&el.closest('.surrow');
    if(!t||t===DRAG.row||t.parentNode!==list)return;
    const kids=[...list.children];
    list.insertBefore(DRAG.row,kids.indexOf(t)>kids.indexOf(DRAG.row)?t.nextSibling:t);
  };
  const scroll=()=>{   // u okraje obrazovky se stránka sama posouvá
    if(!DRAG)return;
    const nav=document.querySelector('.nav'),dole=nav&&getComputedStyle(nav).position==='fixed'&&nav.getBoundingClientRect().top>innerHeight/2?nav.offsetHeight:0;
    const v=DRAG.y<90?-14:(DRAG.y>innerHeight-dole-90?14:0);
    if(v){window.scrollBy(0,v);hit();}
    DRAG.raf=requestAnimationFrame(scroll);
  };
  const mv=ev=>{if(ev.pointerId!==DRAG.id)return;ev.preventDefault();DRAG.x=ev.clientX;DRAG.y=ev.clientY;hit();};
  const up=ev=>{
    if(ev.pointerId!==DRAG.id)return;
    document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);
    cancelAnimationFrame(DRAG.raf);
    row.classList.remove('drag');document.body.classList.remove('tahne');
    const names=[...list.children].map(r=>r.dataset.n),zmena=names.join('\n')!==start.join('\n');
    DRAG=null;CEKA=false;
    if(zmena)surOrder(names);else render();
  };
  document.addEventListener('pointermove',mv,{passive:false});document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
  DRAG.raf=requestAnimationFrame(scroll);
}
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest)return;
  const g=e.target.closest('.surrow .grip');if(g){dragStart(e,g);return;}
  const d=e.target.closest('#ed-rz.usp .rdl');if(d)dlDragStart(e,d);
});

/* ================= seznam surovin =================
   Uložený seznam (nastaveni.suroviny) + cokoli, co je v recepturách nebo v datech spotřeby a v seznamu zatím chybí.
   Dokud ho nikdo v Nastavení neuloží, sestaví se celý sám z receptur – nic se nemusí přepisovat ručně. */
function recLists(q){return q.ingByVyr?Object.keys(q.ingByVyr).map(k=>q.ingByVyr[k]||[]):[q.ingredience||[]];}
function surList(){
  const out=[],seen=prazdny();
  const add=(n,u,nd)=>{const k=normName(n||'');if(!k||seen[k])return;seen[k]=1;out.push({name:n,unit:u==='l'?'l':'kg',noDate:!!nd});};
  (SUR||[]).forEach(x=>add(x.name,x.unit,x.noDate));
  RECS.forEach(q=>recLists(q).forEach(l=>l.forEach(i=>add(i.name,i.unit,i.noDate))));
  Object.keys(SDAT).forEach(n=>add(n,'kg',false));
  return out;
}
const surFind=n=>surList().find(x=>normName(x.name)===normName(n));
const surUse=n=>{const k=normName(n);return RECS.filter(q=>recLists(q).some(l=>l.some(i=>normName(i.name)===k))).length;};
let SZL=[],SZ=null;
function nastTabs(){
  return `<div class="subtabs" role="tablist">${[['receptury','Receptury'],['suroviny','Seznam surovin'],['navod','Jak appka funguje']].map(t=>
    `<button type="button" class="stab" role="tab" aria-selected="${S.nast===t[0]}" onclick="A.nastTab('${t[0]}')">${t[1]}</button>`).join('')}</div>`;
}
function viewSeznam(){
  SZL=surList().sort((a,b)=>a.name.localeCompare(b.name,'cs'));
  let h=`<div class="card"><div class="cardhead"><h2>Seznam surovin</h2><button type="button" class="btn" onclick="A.szNew()">${ic('plus')}Přidat surovinu</button></div>
    <p class="hint">Všechny suroviny. Z tohoto seznamu se vybírá v recepturách a podle něj se plní záložka Suroviny. Klepnutím surovinu upravíš – přejmenování a změna jednotky se propíšou do receptur i do data spotřeby. Už uložená míchání zůstanou, jak byla zapsaná.</p>
    <div class="szlist">`;
  SZL.forEach((x,i)=>{const u=surUse(x.name);
    h+=`<button type="button" class="szrow" onclick="A.szEdit(${i})"><span class="szn"><b>${esc(x.name)}</b><small>${x.noDate?'bez data spotřeby · ':''}${u?'v '+u+' '+(u===1?'receptuře':'recepturách'):'zatím v žádné receptuře'}</small></span><span class="szu">${x.unit==='l'?'litry':'kg'}</span></button>`;});
  return h+(SZL.length?'':'<div class="empty">Zatím žádné suroviny.</div>')+'</div></div>';
}
function szHTML(){
  const pevna=SZ.orig&&FIXMAP[normName(SZ.orig)],u=SZ.orig?surUse(SZ.orig):0;
  return `<div class="panel small"><div class="ph"><h2>${SZ.orig?'Surovina':'Nová surovina'}</h2>${SZ.orig?`<span class="sub">${esc(SZ.orig)}</span>`:''}${xBtn('A.edClose()','Zavřít')}</div><div class="body">
  <div id="sz-err" class="err" style="display:none"></div>
  <div class="fld"><label for="sz-name">Název *</label><input type="text" id="sz-name" value="${esc(SZ.name)}"${pevna?' disabled':''} onkeydown="if(event.key==='Enter')A.szSave()">
    ${pevna?'<div class="hint">Tahle surovina má na tiskopisu pevný řádek, proto se nedá přejmenovat.</div>':''}</div>
  <div class="fld"><label for="sz-unit">Jednotka</label><select id="sz-unit"><option value="kg"${SZ.unit!=='l'?' selected':''}>kilogramy (kg)</option><option value="l"${SZ.unit==='l'?' selected':''}>litry (l)</option></select></div>
  <label class="chk"><input type="checkbox" id="sz-nd"${SZ.noDate?' checked':''}>Bez data spotřeby (jako voda) – nebude v záložce Suroviny a u míchání se k ní datum nezadává</label>
  ${u?`<p class="hint">Je v ${u} ${u===1?'receptuře':'recepturách'}, změna se propíše do všech.</p>`:''}
  </div><div class="foot"><button type="button" class="btn" onclick="A.szSave()">${ic('save')}Uložit surovinu</button><span class="sp2"></span><button type="button" class="btn out" onclick="A.edClose()">${ic('x')}Zrušit</button></div></div>`;
}
async function szSave2(){
  const pevna=SZ.orig&&FIXMAP[normName(SZ.orig)];
  const name=pevna?SZ.orig:$('#sz-name').value.trim().replace(/\s+/g,' '),unit=$('#sz-unit').value==='l'?'l':'kg',nd=$('#sz-nd').checked;
  if(!name){showErr('sz-err','Vyplň název suroviny.');return;}
  const L=surList(),old=SZ.orig;
  if(L.some(x=>normName(x.name)===normName(name)&&x.name!==old)){showErr('sz-err','Surovina „'+name+'“ už v seznamu je.');return;}
  const stejna=n=>old!=null&&normName(n)===normName(old);   // i když se v receptuře liší jen velikostí písmen
  const nL=L.map(x=>stejna(x.name)?{name:name,unit:unit,noDate:nd}:x);
  if(!old)nL.push({name:name,unit:unit,noDate:nd});
  // propsat do receptur (název, jednotka, bez data)
  const nR=clone(RECS);let vRec=0;
  if(old)nR.forEach(q=>{let z=false;recLists(q).forEach(l=>l.forEach(i=>{if(stejna(i.name)){i.name=name;i.unit=unit;if(nd)i.noDate=true;else delete i.noDate;z=true;}}));if(z)vRec++;});
  const bS=SUR,bR=RECS;
  busy(OKNO,true);
  try{
    if(vRec){RECS=nR;await saveRecs();}
    SUR=nL;await ulozNastaveni('suroviny',nL);
    if(old&&name!==old&&(SDAT[old]||SPOR[old]!=null)){   // datum spotřeby a pořadí přejdou na nový název
      await app(sb.from('suroviny_datumy').upsert([{nazev:name,datum:SDAT[old]||null,poradi:SPOR[old]!=null?SPOR[old]:null},{nazev:old,datum:null,poradi:null}]));
      if(SDAT[old]){SDAT[name]=SDAT[old];delete SDAT[old];}
      if(SPOR[old]!=null){SPOR[name]=SPOR[old];delete SPOR[old];}
    }
  }catch(e){SUR=bS;RECS=bR;busy(OKNO,false);showErr('sz-err',chyba(e));return;}
  closeOverlay();render();
  toast('✓ Surovina uložena.'+(vRec?' Změněno i v '+vRec+' '+(vRec===1?'receptuře':'recepturách')+'.':''));
}
// výběr suroviny do receptury: okno se seznamem a hledáním
const bezDiak=s=>normName(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
let SP=null;
function spOpen(){
  const have=RE.ing.map(x=>normName(x.name));
  const L=surList().sort((a,b)=>a.name.localeCompare(b.name,'cs'));
  const el=document.createElement('div');el.className='dpick';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Výběr suroviny');
  el.innerHTML=`<div class="dpbox spbox"><div class="dphead"><b>Přidat surovinu</b><small>Klepni na surovinu ze seznamu. Chybí? Přidej ji v Nastavení → Seznam surovin.</small></div>
    <input type="text" id="sp-q" placeholder="Hledat surovinu…" aria-label="Hledat surovinu" autocomplete="off">
    <div class="splist2">${L.map(x=>{const m=have.indexOf(normName(x.name))>=0;
      return `<button type="button" class="spi" data-n="${esc(x.name)}" data-q="${esc(bezDiak(x.name))}"${m?' disabled':''}><b>${esc(x.name)}</b><span>${m?'už je v receptuře':(x.unit==='l'?'litry':'kg')}</span></button>`;}).join('')}
      <div class="hint sp-nic" style="display:none">Nic nenalezeno.</div></div>
    <div class="dpfoot"><button type="button" class="btn out" data-a="x">${ic('x')}Zavřít</button></div></div>`;
  document.body.appendChild(el);SP=el;
  const q=el.querySelector('#sp-q');
  q.addEventListener('input',()=>{const t=bezDiak(q.value);let n=0;el.querySelectorAll('.spi').forEach(b=>{const ok=!t||b.dataset.q.indexOf(t)>=0;b.style.display=ok?'':'none';if(ok)n++;});el.querySelector('.sp-nic').style.display=n?'none':'';});
  el.addEventListener('click',e=>{
    const b=e.target.closest('.spi');
    if(b&&!b.disabled){const x=surFind(b.dataset.n);spClose();
      RE.ing.push({name:x.name,unit:x.unit,per100:'',fix:{},noDate:x.noDate});$('#re-ing').innerHTML=reIngHTML();
      const inp=document.querySelectorAll('#re-ing tbody tr:last-child input[type=text]')[0];if(inp)inp.focus();return;}
    if(e.target.closest('[data-a=x]')||e.target===el)spClose();
  });
  if(MYS.matches)setTimeout(()=>q.focus(),30);
}
function spClose(){if(SP){SP.remove();SP=null;}}
document.addEventListener('keydown',e=>{if(SP&&e.key==='Escape'){e.stopPropagation();spClose();}},true);

/* ================= Nastavení → Jak appka funguje (popis + audit) =================
   Při každé změně appky tenhle text aktualizovat (a datum/verzi nahoře). */
const NAVOD_STAV='20. 12. 2026 · appka verze 25 (nové míchání ve dvou krocích, dlaždice receptur)';
function viewNavod(){
  const L=surList(),sDat=L.filter(x=>!x.noDate).length,sZad=L.filter(x=>!x.noDate&&SDAT[x.name]).length;
  const dny=new Set(BATCHES.map(b=>b.datum)).size;
  const sec=(id,t,h)=>`<div class="card doc" id="nv-${id}"><h2>${t}</h2>${h}</div>`;
  const obsah=[['prehled','Přehled'],['tok','Jak je to provázané'],['prihlaseni','Přihlášení a hesla'],['tiskopis','Tiskopis'],['michani','Nové míchání a úprava'],
    ['tisk','Tisk A4'],['historie','Historie'],['suroviny','Suroviny – data spotřeby'],['nastaveni','Nastavení'],['data','Kde jsou data a jak jsou chráněná'],
    ['zarizeni','Počítač a tablet'],['audit','Audit – co funguje a co zatím ne'],['technika','Technické údaje pro údržbu']];
  let h=`<div class="card doc"><div class="cardhead"><h2>Jak appka funguje</h2><span class="nvstav">stav k ${NAVOD_STAV}</span></div>
    <p>Kompletní popis appky: co umí, jak co funguje a jak spolu jednotlivé části souvisí. Na konci je audit (co je ověřené a co appka zatím neumí) a technické údaje pro budoucí úpravy.</p>
    <div class="nvstat"><span><b>${BATCHES.length}</b> míchání v ${dny} dnech</span><span><b>${PRIP.length}</b> rozpracovaných příprav</span><span><b>${RECS.length}</b> receptur</span><span><b>${L.length}</b> surovin v seznamu</span><span><b>${sZad} / ${sDat}</b> surovin má zadané datum spotřeby</span></div>
    <nav class="nvobsah" aria-label="Obsah">${obsah.map((o,i)=>`<button type="button" onclick="document.getElementById('nv-${o[0]}').scrollIntoView({block:'start'})">${i+1}. ${o[1]}</button>`).join('')}</nav></div>`;

  h+=sec('prehled','1. Přehled',`
    <p>Online náhrada papírového tiskopisu <b>Z-D-01-05 Denní výkaz masírování</b>. Zapisuje se do ní každé míchání (masírování) masa: receptura, výrobek, množství masa, data spotřeby masa i všech surovin a kdo míchal. Appka sama spočítá množství surovin podle receptury a vytiskne tiskopis A4 ve stejné podobě jako papírový.</p>
    <ul><li>Běží v prohlížeči na adrese <b>comrico.github.io/masirovani</b> – na tabletu i na počítači, nic se neinstaluje.</li>
    <li>Všechna zařízení vidí stejná data ve stejnou chvíli (co se zapíše na tabletu, hned se objeví na počítači).</li>
    <li>Vlevo nahoře logo Comrico. Hlavní menu: <b>Tiskopis</b> (dnešní práce), <b>Historie</b> (dohledání), <b>Suroviny</b> (data spotřeby), <b>Nastavení</b> (receptury, seznam surovin, hesla, zálohy – pod druhým heslem) a <b>Odhlásit</b>.</li></ul>`);

  h+=sec('tok','2. Jak je to provázané',`
    <div class="nvtok"><span>Seznam surovin</span><i>→</i><span>Receptury</span><i>→</i><span>Nové míchání</span><i>→</i><span>Tiskopis · Tisk · Historie · Excel</span></div>
    <ol><li><b>Seznam surovin</b> (Nastavení) je jediné místo, kde se surovina zakládá a pojmenovává. Určuje název, jednotku (kg / l) a jestli má datum spotřeby.</li>
    <li><b>Receptura</b> si suroviny bere jen ze seznamu (okno „přidat surovinu“) a ke každé určí množství na 100 kg masa, případně pevné dávky.</li>
    <li><b>Nové míchání</b>: vybereš recepturu a zadáš kg masa → appka spočítá suroviny. Data spotřeby surovin předvyplní ze záložky <b>Suroviny</b>.</li>
    <li>Po uložení se míchání objeví na <b>Tiskopisu</b> (a v tisku, Historii a Excelu). Datum suroviny zadané v <b>novém</b> míchání se propíše zpět do záložky Suroviny jako nové výchozí. Při <b>úpravě</b> už uloženého míchání se propíše jen to datum, které jsi právě změnil – oprava poznámky ve starém míchání tak výchozí data nepřepíše.</li>
    <li>Uložené míchání si drží <b>vlastní kopii</b> surovin, množství a dat. Pozdější úprava receptury nebo přejmenování suroviny už zapsaná míchání nezmění – výkaz zůstává takový, jaký byl v den zápisu.</li></ol>
    <p>Přejmenování suroviny v seznamu se propíše do všech receptur i do záložky Suroviny (datum i pořadí jdou s ní). Seznam se navíc sám doplňuje o suroviny, které jsou v recepturách nebo mají datum, ale v seznamu ještě nejsou.</p>`);

  h+=sec('prihlaseni','3. Přihlášení a hesla',`
    <ul><li><b>Heslo do appky</b> – společné pro všechny, zadává se jednou ráno na každém zařízení. Platí do půlnoci. Po půlnoci appka sama odhlásí (ne uprostřed rozepsaného míchání – počká, až se okno zavře) a ráno se zeptá znovu. Hlídá to i <b>databáze</b>: přihlášení z předchozího dne přestane uznávat (rozepsané míchání jde dopsat do 3:00 ráno).</li>
    <li>Když přihlášení vyprší uprostřed práce (nový den, změněné heslo), objeví se okno s heslem <b>nad</b> rozepsaným oknem – po přihlášení rozepsané míchání zůstane a stačí ho uložit znovu.</li>
    <li><b>Heslo do Nastavení</b> – druhé, rozdílné heslo. Chrání receptury, seznam surovin, hesla a nahrávání souborů. Po zadání zůstane odemčeno 10 minut (každá další akce dobu prodlouží), pak se Nastavení samo zamkne.</li>
    <li>Žádná jména ani e-maily – kdo míchal a kdo zapsal, se vybírá u každého míchání.</li>
    <li>Hesla se mění v Nastavení → Receptury → Hesla (aspoň 8 znaků, musí být rozdílná – hlídá to i databáze). Po změně hesla do appky se <b>všechna zařízení hned odhlásí</b> a zeptají se na nové; po změně hesla do Nastavení se Nastavení zamkne. Změna hesla se zapíše do historie změn. Heslo jde změnit jen tudy, jinou cestou ho databáze změnit nedovolí.</li>
    <li>Úplně první spuštění ukázalo okno pro nastavení obou hesel – jde to jen jednou.</li>
    <li><b>Odhlásit</b> (červeně dole v menu) odhlásí hned <b>jen toto zařízení</b> (ostatní zůstanou přihlášená) a zamkne i Nastavení. Data zmizí z paměti stránky – bez nového přihlášení nejde nic zobrazit ani vytisknout.</li>
    <li>Nastavení se po 10 minutách zamkne, i když je otevřené okno receptury – rozepsaná receptura zůstane, jen si uložení znovu vyžádá heslo.</li></ul>`);

  h+=sec('tiskopis','4. Tiskopis',`
    <ul><li>Nahoře datum dne: šipky o den zpět / vpřed, kalendář a tlačítko <b>Dnes</b>. Vpravo <b>Tisk</b>.</li>
    <li>Dvě skupiny: <b>Ostatní výrobky</b> (modrá) a <b>Stripsy</b> (červená), u každé počet míchání a kg masa za den. Klepnutím se přepíná.</li>
    <li>Každé míchání je jedna karta (= jeden sloupec papírového tiskopisu). <b>Nejnovější je vlevo</b>, hned za tlačítkem „Přidat míchání“.</li>
    <li>Karta: číslo míchání a kg masa, název výrobku (vždy na 2 řádky), <b>Spotřeba masa</b> zeleně na třetím řádku, poznámka, pak jen <b>použité</b> suroviny – vždy v pořadí voda, jedlá sůl, nástřik 25 %, nástřik 30 %, danine, olej, další. Pod názvem suroviny její datum spotřeby. Dole kdo masíroval a kdo zapsal (barva podle pořadí člověka v seznamu jmen).</li>
    <li>Řádky mají ve všech kartách stejnou výšku, aby se daly porovnávat. Na počítači se karty natáhnou na výšku obrazovky.</li>
    <li>Když je míchání víc, než se vejde, listuje se tlačítky <b>zpět / další</b>. Údaj „List 1 / 2“ odpovídá tištěným listům (8 míchání na list).</li>
    <li>Klepnutím na kartu se míchání otevře k úpravě.</li>
    <li>Pod tlačítkem „Přidat míchání“ je žluté <b>Příprava míchání</b>. <b>Žluté karty</b> jsou rozpracované přípravy: visí úplně vlevo před mícháními, ve své skupině a <b>jen na dni, na který jsou nachystané</b> (příprava na zítřek dnes vidět není). Přípravu, kterou v její den nikdo neuzavřel, ukáže appka navíc na dnešku s označením „příprava z 19. 12.“, aby nezapadla. U skupiny je vidět počet příprav zobrazeného dne. Do počtu míchání, součtu kg, tisku, Historie ani Excelu se nepočítají.</li></ul>`);

  h+=sec('michani','5. Nové míchání a úprava',`
    <p>Tlačítko <b>Přidat míchání</b> otevře okno ve skupině, která je právě vybraná (u Stripsů červené). Datum masírování se předvyplní podle zobrazeného dne.</p>
    <p><b>Ostatní výrobky mají okno ve dvou krocích</b> (nahoře je vidět, ve kterém jsi, a dá se mezi nimi přepínat – nic vyplněného se neztratí):</p>
    <ul><li><b>Krok 1 – Receptura a výrobek:</b> datum masírování a všechny receptury skupiny jako <b>dlaždice</b>. Nahoře je rámeček <b>Oblíbené</b>, pod ním ostatní receptury. Klepnutí recepturu vybere. Když má receptura <b>víc výrobků</b> (na dlaždici je jejich počet), rozbalí se hned pod jejím řádkem dlaždice výrobků a jeden se vybere; receptura s jedním výrobkem je hotová jedním klepnutím. Dole je <b>Další krok</b> – jde zmáčknout, až je vybraná receptura i výrobek, a vedle něj appka píše, co je vybráno nebo co ještě chybí.</li>
    <li><b>Uspořádat</b> (tlačítko vpravo nad dlaždicemi): zapne přetahování. Dlaždice jde přesouvat mezi sebou (pořadí) a do rámečku Oblíbené nebo z něj ven. Ukládá se samo po každém přesunu, platí <b>pro všechna zařízení</b> a nechce heslo do Nastavení. Tlačítkem <b>Hotovo</b> se přetahování vypne; dokud je zapnuté, klepnutí nic nevybírá, takže se nic nepřesune omylem. Hvězdy v Nastavení ukazují totéž.</li>
    <li><b>Krok 2 – Maso, kdo míchal, suroviny:</b> nahoře řádek s vybranou recepturou, výrobkem a dnem a tlačítkem <b>Změnit</b> (vrátí do kroku 1); pod ním vše popsané níže a <b>Uložit míchání</b>.</li>
    <li>Úprava hotového míchání a otevřená příprava se otevřou rovnou v kroku 2. Stejné dva kroky má i nová příprava míchání.</li>
    <li><b>Stripsy zůstávají na jedné stránce</b> (mají jen pár receptur): dlaždice receptur a pod nimi hned maso, kdo míchal a suroviny.</li></ul>
    <ol><li><b>Receptura</b> – nabízí jen receptury dané skupiny. U <b>Stripsů</b> jedno klepnutí na dlaždici vybere recepturu i výrobek (výběr výrobku se ukáže, jen když jich má receptura víc).</li>
    <li><b>Výrobek</b> – když má receptura jen jeden, doplní se sám.</li>
    <li><b>Maso</b>: datum spotřeby masa (až 3 data; u nového míchání se předvyplní z posledního míchání stejné receptury) a množství masa v kg. Tlačítka s <b>oblíbenými množstvími</b> receptury (nastavují se v receptuře) a vedle pole na jiné množství; Stripsy bez vlastních množství mají 100 a 150 kg.</li>
    <li><b>Kdo míchal</b>: Masíroval a Autor záznamu – výběr ze seznamu jmen, předvyplní se podle posledního míchání; „Jiné jméno…“ dovolí napsat jiné.</li>
    <li><b>Suroviny</b> se spočítají samy: množství na 100 kg × kg masa ÷ 100, zaokrouhleno na 2 desetinná místa (polovina dolů, 0,195 → 0,19). Když má receptura pro přesně toto množství <b>pevnou dávku</b>, použije se ta (zelené upozornění). Data spotřeby surovin se předvyplní ze záložky Suroviny, u surovin „bez data“ (voda) se nezadávají.</li>
    <li>Má-li receptura nastavenou sůl pro nesolenou surovinu, objeví se zaškrtávátko <b>Nesolená surovina</b> – sůl se pak počítá podle této hodnoty.</li>
    <li>Poznámka k dávkování z receptury se ukáže nad surovinami hned po výběru receptury. Vlastní <b>Poznámka</b> k míchání je volitelná.</li>
    <li>Když receptura (nebo výrobek) staršího míchání už v Nastavení neexistuje, appka to napíše, suroviny nechá, jak byly zapsané, a <b>nedovolí změnit kg</b> – neuměla by suroviny přepočítat. Ostatní údaje upravit jde.</li></ol>
    <ul><li><b>Uložit</b> jde, jen když je vyplněno vše s hvězdičkou; appka napíše, co chybí.</li>
    <li>Když se uložení nepovede (třeba vypadne Wi-Fi), okno zůstane otevřené a nic se neztratí – stačí zkusit znovu. Během ukládání jsou tlačítka okna zamčená, aby se nedalo omylem smazat nebo zavřít.</li>
    <li><b>Smazat</b> míchání ho odstraní z výkazu, ale v databázi i v historii změn zůstane (nic se nemaže natrvalo).</li>
    <li>Na tabletu se datum vybírá rolovacím kolečkem (den – měsíc – rok, měsíc jako „Leden – 01“).</li></ul>
    <h3>Příprava míchání (rozpracované míchání)</h3>
    <p>Slouží k tomu, aby se míchání dalo nachystat předem – třeba den dopředu – a dokončil ho ten, kdo opravdu míchá.</p>
    <ol><li>Žluté tlačítko <b>Příprava míchání</b> otevře okno jako u nového míchání (u Ostatních výrobků ve stejných dvou krocích). Jako první se vybírá <b>den, na který příprava je</b>: rychlá tlačítka <b>Dnes</b> a <b>Zítra</b>, vedle pole na jiné datum (třeba za týden). Předvybraný je zobrazený den; den v minulosti zadat nejde.</li>
    <li>Povinný je jen <b>den, receptura, výrobek a autor záznamu</b>. Datum spotřeby masa, množství masa a kdo míchal můžou zůstat prázdné (datum spotřeby masa se tu nepředvyplňuje). Místo „Uložit míchání“ je tu <b>Uložit přípravu</b>.</li>
    <li>Po uložení appka zůstane na zobrazeném dni. Když je příprava na jiný den, napíše to („uložena na zítra 21. 12.“) a karta se ukáže až po přepnutí na ten den.</li>
    <li>Příprava pak na svém dni visí jako <b>žlutá karta</b> vlevo – je na ní výrobek, množství masa (když je zadané, i spočítané suroviny), „Spotřeba masa: doplnit“, kdo a kdy ji připravil.</li>
    <li>Kdokoli ji později otevře: appka přepočítá suroviny podle aktuální receptury a doplní <b>aktuální data spotřeby surovin</b> ze záložky Suroviny. Datum masírování se předvyplní dnem přípravy (u neuzavřené z minulých dní dneškem) a jde změnit stejnými tlačítky Dnes / Zítra.</li>
    <li><b>Uložit míchání</b> (po doplnění všeho s hvězdičkou) z přípravy udělá běžné míchání – zařadí se jako nejnovější sloupec toho dne a žlutá karta zmizí na všech zařízeních. Od té chvíle je na tisku, v Historii i v Excelu.</li>
    <li><b>Uložit přípravu</b> jen uloží doplněné údaje a nechá ji dál rozpracovanou – změnou dne se tak dá přesunout na jiný den. <b>Smazat</b> přípravu odstraní (v historii změn zůstane).</li></ol>`);

  h+=sec('tisk','6. Tisk A4',`
    <ul><li>Tlačítko <b>Tisk</b> vytiskne tiskopis zobrazeného dne – všechny skupiny, které ten den mají míchání, každou na vlastní list(y).</li>
    <li>Podoba odpovídá papírovému tiskopisu: hlavička (druh dokumentu Záznam (Z), název, číslo Z-D-01-05), datum, sloupce míchání 1, 2, 3… zleva, řádky výrobek, datum spotřeby, množství masa, pevné řádky (voda v litrech, jedlá sůl, nástřik 25 %, nástřik 30 %, danine, rostlinný olej), další suroviny a podpis; patička účinnost od 1.1.2010, vydání 2, změna 1, účinnost změny 31.7.2020.</li>
    <li>Na jeden list se vejde 8 míchání, další jdou na další list. Rozpracované přípravy (žluté karty) se netisknou.</li>
    <li>U Stripsů nemají sůl, nástřik 25 %, danine a olej pevný řádek – když je receptura použije, jsou mezi dalšími surovinami.</li>
    <li>Pořadí v tisku je vždy 1, 2, 3… zleva (obrácené pořadí „nejnovější vlevo“ platí jen na obrazovce).</li></ul>`);

  h+=sec('historie','7. Historie',`
    <ul><li>Filtr podle receptury, tři týdny vedle sebe (tento, minulý, starší – listuje se „starší / novější“), u každého počet míchání a kg.</li>
    <li>Po výběru týdne dny, které mají záznam, a pod nimi karty míchání se všemi surovinami, množstvími a daty spotřeby.</li>
    <li><b>Otevřít tiskopis</b> skočí na Tiskopis daného dne (odtud jde i vytisknout). Klepnutím na kartu se míchání otevře k úpravě.</li>
    <li><b>Excel</b> stáhne všechny záznamy (viz Nastavení → Data).</li></ul>`);

  h+=sec('suroviny','8. Suroviny – data spotřeby',`
    <ul><li>Všechny suroviny ze Seznamu surovin, které mají datum spotřeby (bez vody a dalších „bez data“), i ty, které ještě nejsou v žádné receptuře.</li>
    <li>Datum, které tu je, se <b>předvyplní při dalším míchání</b>. Když přijde nová dodávka, přepíše se tady (nebo přímo v míchání – pak se sem propíše samo).</li>
    <li><b>Červeně</b> = po datu spotřeby, <b>oranžově</b> = zbývá do 7 dnů. U každé suroviny je i kdy a v jaké receptuře byla naposledy použita.</li>
    <li>Pořadí se urovná přetažením za úchyt vlevo (na počítači i šipkami na klávesnici). Pořadí je <b>společné pro všechna zařízení</b>. Suroviny bez pořadí jsou na konci, seřazené podle data.</li>
    <li>Křížek smaže datum suroviny.</li>
    <li>Na velké obrazovce ve dvou sloupcích.</li></ul>`);

  h+=sec('nastaveni','9. Nastavení',`
    <p>Vstup chrání heslo do Nastavení. Nahoře záložky <b>Receptury</b>, <b>Seznam surovin</b> a <b>Jak appka funguje</b>.</p>
    <h3>Receptury</h3>
    <ul><li>Receptury podle skupin; hvězda = oblíbená (v novém míchání je v rámečku Oblíbené). Oblíbené a pořadí dlaždic jde měnit i přímo v novém míchání tlačítkem Uspořádat.</li>
    <li>Úprava receptury: název, skupina na tiskopisu, podskupina (píše se malým písmem na dlaždici receptury a určuje výchozí pořadí dlaždic), poznámka k dávkování, sůl pro nesolenou surovinu, seznam výrobků, oblíbená množství masa, suroviny.</li>
    <li><b>Oblíbená množství masa</b> (např. 60, 80, 220 kg) – při zadání míchání se nabídnou jako tlačítka; suroviny se přepočtou podle „Na 100 kg“. Liší se od pevné dávky: pevná dávka určuje přesná čísla surovin pro dané kg, oblíbené množství je jen rychlá volba.</li>
    <li>Suroviny se přidávají tlačítkem <b>přidat surovinu</b> – otevře okno se seznamem všech surovin a hledáním (stačí psát bez háčků). Název, jednotka a „bez data“ se berou ze Seznamu surovin. Vyplňuje se množství na 100 kg a případně <b>pevné dávky</b> (přesné množství pro dané kg masa, např. 100 a 150 kg).</li>
    <li>„Každý výrobek má vlastní suroviny“ – když se výrobky jedné receptury liší složením.</li>
    <li>Smazání receptury nemění už uložená míchání.</li></ul>
    <h3>Seznam surovin</h3>
    <ul><li>Všechny suroviny s jednotkou a počtem receptur, kde jsou. Klepnutím úprava názvu, jednotky a „bez data spotřeby“; <b>Přidat surovinu</b> založí novou (dvakrát stejný název nejde).</li>
    <li>Změna se propíše do všech receptur a do záložky Suroviny. Už uložená míchání zůstanou, jak byla zapsaná.</li>
    <li>Šest pevných řádků tiskopisu (voda, jedlá sůl, nástřik 25 %, nástřik 30 %, danine, olej) přejmenovat nejde – tiskopis je podle názvu řadí do pevných řádků. Jednotku a „bez data“ změnit jde.</li></ul>
    <h3>Další části (pod Recepturami)</h3>
    <ul><li><b>Záloha receptur</b> – uloží receptury a oblíbené do souboru; načtení ze souboru (pod heslem) stávající receptury přepíše. Soubor se při načtení kontroluje; poškozený nebo podezřelý se odmítne celý.</li>
    <li>Receptura: dva výrobky nesmí mít stejný název; když je vyplněná „Sůl pro nesolenou surovinu“, musí být mezi surovinami Jedlá sůl (jinak by zaškrtnutí nic nezměnilo).</li>
    <li><b>Data</b> – Export do Excelu: všechna míchání, každá surovina ve vlastním sloupci s množstvím a datem spotřeby.</li>
    <li><b>Hesla</b> – změna hesla do appky a do Nastavení.</li>
    <li><b>Převod dat ze staré appky</b> – načte soubor ze zařízení, kde se dřív zapisovalo jen do prohlížeče (míchání, data surovin, receptury, oblíbené). Převod <b>jen přidává</b>: míchání, která už online jsou, se nezdvojí ani nepřepíšou; data surovin se doplní jen tam, kde online žádné není; receptury ze souboru stávající přepíšou (appka se předem zeptá).</li></ul>`);

  h+=sec('data','10. Kde jsou data a jak jsou chráněná',`
    <ul><li>Data jsou v online databázi (Supabase, servery ve Frankfurtu). Samotná stránka žádná data neobsahuje – bez hesla z ní nic nevyčteš.</li>
    <li>Práva hlídá <b>databáze</b>, ne jen stránka: heslo do appky smí číst a zapisovat míchání, přípravy a data surovin a uložit uspořádání dlaždic receptur (pořadí a oblíbené); heslo do Nastavení navíc receptury, seznam surovin a hesla.</li>
    <li><b>Nic se nemaže natrvalo.</b> Smazané míchání i smazaná příprava jsou jen označené jako smazané.</li>
    <li><b>Přípravy</b> jsou uložené zvlášť od míchání (vlastní tabulka), proto se nemůžou dostat do výkazu ani tisku. Uzavření přípravy a zápis míchání proběhne v databázi jedním krokem – nemůže se stát, že by vzniklo míchání a příprava zůstala viset. Přípravy jsou v historii změn i v noční záloze.</li>
    <li><b>Historie změn</b>: databáze si ke každé změně sama zapíše kdy, kterým heslem (appka / nastavení) a jak to vypadalo před a po. Dá se tak dohledat každá úprava výkazu.</li>
    <li><b>Databáze kontroluje i tvar dat</b>: skupina jen Ostatní / Stripsy, kg větší než nula, data spotřeby jen jako skutečná data, rozumné délky textů. Co neodpovídá, neuloží. Appka navíc všechno, co z databáze nebo ze souboru přijde, před zobrazením srovná do známého tvaru – poškozený záznam ji neshodí a nemůže do stránky vložit cizí kód.</li>
    <li><b>Noční záloha</b>: každou noc ve 2:30 se do soukromého úložiště uloží soubor za daný den – všechna míchání, přípravy, receptury, seznamy a data surovin a k tomu historie změn za posledních 8 dní (starší historie je v dřívějších souborech a celá zůstává v databázi).</li>
    <li><b>Živé obnovování</b>: změna z jednoho zařízení se na ostatních ukáže hned. Po probuzení tabletu a po výpadku Wi-Fi se data načtou znovu.</li>
    <li>Když dvě zařízení upravují <b>stejné</b> míchání ve stejnou chvíli, platí to, co se uložilo později (obě verze jsou v historii změn).</li>
    <li>Bez internetu se nic neuloží – appka to vždy napíše a rozepsané okno nechá otevřené.</li></ul>`);

  h+=sec('zarizeni','11. Počítač a tablet',`
    <ul><li><b>Počítač s myší</b>: kompaktní vzhled, menší písmo, víc karet vedle sebe (až 6), menu vlevo, výběr data klasickým kalendářem.</li>
    <li><b>Tablet / dotyk</b>: velké prvky na prst, menu dole, výběr data rolovacím kolečkem, přetahování surovin prstem.</li>
    <li>Appka to pozná sama podle toho, jestli má zařízení myš.</li></ul>`);

  h+=sec('audit','12. Audit – co funguje a co zatím ne',`
    <h3>Ověřeno (19. 12. 2026 – na zkušebních datech a kontrolou v databázi)</h3>
    <ul class="nvok"><li>Přihlášení heslem do appky a odemčení Nastavení druhým heslem; práva hlídá databáze.</li>
    <li>Zápis, úprava a smazání míchání; přepočet surovin, pevné dávky; uložené míchání drží svá data.</li>
    <li><b>Stripsy – receptury jako dlaždice</b> (přidáno 19. 12.): v novém míchání Stripsů místo rozbalovacího seznamu dlaždice receptur; klepnutí vybere recepturu, doplní výrobek a nabídne množství masa. Ověřeno na počítači i v zobrazení tabletu.</li>
    <li><b>Oblíbená množství masa</b> (přidáno 19. 12.): přidání a odebrání v receptuře, stejné množství dvakrát nejde, řazení od nejmenšího, uložení s recepturou. V novém míchání se po výběru receptury nabídnou jako tlačítka a suroviny se přepočtou (zkouška 60 / 80 / 220 kg: voda 17 l na 100 kg → 13,6 l při 80 kg, 37,4 l při 220 kg). Napsané jiné množství tlačítko odznačí. Stripsy bez vlastních množství nabízejí 100 a 150 kg. Ověřeno na počítači i v zobrazení tabletu.</li>
    <li>Tiskopis: nejnovější vlevo, jen použité suroviny, stejná výška řádků, Spotřeba masa na 3. řádku.</li>
    <li>Tisk A4 shodný s původní appkou (porovnáno při úpravách vzhledu).</li>
    <li>Suroviny: data, barvy, společné pořadí přetažením (myš i dotyk v napodobení tabletu).</li>
    <li>Seznam surovin: přidání, přejmenování s propsáním do receptur a dat, ochrana pevných řádků, výběr suroviny do receptury z okna.</li>
    <li>Přejmenování „Sůl kuchyňská“ → „Jedlá sůl“ v databázi (receptury, datum, pořadí).</li>
    <li>Noční záloha – první běh spuštěný ručně proběhl v pořádku; automaticky poprvé v noci na 20. 12.</li>
    <li>Rozdělení vzhledu počítač / tablet, rolovací výběr data, bez chyb v konzoli.</li></ul>
    <h3>Nové míchání ve dvou krocích – 20. 12. 2026 (verze 25)</h3>
    <ul class="nvok"><li>Krok 1: všechny receptury Ostatních výrobků jako dlaždice, receptura s více výrobky rozbalí výrobky pod svým řádkem a pořadí dlaždic se tím nerozhodí; bez receptury, výrobku nebo data appka do kroku 2 nepustí a napíše proč.</li>
    <li>Krok 2: stejná pole jako dřív. Přepínání mezi kroky tam i zpět nic neztratí (množství masa, data spotřeby, poznámka, suroviny). Uložené míchání má stejné údaje jako ve verzi 24.</li>
    <li>Úprava míchání a otevřená příprava se otevírají v kroku 2; „Změnit“ ukáže krok 1 s vybranou recepturou a výrobkem. Míchání se smazanou recepturou ji v kroku 1 ukáže jako dlaždici „smazaná receptura“ a jde dál upravit.</li>
    <li>Uspořádat: přesun mezi dlaždicemi, do Oblíbených, ven z Oblíbených, do prázdného rámečku; uloží se po každém přesunu, po znovuotevření drží. Když se uložení nepovede, dlaždice se vrátí a appka to napíše. Změna z jiného zařízení se v otevřeném kroku 1 ukáže hned.</li>
    <li>Databáze: uspořádání jde uložit běžným heslem do appky; receptury, seznam jmen a seznam surovin dál jen heslem do Nastavení (ověřeno zkouškou přímo v databázi, i pokus přepsat receptury přes uspořádání byl odmítnut).</li>
    <li>Přejmenování receptury v Nastavení jí nechá místo v pořadí dlaždic; smazaná z pořadí zmizí.</li>
    <li>Stripsy beze změny. Tisk A4, tiskopis, Historie a Suroviny jsou bajt po bajtu stejné jako ve verzi 24. Vyzkoušeno na počítači i v zobrazení tabletu, i se záměrně poškozenými daty.</li></ul>
    <h3>Příprava míchání má svůj den – 20. 12. 2026 (verze 24)</h3>
    <ul class="nvok"><li>Výběr dne tlačítky Dnes / Zítra i polem na jiné datum (na tabletu kolečkem); bez dne a s dnem v minulosti appka přípravu neuloží.</li>
    <li>Příprava na zítřek ani na den za týden není dnes vidět a je vidět po přepnutí na svůj den; počet příprav u skupiny platí pro zobrazený den. Po uložení appka zůstává na zobrazeném dni a napíše, kam se příprava uložila.</li>
    <li>Neuzavřená příprava z minulého dne se ukáže na dnešku s označením, odkud je; jde uzavřít nebo přesunout na jiný den.</li>
    <li>Uzavření přípravy na zítřek založí míchání se zítřejším datem. Přípravy zapsané před touto změnou mají den, kdy vznikly.</li>
    <li>Tisk A4, Historie a Suroviny jsou bajt po bajtu stejné jako ve verzi 23, i když přípravy existují.</li></ul>
    <h3>Příprava míchání – 20. 12. 2026 (verze 23)</h3>
    <ul class="nvok"><li>Nová příprava (Ostatní i Stripsy): povinná jen receptura, výrobek a autor; špatně napsané množství appka odmítne; prázdné množství projde.</li>
    <li>Žlutá karta vlevo před mícháními, na počítači i v zobrazení tabletu; řádky karet zůstaly ve stejné výšce. (Od verze 24 je vidět jen na svém dni.)</li>
    <li>Uzavření: bez data spotřeby masa, množství a jména appka míchání neuloží; po doplnění vznikne míchání jako poslední sloupec dne, příprava zmizí, data spotřeby surovin jsou ta aktuální.</li>
    <li>Uložení přípravy znovu, smazání, příprava přidaná nebo uzavřená z jiného zařízení (živě), příprava, kterou mezitím uzavřel někdo jiný, vypršené přihlášení během ukládání (okno zůstane, po přihlášení se uloží).</li>
    <li><b>Tisk A4, Historie i Suroviny jsou bajt po bajtu stejné</b> jako ve verzi 22 – i když přípravy existují.</li>
    <li>Databáze: bez přihlášení přípravy nejdou číst ani zapsat, natrvalo smazat nejdou nikomu, špatný tvar dat odmítne, uzavření proběhne spolu s uložením míchání, vše se zapisuje do historie změn (zkoušky v databázi se vrátily zpět, živá data beze změny).</li>
    <li>Opraveno při tom: opakované uložení nového míchání po výpadku spojení už nemůže založit totéž míchání dvakrát.</li></ul>
    <h3>Audit bezpečnosti a funkčnosti – 19. 12. 2026 (verze 22)</h3>
    <p>Prošlo se všechno: práva v živé databázi, přístup zvenku bez hesla, úložiště a tajné klíče, zálohy, celý kód (nezávislá kontrola řádek po řádku) a funkce na zkušebních datech. Každý nález byl ověřen, opraven a přezkoušen; tisk A4 je po opravách bajt po bajtu stejný jako před nimi.</p>
    <ul class="nvok"><li><b>Bez hesla se z databáze nedá nic přečíst ani zapsat</b> – vyzkoušeno zvenku na všech tabulkách a funkcích. Registrace nových účtů je vypnutá. Mazat natrvalo nejde nikomu.</li>
    <li><b>Noční záloha</b>: zpřísněna kontrola tajného klíče (nalezená slabina zavřena týž den; podle záznamů provozu ji nikdo cizí nevyužil). V úložištích ani v jejich historii není klíč, heslo ani receptury.</li>
    <li><b>Zobrazení dat</b>: data z databáze a ze souborů se před zobrazením čistí (viz kapitola 10) – vyzkoušeno se záměrně poškozenými a podstrčenými záznamy, bez jediné chyby.</li>
    <li><b>Přihlášení</b>: platnost do půlnoci hlídá nově i databáze; odhlášení se týká jen vlastního zařízení; změna hesla odhlásí všechna zařízení hned; heslo jde změnit jen v Nastavení; hesla aspoň 8 znaků a rozdílná; po odhlášení nezůstane na stránce nic k přečtení ani k tisku; po novém přihlášení se neotevře Nastavení bez druhého hesla.</li>
    <li><b>Stránka</b> má nastaveno, odkud smí načítat skripty a kam se smí připojovat (jen vlastní soubory a databáze appky).</li>
    <li><b>Opravené chyby funkcí</b>: úprava starého míchání už nepřepíše výchozí data surovin; poznámka k dávkování se ukáže hned po výběru receptury; míchání se smazanou recepturou nejde uložit s jiným kg a špatnými surovinami; počet listů na obrazovce sedí s tiskem; datum v Surovinách se ukládá podle názvu (ne podle pořadí na obrazovce); po výpadku Wi-Fi se data dotáhnou; nový den začíná dnešním tiskopisem; převod starých dat nic nepřepisuje; receptura upravená současně na dvou zařízeních se neztratí; přejmenování suroviny najde i zápis lišící se velikostí písmen; při přepnutí na recepturu bez historie nezůstanou data spotřeby od jiné receptury.</li>
    <li>Přepočty ověřeny znovu: zaokrouhlení (0,195 → 0,19), pevné dávky, nesolená surovina, tisk na víc listů, Historie, Excel.</li></ul>
    <h3>Omezení a co appka zatím neumí</h3>
    <ul class="nvpoz"><li>Přetahování dlaždic receptur je vyzkoušené myší a napodobeným dotykem; na skutečném tabletu prstem zatím ne. V režimu Uspořádat se okno neposouvá tahem za dlaždici (posouvá se samo u okraje při přetahování, nebo tahem mimo dlaždice).</li>
    <li>Zařízení s appkou otevřenou ze starší verze má pořád rozbalovací seznam receptur a uspořádání dlaždic nevidí, dokud stránku neobnoví.</li>
    <li>Záloha receptur do souboru (Nastavení) ukládá oblíbené, ale ne pořadí dlaždic; to je v noční záloze databáze.</li><li>Seznam jmen Masíroval / Autor záznamu nejde v appce upravit (jen v databázi); „Jiné jméno…“ se do seznamu neuloží.</li>
    <li>Historie změn je jen v databázi a v noční záloze – appka ji zatím nezobrazuje.</li>
    <li>Přípravy nemají vlastní pořadí – novější je víc vlevo. Zařízení, které má appku otevřenou ze starší verze, přípravy neuvidí nebo je uvidí na všech dnech, dokud stránku neobnoví (míchání z nich vzniklá vidí normálně).</li>
    <li>Suroviny ze seznamu nejde mazat.</li>
    <li>Živé receptury zatím nemají žádná oblíbená množství masa – nastavují se v Nastavení u každé receptury. Číslo se zadává do malého okénka prohlížeče.</li>
    <li>Starší míchání zapsaná se „Sůl kuchyňská“ ukazují na tiskopisu nový název, ale v Excelu mají vlastní sloupec „Sůl kuchyňská“.</li>
    <li>Přejmenování receptury nemění název v už uložených mícháních (záměr) – v Historii se pak ve filtru nabízí oba názvy.</li>
    <li>Data ze staré appky (zařízení, kde se zapisovalo jen do prohlížeče) zatím nejsou převedená.</li>
    <li>Rolovací výběr data a přetahování surovin nebyly vyzkoušeny na skutečném iPadu, jen v napodobení tabletu.</li>
    <li>Bez internetu nejde zapisovat (záměr – data jsou jen online).</li>
    <li>Odhlášení o půlnoci proběhne, jen když appka běží a není otevřené žádné okno; jinak při dalším otevření appky. Databáze včerejší přihlášení přestane uznávat ve 3:00.</li>
    <li>Kód stránky je veřejně čitelný (úložiště i stránka) – data v něm nejsou, ta chrání hesla. Bezpečnost proto stojí na <b>síle obou hesel</b>: doporučení aspoň 10–12 znaků, žádné slovo ani název firmy.</li>
    <li>Kdo zná heslo do appky, může míchání zapisovat, měnit a označovat jako smazaná (to je účel appky). Každá změna je v historii změn a v nočních zálohách, takže se dá dohledat a vrátit.</li>
    <li>Pořadí míchání ve dni se řídí časem zápisu podle hodin zařízení; míchání přesunuté na jiný den se zařadí podle původního času.</li>
    <li>Přejmenování suroviny jsou tři zápisy za sebou; když uprostřed vypadne spojení, stačí uložení zopakovat.</li>
    <li>Zálohu zatím nikdo nezkoušel obnovit naostro (soubory jsou čitelné a úplné, obnovu provede Claude).</li></ul>`);

  h+=sec('technika','13. Technické údaje pro údržbu',`
    <ul><li><b>Web</b>: GitHub Pages, veřejné úložiště comrico/masirovani – obsahuje jen stránku (index.html, app.js, styl.css, knihovny v lib/: Supabase, SheetJS pro Excel, písma). Receptury ani hesla v něm nejsou. Verze souborů se zvedá parametrem <code>?v=</code> v index.html.</li>
    <li><b>Databáze</b> (Supabase): tabulky <code>michani</code> (každé míchání vč. kopie surovin, příznak smazano, priprava_id = z které přípravy vzniklo), <code>pripravy</code> (rozpracované přípravy: stejné údaje, datum = den, na který je nachystaná, kg může chybět, příznaky uzavreno a smazano; uzavře je trigger při vložení míchání s jejich číslem), <code>suroviny_datumy</code> (název, datum spotřeby, pořadí), <code>nastaveni</code> (klíče receptury, oblibene, poradi_receptur = pořadí dlaždic receptur, lide = seznamy jmen, suroviny = seznam surovin; klíče oblibene a poradi_receptur smí zapsat i heslo do appky), <code>historie_zmen</code> (automaticky přes trigger), <code>role_uzivatelu</code> a <code>stav</code> (interní).</li>
    <li><b>Hesla</b> = dva skryté účty (appka / nastavení); pravidla RLS podle role. Změna hesla jen funkcí databáze, kterou smí volat pouze odemčené Nastavení; při změně se zruší všechna přihlášení daného účtu. Platnost přihlášení (dnešní den, do 3:00) ověřují pravidla databáze u každého čtení i zápisu.</li>
    <li><b>Záloha</b>: GitHub Actions v soukromém úložišti každou noc zavolá zálohovací funkci databáze s tajným klíčem a uloží soubor <code>zalohy/RRRR-MM-DD.json</code>. Obnovu ze zálohy provede Claude.</li>
    <li><b>Změny databáze</b> jsou sepsané v souborech ve složce <code>databaze</code> (mimo veřejné úložiště): 01 schéma, 02 výchozí data, 03 zpřísnění po auditu 19. 12. 2026, 04 přípravy míchání 20. 12. 2026.</li>
    <li><b>Zkoušení bez hesel</b>: kopie stránky s napodobenou databází (umí i podstrčit poškozená data a napodobit vypršení přihlášení) a stránka, která porovná tisk a obrazovky se starší verzí.</li>
    <li><b>Pevné řádky</b> tiskopisu se poznají podle názvu suroviny (voda, jedlá sůl / sůl kuchyňská, nástřik 25 %, nástřik 30 % / final 30 %, danine, olej rostlinný / rostlinný olej).</li>
    <li>Při každé změně appky aktualizovat tuto záložku (datum a verze nahoře).</li></ul>`);
  return nastTabs()+h;
}

/* ================= nastavení ================= */
function recTile(r,i){
  const fav=FAV.indexOf(r.name)>=0;
  const fk=r.fixKgs&&r.fixKgs.length?` · pevně ${r.fixKgs.join('/')} kg`:'';
  return `<div class="rt"><button type="button" class="star${fav?' on':''}" onclick="A.fav(${i})" aria-label="Oblíbená receptura" aria-pressed="${fav}">${ic('star',30)}</button>
    <button type="button" class="rn" onclick="A.recEdit(${i})"><b>${esc(r.name)}</b><small>${r.ingByVyr?'vlastní suroviny u každého výrobku':r.ingredience.length+' surovin'} · ${r.vyrobky.length} výrobků${fk}</small></button></div>`;
}
function viewNast(){
  if(S.nast==='suroviny')return nastTabs()+viewSeznam();
  if(S.nast==='navod')return viewNavod();
  let h=nastTabs()+`<div class="card"><div class="cardhead"><h2>Receptury</h2><button type="button" class="btn" onclick="A.recNew()">${ic('plus')}Přidat recepturu</button></div>
    <p class="hint">Klepnutím na hvězdu označíš oblíbenou recepturu (v novém míchání bude nahoře v bloku Oblíbené; tam jde měnit i přetažením). Klepnutím na název recepturu upravíš.</p>`;
  Object.keys(GROUPS).forEach(g=>{
    const l=RECS.map((r,i)=>({r:r,i:i})).filter(x=>x.r.skupina===g);
    h+=`<h3>${GROUPS[g]}</h3><div class="rgrid">${l.map(x=>recTile(x.r,x.i)).join('')||'<div class="hint">zatím žádné</div>'}</div>`;
  });
  h+=`</div><div class="two"><div class="card"><h2>Záloha receptur</h2>
    <p class="hint">Uloží všechny receptury (suroviny, množství, výrobky, poznámky a oblíbené) do souboru. Soubor můžeš poslat k úpravě nebo ho načíst na jiném zařízení. Načtení receptur je chráněné heslem a přepíše stávající receptury.</p>
    <div class="row"><button type="button" class="btn sec" onclick="A.recExport()">${ic('ulozit')}Uložit receptury do souboru</button><button type="button" class="btn out" onclick="A.recImport()">${ic('nahrat')}Načíst receptury ze souboru</button></div>
    <input type="file" id="rec-file" accept=".json,application/json" style="display:none" onchange="A.recImportFile(this)"></div>
    <div class="card"><h2>Data</h2>
    <p class="hint">Záznamy jsou uložené online (${BATCHES.length} míchání) a každou noc se samy zálohují. Smazané míchání zmizí z výkazu, ale v historii změn zůstane. Excel obsahuje všechny záznamy včetně surovin a jejich dat spotřeby.</p>
    <div class="row"><button type="button" class="btn sec" onclick="A.export()">${ic('excel')}Export do Excelu</button></div></div></div>
    <div class="two"><div class="card"><h2>Hesla</h2>
    <p class="hint"><b>Heslo do appky</b> zadávají všichni jednou ráno. <b>Heslo do Nastavení</b> chrání receptury. Po změně hesla do appky se všechna zařízení hned odhlásí a zeptají se na nové heslo.</p>
    <div class="row"><button type="button" class="btn out" onclick="A.pwChange('appka')">${ic('lock')}Změnit heslo do appky</button><button type="button" class="btn out" onclick="A.pwChange('nastaveni')">${ic('lock')}Změnit heslo do Nastavení</button></div></div>
    <div class="card"><h2>Převod dat ze staré appky</h2>
    <p class="hint">Načte soubor <i>masirovani_stara_data_….json</i> ze zařízení, kde se dřív zapisovalo jen do prohlížeče: míchání, data surovin, receptury i oblíbené. Míchání, která už online jsou, se nezdvojí.</p>
    <div class="row"><button type="button" class="btn out" onclick="A.oldImport()">${ic('nahrat')}Načíst data ze staré appky</button></div>
    <input type="file" id="old-file" accept=".json,application/json" style="display:none" onchange="A.oldImportFile(this)"></div></div>`;
  return h;
}
function pwHTML(ktere){
  const n=ktere==='appka'?'heslo do appky':'heslo do Nastavení';
  return `<div class="panel small"><div class="ph"><h2>${ic('lock',28)}Změnit ${n}</h2>${xBtn('A.edClose()','Zavřít')}</div><div class="body">
  <div id="pw-err" class="err" style="display:none"></div>
  <p class="hint">Aspoň 8 znaků. Heslo do appky a do Nastavení musí být rozdílné. ${ktere==='appka'?'Po změně se <b>všechna zařízení hned odhlásí</b> a zeptají se na nové heslo.':'Po změně se Nastavení zamkne a odemkne se novým heslem.'}</p>
  <label for="pw-1">Nové ${n}</label>${pwInput('pw-1','new-password',"A.pwSave('"+ktere+"')")}
  <label for="pw-2">Nové ${n} znovu</label>${pwInput('pw-2','new-password',"A.pwSave('"+ktere+"')")}
  </div><div class="foot"><button type="button" class="btn" id="pw-btn" onclick="A.pwSave('${ktere}')">${ic('save')}Uložit heslo</button><span class="sp2"></span><button type="button" class="btn out" onclick="A.edClose()">${ic('x')}Zrušit</button></div></div>`;
}

/* ================= vykreslení ================= */
const TABS={tiskopis:'Tiskopis',historie:'Historie',suroviny:'Suroviny',nastaveni:'Nastavení'};
$('#nav').innerHTML='<div class="navdoc"><img src="lib/obr/comrico.jpg?v=1" alt="Comrico" width="318" height="113"></div>'+Object.keys(TABS).map(t=>
  `<button type="button" class="navi" data-tab="${t}" onclick="A.tab('${t}')"><span class="ico">${ic(t,30)}</span>${TABS[t]}</button>`).join('')+
  `<button type="button" class="navi navout" onclick="A.odhlasit()"><span class="ico">${ic('lock',30)}</span>Odhlásit</button>`;
function render(){
  if(!READY)return;
  const y=window.scrollY;
  document.querySelectorAll('.navi').forEach(t=>{if(t.dataset.tab===S.tab)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current');});
  $('#nadpis').textContent=TABS[S.tab];
  $('.top').hidden=S.tab==='tiskopis';   // na Tiskopisu bez nadpisu – obsah začíná hned nahoře
  $('#view').innerHTML=S.tab==='tiskopis'?viewTisk():(S.tab==='historie'?viewHist():(S.tab==='suroviny'?viewSur():viewNast()));
  renderPrint();
  if(S.tab==='tiskopis')fitCards();
  window.scrollTo(0,y);
}
// počítač: karty míchání dorostou až ke spodku obrazovky, řádky se rovnoměrně roztáhnou (46–80 px)
function fitCards(){
  const cards=document.querySelector('.cards');if(!cards||!MYS.matches)return;
  let card=null,rows=[];
  cards.querySelectorAll('.mcard').forEach(c=>{const r=c.querySelectorAll('.mc-row');if(r.length>rows.length){card=c;rows=r;}});
  if(!card)return;
  const h0=rows[0].getBoundingClientRect().height,H=card.getBoundingClientRect().height;
  const tot=document.querySelector('.tot'),pod=(tot?tot.offsetHeight+16:0)+28;
  const volno=window.innerHeight-(cards.getBoundingClientRect().top+window.scrollY)-pod;
  const h=Math.max(46,Math.min(80,h0+(volno-H)/rows.length));
  cards.style.setProperty('--rowh',Math.floor(h)+'px');
}

/* ================= přihlášení: heslo do appky (každý den) + heslo do Nastavení ================= */
const DEN_KEY='mas_den_prihlaseni';
let unlockUntil=0,authCb=null;
const pwInput=(id,ac,enter)=>`<input type="password" class="pw" id="${id}" autocomplete="${ac}" onkeydown="if(event.key==='Enter')${enter}">`;

function ukazLogin(prvni,msg){
  READY=false;
  let o=document.getElementById('login');
  if(!o){o=document.createElement('div');o.id='login';o.className='overlay';o.style.zIndex=90;o.style.background='var(--bg)';document.body.appendChild(o);}
  o.style.display='flex';
  $('#print-root').innerHTML='';   // bez přihlášení není co tisknout
  o.innerHTML=prvni
    ?`<div class="panel login"><div class="ph"><h2>${ic('lock',28)}První spuštění – nastav hesla</h2></div><div class="body">
      <div id="login-err" class="err" style="display:none"></div>
      <p class="hint">Appka je online a chrání ji dvě hesla. <b>Heslo do appky</b> zadávají všichni jednou ráno. <b>Heslo do Nastavení</b> chrání receptury. Musí být rozdílná, aspoň 8 znaků. Tohle okno se ukáže jen jednou.</p>
      <label for="pw-a1">Heslo do appky</label>${pwInput('pw-a1','new-password','A.setupOk()')}
      <label for="pw-a2">Heslo do appky znovu</label>${pwInput('pw-a2','new-password','A.setupOk()')}
      <label for="pw-n1" style="margin-top:6px">Heslo do Nastavení</label>${pwInput('pw-n1','new-password','A.setupOk()')}
      <label for="pw-n2">Heslo do Nastavení znovu</label>${pwInput('pw-n2','new-password','A.setupOk()')}
      </div><div class="foot"><button type="button" class="btn" id="login-btn" onclick="A.setupOk()">${ic('save')}Uložit hesla a vstoupit</button></div></div>`
    :`<div class="panel small"><div class="ph"><h2>${ic('lock',28)}Denní výkaz masírování</h2><span class="sub mono">Z-D-01-05</span></div><div class="body">
      <div id="login-err" class="err" style="display:none">${esc(msg||'')}</div>
      <p class="hint">Zadej heslo do appky. Přihlášení platí do půlnoci, zítra ráno se appka zeptá znovu.</p>
      <label for="pw-login">Heslo</label>${pwInput('pw-login','current-password','A.loginOk()')}
      </div><div class="foot"><button type="button" class="btn" id="login-btn" onclick="A.loginOk()">${ic('lock')}Vstoupit</button></div></div>`;
  if(msg)document.getElementById('login-err').style.display='block';
  setTimeout(()=>{const e=o.querySelector('input');if(e)e.focus();},50);
}
function skryjLogin(){const o=document.getElementById('login');if(o){o.style.display='none';o.innerHTML='';}}
const loginBusy=on=>{const b=document.getElementById('login-btn');if(!b)return;if(on&&!b.dataset.orig)b.dataset.orig=b.innerHTML;b.disabled=on;b.innerHTML=on?'Chvilku…':(b.dataset.orig||b.innerHTML);};

async function start(){
  const ses=(await sb.auth.getSession()).data.session;
  if(!ses||LS.get(DEN_KEY,'')!==todayStr()){
    if(ses)await sb.auth.signOut({scope:'local'});   // jen toto zařízení – ostatní zůstanou přihlášená
    let prvni=false;
    try{const r=await sb.rpc('hesla_nastavena');prvni=r.data===false;}catch(e){}
    ukazLogin(prvni);return;
  }
  $('#view').innerHTML='<div class="empty">Načítám data…</div>';
  try{await nactiVse();}
  catch(e){
    const m=chyba(e);
    if(/Přihlášení/.test(m)){LS.set(DEN_KEY,'');await sb.auth.signOut({scope:'local'});ukazLogin(false,'Přihlášení vypršelo, zadej heslo znovu.');return;}
    $('#view').innerHTML=`<div class="card"><div class="err">${esc(m.replace('Nic se neuložilo','Data se nenačetla'))}</div><button type="button" class="btn" onclick="A.znovu()">${ic('right')}Zkusit znovu</button></div>`;
    return;
  }
  skryjLogin();READY=true;
  document.querySelectorAll('#overlay .err').forEach(e=>{e.style.display='none';});   // hláška o vypršení v rozepsaném okně už neplatí
  const a=dayBatches(S.day,'stripsy').length,b=dayBatches(S.day,'ostatni').length;if(a&&!b&&$('#overlay').style.display==='none')S.group='stripsy';
  render();zive();
}
async function odhlasit(msg){
  READY=false;unlockUntil=0;LS.set(DEN_KEY,'');
  if(S.tab==='nastaveni')S.tab='tiskopis';   // po novém přihlášení nesmí zůstat otevřené Nastavení bez druhého hesla
  closeOverlay();authClose();dpClose();spClose();ziveStop();
  // po odhlášení nic nezůstane v paměti ani na stránce (ani k tisku)
  BATCHES=[];PRIP=[];RECS=[];FAV=[];RPOR=[];SUR=null;SDAT=prazdny();SPOR=prazdny();MASIROVAL=[];AUTORI=[];
  $('#view').innerHTML='<div class="empty">Odhlašuji…</div>';$('#print-root').innerHTML='';
  try{await sbA.auth.signOut({scope:'local'});}catch(e){}
  try{await sb.auth.signOut({scope:'local'});}catch(e){}   // jen toto zařízení
  $('#view').innerHTML='';
  ukazLogin(false,msg);
}
// databáze přihlášení už neuznává (změněné heslo, nový den, odhlášení) → zeptat se na heslo; rozepsané okno zůstane pod přihlášením
function vyprselo(){
  const o=document.getElementById('login');if(o&&o.style.display==='flex')return;
  const okno=$('#overlay').style.display!=='none';
  LS.set(DEN_KEY,'');unlockUntil=0;authClose();
  if(S.tab==='nastaveni')S.tab='tiskopis';
  ukazLogin(false,okno?'Přihlášení vypršelo – zadej heslo do appky. Rozepsané okno zůstane, po přihlášení ho ulož znovu.':'Přihlášení vypršelo, zadej heslo znovu.');
}
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&READY)setTimeout(vyprselo,0);});
// každou minutu: o půlnoci odhlásit (ne uprostřed rozepsaného míchání), po 10 minutách zamknout Nastavení
function hlidani(){
  const volno=$('#overlay').style.display==='none';
  if(READY&&volno&&LS.get(DEN_KEY,'')!==todayStr()){odhlasit('Nový den – zadej heslo do appky.');return;}
  // zamkne se i s otevřeným oknem (rozepsaná receptura zůstane, uložení si heslo vyžádá znovu)
  if(unlockUntil&&Date.now()>unlockUntil){unlockUntil=0;Promise.resolve(sbA.auth.signOut({scope:'local'})).catch(()=>{});}
  if(READY&&!unlockUntil&&!authCb&&S.tab==='nastaveni'&&volno){S.tab='tiskopis';render();toast('🔒 Nastavení se po 10 minutách zamklo.');}
}
setInterval(hlidani,60000);
document.addEventListener('visibilitychange',async()=>{
  if(document.visibilityState!=='visible')return;
  hlidani();
  dozen();   // dohnat změny po uspání tabletu
});

function needAuth(cb){
  if(Date.now()<unlockUntil){unlockUntil=Date.now()+600000;cb();return;}
  authCb=cb;
  let o=document.getElementById('auth');
  if(!o){o=document.createElement('div');o.id='auth';o.className='overlay';o.style.zIndex=70;document.body.appendChild(o);}
  o.style.display='flex';
  o.innerHTML=`<div class="panel small"><div class="ph"><h2>${ic('lock',28)}Heslo do Nastavení</h2>${xBtn('A.authClose()','Zavřít')}</div><div class="body">
  <div id="auth-err" class="err" style="display:none"></div>
  <p class="hint">Nastavení a úpravy receptur jsou chráněné druhým heslem. Po zadání zůstane odemčeno 10 minut.</p>
  <label for="auth-1">Heslo do Nastavení</label>${pwInput('auth-1','current-password','A.authOk()')}
  </div><div class="foot"><button type="button" class="btn" id="auth-btn" onclick="A.authOk()">${ic('lock')}Odemknout</button><span class="sp2"></span><button type="button" class="btn out" onclick="A.authClose()">${ic('x')}Zrušit</button></div></div>`;
  setTimeout(()=>{const e=document.getElementById('auth-1');if(e)e.focus();},50);
}
function authClose(){const o=document.getElementById('auth');if(o){o.style.display='none';o.innerHTML='';}authCb=null;}
/* ================= okna ================= */
function showOverlay(html){const o=$('#overlay');o.innerHTML=html;o.style.display='flex';o.scrollTop=0;document.body.style.overflow='hidden';}
function closeOverlay(){const o=$('#overlay');o.style.display='none';o.innerHTML='';document.body.style.overflow='';ED=null;RE=null;if(CEKA){CEKA=false;render();}}
const busy=(sel,on)=>{document.querySelectorAll(sel).forEach(b=>{b.disabled=on;});};
const OKNO='#overlay .foot .btn,#overlay .ph .ibtn';   // během ukládání nejde okno zavřít ani smazat záznam
function showErr(id,msg){const e=document.getElementById(id);if(!e)return;e.textContent=msg;e.style.display='block';e.scrollIntoView({block:'center'});}

/* ---------- editor várky ---------- */
function lastBatch(){return BATCHES.slice().sort((a,b)=>a.id-b.id).pop()||null;}
function lastOfRecipe(name){return BATCHES.filter(b=>b.receptura===name).sort((a,b)=>b.id-a.id)[0]||null;}
const maKroky=g=>g!=='stripsy';   // Ostatní výrobky: okno míchání má dva kroky (1 receptura a výrobek, 2 všechno ostatní); Stripsy zůstávají na jedné stránce
function openEditor(id){
  const b=id?BATCHES.find(x=>x.id===id):null;
  const last=lastBatch();
  if(b){
    ED={id:b.id,puvKg:b.kg,skupina:b.skupina,nesolena:!!b.nesolena,datum:b.datum,receptura:b.receptura,vyrobek:b.vyrobek,kg:fmtIn(b.kg),spotreby:(b.spotreby&&b.spotreby.length)?b.spotreby.slice():[''],autoSp:false,
        masiroval:b.masiroval||'',autor:b.autor||'',poznamka:b.poznamka||'',ing:clone(b.ingredience||[])};
  }else{
    ED={id:null,skupina:S.group,nesolena:false,datum:S.day,receptura:'',vyrobek:'',kg:'',spotreby:[''],autoSp:false,masiroval:last?last.masiroval:'',autor:last?last.autor:'',poznamka:'',ing:[]};
  }
  ED.krok=maKroky(ED.skupina)?(b?2:1):0;
  showOverlay(editorHTML());
}
// příprava míchání: nová (žluté tlačítko) nebo otevřená (žlutá karta → doplnit a uložit jako míchání)
function openPrip(id){
  const p=id?PRIP.find(x=>x.id===id):null,last=lastBatch();
  if(id&&!p){render();toast('Tuhle přípravu už někdo uzavřel nebo smazal.');return;}
  if(p){
    ED={id:null,prip:'otevrena',pripId:p.id,puvKg:p.kg,puvDen:p.datum,skupina:p.skupina,nesolena:!!p.nesolena,datum:p.datum<todayStr()?todayStr():p.datum,receptura:p.receptura,vyrobek:p.vyrobek,kg:p.kg>0?fmtIn(p.kg):'',
        spotreby:(p.spotreby&&p.spotreby.length)?p.spotreby.slice():[''],autoSp:false,masiroval:p.masiroval||'',autor:p.autor||'',poznamka:p.poznamka||'',ing:clone(p.ingredience||[])};
    recalc();   // množství podle dnešní receptury a aktuální data spotřeby surovin
  }else{
    ED={id:null,prip:'nova',pripId:null,puvKg:null,puvDen:null,skupina:S.group,nesolena:false,datum:S.day<todayStr()?todayStr():S.day,receptura:'',vyrobek:'',kg:'',spotreby:[''],autoSp:false,masiroval:'',autor:last?last.autor:'',poznamka:'',ing:[]};
  }
  ED.krok=maKroky(ED.skupina)?(p?2:1):0;
  showOverlay(editorHTML());
}
// příprava: den míchání – rychlá tlačítka Dnes / Zítra a pole na jiné datum
function denHTML(){
  const t=todayStr(),z=addDays(t,1);
  return `<div class="fld"><label for="ed-datum">${ED.prip==='nova'?'Na který den je příprava':'Datum masírování'} *</label><div class="kgvolba" id="ed-denv">
    <button type="button" class="kgbtn" data-d="${t}" aria-pressed="${ED.datum===t}" onclick="A.pripDen('${t}')">Dnes<small>${dKr(t)}</small></button>
    <button type="button" class="kgbtn" data-d="${z}" aria-pressed="${ED.datum===z}" onclick="A.pripDen('${z}')">Zítra<small>${dKr(z)}</small></button>
    <input type="date" id="ed-datum" value="${esc(ED.datum)}" aria-label="Jiné datum" oninput="A.pripDen(this.value,1)"></div></div>`;
}
const hv=()=>ED.prip==='nova'?'':' *';   // v nové přípravě nejsou maso a „kdo míchal“ povinné
/* ---------- krok 1: receptury jako dlaždice (Ostatní výrobky) ----------
   Nahoře blok Oblíbené (nastaveni.oblibene, pořadí = pořadí v seznamu), pod ním ostatní v uloženém pořadí (nastaveni.poradi_receptur).
   Receptura s více výrobky po klepnutí rozbalí pod sebou dlaždice výrobků. V režimu „Uspořádat“ jdou dlaždice přetahovat. */
const vyrSlovo=n=>n+' '+(n===1?'výrobek':(n<5?'výrobky':'výrobků'));
function dlPoradi(g){
  const l=RECS.filter(r=>r.skupina===g),zakl=l.filter(r=>!r.podskupina);
  Array.from(new Set(l.filter(r=>r.podskupina).map(r=>r.podskupina))).forEach(sg=>{l.forEach(r=>{if(r.podskupina===sg)zakl.push(r);});});   // výchozí pořadí: bez podskupiny, pak po podskupinách
  const ix=n=>{const i=RPOR.indexOf(n);return i<0?1e9:i;};
  const fav=Array.from(new Set(FAV)).map(n=>l.find(r=>r.name===n)).filter(Boolean);
  const rest=zakl.filter(r=>fav.indexOf(r)<0).map((r,i)=>({r:r,i:i})).sort((x,y)=>(ix(x.r.name)-ix(y.r.name))||(x.i-y.i)).map(x=>x.r);
  return {fav:fav,rest:rest};
}
function vyrBoxHTML(r){
  const v=r.vyrobky.slice(),stary=!!ED.vyrobek&&v.indexOf(ED.vyrobek)<0;   // výrobek se v receptuře mezitím přejmenoval – nabídnout i ten zapsaný
  if(stary)v.push(ED.vyrobek);
  if(v.length<2)return '';
  return `<div class="vyrbox" id="ed-vyrdl"><div class="vb-h">${esc(r.name)} – vyber výrobek *</div><div class="vb-l">${v.map(n=>
    `<button type="button" class="vyrdl" data-v="${esc(n)}" aria-pressed="${n===ED.vyrobek}" onclick="A.dlVyr(this)">${esc(n)}${stary&&n===ED.vyrobek?'<small>původní název</small>':''}</button>`).join('')}</div></div>`;
}
function dlHTML(r){
  const sel=r.name===ED.receptura,vic=r.vyrobky.length>1;
  const pop=[r.podskupina,vic?vyrSlovo(r.vyrobky.length):''].filter(Boolean).join(' · ');
  return `<button type="button" class="rectile rdl" data-n="${esc(r.name)}" aria-pressed="${sel}"${vic?` aria-expanded="${sel&&!ED.usp}"`:''} onclick="A.dl(this)">${esc(r.name)}${pop?`<small>${esc(pop)}</small>`:''}</button>`
    +(sel&&!ED.usp?vyrBoxHTML(r):'');
}
function krok1HTML(){
  const p=dlPoradi(ED.skupina),u=!!ED.usp;
  const smaz=ED.receptura&&!RECS.some(r=>r.name===ED.receptura)?`<button type="button" class="rectile" aria-pressed="true">${esc(ED.receptura)}<small>smazaná receptura</small></button>`:'';
  if(!p.fav.length&&!p.rest.length&&!smaz)return '<label>Receptura *</label><div class="hint warn">V této skupině zatím není žádná receptura. Přidej ji v Nastavení → Receptury.</div>';
  const favBlok=(p.fav.length||u)?`<div class="rblok fav"><h4>${ic('star',20)}Oblíbené</h4><div class="rectiles rzona${p.fav.length?'':' prazdna'}" id="ed-zfav">${p.fav.map(dlHTML).join('')}<div class="rprazd">Sem přetáhni receptury, které mícháš nejčastěji.</div></div></div>`
    :'<div class="hint">Oblíbené zatím nemáš. Zapni <b>Uspořádat</b> a přetáhni si nahoru receptury, které mícháš nejčastěji.</div>';
  return `<div class="rhlav"><label>Receptura *</label><button type="button" class="btn sm${u?'':' out'}" onclick="A.usp()" aria-pressed="${u}">${ic(u?'save':'uchyt')}${u?'Hotovo':'Uspořádat'}</button></div>
    ${u?'<div class="hint usp">Přetahuj dlaždice: mezi sebou měníš pořadí, do rámečku Oblíbené přidáváš oblíbené. Ukládá se samo a platí pro všechna zařízení.</div>':''}
    <div id="ed-rz"${u?' class="usp"':''}>${favBlok}<div class="rblok"><h4>${p.fav.length||u?'Ostatní receptury':'Všechny receptury'}</h4><div class="rectiles rzona${p.rest.length||smaz?'':' prazdna'}" id="ed-zrest">${p.rest.map(dlHTML).join('')}${smaz}<div class="rprazd">Všechny receptury jsou v Oblíbených.</div></div></div></div>`;
}
const k1Hotovo=()=>!!(ED.receptura&&ED.vyrobek);
const k1Stav=()=>!ED.receptura?'Vyber recepturu.':(!ED.vyrobek?'Vyber ještě výrobek.':`<b>${esc(ED.receptura)}</b>${ED.vyrobek!==ED.receptura?' · '+esc(ED.vyrobek):''}`);
function k1Obnov(){
  const k=$('#ed-k1');if(!k||!ED||ED.krok!==1)return;
  k.innerHTML=krok1HTML();
  const d=$('#ed-dalsi');if(d)d.disabled=!k1Hotovo();
  const st=$('#ed-k1stav');if(st)st.innerHTML=k1Stav();
}
function krokyHTML(){
  const k=ED.krok;
  return `<div class="kroky"><button type="button" class="krok${k===1?' akt':''}" onclick="A.krok(1)"${k===1?' aria-current="step"':''}><b>1</b>Receptura a výrobek</button><span class="krsip" aria-hidden="true">${ic('right',22)}</span>
    <button type="button" class="krok${k===2?' akt':''}" onclick="A.krok(2)"${k===2?' aria-current="step"':''}><b>2</b>Maso, kdo míchal, suroviny</button></div>`;
}
// krok 2: nahoře jeden řádek s tím, co se vybralo v kroku 1
function souhrnHTML(){
  return `<div class="souhrn"><div class="sh-t"><b>${esc(ED.receptura)}</b>${ED.vyrobek&&ED.vyrobek!==ED.receptura?`<span>${esc(ED.vyrobek)}</span>`:''}<small>${ED.prip==='nova'?'příprava na: ':''}${edSub()}</small></div>
    <button type="button" class="btn out" onclick="A.krok(1)">${ic('left')}Změnit</button></div>`;
}
// uložení uspořádání dlaždic: jde s běžným heslem do appky (ne do Nastavení), platí pro všechna zařízení
async function dlUloz(fav,rest){
  const moje=prazdny();RECS.filter(r=>r.skupina===ED.skupina).forEach(r=>{moje[r.name]=1;});
  const oF=FAV,oP=RPOR,nF=fav.concat(FAV.filter(n=>!moje[n])),nP=rest.concat(RPOR.filter(n=>!moje[n]));   // receptury jiné skupiny zůstávají, jak byly
  FAV=nF;RPOR=nP;k1Obnov();
  try{await app(sb.from('nastaveni').upsert([{klic:'oblibene',data:nF},{klic:'poradi_receptur',data:nP}]));}
  catch(e){FAV=oF;RPOR=oP;k1Obnov();toast('⚠ Uspořádání se neuložilo. '+chyba(e));return;}
  toast('✓ Uspořádání uloženo.');
}
function dlDragStart(e,dl){
  if(e.button>0||DRAG||!ED||!ED.usp)return;
  e.preventDefault();
  const zony=()=>['fav','rest'].map(z=>[...document.querySelectorAll('#ed-z'+z+'>.rdl')].map(t=>t.dataset.n));
  const start=JSON.stringify(zony()),sc=$('#overlay');
  DRAG={row:dl,id:e.pointerId,x:e.clientX,y:e.clientY,raf:0};
  dl.classList.add('drag');document.body.classList.add('tahne');
  const hit=()=>{
    const el=document.elementFromPoint(DRAG.x,DRAG.y);if(!el||!el.closest)return;
    const t=el.closest('.rdl'),bl=el.closest('#ed-rz .rblok'),z=bl&&bl.querySelector('.rzona');
    if(t&&t!==dl){
      const par=t.parentNode,kids=[...par.children];
      par.insertBefore(dl,(dl.parentNode===par&&kids.indexOf(t)>kids.indexOf(dl))?t.nextSibling:t);
    }else if(!t&&z&&dl.parentNode!==z){
      z.insertBefore(dl,[...z.children].find(c=>!c.classList.contains('rdl'))||null);   // do druhého rámečku mimo dlaždice → na jeho konec
    }else return;
    document.querySelectorAll('#ed-rz .rzona').forEach(x=>x.classList.toggle('prazdna',!x.querySelector('.rectile')));
  };
  const scroll=()=>{   // u okraje se okno samo posouvá
    if(!DRAG)return;
    const v=DRAG.y<90?-14:(DRAG.y>innerHeight-150?14:0);
    if(v&&sc){sc.scrollTop+=v;hit();}
    DRAG.raf=requestAnimationFrame(scroll);
  };
  const mv=ev=>{if(ev.pointerId!==DRAG.id)return;ev.preventDefault();DRAG.x=ev.clientX;DRAG.y=ev.clientY;hit();};
  const up=ev=>{
    if(ev.pointerId!==DRAG.id)return;
    document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);
    cancelAnimationFrame(DRAG.raf);
    dl.classList.remove('drag');document.body.classList.remove('tahne');
    const z=zony();DRAG=null;
    if(!ED||ED.krok!==1)return;
    if(JSON.stringify(z)!==start)dlUloz(z[0],z[1]);else k1Obnov();
  };
  document.addEventListener('pointermove',mv,{passive:false});document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
  DRAG.raf=requestAnimationFrame(scroll);
}
function vyrobekHTML(){
  const rec=RECS.find(r=>r.name===ED.receptura);
  if(!ED.receptura)return '<input type="text" disabled placeholder="Nejdřív vyber recepturu">';
  const v=rec?rec.vyrobky.slice():[ED.vyrobek].filter(Boolean);
  const stary=!!rec&&!!ED.vyrobek&&v.indexOf(ED.vyrobek)<0;   // výrobek se v receptuře mezitím přejmenoval – ukázat ten, který je u míchání opravdu zapsaný
  if(stary)v.push(ED.vyrobek);
  if(v.length===1)return `<input type="text" readonly value="${esc(v[0])}">`;
  return `<select onchange="A.vyr(this.value)"><option value="">Vyberte výrobek…</option>${v.map(n=>`<option value="${esc(n)}"${n===ED.vyrobek?' selected':''}>${esc(n)}${stary&&n===ED.vyrobek?' (původní název)':''}</option>`).join('')}</select>`;
}
function personHTML(field,label,list){
  const v=ED[field],custom=ED[field+'C']||(v&&list.indexOf(v)<0);
  return `<div><label for="ed-${field}-s">${label}${field==='autor'?' *':hv()}</label>
    <select id="ed-${field}-s" onchange="A.person('${field}',this.value)"><option value="">Vyberte…</option>
    ${list.map(n=>`<option value="${esc(n)}"${!custom&&v===n?' selected':''}>${esc(n)}</option>`).join('')}
    <option value="__c"${custom?' selected':''}>Jiné jméno…</option></select>
    <input type="text" id="ed-${field}-c" placeholder="Zadej jméno" value="${custom?esc(v):''}" style="${custom?'':'display:none;'}margin-top:8px" oninput="A.personText('${field}',this.value)"></div>`;
}
function spHTML(){
  return ED.spotreby.map((d,i)=>`<div class="sprow"><input type="date" value="${esc(d)}" aria-label="Datum spotřeby masa ${i+1}" oninput="A.sp(${i},this.value)">${ED.spotreby.length>1?xBtn(`A.spDel(${i})`,'Odebrat datum'):''}</div>`).join('')
    +(ED.spotreby.length<3?`<button type="button" class="btn sec" onclick="A.spAdd()">${ic('plus')}další datum spotřeby</button>`:'');
}
// suroviny jde přepočítat, jen když receptura (a u receptur „po výrobcích“ i výrobek) pořád existuje
const lzePocitat=rec=>!!rec&&(!rec.ingByVyr||!ED.vyrobek||ma(rec.ingByVyr,ED.vyrobek));
function ingHTML(){
  if(!ED.receptura)return '<div class="hint">Nejdřív vyber recepturu.</div>';
  const rec=RECS.find(r=>r.name===ED.receptura);
  if(rec&&rec.ingByVyr&&!ED.vyrobek)return '<div class="hint">Nejdřív vyber výrobek, suroviny se načtou podle něj.</div>';
  if(!ED.ing.length)return `<div class="hint warn">${rec?'Tato receptura zatím nemá žádné suroviny. Doplň je v Nastavení → Receptury a pak míchání otevři znovu.':'Receptura už neexistuje, suroviny nejsou k dispozici.'}</div>`;
  const kg=parseNum(ED.kg);
  const stara=!lzePocitat(rec)?'<div class="hint warn">Receptura nebo výrobek tohoto míchání už v Nastavení neexistuje. Suroviny zůstávají, jak byly zapsané – na jiné množství masa je appka nepřepočítá.</div>':'';
  const exact=rec&&kg>0&&ingsFor(rec,ED.vyrobek).some(i=>i.fix&&i.fix[String(kg)]!=null&&i.fix[String(kg)]!=='');
  if(ED.prip==='nova')return (exact?`<div class="hint ok">${ic('save',22)}Použity přesné hodnoty z receptury pro ${fmtNum(kg)} kg.</div>`:'')+
    `<div class="tblwrap"><table class="ing"><thead><tr><th>Surovina</th><th>Množství</th></tr></thead><tbody>`+
    ED.ing.map(i=>`<tr><td>${esc(i.name)}</td><td class="qty">${fmtNum(i.mnozstvi)} ${esc(i.unit)}</td></tr>`).join('')+
    '</tbody></table></div><div class="hint">Data spotřeby surovin se doplní až při uzavření přípravy, aby platila ta aktuální.</div>';
  return stara+(exact?`<div class="hint ok">${ic('save',22)}Použity přesné hodnoty z receptury pro ${fmtNum(kg)} kg.</div>`:'')+
    `<div class="tblwrap"><table class="ing"><thead><tr><th>Surovina</th><th>Množství</th><th>Datum spotřeby suroviny</th></tr></thead><tbody>`+
    ED.ing.map((i,ix)=>`<tr><td>${esc(i.name)}</td><td class="qty">${fmtNum(i.mnozstvi)} ${esc(i.unit)}</td><td${i.noDate?' class="nd"':''}>${i.noDate?'–':`<input type="date" value="${esc(i.datum||'')}" aria-label="Datum spotřeby: ${esc(i.name)}" oninput="A.ingDate(${ix},this.value)">`}</td></tr>`).join('')+
    '</tbody></table></div>';
}
function nesHTML(){
  const rec=RECS.find(r=>r.name===ED.receptura);
  if(!rec||!(rec.solNeso>0))return '';
  return `<label class="nes"><input type="checkbox"${ED.nesolena?' checked':''} onchange="A.nes(this.checked)">Nesolená surovina (sůl ${fmtNum(rec.solNeso)} kg na 100 kg masa)</label>`;
}
// Stripsy: nejčastější množství masa jedním klepnutím (100 / 150 kg), vedle pole pro jiné množství
// oblíbená množství masa: z receptury (Nastavení → receptura); Stripsy bez vlastních mají 100 / 150 kg
const KG_STRIPSY=[100,150];
function kgList(){
  const rec=RECS.find(r=>r.name===ED.receptura);
  if(rec&&Array.isArray(rec.kgFav)&&rec.kgFav.length)return rec.kgFav;
  return ED.skupina==='stripsy'?KG_STRIPSY:[];
}
function kgFieldHTML(){
  const l=kgList();
  if(!l.length)return `<div class="fld narrow" style="margin-bottom:0"><label for="ed-kg">Množství masa (kg)${hv()}</label><input type="text" class="kgf" inputmode="decimal" id="ed-kg" value="${esc(ED.kg)}" placeholder="např. 150" oninput="A.kg(this.value)"></div>`;
  return `<div class="fld" style="margin-bottom:0"><label for="ed-kg">Množství masa (kg)${hv()}</label><div class="kgvolba" id="ed-kgv">${l.map(k=>`<button type="button" class="kgbtn" data-k="${k}" aria-pressed="${parseNum(ED.kg)===k}" onclick="A.kgSet(${k})">${fmtNum(k)} kg</button>`).join('')}<input type="text" class="kgf" inputmode="decimal" id="ed-kg" value="${esc(ED.kg)}" placeholder="jiné množství" aria-label="Jiné množství masa (kg)" oninput="A.kg(this.value)"></div></div>`;
}
// Stripsy: receptury jako dlaždice (jedno klepnutí = receptura i výrobek); výrobek se ukáže, jen když má receptura víc výrobků
function recTilesList(){
  const l=RECS.filter(r=>r.skupina===ED.skupina).map(r=>r.name);
  if(ED.receptura&&l.indexOf(ED.receptura)<0)l.push(ED.receptura);   // smazaná receptura u starého míchání
  return l;
}
function recTilesHTML(){
  const rec=RECS.find(r=>r.name===ED.receptura),vic=rec&&(rec.vyrobky.length>1||(ED.vyrobek&&rec.vyrobky.indexOf(ED.vyrobek)<0));
  return `<div class="fld"><label>Receptura *</label><div class="rectiles" id="ed-rect">${recTilesList().map(n=>
    `<button type="button" class="rectile" aria-pressed="${n===ED.receptura}" onclick="A.recTile(this)" data-n="${esc(n)}">${esc(n)}${RECS.some(r=>r.name===n)?'':'<small>smazaná receptura</small>'}</button>`).join('')}</div></div>
    <div class="fld" id="ed-vyrbox"${vic?'':' hidden'}><label>Výrobek *</label><div id="ed-vyr">${vyrobekHTML()}</div></div>`;
}
const edSub=()=>jeDatum(ED.datum)?esc(dayName(ED.datum)):'';
// poznámka k dávkování z receptury – ukáže se i hned po výběru receptury v novém míchání
function noteHTML(){const note=(RECS.find(r=>r.name===ED.receptura)||{}).note;return note?`<div class="hint warn">${ic('poznamka',22)}<span>${esc(note)}</span></div>`:'';}
function editorHTML(){
  const isNew=ED.id===null,pr=ED.prip||'',k=ED.krok||0;
  const nadpis=pr==='nova'?'Nová příprava míchání':(pr?'Příprava míchání':(isNew?'Nové míchání':'Úprava míchání'));
  const uvod=pr==='nova'&&k===2?`<div class="hint prip">${ic('priprava',22)}<span><b>Příprava:</b> vyplň, co už víš. Datum spotřeby masa, množství masa a kdo míchal se doplní, až se bude míchat.</span></div>`
    :pr==='nova'?`<div class="hint prip">${ic('priprava',22)}<span><b>Příprava:</b> vyber den, na který je, a vyplň, co už víš. Uvidíš ji jen na tom dni. Datum spotřeby masa, množství masa a kdo míchal se doplní, až se bude míchat. Do výkazu ani tisku se příprava nepočítá, dokud se neuzavře.</span></div>`
    :(pr?`<div class="hint prip">${ic('priprava',22)}<span><b>Rozpracovaná příprava${ED.puvDen&&ED.puvDen<todayStr()?' z '+dKr(ED.puvDen)+' (zatím neuzavřená)':''}.</b> Doplň datum spotřeby masa, množství masa a kdo míchal a dej <b>Uložit míchání</b> – tím se zapíše do výkazu.</span></div>`:'');
  const ulozit=`<button type="button" class="btn" onclick="A.edSave()">${ic('save')}Uložit míchání</button>`,ulozitP=`<button type="button" class="btn prip" onclick="A.pripSave()">${ic('priprava')}Uložit přípravu</button>`;
  const tlacitka=pr==='nova'?ulozitP:(pr?ulozit+ulozitP+`<button type="button" class="btn danger" onclick="A.pripDel()">${ic('trash')}Smazat</button>`:ulozit+(isNew?'':`<button type="button" class="btn danger" onclick="A.edDel()">${ic('trash')}Smazat</button>`));
  const hlava=`<div class="panel g-${ED.skupina}${pr?' prip':''}"><div class="ph"><h2>${nadpis} – ${esc(GROUPS[ED.skupina]||'')}</h2><span class="sub" id="ed-sub">${edSub()}</span>${xBtn('A.edClose()','Zavřít')}</div>${k?krokyHTML():''}
  <div class="body"><div id="ed-err" class="err" style="display:none"></div>${uvod}`;
  const datumPole=pr?denHTML():`<div class="fld narrow"><label for="ed-datum">Datum masírování *</label><input type="date" id="ed-datum" value="${esc(ED.datum)}" oninput="A.set('datum',this.value)"></div>`;
  const zrusit=`<span class="sp2"></span><button type="button" class="btn out" onclick="A.edClose()">${ic('x')}Zrušit</button></div></div>`;
  if(k===1)return `${hlava}
    ${datumPole}
    <div id="ed-k1">${krok1HTML()}</div>
  </div>
  <div class="foot"><button type="button" class="btn" id="ed-dalsi" onclick="A.krok(2)"${k1Hotovo()?'':' disabled'}>Další krok${ic('right')}</button><span class="k1stav" id="ed-k1stav">${k1Stav()}</span>${zrusit}`;
  return `${hlava}
    ${k===2?souhrnHTML():datumPole+recTilesHTML()}
    <div class="blok"><h4>Maso</h4>
      <div class="fld"><label>Datum spotřeby masa${hv()} <span class="nb">${pr==='nova'?'(když ho ještě nevíš, nech prázdné)':'(u jednoho míchání může být víc dat)'}</span></label>
      <div id="ed-sp" class="splist">${spHTML()}</div></div>
      <div id="ed-kgw">${kgFieldHTML()}</div>
    </div>
    <div class="blok"><h4>Kdo míchal</h4>
      <div class="grid2" style="margin-bottom:0">${personHTML('masiroval','Masíroval',MASIROVAL)}${personHTML('autor','Autor záznamu',AUTORI)}</div>
    </div>
    <h3>Suroviny</h3><div id="ed-note">${noteHTML()}</div>
    <div id="ed-ing">${ingHTML()}</div>
    <div id="ed-nes" style="margin-top:14px">${nesHTML()}</div>
    <div style="margin-top:18px"><label for="ed-pozn">Poznámka</label><input type="text" id="ed-pozn" value="${esc(ED.poznamka)}" placeholder="Volitelná poznámka" oninput="A.set('poznamka',this.value)"></div>
  </div>
  <div class="foot">${tlacitka}${zrusit}`;
}
// výběr receptury (dlaždice Stripsů i krok 1): výrobek, předvyplnění dat spotřeby masa podle posledního míchání, suroviny
function vyberRec(name){
  ED.receptura=name;ED.nesolena=false;
  const rec=RECS.find(r=>r.name===name);
  if(rec){
    if(rec.vyrobky.length===1)ED.vyrobek=rec.vyrobky[0];
    else if(rec.vyrobky.indexOf(ED.vyrobek)<0)ED.vyrobek='';
    if(ED.id===null&&!ED.prip){   // u přípravy se datum spotřeby masa nepředvyplňuje – ještě není známé
      const l=lastOfRecipe(name);
      if(ED.autoSp||ED.spotreby.every(d=>!d)){
        if(l&&l.spotreby&&l.spotreby.length){ED.spotreby=l.spotreby.slice();ED.autoSp=true;}
        else if(ED.autoSp){ED.spotreby=[''];ED.autoSp=false;}   // nová receptura nemá předchozí míchání → nenechat data od jiné receptury
      }
    }
  }else ED.vyrobek='';
  recalc();
}
function recalc(){
  const rec=RECS.find(r=>r.name===ED.receptura);
  if(!lzePocitat(rec))return;   // bez platné receptury zůstanou suroviny, jak byly zapsané
  const kg=parseNum(ED.kg),prev=prazdny();
  ED.ing.forEach(i=>{prev[i.name]=i.datum;});
  ED.ing=ingsFor(rec,ED.vyrobek).map(ing=>({
    name:ing.name,unit:ing.unit,noDate:!!ing.noDate,
    mnozstvi:kg>0?((ED.nesolena&&rec.solNeso>0&&FIXMAP[normName(ing.name)]==='sul')?r2(rec.solNeso*kg/100):calcQty(ing,kg)):null,
    datum:ing.noDate?'':(prev[ing.name]?prev[ing.name]:(SDAT[ing.name]||''))
  }));
}
function syncEd(){
  const g=id=>document.getElementById(id);
  if(g('ed-datum'))ED.datum=g('ed-datum').value;
  if(g('ed-kg'))ED.kg=g('ed-kg').value;
  if(g('ed-pozn'))ED.poznamka=g('ed-pozn').value;
  ['masiroval','autor'].forEach(f=>{const c=g('ed-'+f+'-c');if(c&&c.style.display!=='none')ED[f]=c.value;});
  if(g('ed-sp'))ED.spotreby=Array.prototype.map.call(document.querySelectorAll('#ed-sp input[type=date]'),x=>x.value);
  document.querySelectorAll('#ed-ing input[type=date]').forEach((x,k)=>{
    const ix=Array.prototype.map.call(ED.ing,(i,n)=>i.noDate?-1:n).filter(n=>n>=0)[k];
    if(ix!==undefined)ED.ing[ix].datum=x.value;
  });
}

/* ---------- editor receptury ---------- */
function openRecEditor(i){
  if(i==null){
    RE={orig:null,name:'',podskupina:'',note:'',solNeso:'',skupina:'ostatni',vyrobky:[''],fixKgs:[],kgFav:[],per:false,sel:0,maps:[],ing:[{name:'Voda',unit:'l',per100:'',fix:{},noDate:true}]};
  }else{
    const r=RECS[i];
    RE={orig:r.name,name:r.name,podskupina:r.podskupina||'',note:r.note||'',solNeso:r.solNeso>0?fmtIn(r.solNeso):'',skupina:r.skupina,vyrobky:r.vyrobky.slice(),fixKgs:(r.fixKgs||[]).slice(),kgFav:(r.kgFav||[]).slice(),
        per:!!r.ingByVyr,sel:0,maps:[],ing:[]};
    const cv=list=>list.map(x=>{const fx={};Object.keys(x.fix||{}).forEach(k=>{fx[k]=fmtIn(x.fix[k]);});return {name:x.name,unit:x.unit,per100:fmtIn(x.per100),fix:fx,noDate:!!x.noDate};});
    if(r.ingByVyr){RE.maps=r.vyrobky.map(v=>cv(r.ingByVyr[v]||[]));RE.ing=RE.maps[0]||[];}
    else RE.ing=cv(r.ingredience);
    (RE.per?RE.maps:[RE.ing]).forEach(l=>l.forEach(x=>{const m=surFind(x.name);if(m){x.unit=m.unit;x.noDate=m.noDate;}}));
  }
  showOverlay(reHTML());
}
function reVyrHTML(){
  return RE.vyrobky.map((v,i)=>`<div class="sprow"><input type="text" value="${esc(v)}" placeholder="Název výrobku" aria-label="Výrobek ${i+1}" oninput="A.reVyr(${i},this.value)">${xBtn(`A.reVyrDel(${i})`,'Odebrat výrobek')}</div>`).join('')
    +`<button type="button" class="btn sec" onclick="A.reVyrAdd()">${ic('plus')}přidat výrobek</button>`;
}
function reIngHTML(){
  const ks=RE.fixKgs;
  const per=`<label class="chk"><input type="checkbox"${RE.per?' checked':''} onchange="A.rePer(this.checked)">Každý výrobek má vlastní suroviny</label>`+
    (RE.per?`<div class="fld" style="max-width:520px"><label for="re-sel">Suroviny výrobku:</label><select id="re-sel" onchange="A.reSel(+this.value)">${RE.vyrobky.map((v,i)=>`<option value="${i}"${i===RE.sel?' selected':''}>${esc(v||'(bez názvu)')}</option>`).join('')}</select></div>`:'');
  return per+`<div class="tblwrap"><table class="ing re"><thead><tr><th>Surovina</th><th>Jedn.</th><th>Na 100 kg</th>${ks.map((k,ki)=>`<th><span class="thk">Pevně ${fmtNum(k)} kg<button type="button" class="ibtn sm" onclick="A.reKgDel(${ki})" aria-label="Odebrat dávku ${fmtNum(k)} kg">${ic('x',20)}</button></span></th>`).join('')}<th>Bez data</th><th></th></tr></thead><tbody>`+(RE.ing.length?'':`<tr><td colspan="${5+ks.length}" class="hint">Zatím žádná surovina – přidej ji tlačítkem pod tabulkou.</td></tr>`)+
    RE.ing.map((x,i)=>`<tr>
      <td class="renm">${esc(x.name)}</td>
      <td class="reu">${x.unit==='l'?'l':'kg'}</td>
      <td><input type="text" inputmode="decimal" value="${esc(x.per100)}" style="width:110px" aria-label="Na 100 kg" oninput="A.reI(${i},'per100',this.value)"></td>
      ${ks.map(k=>`<td><input type="text" inputmode="decimal" value="${esc(x.fix[String(k)]||'')}" style="width:110px" aria-label="Pevně ${fmtNum(k)} kg" oninput="A.reFix(${i},'${k}',this.value)"></td>`).join('')}
      <td class="reu">${x.noDate?'ano':'–'}</td>
      <td>${xBtn(`A.reIngDel(${i})`,'Odebrat surovinu')}</td></tr>`).join('')+
    `</tbody></table></div><div class="row" style="margin-top:12px"><button type="button" class="btn sec" onclick="A.reIngAdd()">${ic('plus')}přidat surovinu</button><button type="button" class="btn sec" onclick="A.reKgAdd()">${ic('plus')}přidat pevnou dávku (kg)</button></div>`;
}
function reKgFavHTML(){
  return `<div class="kgchips">${RE.kgFav.map((k,i)=>`<span class="kgchip">${fmtNum(k)} kg<button type="button" class="ibtn sm" onclick="A.reKgFavDel(${i})" aria-label="Odebrat ${fmtNum(k)} kg">${ic('x',20)}</button></span>`).join('')}
    <button type="button" class="btn sec" onclick="A.reKgFavAdd()">${ic('plus')}přidat množství (kg)</button></div>`;
}
function reHTML(){
  const isNew=RE.orig===null;
  return `<div class="panel wide"><div class="ph"><h2>${isNew?'Nová receptura':'Receptura'}</h2>${isNew?'':`<span class="sub">${esc(RE.orig)}</span>`}${xBtn('A.edClose()','Zavřít')}</div>
  <div class="body"><div id="re-err" class="err" style="display:none"></div>
    <div class="grid2">
      <div><label for="re-name">Název receptury *</label><input type="text" id="re-name" value="${esc(RE.name)}" oninput="A.reF('name',this.value)"></div>
      <div><label for="re-sk">Skupina na tiskopisu</label><select id="re-sk" onchange="A.reF('skupina',this.value)">${Object.keys(GROUPS).map(g=>`<option value="${g}"${RE.skupina===g?' selected':''}>${GROUPS[g]}</option>`).join('')}</select></div>
    </div>
    <div class="fld"><label for="re-pod">Podskupina v seznamu při zadávání (např. Helifood; nech prázdné, když žádná)</label><input type="text" id="re-pod" value="${esc(RE.podskupina)}" style="max-width:380px" oninput="A.reF('podskupina',this.value)"></div>
    <div class="fld"><label for="re-note">Poznámka k dávkování (zobrazí se při zadání míchání)</label><input type="text" id="re-note" value="${esc(RE.note)}" oninput="A.reF('note',this.value)"></div>
    <div class="fld"><label for="re-sol">Sůl pro nesolenou surovinu (kg na 100 kg masa) — když vyplníš, při zadání míchání se objeví pole „Nesolená surovina“</label><input type="text" id="re-sol" inputmode="decimal" value="${esc(RE.solNeso)}" style="max-width:220px" oninput="A.reF('solNeso',this.value)"></div>
    <h3>Výrobky z této receptury</h3>
    <div class="hint">Jeden název se při zadání míchání doplní sám, při víc názvech se nabídne výběr.</div>
    <div id="re-vyr" class="vlist">${reVyrHTML()}</div>
    <h3>Oblíbená množství masa</h3>
    <div class="hint">Při zadání míchání se nabídnou jako tlačítka. Suroviny se přepočtou podle „Na 100 kg“ (nebo podle pevné dávky, když je pro to množství vyplněná).${RE.skupina==='stripsy'?' Bez vlastních množství se u Stripsů nabízí 100 a 150 kg.':''}</div>
    <div id="re-kgf">${reKgFavHTML()}</div>
    <h3>Suroviny</h3>
    <div class="hint">„Na 100 kg“ je základ pro přepočet na jiné množství masa. Pokud se má pro určité množství (třeba 100 nebo 150 kg) vážit vždy přesně dané množství, přidej „pevnou dávku“ a vyplň ji. U vyplněných dávek se použijí tato čísla místo přepočtu.</div>
    <div id="re-ing">${reIngHTML()}</div>
  </div>
  <div class="foot"><button type="button" class="btn" onclick="A.reSave()">${ic('save')}Uložit recepturu</button>${isNew?'':`<button type="button" class="btn danger" onclick="A.reDel()">${ic('trash')}Smazat</button>`}<span class="sp2"></span><button type="button" class="btn out" onclick="A.edClose()">${ic('x')}Zrušit</button></div></div>`;
}

/* ================= export do Excelu ================= */
function exportExcel(){
  if(!BATCHES.length){toast('Zatím nejsou žádné záznamy k exportu.');return;}
  if(typeof XLSX==='undefined'){toast('Knihovna pro Excel se nenačetla.');return;}
  const all=[];
  BATCHES.forEach(b=>(b.ingredience||[]).forEach(i=>{const k=i.name+' ('+i.unit+')';if(all.indexOf(k)<0)all.push(k);}));
  const ih=[];all.forEach(k=>{ih.push(k);ih.push(k+' — spotřeba suroviny');});
  const header=['Datum','Skupina','Výrobek','Receptura','Masa (kg)','Spotřeba výrobku','Masíroval','Autor záznamu','Poznámka'].concat(ih);
  const rows=BATCHES.slice().sort((a,b)=>a.datum===b.datum?a.id-b.id:(a.datum<b.datum?-1:1)).map(b=>{
    const m={};
    (b.ingredience||[]).forEach(i=>{const k=i.name+' ('+i.unit+')';m[k]=i.mnozstvi;m[k+' — spotřeba suroviny']=i.datum?fmtD(i.datum):'';});
    return [fmtD(b.datum),GROUPS[b.skupina]||'',b.vyrobek,b.receptura,b.kg,(b.spotreby||[]).map(fmtD).join(', '),b.masiroval,b.autor||'',b.poznamka||'']
      .concat(ih.map(c=>m[c]!==undefined?m[c]:''));
  });
  const ws=XLSX.utils.aoa_to_sheet([header].concat(rows));
  ws['!cols']=header.map(()=>({wch:22}));
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,'Masírování');
  XLSX.writeFile(wb,'masirovani_export_'+todayStr()+'.xlsx');
}

/* ================= akce (volané z HTML) ================= */
window.A={
  authClose(){authClose();},
  async authOk(){
    const a=document.getElementById('auth-1').value;
    if(!a){showErr('auth-err','Zadej heslo.');return;}
    busy('#auth-btn',true);
    const r=await sbA.auth.signInWithPassword({email:EMAIL.nastaveni,password:a});
    busy('#auth-btn',false);
    if(r.error){showErr('auth-err',/invalid/i.test(r.error.message)?'Špatné heslo.':chyba(r.error));return;}
    unlockUntil=Date.now()+600000;
    const cb=authCb;authClose();if(cb)cb();
  },
  async loginOk(){
    const p=document.getElementById('pw-login').value;
    if(!p){showErr('login-err','Zadej heslo.');return;}
    loginBusy(true);
    const r=await sb.auth.signInWithPassword({email:EMAIL.appka,password:p});
    if(r.error){ukazLogin(false,/invalid/i.test(r.error.message)?'Špatné heslo.':chyba(r.error).replace('Nic se neuložilo','Nepřihlášeno'));return;}
    if($('#overlay').style.display==='none'){S.day=todayStr();S.start=0;}   // nové přihlášení začíná dneškem (ne dnem, který zůstal otevřený od včera)
    LS.set(DEN_KEY,todayStr());start();
  },
  async setupOk(){
    const v=id=>document.getElementById(id).value;
    const a=v('pw-a1'),n=v('pw-n1');
    if(a.length<8||n.length<8){showErr('login-err','Obě hesla musí mít aspoň 8 znaků.');return;}
    if(a!==v('pw-a2')){showErr('login-err','Hesla do appky se neshodují.');return;}
    if(n!==v('pw-n2')){showErr('login-err','Hesla do Nastavení se neshodují.');return;}
    if(a===n){showErr('login-err','Heslo do appky a do Nastavení musí být rozdílné.');return;}
    loginBusy(true);
    const r=await sb.rpc('prvni_nastaveni',{heslo_appka:a,heslo_nastaveni:n});
    if(r.error){loginBusy(false);showErr('login-err',chyba(r.error));return;}
    const l=await sb.auth.signInWithPassword({email:EMAIL.appka,password:a});
    if(l.error){ukazLogin(false,'Hesla jsou uložená, přihlas se heslem do appky.');return;}
    const l2=await sbA.auth.signInWithPassword({email:EMAIL.nastaveni,password:n});
    if(!l2.error)unlockUntil=Date.now()+600000;
    LS.set(DEN_KEY,todayStr());toast('✓ Hesla nastavena.');start();
  },
  znovu(){start();},
  odhlasit(){odhlasit();},
  pwChange(ktere){needAuth(()=>{showOverlay(pwHTML(ktere));setTimeout(()=>{const e=document.getElementById('pw-1');if(e)e.focus();},50);});},
  async pwSave(ktere){
    const a=document.getElementById('pw-1').value;
    if(a.length<8){showErr('pw-err','Heslo musí mít aspoň 8 znaků.');return;}
    if(a!==document.getElementById('pw-2').value){showErr('pw-err','Hesla se neshodují.');return;}
    busy('#pw-btn',true);
    const r=await sbA.rpc('zmen_heslo',{ktere:ktere,nove:a});
    busy('#pw-btn',false);
    if(r.error){const m=String(r.error.message||'');showErr('pw-err',/aspoň|rozdíln/.test(m)?m:chyba(r.error));return;}
    closeOverlay();
    // databáze při změně hesla odhlásí všechna zařízení s tímto heslem – i toto
    if(ktere==='appka'){odhlasit('Heslo do appky je změněné. Všechna zařízení se odhlásila – přihlas se novým heslem.');return;}
    unlockUntil=0;try{await sbA.auth.signOut({scope:'local'});}catch(e){}
    S.tab='tiskopis';render();toast('✓ Heslo do Nastavení změněno. Odemkneš ho novým heslem.');
  },
  tab(t){
    if(t==='nastaveni'&&S.tab!=='nastaveni'&&Date.now()>=unlockUntil){needAuth(()=>{S.tab=t;render();window.scrollTo(0,0);});return;}
    S.tab=t;render();window.scrollTo(0,0);
  },
  day(n){S.day=addDays(S.day,n);S.start=0;render();},
  today(){S.day=todayStr();S.start=0;render();},
  setDay(v){if(!v)return;S.day=v;S.start=0;render();},
  group(g){S.group=g;S.start=0;render();},
  pg(d){S.start+=d*viewCols();render();},
  print(){renderPrint();window.print();},
  openDay(d){S.day=d;S.start=0;S.tab='tiskopis';render();window.scrollTo(0,0);},
  async surKey(e,i){   // posun klávesnicí: šipka nahoru / dolů
    const d=e.key==='ArrowUp'?-1:(e.key==='ArrowDown'?1:0);if(!d)return;
    e.preventDefault();const j=i+d;if(j<0||j>=SURL.length)return;
    const names=SURL.map(x=>x.n);[names[i],names[j]]=[names[j],names[i]];
    await surOrder(names);const g=document.querySelectorAll('.surrow .grip')[j];if(g)g.focus();
  },
  async surDate(el,v){   // podle názvu v řádku – pořadí na obrazovce se mezitím mohlo změnit
    const row=el&&el.closest&&el.closest('.surrow'),n=row&&row.dataset.n;if(!n)return;
    if(v&&!jeDatum(v))return;
    const x={n:n},old=SDAT[x.n];
    if(v)SDAT[x.n]=v;else delete SDAT[x.n];
    try{await ulozSuroviny([x.n]);}
    catch(e){if(old)SDAT[x.n]=old;else delete SDAT[x.n];render();toast('⚠ '+chyba(e));return;}
    render();toast(v?'✓ Datum uloženo.':'Datum smazáno.');
  },
  hf(v){S.hist.rec=v;render();},
  hreset(){S.hist.rec='';render();},
  hoff(d){S.hist.off=Math.max(0,S.hist.off+d);render();},
  hwk(m){S.hist.sel=m;S.hist.day='';render();},
  hday(d){S.hist.day=d;render();},
  export(){exportExcel();},
  fav(i){needAuth(async()=>{
    const n=RECS[i].name,old=FAV.slice(),k=FAV.indexOf(n);
    if(k>=0)FAV.splice(k,1);else FAV.push(n);
    try{await saveFav();}catch(e){FAV=old;toast('⚠ '+chyba(e));}
    render();
  });},
  oldImport(){needAuth(()=>document.getElementById('old-file').click());},
  oldImportFile(inp){
    const f=inp.files&&inp.files[0];if(!f)return;
    const rd=new FileReader();
    rd.onload=()=>{inp.value='';needAuth(()=>importStara(rd.result));};
    rd.readAsText(f,'utf-8');
  },

  /* --- várka --- */
  edit(id){openEditor(id);},
  add(){openEditor(null);},
  prip(id){openPrip(id);},
  pripAdd(){openPrip(null);},
  pripDen(v,zPole){
    ED.datum=v;
    const f=$('#ed-datum');if(f&&!zPole)f.value=v;
    document.querySelectorAll('#ed-denv .kgbtn').forEach(b=>b.setAttribute('aria-pressed',b.dataset.d===v));
    const sb_=document.getElementById('ed-sub');if(sb_)sb_.innerHTML=edSub();
  },
  edClose(){closeOverlay();},
  set(f,v){ED[f]=v;if(f==='datum'){const s=document.getElementById('ed-sub');if(s)s.innerHTML=edSub();}},
  kg(v){ED.kg=v;recalc();$('#ed-ing').innerHTML=ingHTML();const kv=$('#ed-kgv');if(kv)kv.querySelectorAll('.kgbtn').forEach(b=>b.setAttribute('aria-pressed',parseNum(v)===Number(b.dataset.k)));},
  kgSet(k){const f=$('#ed-kg');f.value=String(k);A.kg(f.value);},
  nes(v){ED.nesolena=v;recalc();$('#ed-ing').innerHTML=ingHTML();},
  dl(b){   // krok 1: klepnutí na dlaždici receptury
    if(ED.usp||b.dataset.n===ED.receptura)return;
    vyberRec(b.dataset.n);k1Obnov();
    const e=$('#ed-err');if(e)e.style.display='none';
    const vb=$('#ed-vyrdl');if(vb)vb.scrollIntoView({block:'nearest'});
  },
  dlVyr(b){ED.vyrobek=b.dataset.v;recalc();k1Obnov();const e=$('#ed-err');if(e)e.style.display='none';},
  usp(){if(DRAG)return;ED.usp=!ED.usp;k1Obnov();},
  krok(n){
    if(!ED||!ED.krok||ED.krok===n||DRAG)return;
    syncEd();
    if(n===2){
      if(!jeDatum(ED.datum)){showErr('ed-err',ED.prip?'Vyber den, na který je příprava.':'Vyplň datum masírování.');return;}
      if(ED.prip==='nova'&&ED.datum<todayStr()){showErr('ed-err','Den přípravy je v minulosti. Vyber dnešek nebo pozdější den.');return;}
      if(!k1Hotovo()){showErr('ed-err',!ED.receptura?'Vyber recepturu.':'Vyber ještě výrobek.');return;}
    }
    ED.krok=n;ED.usp=false;showOverlay(editorHTML());
  },
  rec(name){
    vyberRec(name);
    $('#ed-vyr').innerHTML=vyrobekHTML();
    $('#ed-kgw').innerHTML=kgFieldHTML();   // tlačítka množství masa podle receptury
    $('#ed-sp').innerHTML=spHTML();
    $('#ed-ing').innerHTML=ingHTML();$('#ed-nes').innerHTML=nesHTML();$('#ed-note').innerHTML=noteHTML();
  },
  recTile(b){
    A.rec(b.dataset.n);
    document.querySelectorAll('#ed-rect .rectile').forEach(t=>t.setAttribute('aria-pressed',t===b));
    const rec=RECS.find(r=>r.name===ED.receptura),box=$('#ed-vyrbox');if(box)box.hidden=!(rec&&rec.vyrobky.length>1);
  },
  vyr(v){ED.vyrobek=v;recalc();$('#ed-ing').innerHTML=ingHTML();},
  person(f,v){
    const c=document.getElementById('ed-'+f+'-c');
    if(v==='__c'){ED[f+'C']=true;ED[f]='';c.style.display='block';c.value='';c.focus();}
    else{ED[f+'C']=false;ED[f]=v;c.style.display='none';}
  },
  personText(f,v){ED[f]=v;},
  sp(i,v){ED.spotreby[i]=v;ED.autoSp=false;},
  spAdd(){syncEd();if(ED.spotreby.length<3){ED.spotreby.push('');ED.autoSp=false;$('#ed-sp').innerHTML=spHTML();}},
  spDel(i){syncEd();ED.spotreby.splice(i,1);if(!ED.spotreby.length)ED.spotreby=[''];$('#ed-sp').innerHTML=spHTML();},
  ingDate(ix,v){ED.ing[ix].datum=v;},
  async edSave(){
    syncEd();
    const miss=[];
    if(!ED.datum)miss.push('datum masírování');
    if(!ED.receptura)miss.push('receptura');
    if(!ED.vyrobek)miss.push('výrobek');
    const kg=parseNum(ED.kg);
    if(!(kg>0))miss.push('množství masa (kg)');
    const sp=ED.spotreby.filter(Boolean);
    if(!sp.length)miss.push('datum spotřeby');
    if(!String(ED.masiroval).trim())miss.push('masíroval');
    if(!String(ED.autor).trim())miss.push('autor záznamu');
    if(miss.length){showErr('ed-err','Vyplň prosím: '+miss.join(', ')+'.');return;}
    const rec=RECS.find(r=>r.name===ED.receptura);
    const old=ED.id?BATCHES.find(b=>b.id===ED.id):null;
    if(!lzePocitat(rec)&&ED.puvKg!=null&&kg!==ED.puvKg){showErr('ed-err','Receptura nebo výrobek tohoto míchání už v Nastavení neexistuje, proto appka neumí přepočítat suroviny na jiné množství masa. Vrať původních '+fmtNum(ED.puvKg)+' kg, nebo vyber platnou recepturu.');return;}
    if(ED.prip&&!lzePocitat(rec)&&ED.puvKg==null){showErr('ed-err','Receptura nebo výrobek této přípravy už v Nastavení neexistuje a příprava neměla zadané množství masa, takže suroviny nejde spočítat. Vyber platnou recepturu.');return;}
    const pripId=ED.pripId||null;
    const ing=ED.ing.map(i=>({name:i.name,unit:i.unit,mnozstvi:i.mnozstvi,datum:i.noDate?'':(i.datum||''),noDate:!!i.noDate}));
    if(!old&&!ED.nid)ED.nid=newId();   // číslo nového míchání se při opakovaném uložení (po výpadku spojení) nemění → nevznikne dvakrát
    const nb={nesolena:!!ED.nesolena,id:old?old.id:ED.nid,datum:ED.datum,skupina:ED.skupina,receptura:ED.receptura,vyrobek:ED.vyrobek,kg:kg,
              spotreby:sp,masiroval:String(ED.masiroval).trim(),autor:String(ED.autor).trim(),poznamka:String(ED.poznamka).trim(),ingredience:ing};
    const btn=OKNO;busy(btn,true);
    try{await ulozMichani(nb,pripId);}
    catch(e){busy(btn,false);showErr('ed-err',chyba(e));return;}   // okno zůstane otevřené, nic se neztratí
    const zmen=[];
    // datum suroviny se stane novým výchozím v Surovinách: u nového míchání každé zadané, u úpravy jen to, které se teď změnilo
    const puv=prazdny();if(old)(old.ingredience||[]).forEach(i=>{puv[i.name]=i.datum||'';});
    ing.forEach(i=>{if(!i.datum||SDAT[i.name]===i.datum||(old&&puv[i.name]===i.datum))return;SDAT[i.name]=i.datum;zmen.push(i.name);});
    ulozSuroviny(zmen).catch(e=>toast('⚠ Míchání uloženo, ale data surovin ne: '+chyba(e)));
    const bi=BATCHES.findIndex(b=>b.id===nb.id);
    if(bi>=0)BATCHES[bi]=nb;else BATCHES.push(nb);
    if(pripId)PRIP=PRIP.filter(p=>p.id!==pripId);   // databáze přípravu uzavřela sama při uložení míchání
    S.day=nb.datum;S.group=nb.skupina;
    const dl=dayBatches(nb.datum,nb.skupina),idx=dl.findIndex(b=>b.id===nb.id),c=viewCols();
    S.start=Math.floor((pripList(nb.skupina,nb.datum).length+dl.length-1-idx)/c)*c;   // na obrazovce jsou první přípravy, pak míchání od nejnovějšího
    closeOverlay();render();
    toast('✓ Míchání uloženo — '+GROUPS[nb.skupina]+', sloupec '+(idx+1));
  },
  async pripSave(){
    syncEd();
    const miss=[];
    if(!jeDatum(ED.datum))miss.push('den přípravy');
    if(!ED.receptura)miss.push('receptura');
    if(!ED.vyrobek)miss.push('výrobek');
    if(!String(ED.autor).trim())miss.push('autor záznamu');
    if(miss.length){showErr('ed-err','Vyplň prosím: '+miss.join(', ')+'.');return;}
    if(ED.datum<todayStr()){showErr('ed-err','Den přípravy je v minulosti. Vyber dnešek nebo pozdější den.');return;}
    const kgT=String(ED.kg).trim(),kgN=parseNum(ED.kg),kg=kgN>0?kgN:null;
    if(kgT!==''&&kg===null){showErr('ed-err','Množství masa není platné číslo. Oprav ho, nebo pole nech prázdné.');return;}
    const rec=RECS.find(r=>r.name===ED.receptura);
    if(ED.prip==='otevrena'&&!lzePocitat(rec)&&kg!==ED.puvKg){showErr('ed-err','Receptura nebo výrobek této přípravy už v Nastavení neexistuje, proto appka neumí přepočítat suroviny na jiné množství masa. Vrať původní množství, nebo vyber platnou recepturu.');return;}
    // data spotřeby surovin se do přípravy neukládají – doplní se aktuální až při uzavření
    const ing=ED.ing.map(i=>({name:i.name,unit:i.unit,mnozstvi:kg?i.mnozstvi:null,datum:'',noDate:!!i.noDate}));
    const stara=ED.pripId?PRIP.find(p=>p.id===ED.pripId):null;
    if(!ED.pripId&&!ED.nid)ED.nid=newId();
    const nb={id:ED.pripId||ED.nid,datum:ED.datum,skupina:ED.skupina,receptura:ED.receptura,vyrobek:ED.vyrobek,kg:kg,spotreby:ED.spotreby.filter(Boolean),
              masiroval:String(ED.masiroval).trim(),autor:String(ED.autor).trim(),poznamka:String(ED.poznamka).trim(),nesolena:!!ED.nesolena,ingredience:ing,
              vytvoreno:stara?stara.vytvoreno:new Date().toISOString()};
    busy(OKNO,true);
    let st;
    try{st=await ulozPripravu(nb);}
    catch(e){busy(OKNO,false);showErr('ed-err',chyba(e));return;}
    if(st&&(st.uzavreno||st.smazano)){   // mezitím ji uzavřelo nebo smazalo jiné zařízení
      PRIP=PRIP.filter(p=>p.id!==nb.id);closeOverlay();render();
      toast('Tuhle přípravu už mezitím někdo '+(st.uzavreno?'uzavřel jako míchání':'smazal')+'.');return;
    }
    const pi=PRIP.findIndex(p=>p.id===nb.id);
    if(pi>=0)PRIP[pi]=nb;else PRIP.push(nb);
    S.group=nb.skupina;
    const tady=nb.datum===S.day,t=todayStr();   // zůstáváme na zobrazeném dni; příprava na jiný den je vidět až po přepnutí na něj
    if(tady)S.start=0;
    closeOverlay();render();
    toast(tady?'✓ Příprava uložena — visí vlevo, dokud se neuzavře':'✓ Příprava uložena na '+(nb.datum===t?'dnešek ':(nb.datum===addDays(t,1)?'zítra ':''))+dKr(nb.datum)+' — uvidíš ji po přepnutí na ten den');
  },
  async pripDel(){
    if(!confirm('Opravdu smazat tuto přípravu? Ze seznamu zmizí, v historii změn zůstane.'))return;
    const id=ED.pripId;busy(OKNO,true);
    try{await smazPripravu(id);}catch(e){busy(OKNO,false);showErr('ed-err',chyba(e));return;}
    PRIP=PRIP.filter(p=>p.id!==id);closeOverlay();render();toast('Příprava byla smazána.');
  },
  async edDel(){
    if(!confirm('Opravdu smazat toto míchání? Z výkazu zmizí, v historii změn zůstane.'))return;
    const id=ED.id;busy(OKNO,true);
    try{await smazMichani(id);}catch(e){busy(OKNO,false);showErr('ed-err',chyba(e));return;}
    BATCHES=BATCHES.filter(b=>b.id!==id);closeOverlay();render();toast('Míchání bylo smazáno.');
  },

  /* --- receptury --- */
  recExport(){
    const data={app:'masirovani',verze:1,ulozeno:new Date().toISOString(),receptury:RECS,oblibene:FAV};
    const blob=new Blob([JSON.stringify(data,null,1)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='masirovani_receptury_'+todayStr()+'.json';
    document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
    toast('✓ Receptury uloženy do souboru.');
  },
  recImport(){needAuth(()=>document.getElementById('rec-file').click());},
  recImportFile(inp){
    const f=inp.files&&inp.files[0];if(!f)return;
    const rd=new FileReader();
    rd.onload=()=>{
      inp.value='';
      let d;try{d=JSON.parse(rd.result);}catch(e){toast('⚠ Soubor se nepodařilo přečíst.');return;}
      const src=d&&d.receptury,list=cisteRecs(src);   // každá receptura se srovná do známého tvaru; poškozený soubor se odmítne celý
      const ok=Array.isArray(src)&&list.length&&list.length===src.length&&src.every(q=>q&&ma(GROUPS,q.skupina)&&Array.isArray(q.vyrobky)&&(Array.isArray(q.ingredience)||q.ingByVyr));
      if(!ok){toast('⚠ Soubor neobsahuje správné receptury.');return;}
      if(!confirm('Načíst '+list.length+' receptur ze souboru? Stávající receptury se přepíšou. Už uložená míchání zůstanou beze změny.'))return;
      needAuth(async()=>{
        const bR=RECS,bF=FAV;
        RECS=list;
        FAV=Array.isArray(d.oblibene)?texty(d.oblibene):FAV;
        try{await saveRecs();await saveFav();}catch(e){RECS=bR;FAV=bF;render();toast('⚠ '+chyba(e));return;}
        render();toast('✓ Receptury načteny ('+RECS.length+').');
      });
    };
    rd.readAsText(f,'utf-8');
  },
  recNew(){needAuth(()=>openRecEditor(null));},
  recEdit(i){needAuth(()=>openRecEditor(i));},
  reF(f,v){RE[f]=v;},
  reVyr(i,v){RE.vyrobky[i]=v;if(RE.per){const o=document.querySelector('#re-ing select option[value="'+i+'"]');if(o)o.textContent=v||'(bez názvu)';}},
  reVyrAdd(){RE.vyrobky.push('');if(RE.per)RE.maps.push([]);$('#re-vyr').innerHTML=reVyrHTML();if(RE.per)$('#re-ing').innerHTML=reIngHTML();},
  reVyrDel(i){RE.vyrobky.splice(i,1);if(RE.per)RE.maps.splice(i,1);if(!RE.vyrobky.length){RE.vyrobky=[''];if(RE.per)RE.maps=[[]];}
    if(RE.per){RE.sel=Math.min(RE.sel,RE.vyrobky.length-1);RE.ing=RE.maps[RE.sel];$('#re-ing').innerHTML=reIngHTML();}$('#re-vyr').innerHTML=reVyrHTML();},
  rePer(on){
    if(on){RE.per=true;RE.maps=RE.vyrobky.map(()=>clone(RE.ing));RE.sel=0;RE.ing=RE.maps[0];}
    else{if(RE.maps.length&&!confirm('Vypnout? Zůstanou suroviny prvního výrobku ('+(RE.vyrobky[0]||'')+'), ostatní se zahodí.')){$('#re-ing').innerHTML=reIngHTML();return;}RE.ing=RE.maps[0]?clone(RE.maps[0]):RE.ing;RE.per=false;RE.maps=[];RE.sel=0;}
    $('#re-ing').innerHTML=reIngHTML();
  },
  reSel(i){RE.sel=i;RE.ing=RE.maps[i];$('#re-ing').innerHTML=reIngHTML();},
  reI(i,f,v){RE.ing[i][f]=v;},
  reFix(i,k,v){RE.ing[i].fix[k]=v;},
  reIngAdd(){spOpen();},
  nastTab(k){S.nast=k;render();},
  szNew(){needAuth(()=>{SZ={orig:null,name:'',unit:'kg',noDate:false};showOverlay(szHTML());setTimeout(()=>{const e=document.getElementById('sz-name');if(e)e.focus();},50);});},
  szEdit(i){const x=SZL[i];if(!x)return;needAuth(()=>{SZ={orig:x.name,name:x.name,unit:x.unit,noDate:x.noDate};showOverlay(szHTML());});},
  szSave(){needAuth(()=>szSave2());},
  reIngDel(i){RE.ing.splice(i,1);$('#re-ing').innerHTML=reIngHTML();},
  reKgFavAdd(){
    const v=parseNum(prompt('Oblíbené množství masa v kg (např. 80):'));
    if(!(v>0))return;
    if(RE.kgFav.indexOf(v)>=0){toast('Toto množství už v receptuře je.');return;}
    RE.kgFav.push(v);RE.kgFav.sort((a,b)=>a-b);$('#re-kgf').innerHTML=reKgFavHTML();
  },
  reKgFavDel(i){RE.kgFav.splice(i,1);$('#re-kgf').innerHTML=reKgFavHTML();},
  reKgAdd(){
    const v=parseNum(prompt('Pro kolik kg masa má být pevná dávka? (např. 120)'));
    if(!(v>0))return;
    if(RE.fixKgs.indexOf(v)>=0){toast('Tato dávka už v tabulce je.');return;}
    RE.fixKgs.push(v);RE.fixKgs.sort((a,b)=>a-b);$('#re-ing').innerHTML=reIngHTML();
  },
  reKgDel(ki){
    const k=String(RE.fixKgs[ki]);
    if(!confirm('Odebrat pevnou dávku pro '+k+' kg?'))return;
    RE.fixKgs.splice(ki,1);RE.ing.forEach(x=>{delete x.fix[k];});$('#re-ing').innerHTML=reIngHTML();
  },
  reSave(){needAuth(()=>A.reSave2());},
  reSave2(){
    const name=RE.name.trim(),errs=[];
    if(!name)errs.push('Vyplň název receptury.');
    else if(RECS.some(r=>r.name.toLowerCase()===name.toLowerCase()&&r.name!==RE.orig))errs.push('Receptura s tímto názvem už existuje.');
    const parseIngs=(list,tag)=>{
    const ing=[];
    list.forEach((x,ix)=>{
      const nm=x.name.trim();
      const blank=!nm&&!String(x.per100).trim()&&Object.keys(x.fix).every(k=>!String(x.fix[k]).trim());
      if(blank)return;
      if(!nm){errs.push(tag+'surovina č. '+(ix+1)+' nemá název.');return;}
      const p=parseNum(x.per100);
      if(!(p>=0)){errs.push(tag+'u suroviny „'+nm+'“ doplň množství na 100 kg.');return;}
      const fix={};
      RE.fixKgs.forEach(k=>{
        const s=String(x.fix[String(k)]==null?'':x.fix[String(k)]).trim();
        if(s==='')return;
        const n=parseNum(s);
        if(!(n>=0))errs.push(tag+'u suroviny „'+nm+'“ je špatné číslo pro '+fmtNum(k)+' kg.');else fix[String(k)]=n;
      });
      const o={name:nm,unit:x.unit,per100:p};
      if(x.noDate)o.noDate=true;
      if(Object.keys(fix).length)o.fix=fix;
      ing.push(o);
    });
      return ing;
    };
    let ing=[],ingBy=null;
    const vy=RE.vyrobky.map(x=>x.trim());
    const vyN=vy.filter(Boolean);
    if(new Set(vyN.map(v=>v.toLowerCase())).size!==vyN.length)errs.push('Dva výrobky mají stejný název.');
    if(RE.per){
      ingBy={};
      vy.forEach((v,k)=>{if(!v){errs.push('Výrobek č. '+(k+1)+' nemá název.');return;}ingBy[v]=parseIngs(RE.maps[k]||[],v+': ');});
    }else ing=parseIngs(RE.ing,'');
    const maSul=l=>l.some(i=>FIXMAP[normName(i.name)]==='sul');
    if(!errs.length&&parseNum(RE.solNeso)>0&&!(ingBy?Object.keys(ingBy).every(k=>maSul(ingBy[k])):maSul(ing)))
      errs.push('Je vyplněná „Sůl pro nesolenou surovinu“, ale mezi surovinami chybí Jedlá sůl – zaškrtnutí „Nesolená surovina“ by pak nic nezměnilo. Přidej sůl, nebo pole vymaž.');
    if(errs.length){showErr('re-err',errs.join(' '));return;}
    const vyr=RE.vyrobky.map(s=>s.trim()).filter(Boolean);
    if(!vyr.length)vyr.push(name);
    const allIng=ingBy?Object.keys(ingBy).reduce((a,k)=>a.concat(ingBy[k]),[]):ing;
    const fk=RE.fixKgs.filter(k=>allIng.some(i=>i.fix&&i.fix[String(k)]!=null));
    const rec={name:name,skupina:RE.skupina,vyrobky:vyr,ingredience:ing,fixKgs:fk,note:RE.note.trim(),solNeso:(parseNum(RE.solNeso)>0?parseNum(RE.solNeso):0),podskupina:RE.podskupina.trim(),kgFav:RE.kgFav.slice()};
    if(ingBy)rec.ingByVyr=ingBy;
    const nR=RECS.slice();let nF=FAV;
    if(RE.orig===null)nR.push(rec);
    else{
      const ix=nR.findIndex(r=>r.name===RE.orig);
      if(ix>=0)nR[ix]=rec;else nR.push(rec);   // recepturu mezitím někdo jinde smazal nebo přejmenoval → uložit jako novou, úprava se neztratí
      if(name!==RE.orig)nF=FAV.map(n=>n===RE.orig?name:n);
    }
    ulozRecFav(nR,nF,'re-err','✓ Receptura uložena.',RE.orig!==null&&name!==RE.orig?RPOR.map(n=>n===RE.orig?name:n):RPOR);
  },
  reDel(){needAuth(()=>{
    if(!confirm('Opravdu smazat recepturu „'+RE.orig+'“? Už uložená míchání zůstanou beze změny.'))return;
    ulozRecFav(RECS.filter(r=>r.name!==RE.orig),FAV.filter(n=>n!==RE.orig),'re-err','Receptura byla smazána.',RPOR.filter(n=>n!==RE.orig));
  });}
};
// uloží receptury (a oblíbené, když se změnily); při chybě nechá okno otevřené a nic nezmění
async function ulozRecFav(nR,nF,errId,ok,nP){
  const bR=RECS,bF=FAV,bP=RPOR,favZmena=JSON.stringify(nF)!==JSON.stringify(FAV),porZmena=JSON.stringify(nP)!==JSON.stringify(RPOR);
  RECS=nR;FAV=nF;RPOR=nP;
  busy(OKNO,true);
  try{await saveRecs();if(favZmena)await saveFav();if(porZmena)await ulozNastaveni('poradi_receptur',nP);}
  catch(e){RECS=bR;FAV=bF;RPOR=bP;busy(OKNO,false);showErr(errId,chyba(e));return;}
  closeOverlay();render();toast(ok);
}

// převod dat ze staré appky (soubor ze zařízení, kde se zapisovalo jen do prohlížeče)
async function importStara(text){
  let d;try{d=JSON.parse(text);}catch(e){toast('⚠ Soubor se nepodařilo přečíst.');return;}
  const s=d&&d.data;
  if(!d||d.app!=='masirovani-stara-data'||!s){toast('⚠ Tohle není soubor se starými daty masírování.');return;}
  const fixIng=list=>(Array.isArray(list)?list:[]).forEach(i=>{if(i&&ma(NAME_FIX,i.name))i.name=NAME_FIX[i.name];});
  let varky=Array.isArray(s.mas2_varky)?s.mas2_varky:null;
  if(!varky&&Array.isArray(s.mas_zaznamy)){   // úplně stará verze appky
    varky=s.mas_zaznamy.filter(z=>z&&typeof z==='object').map((z,zi)=>{const rec=RECS.find(r=>r.name===z.receptura);return {
      id:z.id?Number(z.id)*1000:Date.now()*1000+zi,datum:z.datum,skupina:rec?rec.skupina:'ostatni',receptura:z.receptura,vyrobek:z.vyrobek,kg:z.kg,
      spotreby:(z.spotreby&&z.spotreby.length)?z.spotreby:(z.spotreba?[z.spotreba]:[]),masiroval:z.masiroval||'',autor:z.autor||'',poznamka:z.poznamka||'',
      ingredience:(Array.isArray(z.ingredience)?z.ingredience:[]).filter(i=>i&&typeof i==='object').map(i=>({name:i.name,unit:i.unit,mnozstvi:i.mnozstvi,datum:i.datumSuroviny||'',noDate:!!i.noDate||i.name==='Voda'}))};});
  }
  varky=(varky||[]).filter(b=>b&&typeof b==='object'&&b.id&&b.datum&&b.receptura);
  varky.forEach(b=>fixIng(b.ingredience));
  // každé míchání se srovná do známého tvaru; co nemá platné číslo, datum, kg nebo výrobek, se nepřevede
  const rows=varky.map(b=>batchToRow(rowToBatch(b))).filter(r=>isFinite(r.id)&&r.id>0&&jeDatum(r.datum)&&r.kg>0&&r.vyrobek&&r.receptura);
  const recs0=Array.isArray(s.mas2_receptury)&&s.mas2_receptury.length?s.mas2_receptury:null;
  if(recs0)recs0.forEach(q=>{if(!q||typeof q!=='object')return;fixIng(q.ingredience);if(q.ingByVyr&&typeof q.ingByVyr==='object')Object.keys(q.ingByVyr).forEach(k=>fixIng(q.ingByVyr[k]));});
  const recs=recs0?cisteRecs(recs0):null;
  if(recs0&&!recs.length){toast('⚠ Receptury v souboru nejsou čitelné – nic se nenahrálo.');return;}
  const sdat=prazdny(),sd=s.mas_suroviny_datumy&&typeof s.mas_suroviny_datumy==='object'?s.mas_suroviny_datumy:{};
  Object.keys(sd).forEach(k=>{const n=ma(NAME_FIX,k)?NAME_FIX[k]:k;if(jeDatum(sd[k])&&!SDAT[n])sdat[n]=sd[k];});   // jen tam, kde online žádné datum není
  const nove=rows.filter(b=>!BATCHES.some(x=>x.id===b.id)).length,nSd=Object.keys(sdat).length;
  if(!confirm('V souboru je '+rows.length+' míchání, z toho '+nove+' nových. Míchání, která už online jsou, zůstanou beze změny.\n'+nSd+' dat surovin se doplní tam, kde online žádné datum není.'+(recs?'\n'+recs.length+' receptur – stávající receptury se přepíšou.':'')+'\n\nNačíst?'))return;
  toast('Nahrávám…');
  try{
    // jen přidává: záznam se stejným číslem, který už online je, se nepřepíše
    for(let i=0;i<rows.length;i+=500)await app(sb.from('michani').upsert(rows.slice(i,i+500),{onConflict:'id',ignoreDuplicates:true}));
    Object.keys(sdat).forEach(k=>{SDAT[k]=sdat[k];});
    await ulozSuroviny(Object.keys(sdat));
    if(recs){RECS=recs;await saveRecs();if(Array.isArray(s.mas_oblibene)){FAV=texty(s.mas_oblibene);await saveFav();}}
    await nactiVse();
  }catch(e){toast('⚠ '+chyba(e));try{await nactiVse();}catch(_){}render();return;}
  render();toast('✓ Převedeno: '+nove+' nových míchání'+(recs?', '+recs.length+' receptur':'')+'.');
}

let rt=null;
window.addEventListener('resize',function(){
  clearTimeout(rt);
  rt=setTimeout(()=>{if(S.tab==='tiskopis'&&$('#overlay').style.display==='none')render();},150);
});
/* ================= tablet: rolovací výběr data (den – měsíc – rok) =================
   Jen u dotyku (ne myš), jen v okně míchání a v Surovinách. Nativní výběr se nepustí,
   hodnota se zapíše do původního pole a vyvolá jeho input/change – logika appky zůstává stejná. */
const MES_JM=['leden','únor','březen','duben','květen','červen','červenec','srpen','září','říjen','listopad','prosinec'];
const DP_H=56;   // výška jedné položky v kolečku
let DP=null;
function dpCil(t){
  if(MYS.matches||DP)return null;
  const inp=t&&t.closest&&t.closest('input[type=date]');
  return inp&&inp.closest('#overlay,.surlist')?inp:null;
}
function dpCol(id,items,sel){
  return `<div class="dpcol" id="${id}" tabindex="-1">${'<div class="dpi"></div>'.repeat(2)}${items.map((t,i)=>`<div class="dpi${i===sel?' on':''}" data-i="${i}">${t}</div>`).join('')}${'<div class="dpi"></div>'.repeat(2)}</div>`;
}
function dpOpen(inp){
  const t=todayStr(),v=/^\d{4}-\d{2}-\d{2}$/.test(inp.value)?inp.value:t;
  const y=+v.slice(0,4),m=+v.slice(5,7),d=+v.slice(8,10),ty=+t.slice(0,4);
  const y0=Math.min(y,ty-2),years=[];for(let k=y0;k<=Math.max(y,ty+6);k++)years.push(k);
  const days=[];for(let k=1;k<=31;k++)days.push(k+'.');
  const lab=inp.getAttribute('aria-label')||(inp.id&&document.querySelector('label[for="'+inp.id+'"]')?.textContent)||'Datum';
  const el=document.createElement('div');el.className='dpick';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Výběr data');
  el.innerHTML=`<div class="dpbox"><div class="dphead"><b>Vyber datum</b><small>${esc(lab.replace(/\s*\*.*$/,''))}</small></div>
    <div class="dpwheels"><div class="dpband"></div>${dpCol('dp-d',days,d-1)}${dpCol('dp-m',MES_JM.map((n,i)=>n[0].toUpperCase()+n.slice(1)+' – '+String(i+1).padStart(2,'0')),m-1)}${dpCol('dp-y',years,years.indexOf(y))}</div>
    <div class="dpfoot"><button type="button" class="btn out" data-a="x">${ic('x')}Zrušit</button>${inp.closest('#ed-datum')||inp.id==='ed-datum'?'':`<button type="button" class="btn out" data-a="c">Vymazat</button>`}<button type="button" class="btn" data-a="ok">${ic('save')}Hotovo</button></div></div>`;
  document.body.appendChild(el);
  DP={el:el,inp:inp,years:years};
  const cols=[...el.querySelectorAll('.dpcol')];
  [d-1,m-1,years.indexOf(y)].forEach((ix,k)=>{cols[k].scrollTop=ix*DP_H;});
  cols.forEach(c=>{
    let tm=0;
    c.addEventListener('scroll',()=>{const ix=Math.round(c.scrollTop/DP_H);c.querySelectorAll('.dpi[data-i]').forEach(x=>x.classList.toggle('on',+x.dataset.i===ix));clearTimeout(tm);tm=setTimeout(dpClamp,140);},{passive:true});
    c.addEventListener('click',e=>{const it=e.target.closest('.dpi[data-i]');if(it)c.scrollTo({top:+it.dataset.i*DP_H,behavior:'smooth'});});
  });
  el.addEventListener('click',e=>{
    const b=e.target.closest('button[data-a]');
    if(b){const a=b.dataset.a;if(a==='ok')dpSet(dpValue());else if(a==='c')dpSet('');else dpClose();return;}
    if(e.target===el)dpClose();
  });
}
function dpIx(id){const c=DP.el.querySelector('#'+id);return Math.max(0,Math.round(c.scrollTop/DP_H));}
function dpValue(){
  const y=DP.years[Math.min(DP.years.length-1,dpIx('dp-y'))],m=Math.min(11,dpIx('dp-m'))+1;
  const max=new Date(y,m,0).getDate(),d=Math.min(max,dpIx('dp-d')+1);
  return y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
}
function dpClamp(){   // 31. v měsíci, který má méně dní → posune na poslední den
  if(!DP)return;
  const v=dpValue(),d=+v.slice(8,10),c=DP.el.querySelector('#dp-d');
  if(dpIx('dp-d')+1>d)c.scrollTo({top:(d-1)*DP_H,behavior:'smooth'});
}
function dpSet(v){
  const inp=DP.inp;dpClose();
  inp.value=v;
  inp.dispatchEvent(new Event('input',{bubbles:true}));
  inp.dispatchEvent(new Event('change',{bubbles:true}));
}
function dpClose(){if(!DP)return;DP.el.remove();DP=null;}
// klepnutí prstem: zrušit nativní výběr (touchend bez posunu), myší v napodobeném tabletu: mousedown + click
let dpTouch=null;
document.addEventListener('touchstart',e=>{const inp=dpCil(e.target);dpTouch=inp?{inp:inp,x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
document.addEventListener('touchend',e=>{
  if(!dpTouch)return;const t=e.changedTouches[0],o=dpTouch;dpTouch=null;
  if(Math.abs(t.clientX-o.x)>10||Math.abs(t.clientY-o.y)>10)return;   // to bylo posouvání stránky
  e.preventDefault();o.inp.blur();dpOpen(o.inp);
},{passive:false});
document.addEventListener('mousedown',e=>{if(dpCil(e.target))e.preventDefault();},true);
document.addEventListener('click',e=>{const inp=dpCil(e.target);if(inp){e.preventDefault();dpOpen(inp);}},true);
document.addEventListener('keydown',e=>{if(DP&&e.key==='Escape'){e.stopPropagation();dpClose();}},true);
start();
})();
