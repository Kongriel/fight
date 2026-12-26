// Planlæg afsæt og redningshop med de samme platforme og hop som spilleren.
function knockoutBot() {
  const f=bot, floor=Knockout.support(f), targetFloor=Knockout.support(human);
  const x=mid(f), dx=mid(human)-x, dir=Math.sign(dx)||f.facing;
  const dy=human.position.y-f.position.y, dist=Math.abs(dx);
  const reach=f===bathan?115:f===anton?127:f===kruger?207:161;
  const hard=difficulty.value==="Hard", easy=difficulty.value==="Easy";
  const speed=easy?3.7:hard?5:4.5;
  const inset=(p,xx)=>clamp(xx,p.left+35,p.right-35);
  const toward=goal=>clamp(goal-x,-speed,speed);
  f.facing=dir;
  f.guard.active=frame<ai.hold && canBlock(f);
  if(f.guard.active)return;

  const event=Knockout.events;
  if (!Knockout.floors.includes(ai.destination)) ai.destination=null;
  if (floor && event.orb && event.orb.age>=50 && event.orb.age<105 &&
      Math.abs(x-event.orb.x)<event.orb.radius+25 && !easy) {
    const away=x>=event.orb.x?1:-1;
    f.velocity.x=toward(inset(floor,x+away*120));
    if(event.orb.age>=80)jump(f);
    return;
  }
  if (floor && event.wind && !easy && (event.wind>0 ? floor.right-x : x-floor.left)<110) {
    f.velocity.x=-Math.sign(event.wind)*speed;
    return;
  }
  if (floor && event.id==="mirror-dimension" && floor!==event.original[0] && event.fade<.72) {
    ai.destination=event.original[0];
    f.velocity.x=toward(inset(ai.destination,x));
    if (!Knockout.drop(f)) jump(f);
    return;
  }
  if(!floor){
    // Uden for kanten er nærmeste opnåelige flade vigtigere end modstanderen.
    const bottom=Knockout.foot(f);
    const cost=p=>Math.abs(inset(p,x)-x)+Math.max(0,bottom-p.y)*1.6;
    const nearest=Knockout.floors.reduce((left,right)=>cost(left)<cost(right)?left:right);
    const safe=nearest.left<x && nearest.right>x && bottom<nearest.y;
    const landing=ai.destination || nearest;
    const reachable=Math.abs(inset(landing,x)-x)<260 && bottom-landing.y<146/event.gravity;
    const aim=reachable?landing:nearest;
    f.velocity.x=toward(inset(aim,mid(human)-dir*67));
    if(Knockout.data(f).jumps && f.velocity.y>=-1 &&
       (bottom>aim.y-10 || (!safe && Math.abs(inset(aim,x)-x)>76))){
      jump(f);
    }
    if(safe && dist<reach*.87 && Math.abs(dy)<80 && frame>=ai.attack){
      strike(f); ai.attack=frame+level.wait;
    }
    return;
  }
  ai.destination=null;
  const edge=dir>0?floor.right-x:x-floor.left;
  const same=targetFloor===floor;
  if(frame>=ai.attack && Math.abs(dy)<79){
    let used=false;
    if(f===kruger && dist<168 && canUseDragon() && Math.random()<.48){
      inkDragon(); used=true;
    }else if(dist<reach && frame>=f.combo.unlock){
      strike(f);used=true;
    }else if(f===bathan && same && dist<=365 && dist>135 && edge>302){
      used=bathan.special("attack3");
    }else if(f===bathan && dist>195 && dist<780){
      used=bathan.special("attack2");
    }else if(f===kruger && dist>reach && canSummon()){
      summonDuck();used=true;
    }else if(f===anton && same && dist>155 && dist<310 && edge>285 && frame>=nextDash && dashImage.naturalWidth){
      kapoow();used=true;
    }else if(f===anton && dist>185 && dist<465 && frame>=nextBeam && beamImage.naturalWidth){
      fireBeam();used=true;
    }
    if(used){ai.attack=frame+level.wait+(easy?20:0);return}
  }
  if(targetFloor && !same){
    if(dy>80 && x>targetFloor.left && x<targetFloor.right && Knockout.drop(f))return;
    if((dy< -75 && dist<245) || edge<45 || (dy>80 && dist<190)){
      ai.destination=targetFloor;
      f.velocity.x=toward(inset(targetFloor,mid(human)));
      jump(f);return;
    }
  }
  if(same && dist<reach*.72 && human.isAttacking && frame>=ai.jump && Math.random()<level.jump){
    ai.jump=frame+145;ai.destination=floor;jump(f);return;
  }
  const standOff=dist<42 ? 65 : reach*.58;
  f.velocity.x=toward(inset(floor,mid(human)-dir*standOff));
}
