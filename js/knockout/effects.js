// Varsler tegnes på banen i de samme koordinater som de fysiske hændelser.
const StageEffects = (() => {
  const tau=Math.PI*2;
  const {sin,cos}=Math;
  function circle(c,x,y,r,color) {
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
  }
  function glow(c,x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+"00");
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function line(c,x,y,x2,y2,w,color){
    c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function ring(c,x,y,r,ry,w,color) {
    c.beginPath();c.ellipse(x,y,r,ry,0,0,tau);
    c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }

  function ball(c,orb,still) {
    const t=orb.age, x=orb.x,y=orb.y,r=orb.radius;
    if(t<105){
      const u=t/105;
      c.save();c.translate(x,y);
      c.fillStyle="#ff4f1645";c.beginPath();c.ellipse(0,0,r,18,0,0,tau);c.fill();
      ring(c,0,0,r,18,5,"#b2290c");ring(c,0,0,r,18,2,"#fff196");
      ring(c,0,0,r*(1-u),18*(1-u),3,"#fff9b4");
      for(const s of [-1,1]){
        line(c,s*r,-20,s*r,3,4,"#ff4e10");
        line(c,s*r,-20,s*r,3,1,"white");
      }
      c.restore();
      const f=Math.min(1,t/80);
      const bx=440+(x-440)*f;
      const by=214+(y-214)*f*f-140*sin(Math.PI*f)
        -(t>80 ? Math.sin(Math.PI*(t-80)/25)*76 : 0);
      if(!still)for(let i=1;i<=8;i++){
        const p=Math.max(0,f-i*.014);
        glow(c,440+(x-440)*p,214+(y-214)*p*p-140*sin(Math.PI*p),29-i*2,"#ffac0074");
      }
      c.save();c.translate(bx,by-23);
      c.scale(.55+u*.58,.55+u*.58);
      glow(c,0,0,64,"#ffe727ef");
      const g=c.createRadialGradient(-7,-12,1,1,2,23);
      ["#ffffbb","#ffc426","#ff6f00","#c22900","#ffe559"].forEach((col,i)=>g.addColorStop(i/4,col));
      circle(c,0,0,23,g);ring(c,0,0,23,23,1.8,"#75300b");
      for (let j=0;j<4;j++){
        c.rotate(Math.PI/2);c.beginPath();
        for(let i=0;i<10;i++){
          const a=i*Math.PI/5, d=i%2?2:5;
          c.lineTo(8+sin(a)*d,-cos(a)*d);
        }
        c.closePath();c.fillStyle="#b61706";c.fill();
      }
      circle(c,-10,-14,3,"#fffbd9");c.restore();
    }else{
      const k=(t-105)/37;
      c.save();c.translate(x,y);c.globalAlpha=1-k;
      glow(c,0,-22,r*1.35,"#ffe66cf5");
      for(let j=0;j<24;j++){
        const angle=j*2.39, d=r*(.23+Math.sqrt(k))*(.8+.22*sin(j*77));
        const dx=d*cos(angle),dy=d*sin(angle)*.68;
        line(c,dx*k,dy*k,dx,dy,5*(1-k),"#ff6921");
        line(c,dx*k,dy*k,dx,dy,2*(1-k),"#fff5b4");
      }
      ring(c,0,0,r*Math.sqrt(k),r*Math.sqrt(k)*.76,9*(1-k),"#fff5a2");
      ring(c,0,0,r*(.5+k),r*.16*(.5+k),5,"#ffad18");c.restore();
    }
  }

  function wind(c,e,still) {
    const u=e.jet;
    if(u===undefined || u<-.1 || u>1.8)return;
    c.save();
    if(e.direction<0){c.translate(1280,0);c.scale(-1,1)}
    if(e.wind && !still){
      c.globalAlpha=Math.abs(e.wind)/3.65;
      for(let i=0;i<35;i++){
        const x=(i*163.2+e.clock*(12+i%9))%1640-260;
        const y=120+(i*137)%490;
        line(c,x,y,x+72+(i%6)*29,y-7,1+i%3,"#dbfaffaa");
      }
    }
    c.globalAlpha=1;
    c.translate(-220+u*1720,347-134*u+42*sin(4*u));
    c.rotate(-.08);c.scale(1.34,1.34);
    const jet=(shape,fill,edge="#18223c")=>{
      const p=new Path2D(shape);c.fillStyle=fill;c.fill(p);
      c.lineWidth=1.6;c.strokeStyle=edge;c.stroke(p);
    };
    glow(c,-67,2,56,"#56dfffeb");
    jet("M-61 -5L-227 4L-61 7Z","#4ecbffa6","#effbff64");
    jet("M-62 -3L-130 3L-62 6Z","#fff9b8","#f4ffff");
    jet("M-55 0L-82 -39L-67 -38L-30 -8L-11 -7L23 -14L63 -6L99 3L69 9L-8 12L-69 6Z","#394972");
    jet("M-47 -5L14 -13L53 -5L90 2L22 2L-46 5Z","#8ca4bc");
    jet("M4 -10Q23 -29 48 -8L52 -5L10 -6Z","#172b48");
    line(c,27,-16,39,-13,2,"#74e3ff");
    jet("M-11 0L-56 39L-43 39L36 4L43 1Z","#6583a3");
    jet("M-32 22L17 4L-14 3Z","#243353");
    line(c,-72,-33,-56,-19,3,"#ff7444");glow(c,-47,37,8,"#ff2716");c.restore();
  }

  // Rotér de to forudtegnede portalringe uden at ændre deres hitbokse.
  function gate(c,x,y,k,t,dir) {
    const atlas=KnockoutArenas.mirrorAtlas;
    if(!atlas?.naturalWidth) return;
    c.save();
    c.translate(x,y);
    c.scale(.48*dir*k,k);
    if(t) c.rotate(t*.031);
    c.drawImage(atlas,dir>0?259:505,746,240,240,-120,-120,240,240);
    c.restore();
  }

  function paint(c,e,still) {
    c.save();
    if(e.orb)ball(c,e.orb,still);
    if(e.id==="sky-carrier")wind(c,e,still);
    if(e.low) {
      for(let j=0;j<28;j++){
        const x=(j*337)%1280,y=680-((still?0:e.clock*2.3)+j*163)%920;
        line(c,x-6,y+7,x,y,2,"#7ceaffac");line(c,x,y,x+6,y+7,2,"#7ceaffac");
      }
    }
    if(e.gateSize){
      gate(c,e.leftGate,e.gateY,e.gateSize,still?0:e.clock,1);
      gate(c,e.rightGate,e.gateY,e.gateSize,still?0:e.clock,-1);
    }
    for(const f of e.flashes)glow(c,f.x,f.y,95-f.age*4,"#fff6b8eb");
    c.restore();
  }
  return {paint};
})();
