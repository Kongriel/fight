const SurvivalArt=(()=>{
  const coarse=matchMedia('(any-pointer: coarse)');
  const floor=SurvivalRun.ground,W=SurvivalRun.world,gold='#ffd658',dark='#10132b';
  const limit=(v,min,max)=>Math.min(max,Math.max(min,v));
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function oval(x,y,w,h,color){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()}
  function label(msg,x,y,size,color='#fff',align='center',outline=false,maxWidth=Infinity){
    c.textAlign=align;c.font='italic 900 '+size+'px Arial,sans-serif';
    if(outline){c.strokeStyle=dark;c.lineWidth=4;c.lineJoin='round';c.strokeText(msg,x,y)}
    c.fillStyle=color;
    if(Number.isFinite(maxWidth))c.fillText(msg,x,y,maxWidth);
    else c.fillText(msg,x,y);
  }
  function poly(points,color){
    c.fillStyle=color;c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();c.fill();
  }
  function tag(x,y,w,h,color){poly([x+9,y,x+w,y,x+w-9,y+h,x,y+h],color)}
  function bar(x,y,w,h,k,color){rect(x-2,y-2,w+4,h+4,dark);rect(x,y,w,h,'#4b3448');rect(x,y,w*limit(k,0,1),h,color)}
  function ring(x,y,r,color,w=2){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.lineWidth=w;c.strokeStyle=color;c.stroke();
  }
  function road(g,bg){
    const cut=[588,562,605][g.zone],edge=Math.round(576*cut/724);
    // Paint only the visible skyline and intersecting ground tiles.
    const sx=g.cam/(W-1024)*704;
    c.drawImage(bg,sx*2172/1728,0,1024*2172/1728,cut,0,0,1024,edge);
    c.save();c.translate(-g.cam,0);
    if(g.cam<W/2)c.drawImage(bg,0,cut,2172,724-cut,0,edge,W/2+.5,576-edge);
    if(g.cam+1024>W/2){
      c.translate(W,0);c.scale(-1,1);
      c.drawImage(bg,0,cut,2172,724-cut,0,edge,W/2+.5,576-edge);
    }
    c.restore();
    for(let i=0;i<20;i++){
      const n=(g.frames*.45+i*163)%397;
      const x=(i*181+g.frames+3000-g.cam*.57)%1110-40;
      c.globalAlpha=.78*Math.sin(n/397*Math.PI);
      if(g.zone===2)rect(x,edge-.89*n,3,5,i%2?'#ff8b38':'#ffce68');
      else if(g.zone===1)rect(x,85+n,2,9,'#94eaff');
      else rect(x,80+n,6,2,'#fffada');
    }
    c.globalAlpha=1;
  }
  function pickups(g){
    for(const b of g.bubbles){
      const spin=(g.frames-b.phase)*.082;
      c.save();c.translate(b.x,b.y+Math.sin(spin)*3);
      if(b.life<65)c.globalAlpha=.6+.35*Math.cos(spin*4);
      oval(0,0,26,26,'#1affce33');ring(0,0,21+Math.sin(spin)*3,'#b4ffdb8a');
      oval(0,0,17,17,'#0b414f');oval(0,0,15,15,'#04af7a');
      oval(0,-3,13,11,'#1bda94');ring(0,0,16,'#affff0',2);
      rect(-3,-10,6,20,'white');rect(-10,-3,20,6,'white');
      oval(-8,-10,3.8,1.8,'#fff');c.restore();
    }
    for(const h of g.hazards){
      const x=h.x,y=floor,r=h.r,t=h.t;
      const color=g.area.color;
      if(t>0){
        oval(x,y,r,11,'#fd453e9c');oval(x,y,r*limit(1-t/80,0,1),6,color);
        rect(x-r,y-15,3,24,'#fff');rect(x+r,y-15,3,24,'#fff');
        label('!',x,y-24,24,'#fff','center',true);
        if(t<26){
          const cy=y-t*17;
          if(g.zone===1){rect(x-5,0,10,cy,color);rect(x-1,0,2,cy,'white')}
          else if(g.zone===2){poly([x-32,y,x,y-80+t*3,x+32,y],'#ff681a')}
          else{oval(x,cy,19,19,'#ff760e');ring(x,cy,19,gold,2);label('★',x,cy+6,18,'#fff');}
        }
      }else{
        c.save();c.globalAlpha=(13+t)/13;
        rect(x-r,0,r*2,y,color+'55');rect(x-8,0,16,y,color);rect(x-3,0,6,y,'#fff');c.restore();
      }
    }
  }
  // The text strips are part of the original sheets. Draw them in world space,
  // outside the reflection used for the fighter. Values are source pixels.
  const umbrellaText={x:291,y:147,w:290,h:42,cut:190};
  const landingText={x:204,y:0,w:104,h:64,cut:64};
  const shieldText={x:136,y:40,w:240,h:56,cut:96};
  function caption(g,img,sx,strip,scale,ax,ay,facing){
    const p=g.p,w=strip.w*scale,h=strip.h*scale;
    let x=p.x+(strip.x+strip.w/2-ax)*scale*facing;
    let y=p.y+(strip.y-ay)*scale;
    const min=g.cam+w/2+12,max=g.cam+1024-w/2-12;
    const hudBottom=g.boss?.hp>0?140:110;
    if(y<hudBottom){
      // A double jump can leave no room above the umbrella.
      x=p.x+(p.x<g.cam+512?1:-1)*(w/2+70);
      y=hudBottom;
    }
    c.drawImage(img,sx+strip.x,strip.y,strip.w,strip.h,limit(x,min,max)-w/2,y,w,h);
  }
  function fighter(g,assets){
    const p=g.p,h=g.hero,a=p.move,t=a?.t||0,idx=a?.i;
    let key=a?'attack'+(idx+1):p.guard?'block':p.jumps?p.vy<0?'jump':'fall':Math.abs(p.v)>1?'run':'idle';
    const sprites=roster[h].sprites;
    const s=sprites[key]||(a?sprites.attack1:sprites.idle);
    let img=s.image,n=s.framesMax;
    const run=key==='run';
    let j=a?Math.min(n-1,Math.floor(t*n/a.len)):Math.floor(g.frames/(run?4:8))%n;
    if(p.guard)j=Math.min(n-1,Math.floor(p.guard/4));
    if(p.jumps&&!a&&!p.guard)j=Math.floor(limit((p.vy<0?(12.5+p.vy)/12.5:p.vy/12)*n,0,n-1));
    const strip=key==='fall'?(h===1?umbrellaText:h===2?landingText:null)
      :h===2&&key==='block'?shieldText:null;
    const dir=h===2||h===1||h===3&&idx===2?-1:1;
    const facing=p.face*dir;
    // The last two rows contain the explosion and its lettering, not the roll.
    const bubble=h===1&&idx===2;
    if(bubble)j=Math.min(49,Math.floor(t*50/a.len));
    const burst=bubble&&j>=30;
    let w=img.naturalWidth/n,H=img.naturalHeight,sc=.5,ax=w/2,ay=352;
    if(h===2&&idx===0){ax=388;ay=263;sc=.625}
    if(h===2&&idx===2)ax=376;
    if(h===0){sc=2.25;ax=96;ay=123}
    if(h===1){sc=450/H;ax=216/sc;ay=285/sc}
    oval(p.x,floor,43-(floor-p.y)*.07,7,'#17132c65');
    c.save();
    c.translate(burst?limit(p.x,g.cam+88,g.cam+936):p.x,p.y);
    c.scale(burst?1:facing,1);
    if(p.inv&&p.inv%6>2)c.globalAlpha=.63;
    if(p.stun)c.rotate(-.08*p.face*dir);
    if(h===1&&idx===1){
      j=Math.min(7,Math.floor(t/6));c.drawImage(beamImage,j%4*800,Math.floor(j/4)*300,800,300,-621,-207,720,270);
    }else if(bubble){
      c.drawImage(dashImage,j%10*320,Math.floor(j/10)*256,320,256,-144,-176,288,230);
    }else if(h===1&&p.guard){
      c.drawImage(sheet,Math.min(3,Math.floor(p.guard/2))*256,0,256,256,-85,-159,170,170);
    }else{
      if(h===0&&idx===2)j=Math.min(5,Math.floor(t/5));
      if(strip){
        const cut=strip.cut;
        c.drawImage(img,j*w,cut,w,H-cut,-ax*sc,(cut-ay)*sc,w*sc,(H-cut)*sc);
      }else c.drawImage(img,j*w,0,w,H,-ax*sc,-ay*sc,w*sc,H*sc);
    }
    c.restore();
    if(h===0&&idx===2&&t>=10&&t<28)ring(p.x,p.y-78,85+Math.sin(t*.3)*18,'#bcfaff',5);
    if(h===3&&idx===0&&t>6&&t<30){
      c.save();c.translate(p.x,p.y);c.scale(p.face,1);
      const x=t<21?102:125,y=t<21?-107:-74;
      for(let j=0;j<7;j++){
        const f=(t*4+j*9)%52;
        oval(x-f,y+Math.sin(f+j)*9-f*.25,16-f*.24,9-f*.14,j%2?'#ff5425c0':'#ffce37df')
      }
      oval(x,y,10,7,'#fff2ab');c.restore();
    }
    if(p.guard){oval(p.x,p.y-76,58,80,'#3ebff638');ring(p.x,p.y-76,74,p.guard<=10?'#eeffff':'#85e8ff',4)}
    if(strip)caption(g,img,j*w,strip,sc,ax,ay,facing);
    else if(g.age<40&&!burst)label('P1',p.x,p.y-167,16,gold,'center',true);
  }
  function enemy(g,m,assets){
    const t=m.type,dir=m.face,y=m.y,age=m.age,warn=m.mode==='warn',attack=m.mode==='attack';
    const pulse=.5+.5*Math.sin(g.frames*.32),exposed=m.boss&&m.mode==='recover';
    const w=g.zone?{f:116,n:113,j:159,k:g.zone===1?204:237,s:g.zone===1?320:279}[t]:{f:125,n:132,j:190,k:222,s:375}[t];
    const a=assets[(g.zone?g.area.img:'')+t],size=a.naturalWidth/3;
    let i=0;
    if(m.mode==='walk'&&m.walk)i=[0,1,0,2][Math.floor(m.life/(t==='f'?4:7))%4];
    if(t==='j'&&!m.walk&&m.mode==='walk')i=5;
    if(warn)i=3;
    if(attack)i=t==='k'&&m.skill!=='orb'||t==='s'&&m.skill!=='beam'?5:4;
    if((t==='f'||t==='n')&&m.flash)i=5;
    let dy={f:[415,374,408,398,389,412],n:[453],j:[462,465,456,478,471,471],k:[475,475,473,473,472,475],s:[433,436,433,444,437,456]}[t];
    let foot=(dy[i]||dy[0])/512*w;
    if(g.zone){
      i=attack?2:warn?1:0;
      foot=w*376/384;
      if(m.walk&&!attack&&!warn&&m.mode==='walk')foot+=3*Math.sin(m.life*.27);
    }
    if(warn){
      const size=m.skill==='beam'?1150:m.skill==='tail'?345:m.r+(t==='j'?285:t==='f'?144:175);
      const left=m.skill==='tail'?m.x-size:dir===1?m.x:m.x-size;
      const span=m.skill==='tail'?size*2:size;
      rect(left,floor-7,span,13,'#ff432358');
      rect(left,floor-4,span,4,'#ff3217');
      if(m.skill==='beam')rect(left,floor-76,span,4,'#ff341fa6');
    }
    oval(m.x,floor+1,m.r,8,'#1b103358');
    c.save();c.translate(m.x,y);c.scale(-dir,1);
    if(m.flash>3)c.globalAlpha=.65;
    c.drawImage(a,(i%3)*size,Math.floor(i/3)*size,size,size,-w/2,-foot,w,w);
    if(m.rage)for(let k=0;k<11;k++)oval(-150+k*30,-(g.frames*3+71*k)%190,3,7,'#ff4c1ddd');
    c.restore();
    if(attack&&m.skill==='beam'){
      c.save();c.translate(m.x+dir*94,floor-68);c.scale(dir,1);
      const r=28+5*pulse;
      rect(0,-r,1100,r*2,g.zone===1?'#0578ff':'#ff3e1b');rect(0,-r*.78,1100,r*1.56,g.zone===1?'#00fffc':'#ffcd29');
      rect(0,-12,1100,24,'#ffffe4');oval(0,0,38,38,'#fff9aa');
      for(let i=0;i<9;i++)ring((i*121+age*24)%1080,0,r+5,'#fff9c6',2);
      c.restore();
    }
    if(attack&&m.skill==='tail'){
      const d=155+Math.sin(age/22*Math.PI)*180;
      oval(m.x,floor-31,d,15,'#168364db');oval(m.x,floor-38,d,7,'#fff5b4');
    }
    if(attack&&m.skill==='claw'){
      for(let i=0;i<3;i++)poly([m.x+dir*103,y-145+i*22,m.x+dir*245,y-80+i*22,m.x+dir*145,y-101+i*22],'#fff4c2')
    }
    const barY=y-m.h-19;
    if(!m.boss)bar(m.x-28,barY,56,5,m.hp/m.max,'#ff5052');
    if(warn){
      const x=m.x,by=barY-21;
      oval(x,by,16,16,'#bd1c29');ring(x,by,16,'#fff1c6',2);
      label('!',x,by+8,24);
      bar(x-28,barY+1,56,4,age/m.wait,gold);
    }
    if(exposed){
      const x=m.x+dir*(t==='s'?35:10);
      ring(x,y-64,21+pulse*5,'#fff145',3);
      label('RAM NU!',m.x,barY,19,gold,'center',true);
    }
  }
  function projectile(b,g,assets){
    c.save();c.translate(b.x,b.y);const r=b.r;
    if(b.kind==='duck'){
      c.scale(-Math.sign(b.vx),1);c.drawImage(duckImage,Math.floor(g.frames/4)%8*64,0,64,64,-36,-36,72,72);
    }else if(b.kind==='star'){
      c.drawImage(assets.star,Math.floor(g.frames/2)%16*96,0,96,96,-22,-22,44,44);
    }else if(b.kind==='slash'){
      c.scale(Math.sign(b.vx),1);c.beginPath();c.arc(-40,0,57,-1.05,1.05);c.strokeStyle='#acfcff';c.lineWidth=13;c.stroke();
    }else{
      c.scale(Math.sign(b.vx),1);
      poly([-r*3,0,0,r*.77,0,-r*.77],b.color);oval(0,0,r,r,b.color);
      ring(0,0,r+1,dark,2);oval(0,0,r*.61,r*.61,'#fffbd9');
    }
    c.restore();
  }
  function effect(f){
    const n=1-f.t/f.max;
    c.save();c.translate(f.x,f.y);c.globalAlpha=Math.min(1,f.t/8);
    if(f.kind==='text')label(f.msg,0,-n*46,20,f.color,'center',true);
    else if(f.kind==='bolt'){
      for(let i=0;i<8;i++)poly([0,-i*58,17,-i*58-40,4,-i*58-36,0,-i*58-58,-13,-i*58-23,-2,-i*58-27],f.color)
    }else{
      c.scale(f.size,f.size);
      const radius=(f.kind==='burst'?100:38)*n;
      if(f.kind==='burst'||f.kind==='spawn')ring(0,0,radius,f.color,6*(1-n));
      for(let i=0;i<10;i++){
        c.rotate(Math.PI/5);
        if(f.kind==='dust')oval(radius,0,5*(1-n),3,'#fff3d4');
        else poly([radius*.65,0,radius+6,3,radius+23+10*(i%2),0,radius+6,-3],i%2?f.color:gold);
      }
    }
    c.restore();
  }
  function hud(g){
    const p=g.p,b=g.boss;
    tag(17,15,317,68,'#11132cef');
    label(names[g.hero].toUpperCase(),38,39,19,gold,'left');
    label(p.hp+' / '+p.max,308,39,16,'#fff','right');
    bar(35,58,272,14,p.hp/p.max,'#ec4051');
    bar(35,46,272,8,p.shield/p.cap,'#c7d4e4');
    tag(397,14,230,43,dark);tag(411,55,202,26,gold);
    label('WAVE  '+g.wave+' / 100',512,44,26);
    label(b?b.name.toUpperCase():(g.plan.length-g.spawned+g.mobs.length)+' TILBAGE',512,74,16,dark);
    const rewardWave=SurvivalRun.rewards.next(g.wave);
    if(rewardWave && !(b&&b.hp)){
      tag(415,82,194,23,dark);
      label('2 KORT EFTER WAVE '+rewardWave,512,99,15,'#8cffd2');
    }
    if(b&&b.hp){
      tag(268,95,488,39,dark);
      bar(283,108,458,13,b.hp/b.max,b.rage?'#ff3e1e':'#f15d89');
      label(b.hp+' / '+b.max,512,121,15,'#fff','center',true);
    }
    const mobile=coarse.matches;
    const sx=mobile?287:296,bw=mobile?120:144;
    for(let i=0;i<3;i++){
      const left=sx+bw*i,cd=p.cd[i];
      tag(left,530,bw-2,33,'#10122bf2');
      label('UIO'[i],left+20,553,17,gold);
      label(cd>20?(cd/60).toFixed(1)+' s':SurvivalRun.skills[g.hero][i],left+bw/2+11,552,mobile?12:14,cd>20?'#ff977f':'white','center',false,bw-43);
    }
    const x=706;
    rect(x,29,183,12,dark);rect(x+3+g.cam/W*177,32,55,6,'#797c8f');
    for(const m of g.mobs){
      oval(x+3+m.x/W*177,35,3.8,3.8,'#ff6167');
      if(m.x<g.cam-8||m.x>g.cam+1032){
        const e=m.x<g.cam?15:1009,d=e===15?1:-1;
        poly([e,310,e+22*d,294,e+22*d,326],'#d82734');
      }
    }
    for(const b of g.bubbles)oval(x+3+b.x/W*177,35,3.7,3.7,'#47ffb4');
    oval(x+3+p.x/W*177,35,5,5,gold);
    label(g.area.name.toUpperCase(),x+91,64,16,'#fff','center',true);
    if(g.age<55){
      c.save();c.globalAlpha=limit((55-g.age)/17,0,1);
      const txt=b?b.name.toUpperCase():'WAVE '+g.wave;
      tag(346,164,332,58,'#10122be6');label(txt,512,205,36,gold);
      c.restore();
    }
  }
  function draw(g,assets){
    c.save();
    if(g.shake&&!reducedMotion?.matches)c.translate(Math.sin(g.frames*7)*g.shake*.65,0);
    road(g,assets[g.area.img]);
    c.save();c.translate(-g.cam,0);
    pickups(g);
    for(const m of g.mobs)if(m.x>g.cam-220&&m.x<g.cam+1244||m.skill==='beam')enemy(g,m,assets);
    const blink=g.hero===1&&g.p.blink;
    const age=blink?g.frames-blink.at:Infinity;
    if(age>=7||sheet.naturalWidth!==1536)fighter(g,assets);
    if(age<32)drawCell(8+Math.floor(age/2),blink.from,blink.fromY-83,295);
    if(age>=6&&age<38)drawCell(8+Math.floor((age-6)/2),blink.to,floor-83,250);
    if(age>=10&&age<58)label("I'm Batman!",g.p.x,g.p.y-199,20,gold,'center',true);
    for(const b of g.shots)projectile(b,g,assets);
    for(const f of g.fx)effect(f);
    c.restore();c.restore();
    c.save();hud(g);c.restore();
  }
  return {draw};
})();
