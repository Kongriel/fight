function createArenas(screen, src = "./img/arenas/") {
  const cache = document.createElement('canvas');
  cache.width = 1024; cache.height = 576;
  const g = cache.getContext('2d', {alpha:false});
  let lastScene, lastFx, lastStep = -1, lastReady = false;
  const tau = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  const orbitImage = new Image();
  orbitImage.src = src+"orb.webp";
  const list = [["Natskift","tag"],["Undergrunden","pit"],["Solkløften","rift"],["Himmeløen","sky"]]
    .map(([name,fx])=>({name,fx,src:src+fx+".webp"}));
  const fract = x => x-Math.floor(x);
  const noise = i => fract(sin(99+i*71.971)*6349.57);
  const at = (x,y,r,fn) => {g.save();g.translate(x,y);if(r)g.rotate(r);fn();g.restore()};
  const ellipse = (x,y,w,h,col) => {
    g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fillStyle=col;g.fill();
  };
  function line(a,b,c,d,w,col) {
    g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();
  }
  function poly(p,fill,edge,w=1){
    const path=typeof p==='string'?new Path2D(p):p;
    if(fill){g.fillStyle=fill;g.fill(path)}
    if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke(path)}
  }
  function light(x,y,w,h,col,alpha=1) {
    if(alpha<=0)return;
    g.save();g.translate(x,y);g.scale(w,h);g.globalAlpha*=Math.min(1,alpha);
    const grad=g.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,col);grad.addColorStop(1,col.slice(0,7)+'00');
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
  }
  function sparkle(x,y,r,col){
    at(x,y,0,()=>{g.scale(r,r);poly("M-1 0Q0 -.05 0 -1.6 Q.04 -.05 1 0 Q.05 .03 0 1.6 Q0 .05 -1 0",col)})
  }

  // Tegn ét strøg ad gangen. Samme koordinater styrer spraydåse og maling.
  const strokes=[
    [[135,293],[146,258]],[[163,255],[142,276],[158,291]],
    [[169,294],[178,257]],[[172,262],[191,254],[201,260],[179,274],[193,276],[190,288],[163,298]],
    [[202,294],[211,256]],[[198,276],[230,271]],[[223,295],[235,251]],
    [[132,308],[161,302],[200,298],[248,296],[208,304]],
    [[166,246],[158,228],[176,237],[186,225],[190,236],[208,225],[199,243],[166,246]]
  ];
  let length=0;
  const pieces=[];
  strokes.forEach((s,i)=>{
    for(let j=1;j<s.length;j++){
      const [x,y]=s[j-1],[u,v]=s[j],len=Math.hypot(u-x,v-y);
      pieces.push({x,y,u,v,len,from:length,i});
      length+=len;
    }
  });
  function painter(t){
    const cycle=t%11,progress=Math.min(1,cycle/7.9)*length;
    const dark='#100e20',shade='#24223f',blue='#23f5fc',rim='#64e8f4';
    const ink=Math.floor(t/11)%2?'#ff558e':'#dafa35';
    let tx=135,ty=293;
    g.save();
    g.globalAlpha*=Math.min(1,(11-cycle)*1.8);
    for(const z of pieces){
      if(progress<z.from)break;
      const q=Math.min(1,(progress-z.from)/z.len);
      tx=z.x+(z.u-z.x)*q;ty=z.y+(z.v-z.y)*q;
      const w=z.i===7?3:5;
      line(z.x,z.y,tx,ty,w+5,'#141128af');line(z.x,z.y,tx,ty,w,ink);
      line(z.x-.6,z.y-1,tx-.6,ty-1,1,'#ffffff8a');
      if(q===1&&z.v>285)line(z.u,z.v,z.u,z.v+Math.min(12,(progress-z.from-z.len)*.09),1.4,ink);
    }
    g.restore();
    // Korte skridt og et blik tilbage på værket.
    const rest=cycle>7.9?Math.min(1,(cycle-7.9)*2,(11-cycle)*2):0;
    const x=102+Math.min(1,cycle/4.4)*78-58*Math.min(1,Math.max(0,(cycle-4.4)/1.4))+27*Math.min(1,Math.max(0,(cycle-5.8)/1.6))-47*Math.max(0,(cycle-8.4)/2.6);
    const sway=Math.sin(t*5)*1.2;
    const step=sin(t*(cycle>8.6?8:4));
    const armX=(tx-x-2)*(1-rest)+28*rest,armY=(ty-390+9)*(1-rest)-57*rest+rest*sin(17*t)*3;
    const lean=Math.max(-17,Math.min(20,armX*.52-4));
    const lift=Math.max(-16,Math.min(4,(armY+108)*.39))+sway;
    if(cycle<7.9){
      light(tx,ty,13,12,ink,.5);
      for(let j=0;j<20;j++)ellipse(tx+sin(t*16+j)*noise(j)*9,ty+cos(t*27+j)*7,noise(j)*.9,.7,ink);
    }
    at(x,390,0,()=>{
      ellipse(1,1,44,4,'#050611a8');
      for(const d of [-1,1]){
        const ankle=d*14+d*step*3, knee=d*12+sway;
        const heel=-5-Math.max(0,d*cos(t*(cycle>8.6?8:4)))*2;
        line(6*d,-54,knee,-33,17,dark);line(knee,-33,ankle,heel,16,dark);
        line(5*d,-55,knee,-33,13,shade);line(knee,-32,ankle,heel,12,shade);
        line(knee-5,-31,ankle-5,heel,1.8,'#2c6190');
        line(knee-5,-36,knee+3,-32,2,dark);
        line(ankle,heel,ankle+d*10,heel+2,9,dark);line(ankle,heel-1,ankle+d*10,heel+1,5,'#b23969');
        line(ankle-d*5,heel+3,ankle+d*12,heel+4,2.4,'#d7e9f4');
      }
      at(0,-53,Math.atan2(lean,47-lift),()=>{
        g.scale(1,(46-lift)/46);
        line(-12,-38,-25,-19,12,dark);line(-25,-19,-20,-2,11,dark);
        line(-14,-38,-25,-19,8,'#462348');line(-25,-19,-20,-2,7,'#723859');
        ellipse(-20,1,3.8,5.5,'#cd774e');
        poly('M-16 -46 Q-4 -52 14 -44 L18 -19 L15 -13 L19 -4 L16 4 Q3 9 -17 5 L-19 -5 L-15 -12 L-19 -27Z',shade,dark,2);
        poly('M-14 -42 L-16 -19 L-10 -26 L-14 -9 L-5 -2 L-17 -4 L-19 -7Z','#533761');
        line(-17,-34,-16,-23,1.5,blue);line(-14,2,13,1,3,dark);
        poly('M-10 -28 L-4 -23 L1 -32 L5 -24 L11 -29 L7 -17 L-7 -16Z','#f4bd38',dark,1);
        line(-7,-12,7,-13,1.6,'#fcedbb');
        poly('M-15 -45 Q-6 -57 13 -46 L9 -38 L1 -32 L-9 -36Z','#763054',dark,2);
        line(-12,-44,0,-38,1.6,'#f46893');
        ellipse(1,-55,10,12,dark);ellipse(9,-53,2.5,4,'#ac654b');
        poly('M-11 -56 Q-13 -69 1 -69 Q11 -69 12 -59 L19 -56 L10 -55Z','#dd335a',dark,1.6);
        line(-9,-63,-3,-67,1.5,rim);line(-10,-57,9,-57,2,'#802043');
      });
      const sx=12+lean*.85,sy=-89+lift*.75;
      const dx=armX-sx,dy=armY-sy,dist=Math.max(.1,Math.hypot(dx,dy));
      const bend=Math.sqrt(Math.max(0,22*22-dist*dist*.25));
      const ex=sx+dx*.5-dy/dist*bend,ey=sy+dy*.5+dx/dist*bend;
      for(const [w,col] of [[13,dark],[10,'#38294d'],[6,'#53416c']]){
        line(sx,sy,ex,ey,w,col);line(ex,ey,armX,armY,w-2,col)
      }
      line(ex,ey-5,armX,armY-4,1.4,rim);
      at(armX,armY,-.15,()=>{
        g.fillStyle=dark;g.fillRect(-4,-7,8,16);g.fillStyle=ink;g.fillRect(-3,-6,6,9);
        line(0,-8,0,-7,3,'#ecffff');ellipse(-2,1,4,3.5,'#d59159');
      });
    });
  }
  function tag(t){
    for(const [x,y] of [[220,126],[538,127],[840,130]]){
      const f=x===538&&t%7<.27?.35+.32*sin(t*100):1;
      light(x,y,102,24,'#1affff',.30*f);light(x,y+21,77,64,'#24f5ff',.10*f);
      if(f<1)line(x-48,y,x+47,y,8,'#0c182bba');
    }
    painter(t);
    for(const [i,x,y] of [[0,94,90],[1,430,119],[2,762,115],[3,949,112]]){
      const a=fract(t*.57+i*.312),h=443+32*noise(i);
      if(a<.58){let yy=y+(h-y)*(a/.58)**2;line(x,yy,x,yy+a*14,1.1,'#bfefffaa')}
      else{ellipse(x,h,2,2,'#acfafa9a');g.strokeStyle='rgba(151,252,255,'+(.95-(a-.58)*2.22)+')';g.lineWidth=1;g.beginPath();g.ellipse(x,h,2+(a-.58)*57,1+(a-.58)*9,0,0,tau);g.stroke()}
    }
  }
  function pit(t){
    // Gitteret står fast foran det roterende hjul.
    at(522,94,0,()=>{
      g.beginPath();g.arc(0,0,76,0,tau);g.clip();
      const f=g.createRadialGradient(20,-30,3,10,0,90);
      f.addColorStop(0,'#ffecaa');f.addColorStop(.6,'#dc8539');f.addColorStop(1,'#763c1c');
      g.fillStyle=f;g.fillRect(-78,-78,156,156);
      for(let j=0;j<6;j++)at(0,0,.94*t+j*tau/6,()=>poly("M-6 0 Q-3 -42 -20 -84 L18 -84 Q16 -30 5 0Z",'#2b1d1b','#3e2315',2));
      for(let x=-78;x<80;x+=6){line(x,-80,x,80,1.2,'#271619aa');line(-80,x,80,x,1,'#241918b0')}
      for(let i of [-34,34])line(i,-78,i,78,3,'#3b2b26');
      ellipse(0,0,17,17,'#171719');ellipse(0,0,14,14,'#362722');ellipse(0,0,5,5,'#201919');
      for(let j=0;j<6;j++)ellipse(11*cos(t+j*tau/6),11*sin(t+j*tau/6),1.2,1.2,'#826046');
      light(18,-51,70,72,'#ffbe53',.27);
    });
    for(const x of [40,981]){
      light(x,302,78,93,'#ff6709',.33+.09*sin(t*21+x));
      light(x,434,72,25,'#fe5823',.13+.06*sin(t*19));
      g.save();g.globalCompositeOperation="lighter";
      for(let i=0;i<20;i++){
        const s=fract(t*(1.1+noise(i)*.83)+i*.414);
        const xx=x+sin(i*4+x)*18*(1-s)+s*9*sin(i+t*7);
        const y=318-(17+42*noise(i))*s;
        light(xx,y,12*(1-s)+2,15*(1-s)+4,'#ff5804',.45*(1-s));
        if(s<.7)ellipse(xx,y,4*(1-s),8*(1-s),'#ff761546')
      }
      for(let i=0;i<38;i++){
        const a=fract(t*(.36+noise(i)*.67)+i*.344);
        const u=x+sin(i*8)*26+26*sin(i+t*4)*a,v=318-a*(78+noise(i+9)*92);
        g.globalAlpha=1-a;line(u,v,u+sin(i+t*6)*2,v-2-noise(i)*3,1.4,'#ff952e');
      }
      g.restore();
    }
    [[270,277],[308,295],[355,297],[755,297],[843,273],[165,106],[925,53],[550,282],[110,312]].forEach(([x,y],i)=>{
      const v=Math.max(0,1-fract(t/(3+noise(i)*4)+i*.216)*22);
      if(v){light(x,y,43,43,'#c9eeff',v*.88);sparkle(x,y,17*v,'white')}
    });
    for(let i=0;i<90;i++){
      const y=fract(t*.06+i*.617)*292;
      ellipse(noise(i)*948+38+sin(i+2*t)*9,y,.9,.9,'#ffcc7c55')
    }
  }
  function wings(x,y,t,k,color){
    at(x,y,-.1+.13*sin(t),()=>{
      g.scale(k,k);const flap=sin(t*5);
      for(const d of [-1,1]){
        const p=new Path2D();p.moveTo(0,1);p.quadraticCurveTo(d*4,-3+flap*3,d*10,flap*6);p.quadraticCurveTo(d*4,flap*1.6,0,2);p.closePath();poly(p,color)
      }
    });
  }
  function rift(t){
    for(let i=0;i<6;i++)wings(fract(t*.045+.28)*1250-115-i*21,129+i*7+sin(t*.9+i)*7,t*.86+i*.84,.84-i*.067,'#393354');
    for(let i=0;i<18;i++){
      const x=fract(noise(i)+t*(.048+noise(62+i)*.054))*1490-240;
      const y=395+noise(i+21)*31+sin(2*t+i)*5;
      light(x,y,120,14+noise(i)*18,'#fff2bd',.24);
    }
    for(let i=0;i<60;i++){
      const x=fract(noise(i)+t*(.11+noise(90+i)*.21))*1080-32, y=398+noise(i+58)*60+6*sin(3*t+i);
      line(x,y,x+2+noise(i)*5,y-.56,1,'#aa58297c')
    }
    for(let i=0;i<10;i++){
      const x=[68,116,132,238,748,781,811,889,941,963][i],s=4+noise(44+i)*10;
      let y=393-45*noise(i+27)+sin(2*t+i*3)*11;
      ellipse(x,425,s*1.22,2,'#622c2f66');
      at(x,y,.4*sin(t+i),()=>{
        g.scale(s,s);poly('M-1 .4L-.7 -.5L.43 -.9L1 .27L.48 .85L-.55 .83Z','#a15238','#562b34',.12);
        poly('M-1 .4L-.7 -.5L.43 -.9L.12 .03Z','#ffc163');poly('M.12 .03L.43 -.9L1 .27L.48 .85Z','#64344a');
      })
    }
  }
  function sky(t){
    for(let i=0;i<36;i++){
      let a=fract(noise(i)+t*.75);
      const x=88+sin(i*1.8)*6+sin(t*4+i)*a*5,y=109+92*a;
      g.globalAlpha=.6*(1-a);line(x,y,x+sin(i),y+9,1.1,'#ecfeff')
    }
    g.globalAlpha=1;
    for(let i=0;i<32;i++){
      let x=noise(i)*1000,y=44+noise(i+93)*320,r=sin(t*1.9+i*5.7);
      if(r>.5)sparkle(x,y,11*(r-.5),'#fff7dd')
    }
    for(let j=0;j<4;j++)wings(1010-1150*fract(.028*t+.072)+j*22,124+sin(t+j*.6)*11+j*7,t*.87+j,1,'#fffef3')
    for(let i=0;i<35;i++){
      const a=fract(t*(.061+.025*noise(i))+.622*i);
      const x=40+noise(i+32)*85+a*(510+noise(i)*500)+sin(2*t+i)*22;
      const y=70+a*(270+noise(i+23)*220)+sin(2.4*t+i)*13;
      at(x,y,t*2+i,()=>{g.globalAlpha=.88*(1-a*a);ellipse(0,0,2+noise(i+2)*3,1.8,'#ffb9cf');ellipse(1,.7,1.9,1,'#ffe7f9')});
    }
  }
  function paint(scene,fx,t){
    const step = Math.floor(t * 30 + 0.00001);
    const ready = !!(scene?.complete && scene.naturalWidth);
    if (scene !== lastScene || fx !== lastFx || step !== lastStep || ready !== lastReady) {
    lastScene = scene; lastFx = fx; lastStep = step; lastReady = ready;
    g.save();g.lineCap='round';g.lineJoin='round';
    g.fillStyle='#101128';g.fillRect(0,0,1024,576);
    if(scene?.complete&&scene.naturalWidth){
      g.drawImage(scene,0,0,1024,576);
      ({tag,pit,rift,sky})[fx]?.(t);
    }
    g.restore();
    }
    screen.drawImage(cache,0,0);
  }
  return {list,paint,orbitImage};
}

// Afstanden langs kuglens overflade måles i samme enheder som et almindeligt slag.
// Positionerne kan fortsætte over mange omgange. Kun forskelle reduceres modulo omkredsen.
function makeOrbit(ctx,texture) {
  const R=252, period=Math.PI*2*R, floor=480;
  let cam=0,zoom=1,cy=460,ready=false,active=false;
  const delta = d=>active ? d-period*Math.round(d/period) : d;
  const angle=x=>delta(x-cam)/R;
  const reset=enabled=>{active=enabled;ready=false};
  function track(hero,other) {
    const center=f=>f.position.x+f.width*.5;
    const hx=center(hero),d=delta(center(other)-hx);
    const goal=hx+.49*R*Math.sin(d/R);
    cam=ready ? cam+.175*delta(goal-cam) : goal;
    let top=0,bottom=0,half=R;
    for(const f of [hero,other]){
      const a=angle(center(f)),r=R+Math.max(0,330-f.position.y);
      for(const size of [r,r+170]){
        top=Math.max(top,size*Math.cos(a)+Math.abs(Math.sin(a))*55);
        bottom=Math.max(bottom,-size*Math.cos(a)+Math.abs(Math.sin(a))*55);
        half=Math.max(half,Math.abs(size*Math.sin(a))+60);
      }
    }
    const target=Math.min(1.12,445/half,413/(top+bottom));
    zoom=ready ? Math.min(target,zoom+.09*(target-zoom)) : target;
    const ymin=84+zoom*top,ymax=507-zoom*bottom;
    const preferred=Math.min(ymax,Math.max(ymin,331+zoom*R));
    cy=ready?Math.min(ymax,Math.max(ymin,cy+.14*(preferred-cy))):preferred;
    ready=true;
  }
  function globe(){
    ctx.save();ctx.translate(512,cy);ctx.scale(zoom,zoom);ctx.rotate(-cam/R);
    if(texture.complete&&texture.naturalWidth){
      const size=R/.419;
      ctx.drawImage(texture,-size*.496,-size*.492,size,size)
    }else{
      ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.fillStyle='#82c649';ctx.fill()
    }
    ctx.restore();
  }
  function local(x){
    if(!active)return;
    ctx.translate(512,cy);ctx.scale(zoom,zoom);
    ctx.rotate(angle(x));ctx.translate(-x,-floor-R);
  }
  function shadow(f){
    if(!active)return;
    const x=f.position.x+f.width/2;
    ctx.save();local(x);
    ctx.fillStyle='rgba(12,40,41,'+Math.max(.09,.43-(330-f.position.y)/520)+')';
    ctx.beginPath();ctx.ellipse(x,floor+1,29,4,0,0,Math.PI*2);ctx.fill();ctx.restore()
  }

  // Afvikl kun logikken én gang. Lad yderste del af slag og projektiler følge buen.
  let buffer,layer;
  function begin(x){
    if(!buffer){
      buffer=document.createElement('canvas');
      buffer.width=1200; buffer.height=576;
      layer=buffer.getContext('2d');
    }
    layer.setTransform(1,0,0,1,0,0);layer.clearRect(0,0,1200,576);layer.save();
    layer.translate(600-x,0);
    return layer;
  }
  function end(x,extent){
    layer.restore();
    // Behold kroppen som et stift billede. Del kun det udstrakte angreb.
    const half=42;
    const strip = 12;
    ctx.save();local(x);
    ctx.drawImage(buffer,600-half,0,half*2,576,x-half,0,half*2,576);
    ctx.restore();
    for(const dir of [-1,1]){
      for(let j=half;j<extent;j+=strip){
        const width=Math.min(strip,extent-j);
        const off=j+width/2, d=(off-half)*.94;
        const sw=Math.min(width+0.84, 2*(600-off));
        if(sw<=0) continue;
        ctx.save();local(x+dir*d);
        ctx.translate(x+dir*(d+half),floor);
        ctx.scale(1.48,1);
        ctx.drawImage(buffer,600+dir*off-sw/2,0,sw,576,-sw/2,-floor,sw,576);
        ctx.restore();
      }
    }
  }
  return {get active(){return active},delta,reset,track,globe,local,shadow,begin,end,period};
}

