// Knockout bruger samme fighters, inputs, hitbokse og rundesystem som Klassisk.
// Kampen foregår i 1280 × 720, så to hop og høje platforme kan være på skærmen.
const Knockout = (() => {
  const width=1280, height=720, scale=1024/width;
  const units=width/832;
  let stage, platforms=[], states=new Map(), rings=[];
  let events, zoom=1;
  const data=f=>states.get(f);
  const x=f=>f.position.x+f.width/2;
  const foot=f=>f.position.y+f.height;
  const above=(p,xx)=>xx>=p.left && xx<=p.right;
  const support=f=>platforms.find(p=>above(p,x(f)) && Math.abs(foot(f)-p.y)<0.2 && !f.velocity.y);
  function reset(choice, fighters) {
    stage=choice.knockout==null && !choice.fightball ? null : choice;
    events=null; zoom=1; states.clear(); rings=[]; platforms=[];
    if (!stage) return;
    KnockoutArenas.prepare(stage);
    platforms=stage.floors.map(([l,r,y])=>({left:l*units,right:r*units,y:(y+stage.down)*units}));
    events=StageEvents.create(stage,platforms);
    platforms=events.platforms;
    fighters.forEach((f,i)=>{
      const [xx,id]=stage.spawn[i];
      f.velocity.x=f.velocity.y=0;
      f.position.x=xx*units-f.width/2;
      f.position.y=platforms[id].y-f.height;
      states.set(f,{percent:0,jumps:2,drop:null,lock:0,leaping:false,exit:0});
    });
  }
  function drop(f) {
    const p=support(f);
    if(!p || !platforms.some(q=>q.y>p.y && above(q,x(f))))return false;
    data(f).drop=p;
    f.velocity.y=4;
    return true;
  }
  function jump(f){
    const s=data(f);
    if (!s.jumps) return false;
    if (!support(f)) rings.push({x:x(f),y:foot(f),age:0});
    --s.jumps;
    s.leaping=true;
    s.drop=null;
    f.velocity.y=-12.9;
    return true;
  }
  function move(f) {
    const s=data(f), p=f.position, v=f.velocity, old=foot(f);
    p.x+=v.x; p.y+=v.y;
    if(stage.fightball) {
      // The posts keep fighters in play. Only the ball enters the net.
      p.x=Math.max(150-f.width/2,Math.min(width-150-f.width/2,p.x));
      if(p.y<70){p.y=70;v.y=Math.max(0,v.y)}
    }else StageEvents.teleport(events, f, s);
    // Giv plads til at styre ind på banen. Hold kun på udgangssiden indtil
    // første landing, så også et langt fald uden sideplatform ender på gulvet.
    if(s.exit){
      const main=platforms[0];
      const limit=s.exit<0 ? main.right-f.width-60 : main.left+60;
      p.x=s.exit<0 ? Math.min(p.x,limit) : Math.max(p.x,limit);
    }
    // Kun en nedadgående passage af fodlinjen tæller som landing.
    if(v.y>=0){
      const floor=platforms.find(q=>q!==s.drop && above(q,x(f)) &&
        old<=q.y+.1 && foot(f)>=q.y-.1);
      if(floor){
        p.y=floor.y-f.height;v.y=0;s.jumps=2;s.leaping=false;s.drop=null;s.exit=0;return;
      }
    }
    if(s.drop && old>s.drop.y+4)s.drop=null;
    s.jumps=Math.min(1,s.jumps);
    v.y=Math.min(17,v.y+gravity*events.gravity);
  }
  // Træffere øger risikoen for at blive slået ud. Liv bestemmer kun rundens vinder.
  function hit(f,kind,amount,dir,pushes){
    const s=data(f);
    s.leaping=false;
    s.exit=0; // Et rigtigt træf kan altid slå spilleren ud.
    if(!stage.fightball)s.percent+=amount;
    const power=({orb:1.26,jab:.26,shuriken:.51,sidekick:1.04,skyggebrud:1.42,
      beam:1.29,roll:1.25,dragon:1.18,duck:.95,laser:.92})[kind]||1;
    const distance=Math.min(940,(104+s.percent*3.1)*power*(events.sudden ? 1.45 : 1));
    const ticks=Math.round(12+power*7+Math.min(s.percent,160)/15);
    pushes.set(f,{left:ticks,step:dir*distance*2/(ticks*(ticks+1))});
    f.velocity.y=-Math.min(11.5,(5.6+s.percent*.039)*Math.sqrt(power));
    s.drop=null;
  }
  function check(fighters){
    const out=fighters.filter(f=>x(f)<-40||x(f)>width+40||f.position.y>height+5);
    for(const f of out)f.health=0;
    return out.length>0;
  }
  function advance(fighters, wins, pushes, interrupt) {
    StageEvents.step(events, fighters, wins, (f,dir) => {
      interrupt(f);
      hit(f,"orb",16,dir,pushes);
    });
    for (const f of fighters) f.position.x += events.wind;
  }

  // Behold bunden og begge spillere i billedet. Udsnittet påvirker aldrig hitbokse.
  function camera(ctx) {
    ctx.translate(512,518.4);
    ctx.scale(scale*zoom,scale*zoom);
    ctx.translate(-width/2,-648);
  }
  function paint(ctx,tick,still,fallback,fighters){
    const top=Math.min(...fighters.map(f=>f.position.y+Math.min(f.velocity.y,0)*5));
    const goal=Math.min(1,548/Math.max(1,648-top));
    zoom=Math.min(goal,zoom+(goal-zoom)*.085+.0003);
    camera(ctx);
    KnockoutArenas.paint(ctx,stage,tick,still,fallback,events,zoom);
    StageEffects.paint(ctx,events,still);
    if (events.low) {
      for(const f of fighters) {
        if(f.position.y>180)continue;
        const halo=ctx.createRadialGradient(x(f),foot(f)-75,0,x(f),foot(f)-75,128);
        halo.addColorStop(0,"#6beaff80"); halo.addColorStop(1,"#735aff00");
        ctx.fillStyle=halo;ctx.fillRect(x(f)-128,foot(f)-203,256,256);
      }
    }

    for(const f of fighters){
      if(!support(f))continue;
      ctx.fillStyle="#10092466";ctx.beginPath();
      ctx.ellipse(x(f),foot(f),34,5,0,0,Math.PI*2);ctx.fill();
    }
    for(const ring of rings){
      const t=ring.age++/18;
      ctx.strokeStyle="rgba(170,245,255,"+(1-t)+")";ctx.lineWidth=3;
      ctx.beginPath();ctx.ellipse(ring.x,ring.y,14+t*54,4+t*8,0,0,Math.PI*2);ctx.stroke();
    }
    rings=rings.filter(r=>r.age<18);
  }
  function score(ctx,fighters){
    ctx.save();ctx.textBaseline="middle";
    fighters.forEach((f,i)=>{
      const xx=i?812:44, s=data(f);
      ctx.fillStyle="#0a0c20e8";ctx.fillRect(xx,5,168,31);
      ctx.fillStyle=s.percent>=100?"#ff674e":s.percent>=50?"#ffcd52":"#fff";
      ctx.font="900 22px Arial";ctx.textAlign="left";ctx.fillText(s.percent+"%",xx+10,21);
      ctx.font="bold 12px Arial";ctx.fillStyle="#b6cee6";ctx.fillText("HOP",xx+93,21);
      for(let j=0;j<2;j++){
        ctx.fillStyle=j<s.jumps?"#59e8ff":"#444b69";
        ctx.beginPath();ctx.arc(xx+135+15*j,21,5,0,2*Math.PI);ctx.fill()
      }
    });
    ctx.textAlign="center";ctx.font="italic 900 16px Arial";
    const label=events.message || "KNOCKOUT";
    const w=Math.max(130,ctx.measureText(label).width+36);
    ctx.fillStyle="#0a0c20eb";ctx.fillRect(512-w/2,6,w,27);
    ctx.fillStyle=events.sudden?"#ff8953":"#ffdb58";
    ctx.fillText(label,512,20);
    ctx.restore();
  }
  return {get active(){return !!stage},get floors(){return platforms},scale,width,height,
    get events(){return events}, get zoom(){return zoom},
    reset,advance,camera,move,support,drop,jump,hit,check,paint,score,data,foot};
})();
