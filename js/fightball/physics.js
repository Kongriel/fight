// Fixed 60 Hz. All distances are in the same 1280 × 720 world as the fighters.
const BallPhysics = (() => {
  const width=1280, floor=560, line=144, bar=348, radius=36, gravity=.39;
  const bound=(a,l,h)=>Math.max(l,Math.min(h,a));
  function serve(){
    return {x:640,y:215,vx:0,vy:1,angle:0,spin:0,heat:0,last:null,
      goal:-1,stuck:0,trail:[],contacts:new Map(),burst:null};
  }
  function kick(b,owner,vx,vy,color,force=10){
    b.vx=vx; b.vy=vy; b.last=owner;
    b.spin=vx*.024;
    b.heat=force;
    b.burst={x:b.x,y:b.y,color,age:0};
    b.contacts.set(owner,6);
  }
  function body(b,f){
    const cx=f.position.x+f.width/2, bottom=f.position.y+f.height;
    const dx=b.x-cx, side=Math.sign(dx)||f.facing;
    const guarding=f.guard.active && side===f.facing;
    const half=guarding?44:23;
    const nearestX=bound(dx,-half,half);
    const nearestY=bound(b.y,bottom-148,bottom-1);
    const ax=dx-nearestX,ay=b.y-nearestY;
    const d=Math.hypot(ax,ay);
    if(d>=radius)return false;
    const nx=d?ax/d:side,ny=d?ay/d:0;
    const fx=bound(f.velocity.x,-6,6), fy=f.velocity.y;
    // A hit is an impulse, not a continuous acceleration while touching.
    if((b.vx-fx)*nx+(b.vy-fy)*ny>=0 && d>0)return false;
    if(guarding){
      kick(b,f,side*bound(Math.abs(b.vx)*1.12+7,13,25),-6,"#92ffff",16);
    }else if(ny<-.32){
      const dir=Math.abs(fx)>1?Math.sign(fx):f.facing;
      const rising=fy<0;
      kick(b,f,dir*(rising?10:5)+fx*.96+nx*3,
        -bound(Math.abs(b.vy)*.55+Math.max(0,-fy)*.68+3,5,16),"#ffda56",rising?13:5);
    }else if(ny>.35){
      kick(b,f,b.vx*.6+fx*.6+side*2,Math.max(7,fy+4),"#ffffff",6);
    }else{
      const moving=Math.max(0,side*fx);
      const speed=bound(Math.abs(b.vx)*.48+moving*1.17,1.8,14);
      kick(b,f,side*speed,bound(b.vy*.5-(moving?2.7:1.6),-10,6),"#ffffff",3);
    }
    // Never push a ball through the goal line by depenetration alone.
    b.x+=nx*Math.min(radius-d,7); b.y+=ny*Math.min(radius-d,7);
    return true;
  }
  function frame(b){
    if(b.y<radius+10){b.y=radius+10;b.vy=Math.abs(b.vy)*.84}
    if(b.y>floor-radius){
      b.y=floor-radius;
      b.vy=Math.abs(b.vy)<1.9?0:-Math.abs(b.vy)*.72;
      b.vx*=.983;
    }
    const sign=b.x<width/2?1:-1;
    const u=sign>0?b.x:width-b.x;
    const dy=b.y-bar;
    // Round crossbar and solid roof. A ball on top rolls back onto the pitch.
    const dx=Math.max(0,u-line),dist=Math.hypot(dx,dy);
    if(dist<radius+8){
      const nx=dist?dx/dist:1,ny=dist?dy/dist:0;
      b.x+=sign*nx*(radius+8-dist); b.y+=ny*(radius+8-dist);
      const dot=b.vx*sign*nx+b.vy*ny;
      if(dot<0){b.vx-=1.85*dot*nx*sign;b.vy-=1.85*dot*ny}
      if(u<=line && ny<0) b.vx=sign*Math.max(4,b.vx*sign);
    }
    if(u<radius){b.x=sign>0?radius:width-radius;b.vx=sign*Math.abs(b.vx)*.88}
    if(u<=line-radius && b.y>bar+radius) b.goal=sign>0?1:0;
  }
  function step(b,players){
    if(b.goal!==-1)return b.goal;
    if(b.burst && ++b.burst.age>13)b.burst=null;
    for(const [f,t] of b.contacts) if(t<=1)b.contacts.delete(f);else b.contacts.set(f,t-1);
    b.trail.unshift({x:b.x,y:b.y}); if(b.trail.length>10)b.trail.pop();
    if(b.heat>0)b.heat--;
    b.vy+=gravity;
    b.vx*=.997;
    // Four short steps also catch the fastest shots against a jumping head.
    for(let i=0;i<4;i++){
      b.x+=b.vx/4; b.y+=b.vy/4;
      for(const f of players) if(!b.contacts.has(f))body(b,f);
      frame(b);
      if(b.goal!==-1)return b.goal;
    }
    b.spin=b.spin*.86+b.vx/radius*.14; b.angle+=b.spin;
    // A contested ball trapped between two bodies pops up, never teleports.
    const pinched=players.length===2 && players.every(f=>Math.abs(f.position.x+f.width/2-b.x)<77 &&
      Math.abs(f.position.y+f.height-b.y)<133);
    b.stuck=pinched?b.stuck+1:0;
    if(b.stuck>13){
      b.vy=-15;b.vx*=.3;b.stuck=0;
      players.forEach(p=>b.contacts.set(p,10));
    }
    return -1;
  }
  return {serve,kick,step,width,floor,line,bar,radius,gravity};
})();
