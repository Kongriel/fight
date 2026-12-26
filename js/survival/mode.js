const Survival=(()=>{
  // Only load the Survival graphics once a player has opted into the mode.
  const arena=document.querySelector('#arena'),root=document.createElement('section');
  root.id='survivalUI';root.hidden=true;
  root.innerHTML='<button class="pauseRun" aria-label="Pause">Ⅱ</button><div class="dialog" role="dialog" aria-modal="true"></div>';
  document.querySelector('#overlay').append(root);
  const pauseKey=root.querySelector('.pauseRun'),panel=root.querySelector('.dialog');
  const media={},types=['f','n','j','k','s'],areas=SurvivalRun.arenas;
  let run=null,state='off',token=0,mode=1,actions=[],priorStep=0;
  const modes=['Easy','Medium','Hard'],factors=[.68,1,1.35],saves=new Map();
  let route=0,hero,checkpoint;
  const coarse=matchMedia('(any-pointer: coarse)');
  let pixelLimit=1920,sampleTime=0,sampleFrames=0;
  // Lower only the drawing resolution under sustained pressure. Ignore tab changes.
  function sampleFrame(ms){
    if(state!=='run'||ms>200||ms<=0){sampleTime=sampleFrames=0;return}
    if(pixelLimit<=1024)return;
    sampleTime+=ms;sampleFrames++;
    if(sampleTime<2000)return;
    if(sampleFrames*1000/sampleTime<48){
      pixelLimit=pixelLimit>1600?1600:pixelLimit>1280?1280:1024;
      window.fitFightCanvas?.();
    }
    sampleTime=sampleFrames=0;
  }
  function saveKey(){return 'fightz.s100.v1.'+[route,hero,mode].join('.')}
  function saved(){
    const key=saveKey();
    if(saves.has(key))return saves.get(key);
    try{
      const data=JSON.parse(localStorage.getItem(key));
      if(data&&data.route===route&&data.hero===hero&&data.difficulty===factors[mode]&&
        Number.isInteger(data.wave)&&data.wave>1&&data.wave<=100&&Number.isInteger(data.kills)&&Number.isInteger(data.frames)){
        SurvivalRun.restore(data);
        saves.set(key,data);
        return data;
      }
    }catch{}
    return null;
  }
  function mark(won=false){
    checkpoint=run.snapshot();
    const best=saved();
    if(!won&&(run.wave===1||best&&best.wave>=run.wave))return;
    if(won)checkpoint.won=true;
    const key=saveKey();
    saves.set(key,checkpoint);
    try{localStorage.setItem(key,JSON.stringify(checkpoint))}catch{}
  }
  function notify(){
    if(window.dispatchEvent)window.dispatchEvent(new Event('fightz-input'));
  }
  function change(next){
    state=next;actions=[];clearInput();finished=state!=='run';
    root.hidden=state==='off';panel.hidden=state==='run';pauseKey.hidden=state!=='run';
    arena.classList.toggle('survival',state!=='off');
    arena.classList.toggle('panelOpen',state!=='run'&&state!=='off');
    document.activeElement?.blur();notify();
  }
  function title(small,big,copy=''){
    panel.innerHTML='<div class="caption">'+small+'</div><h2>'+big+'</h2>'+(copy?'<p>'+copy+'</p>':'');
  }
  function row(){
    const node=document.createElement('div');node.className='row';panel.append(node);return node;
  }
  function button(parent,txt,fn,style=''){
    const b=document.createElement('button');b.type='button';b.className=style;b.innerHTML=txt;
    b.onclick=fn;parent.append(b);return b;
  }
  function hint(txt){
    const p=document.createElement('p');p.className='compact';p.textContent=txt;panel.append(p);
  }
  function exit(){
    token++;run=null;playing=false;change('off');showMenu(false);
    menuStep=priorStep;renderStep();window.fitFightCanvas?.();
  }
  async function load(){
    const myToken=++token;
    pixelLimit=coarse.matches?1280:1920;
    sampleTime=sampleFrames=0;
    priorStep=menuStep;hero=selected;human=roster[selected];duel=null;
    Knockout.reset({},[]);Fightball.reset({});orbit.reset(false);
    playing=true;ui.hidden=true;hud.style.display='none';getExit.hidden=true;
    change('loading');window.fitFightCanvas?.();
    title('SURVIVAL','100 WAVES','Henter banekort …');
    button(row(),'Tilbage',exit);
    try{
      await prepareAssets(areas.map(a=>a.img+'-preview'),false);
      if(myToken===token)intro();
    }catch{
      if(myToken!==token)return;
      title('SURVIVAL','MANGLER GRAFIK','Tjek forbindelsen og spillets billedmappe.');
      const r=row();button(r,'Menu',exit);button(r,'Prøv igen',load,'primary');
    }
  }
  async function prepareAssets(ids,combat){
    const wait=[];
    function prepare(img){
      if(img.decode)wait.push(img.decode());
      else if(!img.complete)wait.push(new Promise((res,rej)=>{img.addEventListener('load',res,{once:true});img.addEventListener('error',rej,{once:true})}));
    }
    for(const id of ids){
      if(!media[id]||media[id].complete&&!media[id].naturalWidth){
        media[id]=new Image();media[id].src='./img/survival/'+id+'.webp';
      }
      prepare(media[id]);
    }
    if(!combat)return Promise.all(wait);
    if(human===bathan){bathan.loadMoves();media.star=bathan.starImage;prepare(media.star)}
    if(human===kruger)prepare(duckImage);
    if(human===anton)[sheet,beamImage,dashImage].forEach(prepare);
    for(const [key,s] of Object.entries(human.sprites)){
      if(!['idle','run','jump','fall','attack1','attack2','attack3','block'].includes(key))continue;
      if(!s.image){s.image=new Image();s.image.src=s.imageSrc}
      prepare(s.image);
    }
    await Promise.all(wait);
  }
  async function begin(data){
    const myToken=++token,area=areas[route];
    change('loading');
    title('SURVIVAL',area.name,'Henter fighter og fjender …');
    const back=()=>{token++;intro()};
    button(row(),'Tilbage',back);
    try{
      await prepareAssets([area.img,...types.map(t=>route?area.img+t:t)],true);
    }catch{
      if(myToken!==token)return;
      title('SURVIVAL','MANGLER GRAFIK','Tjek forbindelsen og spillets billedmappe.');
      const r=row();button(r,'Tilbage',back);button(r,'Prøv igen',()=>begin(data),'primary');
      return;
    }
    if(myToken!==token)return;
    if(human===anton&&anton.sprites.idle.image.naturalWidth===7488)anton.sprites.idle.framesMax=12;
    if(data)resume(data);else start();
  }
  function intro(){
    change('intro');
    title(names[hero]+'    /    SURVIVAL V5    /    100 WAVES','VÆLG BANE');
    const maps=row(),skills=document.createElement('p'),levels=row(),nav=row();
    maps.className+=' maps';levels.className+=' levels';
    skills.className='compact';levels.before(skills);
    const tabs=[];
    function option(group,label,value,read,write,style){
      const b=button(group,label,()=>{write(value);refresh()},style);
      tabs.push(()=>b.setAttribute('aria-pressed',String(read()===value)));
      return b;
    }
    areas.forEach((a,i)=>{
      const b=option(maps,'<b>'+a.name+'</b><small>'+a.names.slice(3).join('  ·  ')+'</small>',i,()=>route,v=>route=v,'stage');
      b.style.backgroundImage='linear-gradient(0deg,#060923 2%,#070820bf 23%,transparent 67%),url("'+media[a.img+'-preview'].src+'")';
    });
    modes.forEach((m,i)=>option(levels,m,i,()=>mode,v=>mode=v,'difficulty'));
    button(nav,'← Tilbage',exit);
    const first=button(nav,'START SURVIVAL',()=>begin(),'primary');
    const cont=button(nav,'Fortsæt',()=>begin(saved()),'primary');
    hint('W × 2  Dobbelthop   ·   J  Blokér   ·   P  Pause   ·   Vælg 2 af 4 efter hver 5. wave');
    if(hero===1)hint('Perfekt blok med J sender Anton om bag angriberen.');
    function refresh(){
      tabs.forEach(f=>f());
      c.drawImage(media[areas[route].img+'-preview'],-352,0,1728,576);
      skills.textContent=SurvivalRun.skills[hero].map((s,i)=>'UIO'[i]+'   '+s).join('      ·      ');
      const data=saved();
      cont.hidden=!data;
      first.className=data?'':'primary';
      first.textContent=data?'Ny kamp':'START SURVIVAL';
      if(data)cont.textContent=data.won?'★ Spil finalen igen':'Fortsæt · wave '+data.wave;
    }
    refresh();(cont.hidden?first:cont).focus();
  }
  function resume(data){
    if(!data)return;
    run=SurvivalRun.restore(data);checkpoint=run.snapshot();
    change('run');SurvivalArt.draw(run,media);
  }
  function start(){
    run=new SurvivalRun(hero,Math.random,factors[mode],route);mark();
    change('run');SurvivalArt.draw(run,media);
  }
  function pause(){
    if(state==='pause')return change('run');
    if(state!=='run')return;
    change('pause');
    title(run.area.name+'   /   WAVE '+run.wave,'PAUSE',names[hero]+'   ·   '+run.kills+' besejret');
    hint('W × 2  Dobbelthop    ·    Hold U for angreb    ·    J  Blokér    ·    P  Fortsæt');
    const b=Object.entries(run.build).map(([k,n])=>SurvivalRun.cards[k][0]+(n>1?' ×'+n:''));
    if(b.length)hint(b.join('   ·   '));
    const nav=row();button(nav,'Menu',exit);button(nav,'Start forfra',start);button(nav,'Fortsæt',pause,'primary').focus();
  }
  function upgrade(){
    const wave=run.wave;
    if(!SurvivalRun.rewards.due(wave))return;
    change('upgrade');
    const p=run.p;
    title('WAVE '+run.wave+' KLARET   /   '+names[hero],'VÆLG 2 AF 4 KORT',
      'Liv '+p.hp+' / '+p.max+'     ·     Skjold '+p.shield+' / '+p.cap);
    const r=row(),status=document.createElement('p');
    r.className+=' rewards';
    status.className='compact';status.setAttribute('role','status');
    status.textContent='0 / 2 valgt   ·   Tryk på to forskellige kort eller brug tasterne 1–4.';
    panel.append(status);
    run.options.forEach((k,i)=>{
      const [name,info]=SurvivalRun.cards[k],rare=['sun','nova','fury'].includes(k);
      const pick=()=>{
        if(state!=='upgrade'||run.wave!==wave||!run.choose(i))return;
        if(run.phase==='upgrade'){
          b.disabled=true;b.classList.add('picked');
          b.querySelector('small').textContent='✓ VALGT';
          status.textContent='1 / 2 valgt   ·   Vælg ét kort mere for at starte wave '+(run.wave+1)+'.';
          return;
        }
        mark();change('run');SurvivalArt.draw(run,media);
      };
      actions.push(pick);
      const b=button(r,'<small>0'+(i+1)+(rare?'   ★ LEGENDARY':'')+'</small><b>'+name+'</b><span>'+info+'</span>',pick,'boon'+(rare?' legend':''));
    });
    button(row(),'Afslut til menu',exit);
  }
  function end(){
    change('end');
    const win=run.phase==='won',time=Math.floor(run.frames/60);
    if(win)mark(true);
    title(run.area.name+'   /   '+names[hero],win?'100 WAVES KLARET!':'GAME OVER',
      'Wave '+run.wave+' / 100   ·   '+run.kills+' besejret   ·   '+Math.floor(time/60)+' min '+String(time%60).padStart(2,'0')+' sek');
    if(!win)hint(run.wave%10===0?'Hop over strålen og slå til ved RAM NU!':'Blokér lige før et energiskud rammer for at sende det retur.');
    const nav=row();button(nav,'Vælg fighter',exit);button(nav,'Vælg bane',intro);
    if(!win)button(nav,'Prøv wave '+run.wave+' igen',()=>resume(checkpoint),'primary').focus();
    else button(nav,'SPIL IGEN',start,'primary').focus();
  }
  function tick(render=true){
    if(state!=='run')return;
    const input={
      dir:Number(keys.has('KeyD'))-Number(keys.has('KeyA')),jump:pressed.has('KeyW'),
      guard:keys.has('KeyJ')||pressed.has('KeyJ'),down:keys.has('KeyS'),hold:keys.has('KeyU'),
      press:pressed.has('KeyI')?2:pressed.has('KeyO')?3:pressed.has('KeyU')?1:0
    };
    const wave=run.wave;
    pressed.clear();run.tick(input);
    if(run.wave!==wave)mark();
    if(render||run.phase!=='fight')SurvivalArt.draw(run,media);
    if(run.phase==='upgrade')upgrade();
    if(run.phase==='lost'||run.phase==='won')end();
  }
  pauseKey.onclick=pause;
  window.addEventListener('keydown',e=>{
    if(state==='off'||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.code==='Escape'||e.code==='KeyP'){
      if(state==='run'||state==='pause')pause();
      else if(e.code==='Escape'&&state!=='upgrade')exit();
    }else if(state==='upgrade'&&/^Digit[1234]$/.test(e.code))actions[+e.code[5]-1]?.();
  });
  window.addEventListener('blur',()=>{if(state==='run')pause()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='run')pause()});
  get('.survive').onclick=load;get('.survivalMode').onclick=load;
  return {get specials(){return SurvivalRun.skills[hero]},get active(){return state!=='off'},get running(){return state==='run'},get pixelLimit(){return pixelLimit},sampleFrame,tick};
})();
