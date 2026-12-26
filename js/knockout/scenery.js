// Baggrunden fortsætter over arenaen ved dobbelthop. Enheder her er 832 × 468.
const StageScenery = (() => {
  const tau=Math.PI*2;
  const px=832/1280;
  // Mal den ekstra himmel én gang per bane. Spillets originale baner er intakte.
  function sky(c,img,stage) {
    const n=stage.knockout;
    c.save();
    c.translate(0,stage.down);
    const hue=["#0383ef","#100d3d","#9f709c"][n];
    const g=c.createLinearGradient(0,-400,0,0);
    g.addColorStop(0,["#07173c","#060519","#171545"][n]);
    g.addColorStop(1,hue);
    c.fillStyle=g;c.fillRect(0,-600,832,601);
    if(n===1){
      for(let j=0;j<320;j++){
        c.fillStyle=j%3?"#d2daff93":"#dedefe44";
        c.fillRect((j*301.3)%832,-(j*j*5.39)%510,j%7?1:2,1.35);
      }
    }
    if(n===1){
      // Brug stjernehimlen omkring planeten som baggrund for den nye bue.
      c.save();
      c.scale(1,-1);
      for(let x=0;x<832;x+=416)c.drawImage(img,0,0,416,90,x,0,416,90);
      const fade=c.createLinearGradient(0,0,0,90);
      fade.addColorStop(0,hue+"00");fade.addColorStop(1,"#0e0b35");
      c.fillStyle=fade;c.fillRect(0,0,832,91);
      c.restore();
      c.save();c.beginPath();c.arc(570,131,165.5,0,tau);c.clip();
      c.scale(1,-1); c.drawImage(img,0,0,832,58,0,0,832,58);
      c.restore();
      c.beginPath();c.arc(570,131,165.5,-2.225,-.915);
      c.lineWidth=1;c.strokeStyle="#d3bcfe";c.stroke();
    }
    c.drawImage(img,0,0,832,468);
    if(n!==1){
      const blend=c.createLinearGradient(0,-330,0,n===0?36:22);
      blend.addColorStop(0,n===0?"#08255f":"#31214c");
      blend.addColorStop(.88,hue);
      blend.addColorStop(1,hue+"00");
      c.fillStyle=blend;c.fillRect(0,-330,832,370);
    }
    c.restore();
  }

  function platforms(c,img,e){
    const main=e.original[0];
    // De tre platforme er gemt uden baggrund under byens udsnit i mirror-atlas.webp.
    const width=(main.right-main.left)*px/491;
    c.drawImage(img,2,579,506,158,main.left*px-8*width,main.y*px-12,506*width,158);
    if(e.sudden){
      for(const edge of [main.left,main.right]){
        const x=edge*px, y=main.y*px;
        c.fillStyle="#ffb24c";
        c.fillRect(x-2,y-8,4,26);
        for(let i=0;i<11;i++){
          const p=(e.clock/55+i*.35)%1;
          c.save(); c.translate(x+Math.sin(i*12)*p*40,y+p*104);
          c.rotate(i+p*7);c.fillStyle=i%3?"#42263c":"#ffd064";
          c.fillRect(-4,-4,8*(1-p),13*(1-p));c.restore();
        }
      }
    }
    for (let i=0;i<2;i++) {
      const p=e.original[1+i];
      if(!e.platforms.includes(p)){
        if(!e.sudden && e.clock%342>305){
          c.strokeStyle="#ffe794d9";c.lineWidth=2;c.setLineDash([6,6]);
          c.beginPath();c.moveTo(p.left*px,p.y*px);c.lineTo(p.right*px,p.y*px);c.stroke();c.setLineDash([]);
        }
        continue;
      }
      c.save();c.translate(p.left*px,p.y*px);
      c.globalAlpha=.35+.65*(e.fade??1);
      if(i===0) c.drawImage(img,525,579,142,71,-4,-8,142,71);
      else c.drawImage(img,681,579,144,70,-8,-11,144,70);
      c.restore();
      if(e.fade<1) {
        c.fillStyle="#ff6526";c.fillRect(p.left*px,p.y*px-7,(p.right-p.left)*px,3);
      }
    }
  }
  return {sky, platforms};
})();
