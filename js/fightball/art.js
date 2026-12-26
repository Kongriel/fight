const FightballArt=(()=>{
  const {width,floor,line,bar,radius}=BallPhysics;
  const colors=["#ffda63","#55fffb","#ff963f"];
  // Draw the net and side supports once. The front rim stays separate from the ball.
  const nets=[];
  function goal(id){
    if(nets[id])return nets[id];
    const sheet=document.createElement("canvas");
    sheet.width=352; sheet.height=504;
    const g=sheet.getContext("2d"); g.scale(2,2); g.translate(0,20);
    const hi=colors[id], h=floor-bar;
    const steel=g.createLinearGradient(0,0,0,h);
    ["#fff",id===2?"#ffd022":id===1?"#aefafa":"#eff3ff",id===2?"#cd6704":"#697a9b","#fff"].forEach((col,i)=>steel.addColorStop(i/3,col));
    const net=new Path2D('M4 212 L55 28 Q62 0 101 0 L144 0 L144 212 Z');
    g.save();g.clip(net);
    g.fillStyle=["#0a1a46a1","#00374ad6","#200f17af"][id];g.fillRect(0,0,line,h);
    g.strokeStyle=["#ffffffac","#53fdfdc9","#ffe6b897"][id];g.lineWidth=1.6;
    g.beginPath();
    if(id===1){
      for(let j=0;j<15;j++)for(let i=0;i<10;i++){
        const x=i*18+(j%2)*9,y=15*j;
        g.moveTo(x-9,y-5);g.lineTo(x,y-10);g.lineTo(x+9,y-5);g.lineTo(x+9,y+5);
      }
    }else{
      for(let x=-280;x<430;x+=id===2?26:18){
        for(const slope of [-1,1]){
          g.moveTo(x,0);g.lineTo(x+slope*(id===2?148:98),h);
        }
      }
    }
    g.stroke();g.restore();
    g.lineJoin=g.lineCap="round";
    for(const [w,col] of [[17,"#091431"],[12,steel],[4,id===2?"#ffdb3d":"#fff"]]){
      g.strokeStyle=col;g.lineWidth=w;g.stroke(net);
    }
    g.shadowColor=hi;g.shadowBlur=15;g.fillStyle=hi;
    g.fillRect(13,h-8,120,4);g.fillRect(line-3,13,5,h-27);
    g.shadowBlur=0;
    for(const y of [0,h]){
      g.fillStyle="#10172e";g.fillRect(line-11,y-9,22,18);
      g.fillStyle=hi;g.fillRect(line-9,y-7,18,14);
      g.fillStyle="#fff";g.fillRect(line-6,y-5,10,3);
    }
    if(id===2)for(const y of [19,99,194]){g.fillStyle="#141824";g.fillRect(line-7,y,14,9)}
    nets[id]=sheet;
    return sheet;
  }
  function background(c,scene,players){
    const {index,plate,net}=scene;
    c.scale(.8,.8);
    c.fillStyle="#121634";c.fillRect(0,0,1280,720);
    if(plate.naturalWidth){
      // Align the centre spot and both post feet for all three art plates.
      c.drawImage(plate,0,0,width,[720,762,732][index]);
    }else{
      c.fillStyle="#223959";c.fillRect(0,floor,width,720-floor);
      c.fillStyle="#8bbecf";c.fillRect(0,floor,width,3);
    }
    // Keep silhouettes readable over the stands.
    c.fillStyle=index===0?"#08093433":"#0809271c";c.fillRect(0,0,1280,720);
    for(const sign of [1,-1]){
      c.save();c.translate(sign===1?0:width,bar-20);c.scale(sign,1);
      c.drawImage(net,0,0,176,252);c.restore();
    }
    for(const f of players){
      c.fillStyle="#08091d72";c.beginPath();
      c.ellipse(mid(f),floor+2,37,6,0,0,Math.PI*2);c.fill();
    }
  }
  function drawBall(c,b,texture,still){
    const {x,y,angle,heat,burst}=b;
    c.save();
    c.fillStyle="#07091a70";c.beginPath();
    c.ellipse(x,floor+1,36,6,0,0,Math.PI*2);c.fill();
    if(!still && heat>3){
      const trail=b.trail;
      for(let i=trail.length-1;i>=0;i--){
        const t=(10-i)/10;
        c.fillStyle=burst?.color||"#ffe56f";c.globalAlpha=.4*t;
        c.beginPath();c.arc(trail[i].x,trail[i].y,t*radius,0,Math.PI*2);c.fill();
      }
      c.globalAlpha=1;
    }
    if(burst && !still){
      c.strokeStyle=burst.color;c.lineWidth=4;
      c.globalAlpha=1-burst.age/14;
      c.beginPath();c.arc(burst.x,burst.y,radius+burst.age*3,0,Math.PI*2);c.stroke();
      c.globalAlpha=1;
    }
    c.translate(x,y);c.rotate(angle);
    c.fillStyle="#fff";c.strokeStyle="#12132a";c.lineWidth=4;
    c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();c.stroke();
    if(texture.naturalWidth)c.drawImage(texture,-radius,-radius,2*radius,2*radius);
    c.restore();
  }
  function hud(c,wins,players){
    c.save();c.textBaseline="middle";c.textAlign="center";
    for(let i=0;i<2;i++){
      const sign=i?-1:1, x=512-sign*125;
      c.fillStyle="#0a112af5";c.fillRect(x-108,13,216,39);
      c.fillStyle=i?"#ff755c":"#54ddff";c.fillRect(x-108,51,216,4);
      c.font="italic 900 16px Arial";c.fillStyle="#fff";
      c.fillText(names[roster.indexOf(players[i])].toUpperCase()+"  ·  "+(i?"AI":"DU"),x-sign*16,33,145);
      c.fillStyle=i?"#ff8261":"#59e6ff";c.font="900 29px Arial";
      c.fillText(wins[i],x+sign*79,34);
      for(let j=0;j<2;j++){
        c.fillStyle=j<Knockout.data(players[i]).jumps?"#fff":"#64748b";
        c.beginPath();c.arc(x-sign*96,27+12*j,3.8,0,Math.PI*2);c.fill();
      }
    }
    c.fillStyle="#ffda54";c.fillRect(491,13,42,42);
    c.fillStyle="#0f1427";c.font="900 24px Arial";c.fillText("–",512,32);
    c.fillStyle="#0a112add";c.fillRect(456,54,112,21);
    c.fillStyle="#fff";c.font="italic 900 13px Arial";c.fillText("FØRST TIL 5",512,65);
    c.restore();
  }
  function celebration(c,scene,b,age,still){
    const dir=b.goal?1:-1, x=b.goal?95:1185;
    const t=Math.min(1,age/90);
    c.save();
    if(!still){
      c.globalAlpha=1-t;
      const palette=[["#fff","#ffcf30","#ceaaff"],["#69fdfd","#99beff","#fff"],["#ff4f91","#45faff","#ffe242"]][scene.index];
      for(let i=0;i<74;i++){
        const a=i*2.39,q=t*(100+i%7*48);
        c.fillStyle=palette[i%3];
        c.save();
        if(scene.index===0){
          c.translate((i*179+age*Math.cos(a)*2+1280)%1280,(i*57+age*5)%800-45);
          c.rotate(a+t*18);c.fillRect(-6,-3,13,7);
        }else if(scene.index===1){
          c.translate(x+dir*(q+Math.sin(a+t*6)*80),530-(q*2.2+i%4*22));
          c.strokeStyle=palette[i%3];c.lineWidth=2;
          c.beginPath();c.arc(0,0,3+i%15,0,Math.PI*2);c.stroke();
        }else{
          c.translate(x+dir*(Math.cos(a)*q+q*.5),430+Math.sin(a)*q*.75);
          c.rotate(a);c.fillRect(-4,-3,12+(i%6)*7,4+(i%11));
        }
        c.restore();
      }
      if(scene.index===1){
        // A tentacle sweeps down the inside of the viewing dome.
        c.save();c.translate(x,120);c.scale(dir,1);
        c.translate(0,-360*(1-Math.sin(Math.PI*t)));
        c.beginPath();c.moveTo(100,-175);c.bezierCurveTo(45,180,385,98,200,290);
        c.bezierCurveTo(285,128,-25,220,-25,-175);c.closePath();
        c.fillStyle="#38277e";c.fill();c.strokeStyle="#38d7e3";c.lineWidth=5;c.stroke();
        c.fillStyle="#ed95ff";
        for(let i=0;i<8;i++){c.beginPath();c.ellipse(82+22*i,72+i*16,14-i,9-i*.5,.6,0,7);c.fill()}
        c.restore();
      }
    }
    c.restore();
  }
  return {goal,background,drawBall,hud,celebration};
})();
