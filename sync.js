const testRoom=location.hash.slice(1);
const roomOK=/^[a-f0-9]{32}$/.test(testRoom)&&!location.search.includes("prohlidka");
const testStorage=(()=>{
 const prefix='bp_test228_'+(roomOK?testRoom:location.search.includes("prohlidka")?'demo':'local')+'_';
 const keys=()=>Object.keys(localStorage).filter(k=>k.startsWith(prefix));
 return {getItem:k=>localStorage.getItem(prefix+k),setItem:(k,v)=>localStorage.setItem(prefix+k,v),removeItem:k=>localStorage.removeItem(prefix+k),get length(){return keys().length},key:i=>keys()[i]?.slice(prefix.length)||null};
})();
// The server owns project totals, purchases and designs. Never charge optimistically.
const CitySync=(()=>{
 const active=true && roomOK && location.origin==="https://zaoo-star.github.io" && location.pathname.startsWith("/Bucpoly-test/");
 let connected=false,watching=false;
 const list=x=>Object.values(x||{}).filter(v=>v!=null);
 const state=u=>{
   const d=u?.rozsireni||{};
   return { ...d,steps:[0,1].map(i=>Math.max(0,Math.min(2,Math.floor(+d.steps?.[i]||0)))),
     items:list(d.items).filter(i=>Number.isInteger(i)&&i>=0&&i<6),
     album:list(d.album).filter(i=>Number.isInteger(i)&&i>=0&&i<4)};
 };
 const design=d=>d&&Number.isInteger(d.wall)&&d.wall>=0&&d.wall<6&&Number.isInteger(d.roof)&&d.roof>=0&&d.roof<4?
   {wall:d.wall,roof:d.roof,garden:!!d.garden,pool:!!d.pool}:null;
 function listen(){
   if(watching)return;watching=true;
   fbDb.ref('.info/connected').on('value',s=>{connected=s.val()===true;Mesto.repaint()});
 }
 const ready=()=>!!(active&&connected&&firebaseSyncEnabled&&cloudNacten&&!offlineRezim&&!staraVerze());
 const seq=w=>w?.mestoSeq||0;
 // An ordinary save may only replace the snapshot on which it was based.
 async function write(ref,data){
   const expected=seq(data),id=crypto.randomUUID();
   const result=await ref.transaction(old=>{
     if(seq(old)!==expected||(!old&&expected))return;
     if(old?.minVerze&&novejsiVerze(old.minVerze,APP_VERSION))return;
     return {...data,mestoSeq:expected+1,mestoWriter:id};
   },undefined,false);
   if(!result.committed){
     const latest=(await ref.get()).val();
     if(!latest||seq(latest)<expected)throw Error('Chybí aktuální kopie světa. Zápis zastaven.');
     if(seq(latest)>seq(world))adoptWorld(latest);
     if(!staraVerze()&&dialogOtevren===0&&seq(world)>=seq(latest))scheduleCloudWrite(true);
     throw Error('Souběžná změna světa. Čekám na sloučení.');
   }
   if(seq(world)===expected){world.mestoSeq=expected+1;world.mestoWriter=id;ulozSvetMistne()}
 }
 function prepare(incoming){
   const designs={};
   for(const [id,p] of Object.entries(incoming.parcels||{})){
     if(!p)continue;
     if(design(p.stavitel))designs[id]=p.stavitel=design(p.stavitel);
     else delete p.stavitel;
   }
   for(const u of Object.values(incoming.users||{}))if(u?.rozsireni)u.rozsireni=state(u);
   for(const p of list(incoming.rozvoj))p.log=list(p.log).filter(x=>typeof x.name==='string'&&Number.isFinite(x.amount));
   return designs;
 }
 function finish(designs){
   for(const [id,d] of Object.entries(designs))if(world.parcels[id])world.parcels[id].stavitel=d;
   ulozSvetMistne();Mesto.repaint()
 }
 // Preserve unrelated offline progress while applying the net cost of missing receipts once.
 function reconcile(local,remote){
   if(!remote?.rozsireni)return;
   const a=state(local),b=state(remote);
   if((b.version||0)>(a.version||0)){
     local.balance+=(b.net||0)-(a.net||0);
     local.rozsireni=b
   }
 }
 async function action(cmd,run){
   if(!ready())throw Error('Počkej na připojení ke společnému světu.');
   const name=currentUser.name,version=state(world.users[name]).version||0,city=cloudPathForCity();
   const ref=fbDb.ref(city),id=crypto.randomUUID(),now=Date.now();
   let message='',reason='';
   const result=await ref.transaction(old=>{
     if(!old?.users?.[name]||!ready()||city!==cloudPathForCity()||currentUser?.name!==name){reason='Počkej na synchronizaci účtu.';return}
     if(old.minVerze&&novejsiVerze(old.minVerze,APP_VERSION)){reason='Aktualizuj hru.';return}
     const next=structuredClone(old),u=next.users[name],d=state(u);
     if((d.version||0)!==version){reason='Účet se změnil na jiném zařízení. Zkontroluj stav.';return}
     const outcome=run(next,u,d,cmd);
     if(outcome.error){reason=outcome.error;return}
     const delta=outcome.delta;
     if(!Number.isFinite(u.balance)||!Number.isFinite(delta)||(delta<0&&u.balance+delta<0)){reason='Zkontroluj zůstatek po synchronizaci.';return}
     u.balance+=delta;u.rozsireni={...d,version:version+1,net:(d.net||0)+delta};
     next.rev=Math.max((old.rev||0)+1,now);next.mestoSeq=seq(old)+1;next.mestoWriter=id;
     message=outcome.message;return next;
   },undefined,false);
   if(!result.committed)throw Error(reason||'Změna nebyla potvrzena.');
   const v=result.snapshot.val();
   if(city===cloudPathForCity()&&seq(world)<seq(v))adoptWorld(v);
   return message;
 }
 return {active,state,design,listen,ready,seq,write,prepare,finish,reconcile,action};
})();
