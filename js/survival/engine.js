// Fixed 60 Hz. All collision and AI coordinates are in world space, never screen space.
const SurvivalRun = (() => {
  // Compact the short-lived lists in place instead of allocating arrays every tick.
  function retain(list,keep){
    let n=0;
    for(let i=0;i<list.length;i++)if(keep(list[i]))list[n++]=list[i];
    list.length=n;
  }
  const activeEffect=f=>--f.t>0,activeShot=b=>b.ttl>0,alive=m=>m.hp>0,activeBubble=b=>b.life>0,activeHazard=h=>h.t>-13;
  const W=3328, G=506, limit=(x,a,b)=>Math.max(a,Math.min(x,b));
  const waves=['fff','fffff','fnffn','fjfnffnf','k','nffjfnnff','jffnffjnnf','fnnjfjffnjff','jjfnfnffjnfnff','s'];
  // Health, horizontal hit radius, height, speed, preferred edge distance.
  const arenas=[
    {name:'Serpent Road',img:'road',names:['Fang','Nimbus','Jadeshell','Master Kuro','Skyfang'],color:'#ffbe39'},
    {name:'New York',img:'city',names:['Gutter Rat','Rift Scout','Manhole','Kloakkongen','Atlas Prime'],color:'#46eeff'},
    {name:'Gates of Hell',img:'hell',names:['Hellhound','Wisp','Brimstone','The Warden','Inferno'],color:'#ff6842'}
  ];
  // Ten chapters. Preserve the opening line-up, then vary waves, role mix and order.
  for(let i=10;i<100;i++){
    const slot=i%10,chapter=Math.floor(i/10);
    if(slot===4||slot===9){waves.push(slot===4?'k':i===99?'ks':'s');continue}
    const count=Math.min(21,6+slot+Math.ceil(chapter*.8));
    const orders=['ffjnffn','jnffnff','fnfjfnfj','nffnjff','jffnjnff'];
    const order=orders[(slot+chapter)%orders.length];
    waves.push(Array.from({length:count},(_,j)=>order[(j+chapter*3+slot)%order.length]).join(''));
  }
  const species={
    f:['Fang',39,46,63,3.8,107], n:['Nimbus',55,41,95,2.4,325],
    j:['Jadeshell',125,62,151,1.58,145], k:['Master Kuro',810,55,177,3.7,140],
    s:['Skyfang',1340,144,236,2.55,185]
  };
  const cards={
    power:['Titan Strike','+18 % skade med alle angreb.'],
    shield:['Iron Aegis','+40 maks. skjold. Fylder skjoldet helt op.'],
    heart:['Dragon Heart','+60 maks. liv. Helbred 100 liv nu.'],
    speed:['Ghost Step','+15 % løbehastighed og kortere angrebspauser.'],
    absorb:['Soul Reaver','Få 8 liv for hver fjende du besejrer.'],
    rush:['Overdrive','20 % kortere ventetid på I og O.'],
    spark:['Storm Breaker','Dit dobbelthop rammer fjender under dig med lyn.'],
    pierce:['Dragonfire','Hvert tredje U-angreb sender ild gennem fjenderne.'],
    counter:['Shock Reversal','Blokér et angreb for at udsende en chokbølge.'],
    magnet:['Gravity Well','Træk livsbobler til dig fra længere afstand.'],
    tonic:['Vital Surge','Livsbobler giver 10 ekstra liv.'],
    pulse:['Pulse Blast','Hver livsboble sender en stødbølge ud.'],
    armor:['Obsidian Skin','Tag 5 % mindre skade.'],
    rescue:['Phoenix Rise','Overlev ét dødeligt hit med 40 % liv.'],
    focus:['Giant Slayer','+12 % skade på bosser, når der står RAM NU!'],
    vitality:['Blood Forge','+15 maks. liv og helbred 45 liv nu.'],
    core:['Arc Reactor','+8 maks. skjold og gendan 40 skjold.'],
    edge:['Razor Edge','+8 % skade med alle angreb.'],
    sun:['Twin Suns','Dit U-angreb affyrer også to målsøgende ildkugler.'],
    nova:['Supernova','Dit dobbelthop udløser en stor eksplosion omkring dig.'],
    fury:['Blood Rage','+45 % skade og 25 % kortere ventetid på I og O.']
  };
  // The HUD, completion logic and input validation share a single reward schedule.
  const rewards=Object.freeze({
    interval:5, picks:2, offered:4,
    next(wave){
      const n=Math.ceil(wave/this.interval)*this.interval;
      return n>0 && n<waves.length ? n : null;
    },
    due(wave){return this.next(wave)===wave}
  });
  const legendary=['sun','nova','fury'];
  const caps={power:5,shield:3,heart:3,speed:2,absorb:2,rush:3,tonic:3,armor:5,focus:5,
    vitality:100,core:100,edge:100};
  // The main roster order is Samurai Mack, Anton, Krüger and Bathan.
  const skills=[
    ['Nightfall','Gale Cutter','Ronin Rush'],
    ['Shadow Punches','Kamehameha','Bubble Bomb'],
    ['Laser Beam','Psyduck','Dragon Punch'],
    ['Flame Fist','Shuriken','Shadow Kick']
  ];
  class Run {
    constructor(hero=3,rng=Math.random,difficulty=1,route=0){
      if(!Number.isInteger(hero)||hero<0||hero>=skills.length)throw new RangeError('Invalid fighter');
      this.route=route;
      this.difficulty=difficulty;this.rng=rng;this.hero=hero;this.wave=0;this.kills=0;this.frames=0;this.build={};
      this.p={x:238,y:G,v:0,vy:0,dx:0,face:1,hp:300,max:300,shield:100,cap:100,
        power:1,speed:1,haste:1,cd:[0,0,0],jumps:0,guard:0,stun:0,inv:0,casts:0};
      this.fx=[];this.cam=0;this.lead=0;this.startWave();
    }
    get zone(){return this.route}
    get area(){return arenas[this.zone]}
    // Store permanent upgrades, not live projectiles, timers or partially defeated enemies.
    snapshot(){
      const {hero,difficulty,route,wave,kills,frames,build}=this;
      return {hero,difficulty,route,wave,kills,frames,build:{...build}};
    }
    static restore(data,rng=Math.random){
      const g=new Run(data.hero,rng,data.difficulty,data.route);
      for(const [key,count] of Object.entries(data.build)){
        if(!Object.hasOwn(cards,key)||!Number.isInteger(count)||count<0||count>100)throw Error('Invalid upgrade');
        for(let i=0;i<count;i++)g.apply(key);
      }
      g.frames=data.frames;g.kills=data.kills;g.wave=data.wave-1;g.startWave();
      g.p.hp=g.p.max;g.p.shield=g.p.cap;
      return g;
    }
    startWave(){
      this.wave++;this.picked=[];this.options=[];
      this.bubbles=[];this.hazards=[];this.cleared=0;this.nextBubble=this.wave%5===0?215:310+this.wave%4*40;
      this.panicDrop=false;this.nextHazard=300;this.chapter=Math.floor((this.wave-1)/10);
      this.phase='fight';this.age=0;this.plan=waves[this.wave-1];
      // The arena never changes during a run. Local factions reinforce later waves.
      if(this.wave>10&&this.wave%5!==0){
        if(this.zone===1)this.plan=this.plan.slice(0,3)+'n'+this.plan.slice(3);
        if(this.zone===2)this.plan=this.plan.slice(0,4)+'j'+this.plan.slice(4);
      }this.spawned=0;
      this.mobs=[];this.shots=[];this.fx=[];this.boss=null;this.shake=0;
      const p=this.p;
      Object.assign(p,{blink:null,guard:0,stun:0,inv:0,move:null,jumps:0,y:G,v:0,vy:0,dx:0,cd:[0,0,0],buffer:0});
      if(this.wave%5===0){p.hp=p.max;p.shield=p.cap}
      this.next=0;this.spawn();
      p.face=Math.sign(this.mobs[0].x-p.x)||1;
    }
    spawn(){
      if(this.wave===100){
        if(this.spawned){this.heal(Math.ceil(this.p.max*.33));this.p.shield=this.p.cap;this.shots=[]}
      }
      const type=this.plan[this.spawned++], [,hp,r,h,speed,range]=species[type];
      const name=this.area.names['fnjks'.indexOf(type)];
      const p=this.p,boss=type==='k'||type==='s';
      let side=this.spawned%2?1:-1;
      if(p.x<460)side=1;else if(p.x>W-460)side=-1;
      const x=limit(p.x+side*(this.spawned===1?415:555+this.rng()*115),r+20,W-r-20);
      const level=Math.max(0,this.wave-10);
      const boost=boss?1+level*.045:1+Math.max(0,Math.min(this.wave,10)-3)*.11+level*.062;
      const max=Math.round(hp*(1+(this.difficulty-1)*.52)*boost*(this.wave===100?(type==='s'?1.14:.95):1));
      const m={type,name,id:this.spawned,x,y:G-(type==='n'?55:0),r,h,speed,range,boss,
        face:-side,max,hp:max,dx:0,flash:0,stun:0,mode:'walk',age:0,cd:41,seq:0,life:0};
      if(boss)this.boss=m;
      this.mobs.push(m);this.next=this.age+Math.max(39,85-((this.wave-1)%10+1)*5-this.chapter*3);
      this.effect('spawn',x,m.y-38,'#ffec96',22);
    }
    effect(kind,x,y,color,t=16,msg='',size=1){
      this.fx.push({kind,x,y,color,t,max:t,msg,size});
      if(this.fx.length>72)this.fx.shift();
    }
    heal(n){this.p.hp=Math.min(this.p.max,this.p.hp+n)}
    choose(i){
      if(!rewards.due(this.wave)||this.phase!=='upgrade'||!Number.isInteger(i)||!this.options[i]||this.picked.includes(i))return false;
      this.picked.push(i);
      if(this.picked.length===rewards.picks){
        for(const slot of this.picked)this.apply(this.options[slot]);
        this.startWave();
      }
      return true;
    }
    apply(k){
      const p=this.p;
      this.build[k]=(this.build[k]||0)+1;
      if(k==='power')p.power+=.18;
      if(k==='heart'){p.max+=60;this.heal(100)}
      if(k==='shield'){p.cap+=40;p.shield=p.cap}
      if(k==='speed')p.speed+=.15;
      if(k==='rush')p.haste*=.8;
      if(k==='fury'){p.power+=.45;p.haste*=.75}
      if(k==='edge')p.power+=.08;
      if(k==='vitality'){p.max+=15;this.heal(45)}
      if(k==='core'){p.cap+=8;p.shield=Math.min(p.cap,p.shield+40)}
    }
    complete(){
      if(this.phase!=='fight')return;
      if(this.wave===waves.length){this.phase='won';return}
      this.heal(this.wave%5===0?80:this.difficulty>1?12:24);
      this.p.shield=Math.min(this.p.cap,this.p.shield+(this.wave%5===0?80:20));
      if(!rewards.due(this.wave)){this.startWave();return}
      this.phase='upgrade';this.options=[];
      const pool=Object.keys(cards).filter(k=>!legendary.includes(k)&&
        (this.build[k]||0)<(caps[k]||1)&&
        (this.wave>=10||!['edge','core','vitality','armor','focus','rescue'].includes(k)));
      // A single legendary slot keeps early builds from stacking two ultimates.
      const rare=legendary.filter(k=>!this.build[k]);
      if(this.wave%10===5&&rare.length)this.options.push(rare[Math.floor(this.rng()*rare.length)]);
      while(this.options.length<rewards.offered&&pool.length){
        this.options.push(...pool.splice(Math.floor(this.rng()*pool.length),1));
      }
    }
    drop(){
      const p=this.p,dir=p.x<240?1:p.x>W-240?-1:this.rng()<.5?-1:1;
      this.bubbles.push({x:limit(p.x+dir*(55+this.rng()*135),56,W-56),y:-20,life:560,phase:this.frames});
    }
    // After the opening chapter, single ground markers warn of strikes from above.
    hazardsTick(){
      if(this.wave<=10)return;
      if(this.age>=this.nextHazard&&this.mobs.length){
        this.nextHazard=this.age+Math.max(230,420-18*this.chapter);
        const x=limit(this.p.x+this.p.v*6,80,W-80);
        this.hazards.push({x,t:80,r:78+this.chapter*2});
        if(this.zone===1&&this.wave>=31)this.hazards.push({x:limit(x+(x<W/2?230:-230),80,W-80),t:108,r:78});
        if(this.zone===2)this.hazards[0].r+=28;
      }
      for(const h of this.hazards){
        h.t--;
        if(h.t===0){
          this.effect('burst',h.x,G-15,this.area.color,19,'',1.25);
          if(Math.abs(this.p.x-h.x)<h.r&&this.p.y>G-74)this.hurt(36,Math.sign(this.p.x-h.x)||1);
        }
      }
      retain(this.hazards,activeHazard);
    }
    pickups(){
      const p=this.p,boss=!!this.boss;
      if(p.hp<p.max*.42&&!this.panicDrop&&this.bubbles.length===0){
        this.panicDrop=true;this.drop();
      }else if(this.age>=this.nextBubble&&this.bubbles.length<2){
        this.drop();this.nextBubble=this.age+(boss?285:480)+Math.floor(this.rng()*100);
      }
      for(const b of this.bubbles){
        b.life--;
        const target=p.y-66,dx=p.x-b.x;
        if(b.y<G-32)b.y=Math.min(G-32,b.y+3.45);
        if(p.hp>=p.max)continue;
        if(Math.hypot(dx,b.y-target)<(this.build.magnet?270:85))b.x+=limit(dx,-7,7);
        if(Math.abs(b.x-p.x)<49&&b.y>=p.y-152&&b.y<=p.y+8){
          const old=p.hp;this.heal(Math.ceil(p.max*.12)+10*(this.build.tonic||0));
          b.life=0;this.effect('text',p.x,p.y-160,'#71ffc7',55,'+'+(p.hp-old)+' LIV');
          this.effect('burst',b.x,b.y,'#4bffb4',15,'',.65);
          if(this.build.pulse)this.strike(265,45,11,true);
        }
      }
      retain(this.bubbles,activeBubble);
    }
    nearest(x=this.p.x){
      let b,d=Infinity;
      for(const m of this.mobs)if(m.hp>0&&Math.abs(m.x-x)-m.r<d){b=m;d=Math.abs(m.x-x)-m.r}
      return b;
    }
    hit(m,dmg,dir,force=5,arc=false){
      if(m.hp<=0)return;
      const guard=m.type==='j'&&m.mode==='walk'&&dir===-m.face&&!arc;
      const exposed=m.boss&&m.mode==='recover';
      const n=Math.max(1,Math.round(dmg*this.p.power*(guard?.36:exposed?1.65+.12*(this.build.focus||0):m.boss?.83:1)));
      m.hp=Math.max(0,m.hp-n);m.flash=6;
      m.dx=dir*force*(m.boss?.15:m.type==='j'?.38:1);
      if(!m.boss&&m.type!=='j'&&m.mode==='walk')m.stun=8;
      const color=exposed?'#fff092':guard?'#88dcff':'#fff';
      this.effect('spark',m.x-dir*m.r*.6,m.y-m.h*.43,color,10);
      this.effect('text',m.x+this.rng()*26-13,m.y-m.h-5,color,30,(exposed?'✦ ':'')+n);
      if(!m.hp){
        this.kills++;if(this.p.hp>0)this.heal(8*(this.build.absorb||0));
        this.effect('burst',m.x,m.y-m.h*.5,m.boss?'#ffd334':'#ffb249',26,'',m.boss?2.3:.88);
        this.shake=m.boss?10:3;
        if(m.boss)this.shots=[];
      }
    }
    strike(reach,dmg,force,both=false,depth=135){
      const p=this.p;
      for(const m of this.mobs){
        const d=(m.x-p.x)*p.face;
        if(d>reach+m.r||d<-(both?reach:18)-m.r||p.y<m.y-m.h-12||p.y-depth>m.y)continue;
        this.hit(m,dmg,Math.sign(m.x-p.x)||p.face,force,both);
      }
    }
    blinkBehind(source){
      // Shots keep a link to their caster. If it has died, use a live target.
      const owner=source?.owner||source;
      const m=owner?.hp>0&&this.mobs.includes(owner)?owner:this.nearest();
      if(!m)return;
      const p=this.p,from=p.x,fromY=p.y;
      const face=m.face||Math.sign(from-m.x)||1;
      const gap=m.r+53;
      // Leave space behind an attacker pinned against the arena boundary.
      m.x=limit(m.x,face===1?62+gap:m.r+8,face===-1?W-62-gap:W-m.r-8);
      p.x=m.x-face*gap;p.y=G;p.face=face;
      p.v=p.vy=p.dx=p.jumps=0;
      p.blink={from,fromY,to:p.x,at:this.frames};
      this.lead=0;
      this.cam=limit(this.cam,p.x-830,p.x-194);
      this.cam=limit(this.cam,0,W-1024);
    }
    hurt(damage,dir,source){
      const p=this.p;
      if(p.inv||p.hp<=0)return;
      const block=p.guard>0,perfect=block&&p.guard<=10;
      if(perfect){
        if(this.hero===1)this.blinkBehind(source);
        if(source?.kind==='orb'){source.good=true;source.vx*=-1.35;source.dmg=44;source.color='#7affee';source.ttl=125}
        else if(source?.hp>0){source.mode='recover';source.age=0;source.wait=42;this.hit(source,24,-dir,9,true)}
        if(this.hero!==1)this.effect('text',p.x,p.y-175,'#88ffff',34,'PERFEKT!');
      }
      if(block&&this.build.counter){
        this.strike(238,39,12,true);this.effect('burst',p.x,p.y-50,'#83ecff',21,'',1.8);
      }
      const n=perfect?0:Math.ceil(damage*this.difficulty*(block?.22:1)*(1+Math.max(0,this.wave-7)*(this.difficulty>1?.041:this.difficulty===1?.023:.014))*(1-(this.build.armor||0)*.05));
      const shield=Math.min(p.shield,n);p.shield-=shield;p.hp=Math.max(0,p.hp-n+shield);
      p.inv=block?12:30;p.dx=perfect&&this.hero===1?0:dir*(block?3:8);
      if(!block){p.stun=12;p.move=null;this.shake=5}
      if(!p.hp&&this.build.rescue){
        delete this.build.rescue;p.hp=Math.ceil(p.max*.4);p.inv=100;
        this.effect('text',p.x,p.y-195,'#7bffb0',80,'ANDEN VIND!');
      }
      if(n)this.effect('text',p.x,p.y-157,'#ff9895',33,'−'+n);
      this.effect('spark',p.x-dir*18,p.y-75,block?'#8efaff':'#ff6149',12);
    }
    shot(kind,x,y,vx,dmg,good,color,r=14,owner=null){
      this.shots.push({kind,owner,x,y,vx,dmg,good,color,r,ttl:135,seen:new Set(),vy:0});
    }
    use(key){
      const p=this.p,i=key-1;
      const len=[[26,34,36],[32,50,48],[36,36,39],[35,36,43]][this.hero][i];
      p.move={i,t:0,len};
      p.cd[i]=i?Math.ceil([0,154,192][i]*p.haste):Math.round(9/p.speed)+len;
      if(i===0){
        p.casts++;
        if(this.build.pierce&&p.casts%3===0)this.shot('fire',p.x,p.y-54,p.face*11,44,true,'#ff7229',23);
        if(this.build.sun)for(const v of [-4,4]){
          this.shot('sun',p.x,p.y-85,p.face*6,14,true,'#ffb720',10);this.shots.at(-1).vy=v;
        }
      }
    }
    attack(){
      const p=this.p,{i,t}=p.move,d=p.face,h=this.hero;
      const fire=(kind,speed,dmg,color,r=14,y=62)=>this.shot(kind,p.x+d*46,p.y-y,d*speed,dmg,true,color,r);
      if(!i){
        if(h===0&&t===17)this.strike(158,43,9);
        if(h===1&&[5,13,21].includes(t))this.strike(148,17,5);
        if(h===2&&[13,22].includes(t))this.strike(t===13?146:215,22,6);
        if(h===3&&[9,17,26].includes(t)){
          this.strike(t===26?160:120,t===26?23:14,t===26?10:4);
          this.effect('spark',p.x+d*(t===26?127:95),p.y-(t===26?76:109),'#ff8523',9,'',1.3);
        }
      } else if(i===1){
        if(h===0&&t===15)fire('slash',12,62,'#8de6ff',38);
        if(h===1&&[27,34,41].includes(t))this.strike([380,525,585][(t-27)/7],26,5);
        if(h===2&&t===18)fire('duck',8,69,'#ffe45b',32,32);
        if(h===3&&[15,20,25].includes(t))fire('star',13,22,'#fff',16,47+(t-15)*4);
      } else {
        if(h===0||h===3){
          if(t>=7&&t<=20)p.x+=d*(h===3?14:12);
          if(t===17||t===23)this.strike(163,39,11,true);
        }
        if(h===1){
          if(t>=6&&t<30)p.x+=d*10;
          if(t===30){this.strike(202,85,14,true);this.effect('burst',p.x,p.y-60,'#ff78ae',19,'',1.75)}
        }
        if(h===2&&[14,21,28].includes(t))this.strike(204,30,8,true);
      }
    }
    player(input){
      const p=this.p;
      if(p.inv)p.inv--;if(p.stun)p.stun--;
      if(p.move&&(++p.move.t>=p.move.len||(p.move.i===0&&p.move.t>=10&&(input.guard||input.jump))))p.move=null;
      for(let i=0;i<3;i++)if(p.cd[i])p.cd[i]--;
      if(input.press){p.buffer=10;p.want=input.press}
      const dir=input.dir||0;
      if(!p.move&&!p.stun){
        const target=this.nearest();
        if(dir)p.face=dir;
        else if(target)p.face=target.x>=p.x?1:-1;
      }
      p.guard=input.guard&&!p.stun&&!p.move?p.guard+1:0;
      if(!p.guard&&!p.stun&&!p.move){
        if(input.jump&&p.jumps<2){
          p.vy=p.jumps?-10.7:-12.5;p.jumps++;
          this.effect('dust',p.x,p.y,'#fff3d4');
          if(p.jumps===2&&this.build.spark){
            for(const m of this.mobs)if(Math.abs(m.x-p.x)<230+m.r){
              this.effect('bolt',m.x,m.y,'#91ffff',13);this.hit(m,35,p.face,8,true)
            }
          }
          if(p.jumps===2&&this.build.nova){
            for(const m of this.mobs)if(Math.hypot(m.x-p.x,m.y-p.y)<285+m.r)this.hit(m,84,Math.sign(m.x-p.x),12,true);
            this.effect('burst',p.x,p.y-40,'#ff9840',22,'',2.4);
          }
        }
        const key=p.buffer?p.want:input.hold?1:0;
        if(key&&!p.cd[key-1]){this.use(key);p.buffer=0}
      }
      if(p.buffer)p.buffer--;
      let speed=p.stun?0:dir*6.8*p.speed*(p.guard?.33:p.move?.25:1);
      p.v+=limit(speed-p.v,-1.7,1.7);p.x+=p.v+p.dx;p.dx*=.74;
      if(p.jumps){
        p.y+=p.vy;p.vy+=input.down?1.52:this.hero===1&&p.vy>0?.36:.56;
        if(p.y>=G){p.jumps=0;p.y=G;p.vy=0;this.effect('dust',p.x,G,'#fff2c3')}
      }
      if(p.move)this.attack();
      p.x=limit(p.x,62,W-62);
      this.lead+=(p.v*14-this.lead)*.065;
      this.cam+=(limit(p.x-512+this.lead,0,W-1024)-this.cam)*.105;
    }
    enemy(m){
      if(!m.hp)return;
      const p=this.p,t=m.type;
      m.age++;m.life++;m.x=limit(m.x+m.dx,m.r+8,W-m.r-8);m.dx*=.76;
      if(m.flash)m.flash--;
      if(t==='n')m.y=G-48+Math.sin(m.life*.055)*13;
      if(m.stun){m.stun--;return}
      if(t==='s'&&!m.rage&&m.hp<=m.max*(this.wave===100?.58:.30)){
        m.rage=true;this.effect('text',m.x,G-275,'#ffb34e',75,'RASERI!');this.shake=8;
      }
      const dx=p.x-m.x,d=Math.abs(dx)-m.r,sgn=dx>0?1:-1;
      const change=(mode,wait)=>{m.mode=mode;m.age=0;m.wait=wait};
      // Walk into close range without hiding a standing fighter inside a large boss.
      if(m.boss&&Math.abs(dx)<m.r+18&&p.y>G-75&&p.move?.i!==2){
        m.x=limit(p.x-sgn*(m.r+18),m.r+8,W-m.r-8);
      }
      if(m.mode==='recover'){
        if(m.age>=m.wait){change('walk');m.cd=m.rage?8:m.boss?14:27}
        return;
      }
      if(m.mode==='walk'){
        m.face=sgn;
        if(m.cd>0)m.cd--;
        let step=d>m.range?1:t==='n'&&d<168?-.65:0;
        m.walk=step!==0;
        m.x=limit(m.x+step*sgn*m.speed*(m.rage?1.55:1)*(1+.005*Math.min(this.wave-1,70)),m.r+8,W-m.r-8);
        const remote=m.boss&&(t==='s'?m.seq%3===0:m.seq%3!==2);
        if(!m.cd&&(d<=m.range+6||remote&&d<455)&&m.x-this.cam>-12&&m.x-this.cam<1036){
          const sets=[
            {k:['orb','warp','kick'],s:['beam','claw','tail']},
            {k:['quake','orb','claw'],s:['beam','quake','claw','orb']},
            {k:['warp','orb','tail'],s:['beam','tail','quake','claw']}
          ];
          const order=m.boss?sets[this.zone][t]:{f:['bite'],n:['orb'],j:['quake']}[t];
          if(m.boss&&this.wave>=30)order.push(t==='s'?['quake','tail','orb'][this.zone]:'kick');
          if(m.boss&&this.wave>=60)order.push(t==='s'?'beam':'warp');
          m.skill=order[m.seq++%order.length];
          if(m.skill==='warp'){
            this.effect('burst',m.x,G-80,'#eb61fa');
            m.x=limit(p.x-p.face*120,m.r+15,W-m.r-15);
            m.face=m.x>p.x?-1:1;
            this.effect('spawn',m.x,G-80,'#eb61fa',18);
          }
          m.touched=false;
          change('warn',Math.round(({bite:23,orb:36,quake:44,warp:33,kick:25,beam:58,claw:38,tail:43})[m.skill]*(m.rage?.84:1)));
        }
        return;
      }
      if(m.mode==='warn'){
        if(m.age<m.wait)return;
        change('attack',({bite:14,orb:15,quake:15,warp:14,kick:14,beam:40,claw:16,tail:22})[m.skill]);
      }
      const a=m.age,skill=m.skill,F=m.face;
      const close=(range,height,dmg,around=false)=>{
        const dist=(p.x-m.x)*F;
        if(!m.touched&&dist<=m.r+range&&dist>=-(around?m.r+range:m.r)&&p.y>=G-height){
          m.touched=true;this.hurt(dmg,around?sgn:F,m);
        }
      };
      if(skill==='bite'){
        m.x=limit(m.x+F*(this.zone===1?12:10),m.r,W-m.r);close(18,68,this.zone===2?21:16);
      }else if(skill==='orb'){
        if(!a||(t==='k'||this.zone===1&&t==='n')&&a===12)this.shot('orb',m.x+F*35,G-78,F*(t==='n'?5.1:7),t==='n'?19:25,false,this.zone===1?'#5adfff':this.zone===2?'#f436ff':t==='n'?'#ff9b0a':'#d930ff',17,m);
      }else if(skill==='quake'){
        if(!a){
          for(const side of [-1,1])this.shot('shock',m.x,G-16,side*(this.zone===2?8.2:6.8),25,false,this.zone===2?'#ff6724':'#13c0a3',22,m);
          this.shake=6;
        }
      }else if(skill==='kick'||skill==='warp'){
        if(a<8)m.x=limit(m.x+F*9,m.r,W-m.r);
        close(86,136,32);
      }else if(skill==='beam'){
        if(!a)this.shake=5;
        if(p.y>G-107&&dx*F>=-38&&!m.touched){m.touched=true;this.hurt(43,F,m)}
      }else if(skill==='claw'){
        if(a<9)m.x=limit(m.x+F*14,m.r,W-m.r);
        close(112,164,40);
      }else if(skill==='tail'){
        close(218,83,34,true);
      }
      if(a>=m.wait&&m.mode==='attack')change('recover',m.rage?37:m.boss?51:33);
    }
    projectile(b){
      if(b.kind==='sun'){
        const m=this.nearest(b.x);
        if(m){
          const a=Math.atan2(m.y-m.h*.5-b.y,m.x-b.x);
          b.vx=b.vx*.8+2.55*Math.cos(a);b.vy=b.vy*.8+2.55*Math.sin(a);
        }
      }
      b.x+=b.vx;b.y+=b.vy;b.ttl--;
      if(b.x<0||b.x>W){b.ttl=0;return}
      if(b.good){
        for(const m of this.mobs)if(m.hp>0&&!b.seen.has(m)&&Math.abs(b.x-m.x)<=m.r+b.r&&b.y>=m.y-m.h-b.r&&b.y<=m.y+b.r){
          b.seen.add(m);this.hit(m,b.dmg,Math.sign(b.vx),8,true);
          if(['star','orb','sun'].includes(b.kind)){b.ttl=0;break}
        }
      }else{
        const p=this.p;
        if(Math.abs(b.x-p.x)<b.r+22&&b.y>p.y-140-b.r&&b.y<p.y+b.r){
          this.hurt(b.dmg,Math.sign(b.vx),b);
          if(!b.good)b.ttl=0;
        }
      }
    }
    tick(input={}){
      if(this.phase!=='fight')return;
      this.frames++;this.age++;
      if(this.shake)this.shake--;
      retain(this.fx,activeEffect);
      if(this.cleared){
        if(++this.cleared>43){
          this.cleared=0;
          this.complete();
        }
        return;
      }
      if(this.spawned<this.plan.length&&this.age>=this.next&&this.mobs.length<(this.wave===100?1:5))this.spawn();
      this.player(input);this.pickups();this.hazardsTick();
      for(const m of this.mobs)this.enemy(m);
      for(const b of this.shots)this.projectile(b);
      retain(this.shots,activeShot);
      retain(this.mobs,alive);
      // Keep adjacent ground mobs readable even when they approach from the same edge.
      for(let i=0;i<this.mobs.length;i++){
        const a=this.mobs[i];
        for(let j=0;j<i;j++){
          const b=this.mobs[j],gap=(a.r+b.r)*.76-Math.abs(a.x-b.x);
          if(gap<=0||Math.abs(a.y-b.y)>34)continue;
          const push=Math.sign(a.x-b.x||1)*Math.min(3,gap*.5);
          a.x=limit(a.x+push,a.r,W-a.r);b.x=limit(b.x-push,b.r,W-b.r);
        }
      }
      if(this.wave===100&&!this.mobs.length&&this.boss&&this.spawned<this.plan.length){
        this.boss=null;this.hazards=[];this.next=this.age+85;this.effect('text',this.p.x,G-210,'#ffec96',80,'NÆSTE BOSS!');
      }
      if(this.p.hp<=0)this.phase='lost';
      else if(this.mobs.length===0&&this.spawned===this.plan.length){
        this.shots=[];this.hazards=[];this.cleared=1;this.p.move=null;this.p.guard=0;
      }
    }
  }
  return Object.assign(Run,{cards,skills,waves,arenas,rewards,world:W,ground:G});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=SurvivalRun;
