'use strict';
const Mesto=(()=>{
 const demo=new URLSearchParams(location.search).has('prohlidka');
 const key=demo?'prohlidka_v1_':'mistni_v1_';
 const tabs=['Rozvoj','GPS mise','Domov','Historie','Architekt'];
 const projects=[
 ['🌳','Městský park',12000,'Hodnota domů do 300 m od parku stoupne o 5 %.'],
 ['🛠️','Společná dílna',18000,'Opravy bytů v celém městě zlevní o 10 %.'],
 ['🎭','Kulturní centrum',24000,'Za návštěvu památek získáš o 25 % víc.']];
 const spots=()=>['lm_namesti','lm_zamek'].map(k=>LANDMARK_DEFS.find(x=>x.id===k));
 const site=i=>({lat:CITY_CENTER[0]+[.00068,-.0013,.0009][i],lng:CITY_CENTER[1]+[.0014,.0007,-.0025][i]});
 const done=i=>world?.rozvoj?.[i]?.sum>=projects[i][2];
 function park(p){return done(0)&&haversine(p,site(0))<=300?1.05:1}
 const missions=[
 ['Dopis bez adresy','Pošťák našel obálku s kresbou arkád. Zjisti, kam ji doručit.',700,[
 [0,'Na razítku stojí jméno náměstí. Které slovo chybí za „náměstí“?',['Míru','Svobody','Republiky'],1],
 [1,'V obálce je stavební plán čtyř křídel a nádvoří. Kolik křídel má zámek?',['Čtyři','Šest','Tři'],0]]],
 ['Ztracený účet','Ze zámecké účtárny se ztratil list knihy. Obnov zápis a předej ho na náměstí.',950,[
 [1,'Kniha začíná rokem 1720, kdy se na zámek přestěhovala účtárna. Jaké je to století?',['16.','17.','18.'],2],
 [0,'V zápisu je pět beden po dvanácti zlatých a doprava za osm. Kolik zlatých zapsat?',['60','68','76'],1]]]];
 const cards=[
 ['namesti','Náměstí v barvách','Zkus podle řady střech najít místo, odkud byl snímek pořízen. V dálce je vidět zámek.',0],
 ['zamek','Zámek za stromy','Roku 1645 místní měšťané, myslivci a úředníci společně ubránili zámek před švédským oddílem.',1],
 ['trh','Dvojče první pohlednice','Porovnej polohu stromů a stíny s barevnou verzí. Stejný záběr se na pohlednicích objevuje v různých úpravách.',0],
 ['arkady','Kašna a arkády','Mezi lety 1635 a 1637 získalo nádvoří kamennou kašnu. Vytvořil ji Petr Materna podle Tencallova návrhu.',1]];
 const goods=[['Pohovka',950],['Koberec',350],['Fíkus',180],['Televize',1500],['Kočka',600],['Garáž s autem',3600]];
 const colors=['#ffe2a6','#ec8b72','#84d7c2','#b6adf1','#f8f6ea','#94b9de'];
 const roofs=['#974938','#34455e','#32685c','#754d75'];
 let page=0,box,gps,chosen,draft,layer,signature='',notice='',confirmBuy=-1;
 const user=()=>world.users[currentUser.name];
 const data=()=>CitySync.active?CitySync.state(user()):(user().rozsireni??={steps:[0,0],album:[],items:[]});
 const money=x=>Math.round(x).toLocaleString('cs-CZ')+' Kč';
 const btn=(title,act,i=0,cls='')=>`<button class="${cls}" data-act="${act}" data-i="${i}">${title}</button>`;
 const block=(s)=>'<article>'+s+'</article>';
 const owned=()=>Object.values(world.parcels).filter(iHaveMajority);
 const home=()=>owned().find(p=>p.useType==='residence'||asArray(p.units).some(u=>u?.ownerOccupied));
 function start(){ if(!demo)return;
   doLogin('Prohlídka');
   if(!user().vybaven){
     const p=Object.values(world.parcels).filter(p=>!houseHasOwner(p)).sort((a,b)=>haversine(a,site(0))-haversine(b,site(0)))[0];
     if(p){p.owners={[currentUser.name]:100};p.useType='residence';stampHouse(p)}
     Object.assign(user(),{balance:75000,vybaven:true,starterHomeAvailable:false,onboardHidden:true});saveWorld();
   }
   open(0);
 }
 function markers(){
   if(!map||!currentUser)return;
   const sig=CITY.id+JSON.stringify(world.rozvoj);
   if(sig===signature&&layer&&map.hasLayer(layer))return;
   signature=sig;
   if(layer)layer.remove();
   layer=L.layerGroup().addTo(map);
   projects.forEach(([ico,name,cost],i)=>{
     const n=world.rozvoj?.[i]?.sum||0;
     if(!n)return;
     const m=L.marker(site(i),{icon:L.divIcon({className:'mestobod',html:done(i)?'<img width="42" src="'+artURL("e"+i)+'">':'🏗️<small>'+Math.floor(100*n/cost)+'%</small>',iconSize:[44,44]})}).addTo(layer);
     m.bindTooltip(name).on('click',()=>open(0));
   })
 }
 function development(){
   return '<p>Přispívají všichni hráči tohoto místního světa. Po dokončení získají bonus všichni.</p>'+projects.map(([ico,name,cost,desc],i)=>{
     const p=world.rozvoj?.[i]||{sum:0,log:[]},left=cost-p.sum;
     return block(`<h3>${name}</h3><p>${desc}</p><progress value="${p.sum}" max="${cost}"></progress><b>${money(p.sum)} / ${money(cost)}</b><p>Tvůj vklad ${money(p.log.filter(x=>x.name===currentUser.name).reduce((a,x)=>a+x.amount,0))} · ${new Set(p.log.map(x=>x.name)).size} přispěvatelů</p>`+
     (left?'<div class="mr">'+btn('Přidat '+money(Math.min(500,left)),'give',i)+(left>500?btn('Doplatit '+money(left),'finish',i,'soft'):'')+'</div>':'<strong>✓ Postaveno · bonus platí</strong>')+btn('Na mapě','site',i,'link'));
   }).join('')
 }
 function pay(n){if(!Number.isFinite(n)||n<=0||user().balance<n){notice='Na to teď nemáš dost peněz.';return false}user().balance-=n;return true}
 function contribute(i,full){
   if(done(i))return;
   world.rozvoj??={};
   const p=world.rozvoj[i]??={sum:0,log:[]},left=projects[i][2]-p.sum;
   const amount=full?left:Math.min(500,left);
   if(full&&!confirm('Přispět na projekt „'+projects[i][1]+'“ částkou '+money(amount)+'?'))return;
   if(!pay(amount))return;
   p.sum+=amount;p.log.push({name:currentUser.name,amount});
   if(done(i))addNews('city','Slavnostní otevření · '+projects[i][1]);
   save('Příspěvek uložen.');
 }
 function near(i){
   return CITY.id==='bucovice'&&gps&&Date.now()-gps.time<60000&&gps.accuracy<=60&&haversine(gps,spots()[i])<=70;
 }
 function locationRow(i){
   const spot=spots()[i];
   return '<div class="mr">'+btn('📍 '+spot.name,'spot',i,'soft')+(demo?btn('Přesunout se','move',i):'')+'</div><p data-place="'+i+'">'+distance(i)+'</p>'
 }
 function distance(i){
   if(near(i))return '✓ Jsi na místě';
   if(!gps||Date.now()-gps.time>=60000)return demo?'Použij zkušební přesun.':'Čekám na aktuální polohu. Povol GPS.';
   return vzdalText(haversine(gps,spots()[i]))+' od cíle · přesnost ±'+Math.round(gps.accuracy)+' m'+(gps.accuracy>60?' · vyčkej na lepší signál':'')
 }
 function fix(pos){
   gps={lat:pos.coords.latitude,lng:pos.coords.longitude,time:pos.timestamp||Date.now(),accuracy:pos.coords.accuracy??100};
   if(box?.open)box.querySelectorAll('[data-place]').forEach(x=>x.textContent=distance(+x.dataset.place));
 }
 function stories(){
   return '<p>Odpovídej do 70 m od cíle. Zůstaň na veřejné cestě. Každou odměnu získáš jednou.</p>'+missions.map(([name,intro,reward,steps],i)=>{
     const k=data().steps[i],stage=steps[k];
     return block('<h3>'+name+'</h3><p>'+intro+'</p>'+(stage?
     '<strong>Krok '+(k+1)+' / 2 · '+money(reward)+'</strong>'+locationRow(stage[0])+'<p>'+stage[1]+'</p><div class="mr">'+stage[2].map((x,j)=>btn(x,'answer',i*3+j)).join('')+'</div>':'<strong>✓ Vyřešeno · +'+money(reward)+'</strong>'))
   }).join('')
 }
 function unlock(i){if(!data().album.includes(i))data().album.push(i)}
 function answer(n){
   const i=Math.floor(n/3),m=missions[i],k=data().steps[i],stage=m[3][k];
   if(!stage)return;
   if(!near(stage[0])){notice='Nejdřív dojdi na místo s přesností GPS do 60 m.';return}
   if(stage[3]!==n%3){notice='To nesedí. Zkus to znovu.';return}
   unlock(stage[0]+i*2);
   if(++data().steps[i]===2){user().balance+=m[2];save('Mise splněna! +'+money(m[2]))}
   else save('Správně! V albu najdeš pohlednici.')
 }
 function history(){
   return '<p>Album Bučovic · '+data().album.length+' / 4. První snímek získáš návštěvou místa, druhý při misi Ztracený účet.</p>'+cards.map(([img,title,desc,i],j)=>block('<h3>'+title+'</h3>'+(data().album.includes(j)?
   '<img src="'+artURL(['e0','e2','e1','v0011'][j])+'" alt="Ilustrace"><p>'+desc+'</p><a target="_blank" rel="noopener" href="https://www.pohlednice-bucovice.cz/fotoalbum/'+(i?'zamek':'namesti')+'/">Pohlednice Bučovice ↗</a>':
   (j<2?locationRow(i)+btn('Získat pohlednici','collect',i):btn('Otevřít mise','tab',1,'soft'))))).join('')+'<a href="https://www.zamek-bucovice.cz/cs/o-zamku/historie" target="_blank" rel="noopener">Historie zámku · NPÚ ↗</a>'
 }

 function interior(items){
   const code=items.reduce((mask,i)=>i<5?mask|1<<i:mask,0);
   return '<div class="scene roomScene"><img src="'+artURL("r"+code)+'" alt="Můj obývací pokoj"></div>'+(items.includes(5)?'<details class="garage"><summary>Garáž · zobrazit auto</summary><img src="'+artURL("ecar")+'" alt="Auto v garáži"></details>':'')
 }
 function room(){
   const p=home(),items=data().items;
   return block('<div class="mr"><h3>'+(p?escapeHtml(domLabel(p)):'Ukázkový byt')+'</h3><strong>'+items.length+' / 6</strong></div>'+interior(items)+
   (p?'':'<p>Pro nákupy se nastěhuj do domu, kde máš přes 50 % podílu.</p>')+
   goods.map(([name,cost],i)=>'<div class="mr furnishing"><b>'+name+'</b>'+(items.includes(i)?'<strong>✓ Doma</strong>':p?btn(confirmBuy===i?'Potvrdit '+money(cost):money(cost),'buy',i):money(cost))+'</div>').join(''))+visits()
 }
 function visits(){
   return Object.values(world.users).filter(u=>u.name!==currentUser.name&&u.rozsireni?.items?.length).map(u=>block('<details><summary>Navštívit · '+escapeHtml(u.name)+'</summary>'+interior(u.rozsireni.items)+'</details>')).join('')
 }

 function house(d){ d=CitySync.design(d)||{wall:0,roof:0};
   return '<img class="villaPic" src="'+artURL('v'+[d.wall,d.roof,+d.garden,+d.pool].join(''))+'" alt="Návrh domu">'
 }
 function base(p){return p.stavitel||{wall:0,roof:0,garden:false,pool:false}}
 function cost(p){return ['wall','roof','garden','pool'].reduce((s,k,i)=>s+(draft[k]===base(p)[k]?0:i<2?250:draft[k]?[0,0,650,1800][i]:0),0)}
 function architect(){
   const list=owned(),p=list.find(x=>x.id===chosen)||list[0];
   if(!p){draft={wall:0,roof:0,garden:true,pool:true};return block('<div class="scene">'+house(draft)+'</div>'+'<p>Ukázka · pro úpravy potřebuješ většinový podíl v domě. Začni u volného domu na mapě.</p>')}
   if(chosen!==p.id||!draft){chosen=p.id;draft={...base(p)}}
   const palette=(a,k)=>'<div class="swatches">'+a.map((c,i)=>btn('<span style="background:'+c+'">'+(draft[k]===i?'✓':'')+'</span>',k,i,'paint '+(draft[k]===i?'picked':'')).replace('<button','<button aria-label="'+(k==='wall'?['Písková','Korálová','Mátová','Levandulová','Slonová kost','Bledě modrá']:['Pálená cihla','Břidlice','Petrolejová','Švestková'])[i]+'"')).join('')+'</div>';
   return block('<select aria-label="Vybrat dům">'+list.map(x=>'<option '+(p===x?'selected':'')+'>'+escapeHtml(domLabel(x))+'</option>').join('')+'</select><div class="scene">'+house(draft)+'</div><div class="sw"><b>Fasáda</b>'+palette(colors,'wall')+'</div><div class="sw"><b>Střecha</b>'+palette(roofs,'roof')+'</div><div class="mr">'+btn((draft.garden?'✓ ':'')+'Zahrada · 650','garden',0,draft.garden?'':'soft')+btn((draft.pool?'✓ ':'')+'Bazén · 1 800','pool',0,draft.pool?'':'soft')+'</div><p>Změna barvy za 250 Kč. Odebrání zdarma bez náhrady.</p>'+btn(cost(p)?'Uložit za '+money(cost(p)):'Uložit vzhled','apply')+btn('Na mapě','show',0,'link'))
 }
 function save(msg){
   saveWorld();refreshAll();notice=msg;
   if(!ulozSvetMistne())notice='Nedostatek místa. Změny jsou jen v paměti.'
 }
 function focus(p){box.close();ukazNaMapeBod(p)}
let busy=false;
 function repaint(){if(box?.open&&currentUser&&world.users?.[currentUser.name])render()}
 function perform(w,u,d,c){
   const {a,i}=c,fail=error=>({error});
   if(a==='give'||a==='finish'){
     const target=projects[i][2];
     w.rozvoj??={};
     const p=w.rozvoj[i]??={sum:0,log:[]};
     const amount=Math.min(target-p.sum,c.max);
     if(!(amount>0))return fail('Projekt je už dokončený.');
     p.sum+=amount;p.log=Object.values(p.log||{});
     p.log.push({name:u.name,amount});
     return {delta:-amount,message:'Příspěvek '+money(amount)+' uložen.'}
   }
   if(a==='buy'){
     const lives=Object.values(w.parcels||{}).some(p=>p?.owners?.[u.name]>50&&(p.useType==='residence'||Object.values(p.units||{}).some(v=>v?.ownerOccupied)));
     if(!lives||d.items.includes(i))return fail('Zkontroluj bydlení a vybavení.');
     d.items.push(i);return {delta:-goods[i][1],message:'Vybavení je doma.'}
   }
   if(a==='apply'){
     const p=w.parcels?.[c.house];
     if(!(p?.owners?.[u.name]>50)||JSON.stringify(CitySync.design(p.stavitel))!==c.old)return fail('Změnil se majitel nebo vzhled. Vyber dům znovu.');
     p.stavitel=c.design;p.mod=Math.max(c.now,(p.mod||0)+1);
     return {delta:-c.cost,message:'Vzhled je uložený na mapě.'}
   }
   if(a==='collect'){
     if(d.album.includes(i))return fail('Pohlednici už máš.');
     d.album.push(i);return {delta:0,message:'Pohlednice je v albu.'}
   }
   const j=Math.floor(i/3),m=missions[j],k=d.steps[j];
   if(a!=='answer'||k!==c.step||m[3][k]?.[3]!==i%3)return fail('Zkontroluj aktuální úkol.');
   const card=m[3][k][0]+j*2;
   if(!d.album.includes(card))d.album.push(card);
   const delta=++d.steps[j]===2?m[2]:0;
   return {delta,message:delta?'Mise splněna! +'+money(delta):'Správně, další zastávka čeká.'}
 }
 async function online(a,i){
   const c={a,i};
   if(a==='give'||a==='finish'){
     const left=projects[i][2]-(world.rozvoj?.[i]?.sum||0);
     c.max=a==='give'?Math.min(left,500):left;
     if(a==='finish'&&!confirm('Přispět nejvýše '+money(left)+'?'))return;
   }
   if(a==='apply'){
     const p=world.parcels[chosen];
     if(!p||!iHaveMajority(p)||!CitySync.design(draft))return;
     c.house=chosen;c.old=JSON.stringify(CitySync.design(p.stavitel));c.design={...draft};c.cost=cost(p);c.now=Date.now();
     if(!c.cost&&JSON.stringify(c.design)===c.old)return;
   }
   if(a==='answer'||a==='collect'){
     const j=Math.floor(i/3);c.step=data().steps[j];const stage=missions[j][3][c.step];
     if(a==='answer'&&!stage)return;
     if(!near(a==='collect'?i:stage[0])){notice='Počkej na přesnou GPS u cíle.';render();return}
     if(a==='answer'&&stage[3]!==i%3){notice='Zkus to znovu.';render();return}
   }
   confirmBuy=-1;busy=true;notice='Čekám na potvrzení…';render();
   try{notice=await CitySync.action(c,perform)}
   catch(e){notice=e.message||'Změna nebyla potvrzena.'}
   finally{busy=false;repaint()}
 }

 function click(a,i){
   if(busy)return;
   if(CitySync.active&&(["give","finish","collect","answer","apply"].includes(a)||(a==="buy"&&confirmBuy===i)))return online(a,i);
   notice='';
   if(a!=='buy')confirmBuy=-1;
   if(a==='close'){box.close();return}
   if(a==='tab'){page=i;draft=null;box.scrollTop=0}
   if(a==='site')return focus(site(i));
   if(a==='spot')return focus(spots()[i]);
   if(a==='move'&&demo){gps={...spots()[i],accuracy:1,time:Date.now()};playerPos=gps;updatePlayerMarker(gps,1)}
   if(a==='give'||a==='finish')contribute(i,a==='finish');
   if(a==='answer')answer(i);
   if(a==='collect'){
     if(!near(i))notice='Přibliž se do 70 m s přesností GPS do 60 m.';
     else {unlock(i);save('Pohlednice je v albu.')}
   }
   if(a==='buy'&&home()&&!data().items.includes(i)){
     if(confirmBuy!==i)confirmBuy=i;
     else if(pay(goods[i][1])){confirmBuy=-1;data().items.push(i);save('Vybavení je doma.')}
   }
   if(page===4){
     const p=world.parcels[chosen];
     if(p&&iHaveMajority(p)){
       if(a==='show')return focus(p);
       if(['wall','roof'].includes(a))draft[a]=i;
       if(['garden','pool'].includes(a))draft[a]=!draft[a];
       if(a==='apply'&&draft){
         const price=cost(p);
         if(!price||pay(price)){p.stavitel={...draft};stampHouse(p);save('Vzhled je uložený na mapě.')}
       }
     }
   }
   render()
 }
 function tabSymbol(i){
 const path=['M3 21h18M4 17h16M6 17V9m6 8V9m6 8V9M2 8l10-6 10 6z','M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13zM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0','M2 11L12 2l10 9M5 9v12h5v-7h4v7h5V9','M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15','M3 21l2-6L17 3q2-2 4 0t0 4L9 19zM14 6l4 4M5 15l4 4'];
 return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path[i]+'"/></svg>'
 }
 function render(){
   const scroll=box.scrollTop;
   const body=CITY.id!=='bucovice'&&[1,3].includes(page)?block('Tato část je dostupná v Bučovicích.'):[development,stories,room,history,architect][page]();
   box.dataset.page=page;box.innerHTML='<header><div class="mr"><div><small>'+ (demo?'PROHLÍDKA · BEZ GPS':CitySync.active?(CitySync.ready()?'TEST · ONLINE':'ČEKÁM NA SÍŤ'):'TEST · MÍSTNĚ')+'</small><h2>'+escapeHtml(CITY.name)+'</h2></div><b>'+money(user().balance)+'</b>'+btn('×','close',0,'exit')+'</div><nav>'+tabs.map((t,i)=>btn(tabSymbol(i)+t,'tab',i,page===i?'':'soft')).join('')+'</nav>'+(notice?'<output>'+escapeHtml(notice)+'</output>':'')+'</header>'+body+'<footer><a href="'+(demo?'index.html':'?prohlidka')+'">'+(demo?'Zpět do místní hry':'Prohlídka bez GPS')+'</a></footer>';
   if(busy)box.querySelectorAll('button,select').forEach(el=>{if(el.dataset.act!=='close')el.disabled=true});
   box.scrollTop=scroll;
   box.querySelectorAll('article').forEach((el,i)=>{
     if(page===0)el.insertAdjacentHTML('afterbegin','<img class="publicArt" alt="" src="'+artURL("e"+i)+'">')
     if(page===1&&CITY.id==='bucovice')el.insertAdjacentHTML('afterbegin','<div class="photoStrip mission'+i+'"><small>Mise 0'+(i+1)+'</small></div>')
     if(page===3&&!el.querySelector('img'))el.insertAdjacentHTML('afterbegin','<div class="photoStrip sealed" ><small>Neobjeveno</small></div>')
   });
   
 }
 function open(i=page){
   if(!currentUser||dialogOtevren>0)return;
   if(!box){
     box=document.createElement('dialog');box.id='mestod';box.setAttribute('aria-label','Město');
     document.body.append(box);
     box.onclick=e=>{const b=e.target.closest('button');if(b)click(b.dataset.act,+b.dataset.i)};
     box.onchange=e=>{if(e.target.tagName==='SELECT'){chosen=owned()[e.target.selectedIndex].id;draft=null;render()}};
   }
   page=i;notice='';confirmBuy=-1;draft=null;render();
   if(!box.open)box.showModal();
   box.scrollTop=0
 }
 return {repaint,open,markers,park,done,house,fix,start,demo,key}
})();
