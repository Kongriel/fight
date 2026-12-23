(() => {
  const media = matchMedia('(pointer: coarse), (any-pointer: coarse)');
  const arena = document.querySelector('#arena');
  const panel = document.createElement('div');
  panel.id = 'touchControls';
  panel.innerHTML = `<div class="stick" role="group" aria-label="Joystick"><span class="arrow up">▲</span><span class="arrow down">▼</span><span class="arrow left">◀</span><span class="arrow right">▶</span><span class="knob"></span></div><div class="touchActions"><button data-key="KeyJ" class="guard" aria-label="Block">⬟<small>BLOCK</small></button><button data-key="KeyI" class="special1">✦<small></small></button><button data-key="KeyO" class="special2">↻<small></small></button><button data-key="KeyU" class="attack">⚔<small>ANGREB</small></button></div>`;
  arena.append(panel);
  const rotate = document.createElement('div');
  rotate.id = 'rotateHint'; rotate.textContent = '↻ Vend mobilen vandret for at spille'; document.body.append(rotate);
  const stick = panel.querySelector('.stick'), knob = panel.querySelector('.knob');
  const held = new Map(); let stickId = null;
  function set(id, codes) {
    const old = held.get(id) || [];
    for (const code of old) if (!codes.includes(code) && ![...held].some(([other, list]) => other !== id && list.includes(code))) keys.delete(code);
    for (const code of codes) if (!old.includes(code)) { if (!keys.has(code)) pressed.add(code); keys.add(code); }
    if (codes.length) held.set(id, codes); else held.delete(id);
  }
  function reset() { for (const id of [...held.keys()]) set(id, []); stickId = null; knob.style.transform = ''; panel.querySelectorAll('.active').forEach(b=>b.classList.remove('active')); }
  function move(e) {
    const r = stick.getBoundingClientRect(), x = (e.clientX-r.left-r.width/2)/(r.width/2), y = (e.clientY-r.top-r.height/2)/(r.height/2);
    const d = Math.max(1, Math.hypot(x,y)); knob.style.transform = `translate(${x/d*r.width*.29}px,${y/d*r.height*.29}px)`;
    const codes=[]; if(x < -.27) codes.push('KeyA'); if(x > .27) codes.push('KeyD'); if(y < -.42) codes.push('KeyW'); if(y > .42) codes.push('KeyS'); set(e.pointerId,codes);
  }
  stick.addEventListener('pointerdown', e=>{ if(stickId!==null)return; e.preventDefault(); stickId=e.pointerId; stick.setPointerCapture(e.pointerId); move(e); });
  stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)move(e);});
  function endStick(e){if(e.pointerId!==stickId)return;set(e.pointerId,[]);stickId=null;knob.style.transform='';}
  for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,endStick);
  for(const b of panel.querySelectorAll('button')) {
    b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);set(e.pointerId,[b.dataset.key]);b.classList.add('active');});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,e=>{set(e.pointerId,[]);b.classList.remove('active');});
  }
  function sync(){
    const touch=media.matches; document.documentElement.classList.toggle('touch-device',touch);
    const visible=touch && playing; panel.hidden=!visible;
    if(!visible || finished) reset();
    const special=human===anton || human===kruger;
    for(const [selector,label] of [['.special1',human===anton?'KAMEHAMEHA':'PSYDUCK'],['.special2',human===anton?'ROLL':'DRAGON']]){const b=panel.querySelector(selector);b.hidden=!special;b.querySelector('small').textContent=label;b.setAttribute('aria-label',label);}
  }
  new MutationObserver(sync).observe(ui,{attributes:true,attributeFilter:['hidden']});
  media.addEventListener('change',sync); window.addEventListener('blur',reset); window.addEventListener('resize',reset); document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  sync();
})();
// Stop browser gestures only on touch devices; desktop keyboard remains unchanged.
for (const type of ['gesturestart','gesturechange','gestureend','dblclick']) {
  document.addEventListener(type,e=>{if(matchMedia('(any-pointer: coarse)').matches)e.preventDefault();},{passive:false});
}
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault();},{passive:false});
document.addEventListener('contextmenu',e=>{if(matchMedia('(any-pointer: coarse)').matches)e.preventDefault();});
