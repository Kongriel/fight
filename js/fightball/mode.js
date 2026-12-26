const Fightball=(()=>{
  const root="./img/fightball/";
  const list=["madrid","abyss","cph"].map((id,i)=>({
    id, fightball:true, index:i, name:["Santiago Bernabéu","The Abyss","Copenhagen Rooftop"][i],
    ballName:["Royal Star","Neon Reef","Street Heat"][i],
    src:root+id+"-thumb.webp", ball:root+id+"-ball.webp",
    floors:[[0,832,364]],down:0,spawn:[[228,0],[604,0]]
  }));
  const cache=new Map();
  let scene=null, b, texture, choice=0, lastChoice=false, scoredAt, memory;
  const K=BallPhysics;
  function load(src){
    if(!cache.has(src)){
      const img=new Image();
      img.decoding="async";img.src=src;img.decode?.().catch(()=>{});
      cache.set(src,img);
    }
    return cache.get(src);
  }
  function prepare(stage){
    if(!stage.fightball)return;
    if(!lastChoice)choice=stage.index;
    load(root+stage.id+".webp");load(list[choice].ball);
  }
  function select(index){
    choice=index;lastChoice=true;load(list[choice].ball);
  }
  function reset(stage){
    scene=null;
    if(!stage.fightball)return;
    prepare(stage);
    scene={index:stage.index,plate:load(root+stage.id+".webp"),net:FightballArt.goal(stage.index)};
    texture=load(list[choice].ball);
    b=K.serve();memory=new Map();
    ai.think=0;ai.wait=0;ai.jump=0;ai.target=900;
  }
  function aim(f){
    const dx=b.x-mid(f);
    if(f===human && keys.has("KeyA")!==keys.has("KeyD"))return keys.has("KeyA")?-1:1;
    return Math.abs(dx)<9 ? (f===human?1:-1):Math.sign(dx);
  }
  // Fire only on active attack frames. Ignore repeat contact from a single strike.
  function shot(f,dir,power,loft,color,key){
    if(memory.get(f)===key)return;
    memory.set(f,key);
    K.kick(b,f,dir*power,loft,color,21);
  }
  function attack(f){
    if(f.framesElapsed===1)memory.delete(f);
    const d=f.facing, dx=(b.x-mid(f))*d, h=Knockout.foot(f)-b.y;
    if((f===enemy && dash)){
      const age=frame-dash.start;
      if(age>=10 && age<=blastTime+2 && Math.abs(dx)<(age>=blastTime?161:104) && h>=-30 && h<161)
        shot(f,dash.dir,24,-8,"#ff6fd5",dash);
      return;
    }
    if(f===enemy && beam)return;
    if(dx< -12 || h< -18 || h>177){
      if(!busy(f))memory.delete(f);
      return;
    }
    let reach=0, power=17, lift=-8, color="#ffda54";
    if(f===bathan){
      if(f.pose==="attack3" && f.shown===5){
        reach=133;power=29;lift=-5;color="#ff6239";
      }else if(f.pose==="attack1" && fireCombo[f.shown]){
        reach=fireCombo[f.shown].reach+28;power=f.shown===6?24:19;color="#ff9b36";
      }
    }else if(f===kruger && f.reach){
      reach=f.reach+26;power=f.pose==="attack3"?26:21;lift=-6;color="#61edff";
    }else if(f===anton && f.image===f.sprites.attack1.image && [1,3,5].includes(f.punchFrame)){
      reach=ANTON_REACH+24;power=20;color="#61bfff";
    }else if(f===samurai && f.image===f.sprites.attack1.image && [3,4,5].includes(f.framesCurrent)){
      reach=172;power=19;lift=-9.5;color="#ffe598";
    }
    if(!reach){memory.delete(f);return}
    if(dx>reach)return;
    const goalDist=d>0?K.width-K.line-b.x:b.x-K.line;
    const defender=f===bot?human:bot;
    const gap=(mid(defender)-b.x)*d;
    // A lob takes longer than a straight shot. Aim just inside the net.
    const lob=f===human ? keys.has("KeyS") :
      gap>120 && gap<goalDist-105 && difficulty.value!=="Easy" && grounded(human);
    if(lob && goalDist>240 && b.y>365){
      const flight=61;
      power=(goalDist+10)/(flight*.914);
      lift=(495-b.y)/flight-K.gravity*(flight+1)/2;
    }
    shot(f,d,power,h>129?4:lift,color,"melee");
  }
  function projectile(obj,owner,x,y,dir,range,height,power,color){
    if(!scene || finished || obj.ballHit || Math.abs(b.x-x)>range+K.radius ||
       Math.abs(b.y-y)>height+K.radius)return;
    obj.ballHit=true;
    shot(owner,dir,power,owner===anton?-4:-7,color,obj);
  }
  function paint(c){
    FightballArt.background(c,scene,[human,bot]);
  }
  function play(c,intro,outro,age){
    const still=reducedMotion?.matches;
    if(!intro && !outro){
      attack(human);attack(bot);
      const winner=K.step(b,[human,bot]);
      if(winner>=0){
        scoredAt={x:b.x,y:b.y};
        endRound(winner);
      }
    }
    if(outro){
      const t=1-(1-Math.min(1,age/70))**3;
      b.x=scoredAt.x+(b.goal?1:-1)*t*28;
      b.y=scoredAt.y+(K.floor-K.radius-scoredAt.y)*t*t;
      b.angle+=b.spin*.2;
      b.heat=0;b.burst=null;
      FightballArt.celebration(c,scene,b,age,still);
    }
    FightballArt.drawBall(c,b,texture,still);
  }
  function banner(age){
    if(age<4 || age>96)return;
    fightText("MÅL!",512,202,94,age-4,"#ffdf55");
    const who=names[roster.indexOf(b.goal?bot:human)];
    const own=b.last && b.last!==(b.goal?bot:human);
    const label=(own?"SELVMÅL  ·  ":"")+who.toUpperCase()+"  +1";
    fightText(label,512,271,27,age-4,"#fff");
    if(scene.index===0)fightText("HALA MADRID",512,320,26,age-4,"#ffdf63");
  }
  function hud(c,wins){FightballArt.hud(c,wins,[human,bot])}
  return {list,prepare,select,reset,aim,projectile,paint,play,hud,banner,
    get active(){return !!scene},get ball(){return b},get choice(){return choice}};
})();
