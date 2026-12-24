/* Character portrait system and reliable search/filter layer for The Black Warrant.
   Cinematic images are prompted per character at runtime; bespoke SVG portraits remain as a graceful fallback.
   All artwork is interpretive, not canonical reference art. */
(function(){
'use strict';
if(typeof CARDS==='undefined'||typeof renderArchive!=='function'||typeof renderPeople!=='function')return;

function norm(v){
 return String(v==null?'':v).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim();
}
function flattenText(v){
 if(v==null)return [];
 if(typeof v==='string'||typeof v==='number')return [String(v)];
 if(Array.isArray(v))return v.flatMap(flattenText);
 if(typeof v==='object')return Object.values(v).flatMap(flattenText);
 return [];
}
const curatedStoryCards=CARDS.slice();
let registeredProfileCards=[];
let registeredPeoplePromise=null;
let registeredPeopleError=null;
let registeredCharacterTotal=0;
let registeredCompanionTotal=0;
const polityLabels={
 garam:'Garam Empire',garamov_domain:'Garamov Domain',ashen:'Ashen Empire',
 eastern_steppe:'Eastern Steppe Empire',steppe:'Eastern Steppe Empire',
 avarran:'Avarran High Empire',ordel:'Ordel River Empire',skeld:'Skeld Maritime Empire',
 thornwald:'Thornwald Empire',valedorn:'Valedorn & the Lion Crown',
 veyrmark:'Veyrmark',lumenhold:'Lumenhold',ironvale:'Ironvale',
 marcher:'Marcher League',marcher_league:'Marcher League'
};
function humanizeId(value){
 return String(value||'Independent').replace(/[_-]+/g,' ').replace(/\b\w/g,ch=>ch.toUpperCase());
}
function makeRegistryCard(record,index,recordType,capability,houses,locations){
 const name=String(record.name||record.title||record.id||'Unnamed registered person');
 const roleTitle=String(record.title||humanizeId(record.role||record.species||'Registered person'));
 const polity=polityLabels[record.polityId]||humanizeId(record.polityId||'Independent');
 const house=record.houseId?houses.get(record.houseId):'';
 const faction=[polity,house&&house!==polity?house:''].filter(Boolean).join(' · ');
 const summary=String(record.publicStance||record.startSummary||record.summary||record.description||'The committed registry contains no public synopsis for this record.');
 const locationName=record.locationId?(locations.get(record.locationId)||humanizeId(record.locationId)):'';
 const tier=capability?.registryTier||(recordType==='companion'?'companion':'canonical');
 return {
  n:10000+index,title:name,kind:roleTitle,faction,summary,short:summary,group:'People',
  status:'Established canon',stats:[50,50,50,50,50,50],
  tags:[name,record.id,record.role,record.polityId,record.locationId,record.species].filter(Boolean),
  aliases:[name,record.id].filter(Boolean),art:record.art||'',
  canonicalId:record.id||'',canonicalRecord:record,registryType:recordType,
  registryTier:tier,capabilityRegistry:capability||null,locationName,
  sourcePath:recordType==='companion'?'game/canon-data.js':'game/npc-dossiers.js'
 };
}
function loadCanonicalPeople(){
 if(registeredProfileCards.length)return Promise.resolve(registeredProfileCards);
 if(registeredPeoplePromise)return registeredPeoplePromise;
 registeredPeoplePromise=Promise.all([
  import('./game/canon-data.js'),
  import('./game/npc-dossiers.js'),
  import('./game/political-registry.js'),
  import('./game/world-gazetteer.js')
 ]).then(([C,N,P,G])=>{
  if(!Array.isArray(N.ALL_COGNITIVE_NPCS)||!N.ALL_COGNITIVE_NPCS.length)
   throw new Error('The canonical cognitive-character registry is missing or empty.');
  if(!Array.isArray(C.COMPANION_ANIMALS))
   throw new Error('The companion-animal registry is missing.');
  const houses=new Map((P.DYNASTIES_AND_HOUSES||[]).map(x=>[x.id,x.name]));
  const locations=new Map((G.GAZETTEER_LOCATIONS||[]).map(x=>[x.id,x.name||x.title||x.label||x.id]));
  const capabilities=N.CHARACTER_CAPABILITY_REGISTRY||{};
  const used=new Set(CARDS.map(x=>Number(x.n)));
  let nextId=10000;
  const create=(record,type,capability)=>{
   while(used.has(nextId))nextId++;
   const card=makeRegistryCard(record,nextId-10000,type,capability,houses,locations);
   card.n=nextId;used.add(nextId);nextId++;return card;
  };
  const people=N.ALL_COGNITIVE_NPCS.map(record=>create(record,'character',capabilities[record.id]));
  const companions=C.COMPANION_ANIMALS.map(record=>create(record,'companion',null));
  const all=[...people,...companions];
  CARDS.push(...all);
  registeredProfileCards=all;
  registeredCharacterTotal=people.length;
  registeredCompanionTotal=companions.length;
  return all;
 }).catch(error=>{
  registeredPeopleError=error;
  throw error;
 });
 return registeredPeoplePromise;
}
function indexCard(c){
 return norm([c.title,c.kind,c.faction,c.group,c.summary,c.short,c.status,c.value,c.description,c.aliases,c.keys,c.tags,c.type,c.canonicalRecord].flatMap(flattenText).join(' '));
}
function matches(c,query){
 const text=indexCard(c),terms=norm(query).split(' ').filter(Boolean);
 return terms.every(t=>text.includes(t));
}
function person(c){return !!c&&(c.group==='People'||c.group==='People & Bonds');}

const factionFacets=[
 {label:'Garam Empire',re:/garam empire/i},
 {label:'House Garamov',re:/house garamov/i},
 {label:'Black Banner',re:/black banner/i},
 {label:'Ashen Empire',re:/ashen empire/i},
 {label:'Eastern Steppe Empire',re:/eastern steppe|steppe empire/i},
 {label:'Avarran High Empire',re:/avarra|avarran/i},
 {label:'Ordel River Empire',re:/ordel/i},
 {label:'Skeld Maritime Empire',re:/skeld/i},
 {label:'Thornwald Empire',re:/thornwald/i},
 {label:'Valedorn & the Lion Crown',re:/valedorn|lion crown|crown of thorns|blood heir|iron duke|forgotten bloodline/i},
 {label:'Hollow Crown',re:/hollow crown|vhalzareth|ancient threat/i},
 {label:'Other / independent',re:null}
];
function factionMatch(c,value){
 if(value==='all')return true;
 const f=factionFacets.find(x=>x.label===value);
 if(!f)return false;
 const text=String(c.faction||'')+' '+String(c.title||'');
 if(value==='Other / independent')return !factionFacets.slice(0,-1).some(x=>x.re&&x.re.test(text));
 return f.re.test(text);
}
function role(c){
 const text=(String(c.kind||'')+' '+String(c.title||'')+' '+String(c.faction||'')+' '+String(c.canonicalRecord?.role||'')+' '+String(c.canonicalRecord?.species||'')).toLowerCase();
 if(/animal|warhorse|hound|wolf|horse|companion/.test(text))return 'Animals & companions';
 if(/king|queen|prince|princess|duke|duchess|emperor|empress|monarch|royal|claimant|heir|sovereign|ruler|lord|lady|baron|baroness|regent/.test(text))return 'Royalty & claimants';
 if(/knight|warrior|commander|captain|marshal|soldier|general|guard|military|banner|vanguard|champion|army/.test(text))return 'Military & warriors';
 if(/maester|scholar|engineer|healer|physician|scribe|archivist|historian|magister|alchemist|inventor/.test(text))return 'Scholars & specialists';
 if(/merchant|guild|trader|bank|broker|factor|trade/.test(text))return 'Merchants & guilds';
 if(c.group==='People & Bonds'||/family|spouse|wife|husband|daughter|son|brother|sister|parent|bond|relationship|kinship/.test(text))return 'Family & bonds';
 return 'Advisers & other figures';
}
function hash(c){
 const s=String(c.title||'')+'|'+String(c.faction||'')+'|'+String(c.kind||'');
 let h=2166136261;
 for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
 return h>>>0;
}
const palettes=[
 {bg:'#19272d',glow:'#38505a',cloth:'#385b69',trim:'#d4b36e',shadow:'#223740'},
 {bg:'#241c22',glow:'#59323a',cloth:'#68404a',trim:'#d4b36e',shadow:'#39252d'},
 {bg:'#20231d',glow:'#46513a',cloth:'#495b42',trim:'#c6b477',shadow:'#28372d'},
 {bg:'#1c202b',glow:'#3d465f',cloth:'#3d526d',trim:'#d4b36e',shadow:'#273347'},
 {bg:'#202527',glow:'#3e5753',cloth:'#365e59',trim:'#d9c79d',shadow:'#243e3b'},
 {bg:'#1b252b',glow:'#355b66',cloth:'#3e606e',trim:'#d4b36e',shadow:'#233943'},
 {bg:'#24231f',glow:'#62523a',cloth:'#68563c',trim:'#d9c28b',shadow:'#3b3228'}
];
function portrait(c){
 const n=hash(c),pick=(a,k)=>a[(k>>>0)%a.length],title=String(c.title||'');
 let p=pick(palettes,n),f=String(c.faction||'');
 if(/garam|black banner/i.test(f))p=palettes[0];
 else if(/ashen|hollow crown|vhalzareth/i.test(f))p=palettes[1];
 else if(/thornwald/i.test(f))p=palettes[2];
 else if(/avarra/i.test(f))p=palettes[3];
 else if(/ordel/i.test(f))p=palettes[4];
 else if(/skeld/i.test(f))p=palettes[5];
 else if(/steppe/i.test(f))p=palettes[6];
 const skin=pick(['#e0b99c','#c99478','#f0cdb0','#ad7c62','#d5a184','#e8c1a2'],n>>>3);
 const hair=pick(['#211a19','#34231e','#5b4634','#786047','#a6a09a','#d3b17a','#17191d'],n>>>5);
 const royal=/king|queen|prince|princess|duke|duchess|emperor|empress|monarch|regent|sovereign|royal|crown|lord|lady|baron|baroness|heir/i.test(title+' '+c.kind);
 const martial=/knight|warrior|commander|captain|marshal|soldier|guard|vanguard|champion|general|banner/i.test(title+' '+c.kind);
 const hood=/maester|scholar|scribe|seer|priest|archivist|oracle|healer/i.test(title+' '+c.kind);
 const styles=[
 'M49 92 Q38 49 67 35 Q92 19 116 37 Q146 50 132 96 L120 74 Q94 58 68 76 L58 103Z',
 'M48 89 Q38 54 61 36 Q91 16 119 38 Q143 55 132 94 L123 66 Q111 80 99 69 Q74 62 57 91Z',
 'M48 89 Q42 61 56 40 Q75 24 91 29 Q120 27 134 50 L133 100 L122 80 Q108 64 98 59 Q78 79 57 98Z',
 'M47 95 Q39 55 68 33 Q100 17 124 43 Q144 65 130 100 L119 80 Q93 67 66 81Z'
 ];
 const fringe=[
 'M55 65 Q76 34 106 47 Q121 48 129 68 Q111 57 98 65 Q83 53 55 76Z',
 'M54 68 Q70 42 92 48 Q111 41 127 64 L110 60 L98 70 L82 60 L63 75Z',
 'M53 66 Q72 42 93 45 Q114 42 129 68 Q105 56 90 63 Q69 57 53 76Z',
 'M55 65 Q72 37 101 48 Q117 51 128 68 L111 62 Q87 57 70 75Z'
 ];
 const crest=royal
  ?'<path d="M65 38 L71 19 L83 31 L90 14 L98 31 L111 19 L116 39Z" fill="'+p.trim+'" stroke="#f5e6b9" stroke-width="1.4"/><circle cx="90" cy="31" r="3" fill="'+p.bg+'"/>'
  :martial?'<path d="M56 52 Q90 19 124 52 L118 65 Q90 48 62 65Z" fill="'+p.shadow+'" stroke="'+p.trim+'" stroke-width="2"/><path d="M66 51H114" stroke="'+p.trim+'" stroke-width="2"/>':'';
 const hairMarkup=hood
  ?'<path d="M43 100 Q30 46 68 26 Q101 10 128 41 Q150 70 137 122 L120 144 L60 143 L43 116Z" fill="'+p.shadow+'" stroke="'+p.trim+'" stroke-opacity=".7" stroke-width="1.4"/>'
  :'<path d="'+styles[n%4]+'" fill="'+hair+'" stroke="'+p.trim+'" stroke-opacity=".22" stroke-width="1"/>';
 const beard=n%4!==0
  ?'<path d="M62 103 Q90 122 118 103 Q115 132 91 143 Q66 132 62 103Z" fill="'+hair+'"/><path d="M72 113 Q90 122 108 113" fill="none" stroke="'+skin+'" stroke-opacity=".5" stroke-width="1.6"/>':'';
 const armour=martial
  ?'<path d="M28 220 L35 167 Q54 143 72 140 L90 151 L108 140 Q128 145 145 167 L153 220Z" fill="'+p.shadow+'" stroke="'+p.trim+'" stroke-width="2"/><path d="M62 158 L90 176 L118 158 M90 176V214" stroke="'+p.trim+'" stroke-opacity=".8" stroke-width="2" fill="none"/><path d="M47 181H70 M110 181H133" stroke="#e8e2d1" stroke-opacity=".5" stroke-width="1.2"/>'
  :'<path d="M24 220 L32 171 Q48 151 71 146 L90 160 L109 146 Q132 151 148 171 L156 220Z" fill="'+p.cloth+'" stroke="'+p.trim+'" stroke-opacity=".65" stroke-width="1.5"/><path d="M71 148 L90 174 L109 148 M90 174V218" fill="none" stroke="'+p.trim+'" stroke-opacity=".7" stroke-width="2"/>';
 return '<svg viewBox="0 0 180 220" role="img" aria-label="Stylized portrait illustration for '+escapeHTML(title)+'" xmlns="http://www.w3.org/2000/svg">'+
 '<rect width="180" height="220" fill="'+p.bg+'"/><path d="M0 0H180V220H0Z" fill="'+p.glow+'" opacity=".18"/><circle cx="90" cy="86" r="68" fill="'+p.glow+'" opacity=".35"/><circle cx="90" cy="84" r="55" fill="none" stroke="'+p.trim+'" stroke-opacity=".22"/><path d="M10 220V16H170V220" fill="none" stroke="'+p.trim+'" stroke-opacity=".26"/><path d="M18 20H48 M18 20V50 M162 20H132 M162 20V50 M18 200V170 M18 200H48 M162 200H132 M162 200V170" fill="none" stroke="'+p.trim+'" stroke-opacity=".55" stroke-width="1.5"/>'+
 armour+'<path d="M72 133 L72 153 Q90 169 108 153 L108 132Z" fill="'+skin+'"/><path d="M49 72 Q43 94 54 119 Q63 142 90 147 Q116 143 126 116 Q137 90 129 69 Q122 39 91 37 Q58 37 49 72Z" fill="'+skin+'" stroke="#f2d7c2" stroke-opacity=".45" stroke-width="1.2"/>'+
 hairMarkup+'<path d="M49 83 Q43 70 51 54 Q64 26 94 29 Q124 30 133 55 Q139 72 130 91 L124 70 Q113 58 101 57 Q78 72 56 88Z" fill="'+hair+'"/><path d="'+fringe[(n>>>7)%4]+'" fill="'+hair+'"/><path d="M58 86 Q67 80 78 85 M102 85 Q113 80 122 86" fill="none" stroke="'+hair+'" stroke-width="4" stroke-linecap="round"/><ellipse cx="75" cy="91" rx="4.2" ry="2.4" fill="#292422"/><ellipse cx="106" cy="91" rx="4.2" ry="2.4" fill="#292422"/><circle cx="76" cy="90.5" r="1" fill="#f5ead8"/><circle cx="107" cy="90.5" r="1" fill="#f5ead8"/><path d="M90 92 L84 108 L92 110" fill="none" stroke="#9d6e59" stroke-width="1.8" stroke-linecap="round"/><path d="M78 119 Q90 '+(n%2?126:123)+' 102 118" fill="none" stroke="#6e3c39" stroke-width="2" stroke-linecap="round"/>'+
 beard+'<path d="M52 77 Q45 99 62 116 L67 94Z M128 77 Q135 99 118 116 L113 94Z" fill="'+hair+'"/>'+crest+'<path d="M31 220 L42 181 L57 167 M149 220 L138 181 L123 167" fill="none" stroke="'+p.trim+'" stroke-opacity=".55" stroke-width="1.5"/><path d="M64 202H116" stroke="'+p.trim+'" stroke-opacity=".55" stroke-width="1.3"/><text x="90" y="211" text-anchor="middle" fill="#efe2c4" font-family="Georgia,serif" font-size="7" letter-spacing="1.8" opacity=".88">'+String(c.n||'').padStart(3,'0')+'</text></svg>';
}
function escapeHTML(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const ARCHIVE_CHAR_ART = [
 ['eldar garamov', 'assets/art/characters/His Sovereign Highness, Eldar Garamov, Grand Duke of House Garamov, Sovereign Ruler of the Garamov Domain, Commander and Sole Authority of the Black Banner, the Black Warrant, the Crown of Steel, and Principal Claim.jpg'],
 ['aliya jamiyeva', 'assets/art/characters/aliya-jamiyeva.jpg'],
 ['cedric ravenshield', 'assets/art/characters/cedric-ravenshield.jpg'],
 ['king rovan', 'assets/art/characters/king-rovan-iii.jpg'],
 ['queen isolde', 'assets/art/characters/queen-isolde-valemont.jpg'],
 ['darius varkhan', 'assets/art/characters/darius-varkhan.jpg'],
 ['arslan temur', 'assets/art/characters/arslan-temur.jpg'],
 ['yseld avarenne', 'assets/art/characters/yseld-avarenne.jpg'],
 ['talia ordel', 'assets/art/characters/talia-ordel.jpg'],
 ['ysra hald', 'assets/art/characters/ysra-hald.jpg'],
 ['maelin thornhart', 'assets/art/characters/maelin-thornhart.jpg'],
 ['torvan keld', 'assets/art/characters/torvan-keld.jpg'],
 ['mahir qadren', 'assets/art/characters/mahir-qadren.jpg'],
 ['khasar tegin', 'assets/art/characters/khasar-tegin.jpg'],
 ['caelia varden', 'assets/art/characters/caelia-varden.jpg'],
 ['dain orrow', 'assets/art/characters/dain-orrow.jpg'],
 ['haakon greywake', 'assets/art/characters/haakon-greywake.jpg'],
 ['garran veld', 'assets/art/characters/garran-veld.jpg'],
 ['serella garamov', 'assets/art/characters/serella-garamov.jpg'],
 ['cassian garamov', 'assets/art/characters/cassian-garamov.jpg'],
 ['garran holt', 'assets/art/characters/garran-holt.jpg'],
 ['hadrik stonehand', 'assets/art/characters/hadrik-stonehand.jpg'],
 ['harlan wycliffe', 'assets/art/characters/harlan-wycliffe.jpg'],
 ['ysabet marlowe', 'assets/art/characters/ysabet-marlowe.jpg'],
 ['mistress elowen', 'assets/art/characters/mistress-elowen.jpg'],
 ['lucien veyne', 'assets/art/characters/lucien-veyne.jpg'],
 ['odran voss', 'assets/art/characters/odran-voss.jpg'],
 ['kael draven', 'assets/art/characters/kael-draven.jpg'],
 ['aldwin crowe', 'assets/art/characters/aldwin-crowe.jpg'],
 ['seraphine ashford', 'assets/art/characters/seraphine-ashford.jpg'],
 ['hadran keld', 'assets/art/characters/hadran-keld.jpg'],
 ['garrick vane', 'assets/art/characters/garrick-vane.jpg'],
 ['prince edric aldricson', 'assets/art/characters/prince-edric-aldricson.jpg'],
 ['duke roderic vael', 'assets/art/characters/duke-roderic-vael.jpg'],
 ['lady maerwynn solmere', 'assets/art/characters/lady-maerwynn-solmere.jpg'],
 ['countess elsbeth', 'assets/art/characters/countess-elsbeth-of-goldmere.jpg'],
 ['lord oswin ironholt', 'assets/art/characters/lord-oswin-ironholt.jpg'],
 ['mirelle ashcombe', 'assets/art/characters/baroness-mirelle-ashcombe.jpg'],
 ['grand duke othmar', 'assets/art/characters/grand-duke-othmar-of-veyrmark.jpg'],
 ['aurelian ix', 'assets/art/characters/his-holiness-aurelian-ix.jpg'],
 ['cedric ashbourne', 'assets/art/characters/lord-paramount-cedric-ashbourne.jpg'],
 ['eira hald', 'assets/art/characters/eira-hald.jpg'],
 ['seraphine varkhan', 'assets/art/characters/empress-seraphine-varkhan.jpg'],
 ['king aldric iii', 'assets/art/characters/king-aldric-iii.jpg'],
 ['severan korr', 'assets/art/characters/marshal-severan-korr.jpg'],
 ['nadir varkhan', 'assets/art/characters/prince-nadir-varkhan.jpg'],
 ['orren thornhart', 'assets/art/characters/prince-orren-thornhart.jpg'],
 ['tomas veyr', 'assets/art/characters/prince-tomas-veyr.jpg'],
 ['amara garam', 'assets/art/characters/princess-amara-garam.jpg'],
 ['queen dowager elenora', 'assets/art/characters/queen-dowager-elenora-of-valedorn.jpg'],
 ['marielle valemont', 'assets/art/characters/queen-marielle-valemont.jpg'],
 ['saran temur', 'assets/art/characters/saran-temur.jpg'],
 ['the pale marshal', 'assets/art/characters/the-pale-marshal.jpg'],
 ['vaelora varkhan', 'assets/art/characters/vaelora-varkhan.jpg'],
 ['veyra sorn', 'assets/art/characters/veyra-sorn.jpg'],
 ['vhalzareth', 'assets/art/characters/vhalzareth.jpg']
];
function matchArchivePortrait(c){
 const t=String(c.title||'').toLowerCase();
 for(let i=0;i<ARCHIVE_CHAR_ART.length;i++){
  if(t.includes(ARCHIVE_CHAR_ART[i][0])) return './'+ARCHIVE_CHAR_ART[i][1];
 }
 return '';
}
function portraitHTML(c,cls){
 if(!person(c))return '';
 const rawArt=String(c.art||c.canonicalRecord?.art||'').replace(/^\.\//,'');
 const validArt=rawArt.startsWith('assets/art/characters/')&&!rawArt.includes('..')&&/\.(?:jpe?g|png|webp)$/i.test(rawArt);
 const jpgSrc=validArt?'./'+rawArt:matchArchivePortrait(c);
 const isFullDossier=String(cls||'').includes('portrait-dossier');
 const preferredSrc=jpgSrc;
 const alt=escapeHTML('Archive illustration: '+String(c.title||'Unnamed character'));
 const onErrAttr=(preferredSrc && preferredSrc!==jpgSrc)
  ? 'if(!this.dataset.fb){this.dataset.fb=\'1\';this.src=\''+jpgSrc+'\';}else{this.remove();}'
  : 'this.remove()';
 const localPortrait=jpgSrc
  ? '<img class="portrait-cinematic-image" src="'+preferredSrc+'" data-full-src="'+jpgSrc+'" alt="'+alt+'" loading="lazy" decoding="async" onload="this.parentElement.classList.add(\'portrait-loaded\');this.parentElement.querySelector(\'.portrait-note\').textContent=\'CHARACTER PORTRAIT\'" onerror="'+onErrAttr+'">'
  : '';
 return '<div class="portrait-art '+(cls||'')+(jpgSrc?'':' portrait-fallback-only')+'"><div class="portrait-fallback" aria-hidden="true">'+portrait(c)+'</div>'+
 localPortrait+'<span class="portrait-note">'+(jpgSrc?'CHARACTER PORTRAIT':'HERALDIC ILLUSTRATION')+'</span></div>';
}
function fillSelect(el,values,label){
 if(!el)return;
 const old=el.value;
 el.innerHTML='<option value="all">'+label+'</option>'+values.map(v=>'<option value="'+escapeHTML(v)+'">'+escapeHTML(v)+'</option>').join('');
 if(Array.from(el.options).some(o=>o.value===old))el.value=old;
}
function setFacets(){
 const factions=factionFacets.map(x=>x.label);
 fillSelect(document.getElementById('factionFilter'),factions,'All affiliations');
 fillSelect(document.getElementById('peopleFaction'),factions,'All allegiances');
 const peopleSort=document.getElementById('peopleSort');
 if(peopleSort){
  const old=peopleSort.value;
  peopleSort.innerHTML='<option value="num">Registry order</option><option value="az">Name A–Z</option><option value="realm">Realm / allegiance</option><option value="role">Role / office</option>';
  if([...peopleSort.options].some(option=>option.value===old))peopleSort.value=old;
 }
 const peopleFilters=document.querySelector('#characters .search-tools');
 if(peopleFilters&&!document.getElementById('peopleRole')){
  const roleEl=document.createElement('select');roleEl.className='select';roleEl.id='peopleRole';roleEl.setAttribute('aria-label','Filter characters by role');
  peopleFilters.insertBefore(roleEl,document.getElementById('peopleSort'));
  fillSelect(roleEl,['Royalty & claimants','Military & warriors','Scholars & specialists','Merchants & guilds','Animals & companions','Family & bonds','Advisers & other figures'],'All roles');
  roleEl.addEventListener('change',renderPeoplePlus);
 }
 if(peopleFilters&&!document.getElementById('resetPeopleSearch')){
  const b=document.createElement('button');b.className='btn secondary';b.id='resetPeopleSearch';b.type='button';b.textContent='Reset filters';
  peopleFilters.appendChild(b);
  b.addEventListener('click',()=>{
   document.getElementById('peopleSearch').value='';
   document.getElementById('peopleFaction').value='all';
   document.getElementById('peopleRole').value='all';
   document.getElementById('peopleSort').value='num';
   renderPeoplePlus();
  });
 }
 // Existing archive listeners resolve the enhanced render functions after they are replaced.
}
function renderArchivePlus(){
 const q=document.getElementById('globalSearch').value.trim();
 const group=document.getElementById('groupFilter').value;
 const status=document.getElementById('statusFilter').value;
 const faction=document.getElementById('factionFilter').value;
 const sort=document.getElementById('sortFilter').value;
 let list=curatedStoryCards.filter(c=>{
  const spoiler=typeof isSpoiler==='function'?isSpoiler(c):/spoiler/i.test(c.status||'');
  const st=String(c.status||'').toLowerCase();
  const potential=/potential|unresolved|proposed/.test(st);
  return matches(c,q)&&(group==='all'||c.group===group)&&factionMatch(c,faction)&&
   (status==='all'||(status==='spoiler'&&spoiler)||(status==='established'&&!spoiler&&!potential)||(status==='potential'&&potential));
 });
 if(sort==='az')list.sort((a,b)=>a.title.localeCompare(b.title));
 else if(sort==='score')list.sort((a,b)=>overall(b)-overall(a)||a.n-b.n);
 else if(sort==='fav')list.sort((a,b)=>Number(favorites.includes(b.n))-Number(favorites.includes(a.n))||a.n-b.n);
 else list.sort((a,b)=>a.n-b.n);
 document.getElementById('resultCount').textContent=list.length+' of '+curatedStoryCards.length+' records';
 renderCards('allCards',list);
 const active=[];
 if(q)active.push(['Search: '+q,'query']);
 if(group!=='all')active.push([group,'group']);
 if(status!=='all')active.push([{spoiler:'Spoiler-sensitive',established:'Established / as supplied',potential:'Potential / unresolved'}[status]||status,'status']);
 if(faction!=='all')active.push([faction,'faction']);
 if(sort!=='num')active.push([{az:'Title A–Z',score:'Highest index',fav:'Watchlisted first'}[sort]||sort,'sort']);
 const chips=document.getElementById('searchChips');
 chips.innerHTML=active.map(x=>'<button type="button" class="filter-chip" data-clear-filter="'+x[1]+'" aria-label="Remove filter '+escapeHTML(x[0])+'">'+escapeHTML(x[0])+' <span aria-hidden="true">×</span></button>').join('');
 chips.querySelectorAll('[data-clear-filter]').forEach(b=>b.addEventListener('click',()=>{
  const id={query:'globalSearch',group:'groupFilter',status:'statusFilter',faction:'factionFilter',sort:'sortFilter'}[b.dataset.clearFilter];
  const e=document.getElementById(id);
  if(e)e.value=id==='sortFilter'?'num':id==='globalSearch'?'':'all';
  renderArchivePlus();
 }));
}
function renderPeoplePlus(){
 const count=document.getElementById('peopleCount'),grid=document.getElementById('peopleGrid');
 if(!registeredProfileCards.length){
  if(registeredPeopleError){
   count.textContent='Canonical registry unavailable';
   grid.innerHTML='<div class="empty">The repository character registry could not be loaded: '+escapeHTML(registeredPeopleError.message||String(registeredPeopleError))+'<br><br><button class="btn secondary" id="retryPeopleRegistry">Retry registry load</button><p class="muted">Open this page through its web server so the committed JavaScript modules can load.</p></div>';
   document.getElementById('retryPeopleRegistry')?.addEventListener('click',()=>{
    registeredPeoplePromise=null;registeredPeopleError=null;renderPeoplePlus();
    loadCanonicalPeople().then(()=>{setFacets();renderPeoplePlus();if(typeof refreshGlobal==='function')refreshGlobal();}).catch(()=>renderPeoplePlus());
   });
  }else{
   count.textContent='Loading canonical character registry…';
   grid.innerHTML='<div class="empty">Loading the committed 99-character cognitive registry and companion-animal records…</div>';
  }
  return;
 }
 const q=document.getElementById('peopleSearch').value.trim();
 const faction=document.getElementById('peopleFaction').value;
 const rf=document.getElementById('peopleRole');
 const roleValue=rf?rf.value:'all';
 const sort=document.getElementById('peopleSort').value;
 let list=registeredProfileCards.filter(c=>matches(c,q)&&factionMatch(c,faction)&&(roleValue==='all'||role(c)===roleValue));
 if(sort==='az')list.sort((a,b)=>a.title.localeCompare(b.title));
 else if(sort==='realm')list.sort((a,b)=>a.faction.localeCompare(b.faction)||a.title.localeCompare(b.title));
 else if(sort==='role')list.sort((a,b)=>role(a).localeCompare(role(b))||a.title.localeCompare(b.title));
 else list.sort((a,b)=>a.n-b.n);
 count.textContent=list.length+' profiles shown · '+registeredCharacterTotal+' registered characters + '+registeredCompanionTotal+' companions ('+registeredProfileCards.length+' total)';
 grid.innerHTML=list.length?list.map(c=>{
  const tier=c.registryTier==='regional_leader'?'Regional leader':c.registryType==='companion'?'Companion animal':'Canonical character';
  const location=c.locationName?'<span class="tag">'+escapeHTML(c.locationName)+'</span>':'';
  return '<article class="panel profile"><div class="profile-head profile-visual">'+portraitHTML(c,'portrait-profile')+
   '<div class="profile-heading"><h3>'+escapeHTML(c.title)+'</h3><div class="role">'+escapeHTML(c.kind)+'</div><div class="profile-allegiance">'+escapeHTML(c.faction)+'</div></div></div>'+
   '<p>'+escapeHTML(c.short||c.summary)+'</p><div class="tagrow"><span class="tag">'+escapeHTML(tier)+'</span><span class="tag">'+escapeHTML(role(c))+'</span>'+location+'</div>'+
   '<div class="profile-actions"><button class="openbtn" data-open-card="'+c.n+'">Read dossier ↗</button><button class="iconbtn '+(favorites.includes(c.n)?'fav':'')+'" data-fav="'+c.n+'" aria-label="Toggle watchlist">'+(favorites.includes(c.n)?'♥':'♡')+'</button><button class="iconbtn" data-compare="'+c.n+'" title="Add to compare" aria-label="Add to compare">⚖</button></div></article>';
 }).join(''):'<div class="empty">No registered profiles match these filters. Try a broader search or reset the filters.</div>';
 attachCardEvents(grid);
}
function enhanceCard(c,opts){
 let original=baseCardHTML(c,opts);
 if(c.canonicalRecord){
  const tier=c.registryTier==='regional_leader'?'Regional leader':c.registryType==='companion'?'Companion animal':'Canonical character';
  original=original.replace('<span class="mini-stat">Index '+overall(c)+'</span>','<span class="mini-stat">'+escapeHTML(tier)+'</span>');
 }
 if(!person(c))return original;
 return original.replace('<article class="card"','<article class="card card-character"')
   .replace('</div><h3>','</div>'+portraitHTML(c,'portrait-card')+'<h3>');
}
const baseCardHTML=cardHTML;
cardHTML=function(c,opts){return enhanceCard(c,opts);};
const baseRenderRankings=renderRankings;
renderRankings=function(){
 const metric=document.getElementById('rankMetric').value,scope=document.getElementById('rankScope').value,count=+document.getElementById('rankCount').value;
 let list=CARDS.filter(c=>!c.canonicalRecord&&(scope==='all'||c.group===scope));
 list.sort((a,b)=>statVal(b,metric)-statVal(a,metric)||a.n-b.n);
 list=list.slice(0,count);
 const el=document.getElementById('rankList');
 el.innerHTML=list.map((c,i)=>'<div class="rankrow"><div class="ranknum">'+String(i+1).padStart(2,'0')+'</div><div><div class="rankname">'+escapeHTML(c.title)+'</div><div class="rankmeta">'+escapeHTML(c.kind)+' · '+escapeHTML(c.faction)+'</div></div><div class="rankbar"><i style="--w:'+statVal(c,metric)+'%"></i></div><div class="rankscore">'+statVal(c,metric)+'</div><button class="openbtn" data-open-card="'+c.n+'" style="grid-column:2/-1;justify-self:start;margin-top:-4px">Inspect profile ↗</button></div>').join('')||'<div class="empty">No scored editorial records in this scope.</div>';
 if(registeredProfileCards.length)el.insertAdjacentHTML('beforeend','<p class="muted" style="font-size:10px">Canonical character records are excluded because the repository does not assign them these editorial ranking scores.</p>');
 attachCardEvents(el);
};
const baseRenderCompareResults=renderCompareResults;
renderCompareResults=function(){
 const el=document.getElementById('compareResults'),list=compareIds.map(byId).filter(Boolean);
 if(list.length<2||!list.some(c=>c.canonicalRecord)){baseRenderCompareResults();return;}
 const markup=list.map(c=>{
  const r=c.canonicalRecord||{};
  const fields=[
   ['Role / office',r.title||r.role||c.kind],
   ['Realm / affiliation',c.faction],
   ['Seat / location',c.locationName||r.locationId],
   ['Public position',r.publicStance||r.startSummary||r.summary||c.summary],
   ['Personality',r.personality],
   ['Attributes',r.attributes],
   ['Registered capabilities',c.capabilityRegistry]
  ].filter(([,value])=>value!==undefined&&value!==null&&value!=='').map(([label,value])=>{
   const detail=typeof value==='object'?JSON.stringify(value,null,2):String(value);
   return '<div class="field"><h3>'+escapeHTML(label)+'</h3><p>'+escapeHTML(detail)+'</p></div>';
  }).join('');
  return '<article class="field"><div class="eyebrow">'+(c.registryType==='companion'?'COMPANION REGISTER':'CANONICAL REGISTER')+'</div><h3>'+escapeHTML(c.title)+'</h3>'+fields+'<button class="openbtn" data-open-card="'+c.n+'">Read full dossier ↗</button></article>';
 }).join('');
 el.innerHTML='<div class="eyebrow">Source-backed comparison</div><h3 style="font:26px var(--serif);margin:8px 0 15px">Committed character records</h3><p class="muted">This comparison displays source fields only. No numerical power scores are invented for canonical profiles.</p><div class="grid two">'+markup+'</div>';
 attachCardEvents(el);
};
const baseRefreshGlobal=refreshGlobal;
refreshGlobal=function(){
 baseRefreshGlobal();
 const cards=document.getElementById('statCards'),navCards=document.getElementById('navCardCount'),people=document.getElementById('statPeople');
 if(cards)cards.textContent=curatedStoryCards.length;
 if(navCards)navCards.textContent=curatedStoryCards.length;
 if(people&&registeredProfileCards.length)people.textContent=registeredProfileCards.length;
};
const baseRenderDossier=renderDossier;
renderDossier=function(id){
 baseRenderDossier(id);
 const c=byId(id);
 const hero=document.querySelector('#dossier .dossier-hero');
 if(!hero||!c)return;
 let heading=hero.querySelector('.dossier-character-heading');
 if(!heading){
  heading=document.createElement('div');heading.className='dossier-character-heading';
  const title=document.getElementById('dossierTitle'),sub=document.getElementById('dossierSub');
  const copy=document.createElement('div');copy.className='dossier-heading-copy';
  copy.appendChild(title);copy.appendChild(sub);
  const slot=document.createElement('div');slot.id='dossierPortrait';
  heading.appendChild(slot);heading.appendChild(copy);
  const top=hero.querySelector('.dossier-hero-top');
  top.insertAdjacentElement('afterend',heading);
 }
 const slot=heading.querySelector('#dossierPortrait');
 slot.innerHTML=portraitHTML(c,'portrait-dossier');
 if(!person(c))slot.innerHTML='';
 if(c.canonicalRecord){
  const record=c.canonicalRecord;
  const summary=record.publicStance||record.startSummary||record.summary||record.description||c.summary;
  document.getElementById('dossierMeta').textContent=(c.registryType==='companion'?'COMPANION RECORD':'CANONICAL CHARACTER')+' · '+String(c.canonicalId||'').toUpperCase();
  document.getElementById('dossierSub').textContent=[c.kind,c.faction,c.locationName].filter(Boolean).join(' · ');
  document.getElementById('dossierSummary').textContent=summary;
  const values=[
   ['Registry identifier',record.id],['Registry tier',c.registryTier],
   ['Role / office',record.title||record.role],['Polity',record.polityId],
   ['House',record.houseId],['Institution',record.institutionId],
   ['Seat / location',c.locationName||record.locationId],
   ['Species',record.species],['Companion to',record.companionTo],
   ['Public stance',record.publicStance],['Starting context',record.startSummary],
   ['Historical biography',record.biography?.summary],['Reign record',record.reignRecord],
   ['Historical relationships',record.historicalRelationships],['Psychological axes',record.psychologicalAxes],
   ['Material constraints',record.materialConstraints],['Unspoken debt ledger',record.unspokenDebtLedger],
   ['Legacy mysteries',record.legacyThreads],
   ['Personality',record.personality],['Attributes',record.attributes],
   ['Initial relations',record.initialRelation],['Capability boundary',c.capabilityRegistry]
  ];
  const fields=values.filter(([,value])=>value!==undefined&&value!==null&&value!=='').map(([label,value])=>{
   const rendered=typeof value==='object'?JSON.stringify(value,null,2):String(value);
   return '<div class="field'+(rendered.length>220?' wide':'')+'"><h3>'+escapeHTML(label)+'</h3><p>'+escapeHTML(rendered)+'</p></div>';
  }).join('');
  const rawRecord=escapeHTML(JSON.stringify(record,null,2));
  document.getElementById('dossierFields').innerHTML=fields+'<details class="field wide"><summary class="eyebrow" style="cursor:pointer">Complete committed character record · all source fields</summary><pre>'+rawRecord+'</pre></details>';
  const side=document.getElementById('dossierSide');
  side.querySelector('[data-metric]')?.closest('.field')?.remove();
  const sourceLabel=c.sourcePath||'game/npc-dossiers.js';
  const capability=c.capabilityRegistry||{};
  const capabilityText=Object.entries(capability).map(([key,value])=>key+': '+String(value)).join('\n');
  side.insertAdjacentHTML('afterbegin','<div class="field"><h3>Repository registry</h3><p>'+escapeHTML(sourceLabel)+'\n'+escapeHTML(c.registryType==='companion'?'game/canon-data.js':'99-record cognitive NPC registry')+'</p>'+(capabilityText?'<p>'+escapeHTML(capabilityText)+'</p>':'')+'</div>');
 }
 const heroTop=hero.querySelector('.dossier-hero-top');
 let readBtn=document.getElementById('dossierReadAloudBtn');
 if(!readBtn&&heroTop){
  readBtn=document.createElement('button');
  readBtn.id='dossierReadAloudBtn';
  readBtn.type='button';
  readBtn.className='btn secondary';
  heroTop.insertBefore(readBtn,heroTop.lastElementChild);
 }
 if(!readBtn)return;
 readBtn.textContent='🔊 Read Dossier';
 readBtn.onclick=async()=>{
  if(window.__archiveAudio){try{window.__archiveAudio.pause();}catch{}window.__archiveAudio=null;}
  if('speechSynthesis' in window)window.speechSynthesis.cancel();
  if(readBtn.dataset.speaking==='1'){readBtn.dataset.speaking='0';readBtn.textContent='🔊 Read Dossier';return;}
  readBtn.dataset.speaking='1';readBtn.textContent='⏹ Stop Reading';
  const isFemPerson=person(c)&&/\b(empress|queen|princess|countess|duchess|lady|dame|mistress|wardeness|stewardess|she |her )\b/i.test((c.title||'')+' '+(c.summary||''));
  const fullText=(c.title+'. '+(c.summary||c.short||'')).replace(/\s+/g,' ').trim().slice(0,850);
  const host=window.location?.hostname||'';
  if((host==='localhost'||host==='127.0.0.1')&&typeof fetch==='function'){
   try{
    const bwToken=(typeof document!=='undefined'&&document.querySelector('meta[name="bw-token"]')?.getAttribute('content'))||'';
    const headers={'Content-Type':'application/json'};if(bwToken)headers['X-BW-Token']=bwToken;
    const res=await fetch('/api/tts',{method:'POST',headers,body:JSON.stringify({text:fullText,characterId:person(c)?String(c.title||'').toLowerCase().replace(/[^a-z0-9]+/g,'_'):'narrator',voiceRole:person(c)?'character':'narrator',gender:person(c)?(isFemPerson?'female':'male'):'male'})});
    if(res.ok){
     const url=URL.createObjectURL(await res.blob());
     const au=new Audio(url);window.__archiveAudio=au;
     au.onended=()=>{readBtn.dataset.speaking='0';readBtn.textContent='🔊 Read Dossier';URL.revokeObjectURL(url);};
     au.play().catch(()=>{});
     return;
    }
   }catch{}
  }
  if('speechSynthesis' in window){
   const u=new SpeechSynthesisUtterance(fullText);
   const voices=window.speechSynthesis.getVoices()||[];
   const fRe=/\b(aria|sonia|libby|jenny|zira|hazel|samantha|victoria|female|woman)\b/i;
   const mRe=/\b(ryan|george|guy|brian|mark|david|daniel|male|man)\b/i;
   const match=voices.find(v=>(isFemPerson?fRe:mRe).test(v.name));
   if(match)u.voice=match;
   u.pitch=isFemPerson?1.02:0.96;
   u.onend=()=>{readBtn.dataset.speaking='0';readBtn.textContent='🔊 Read Dossier';};
   window.speechSynthesis.speak(u);
  }
 };
};
renderArchive=renderArchivePlus;
renderPeople=renderPeoplePlus;
setFacets();
renderArchivePlus();
renderPeoplePlus();
const peopleStatsNote=document.querySelector('#characters .resultline span:last-child');
if(peopleStatsNote)peopleStatsNote.textContent='Committed character records and source fields; no synthetic power scores.';
loadCanonicalPeople().then(()=>{
 setFacets();
 renderPeoplePlus();
 if(typeof refreshGlobal==='function')refreshGlobal();
 if(typeof activeCard!=='undefined'&&activeCard)renderDossier(activeCard);
}).catch(()=>renderPeoplePlus());
if(typeof activeCard!=='undefined'&&activeCard)renderDossier(activeCard);
})();
