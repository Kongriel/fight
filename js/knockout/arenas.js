// Koordinater måles på det oprindelige 832 × 468 banebillede.
// Hver flade er [venstre, højre, fodlinje]. Startpunkter er [x, flade].
const KnockoutArenas = (() => {
  const root = "./img/knockout/";
  const list = [
    {id:"sky-temple", down:104, hint:"Undvig dragekuglens eksplosion i den markerede zone.", name:"Sky Temple", sprite:"shenron",
     floors:[[130,706,262],[123,249,178],[572,694,203]], spawn:[[295,0],[537,0]]},
    {id:"zero-gravity", down:99, hint:"Udnyt lav tyngdekraft til ekstra høje hop.", name:"Zero Gravity", sprite:"creature",
     floors:[[41,361,247],[465,774,280],[301,531,154]], spawn:[[217,0],[615,1]]},
    {id:"sky-carrier", down:129, hint:"Hold øje med kampflyet, og gå imod vinden.", name:"Sky Carrier",
     floors:[[112,739,238],[130,297,146],[560,731,158]], spawn:[[287,0],[545,0]]},
    {id:"mirror-dimension", down:140, hint:"Hop gennem portalerne. Banen kollapser ved 1–1 eller efter 25 s.", name:"Mirror Dimension", atlas:"mirror-atlas",
     floors:[[170,661,224],[80,210,122],[612,741,154]], spawn:[[330,0],[502,0]]}
  ].map((stage,i)=>({...stage, knockout:i, src:root+stage.id+"-preview.webp"}));

  // Kun den valgte bane henter de animerede lag. Gem sidste billede mellem opdateringer.
  const images = new Map();
  function load(id) {
    if (!images.has(id)) {
      const img = new Image();
      img.decoding = "async";
      img.fetchPriority = "high";
      img.src = root + id + ".webp";
      img.decode?.().catch(()=>{});
      images.set(id,img);
    }
    return images.get(id);
  }
  function prepare(stage) {
    if (stage.knockout == null) return;
    load(stage.atlas || stage.id);
    if (stage.sprite) load(stage.sprite);
  }
  // Et højt baggrundslag giver plads til kameraet. Animation gengives ved 20 Hz.
  // Opret først store lærreder, når en Knockout-bane vises.
  function layer(w,h) {
    const element=document.createElement("canvas");
    element.width=w; element.height=h;
    return element;
  }
  let cache, sky;
  const pad=524, ratio=1024/832;
  let previous=null, last=-1;

  // Niveau, platforme, gæstefigur og portaler deler én tekstur.
  // Uden zoom er det første udsnit præcis 1024 × 576 på standardskærmen.
  function mirrorStage(ctx,atlas,events,tick,still,zoom) {
    if (zoom<1) {
      ctx.fillStyle="#090d22";
      ctx.fillRect(-832,-950,2496,1500);
      ctx.drawImage(atlas,0,575,1024,1,0,468,832,106);
      ctx.fillStyle="#7488ac80";
      ctx.fillRect(-2,-950,2,1500);
      ctx.fillRect(832,-950,2,1500);
    }
    ctx.drawImage(atlas,0,0,1024,576,0,0,832,468);
    const bob=still ? 0 : 3*Math.sin(tick*Math.PI/146);
    ctx.drawImage(atlas,2,743,250,250,290,36+bob,250,250);
    StageScenery.platforms(ctx,atlas,events);
  }

  function paint(ctx, stage, tick, still, fallback, events, zoom) {
    const bg=load(stage.atlas || stage.id);
    const sprite=stage.sprite && load(stage.sprite);
    const ready=bg.naturalWidth && (!sprite || sprite.naturalWidth);
    const step=still ? 0 : Math.floor(tick/3);
    const mirror=stage.knockout===3;
    ctx.save();
    ctx.scale(1280/832,1280/832);
    if (!ready) {
      ctx.fillStyle="#101128"; ctx.fillRect(-832,-950,2496,1500);
      if (fallback.naturalWidth) ctx.drawImage(fallback,0,0,832,468);
      ctx.restore();
      return;
    }
    if(mirror){
      mirrorStage(ctx,bg,events,tick,still,zoom);
      ctx.restore();
      return;
    }
    if (!cache) cache=layer(1024,1200);
    if (previous!==stage) {
      last=-1;
      if (!sky) sky=layer(1024,1200);
      const s=sky.getContext("2d");
      s.save();s.translate(0,pad);s.scale(ratio,ratio);
      StageScenery.sky(s,bg,stage);s.restore();
      previous=stage;
    }
    if (last!==step) {
      const g=cache.getContext("2d");
      g.save();
      if(last===-1) g.drawImage(sky,0,0);
      else {
        // Opdatér kun det udsnit, hvor baggrundsfiguren kan bevæge sig.
        const h=[260,373,248][stage.knockout];
        g.drawImage(sky,0,pad,1024,h*ratio,0,pad,1024,h*ratio);
      }
      g.translate(0,pad);g.scale(ratio,ratio);
      g.translate(0,[48,99,51][stage.knockout]);
      drawKnockoutLayer(g,sprite,stage.knockout,step/20,832,468,events);
      g.restore();
      last=step;
    }
    const top=-pad/ratio;
    if(zoom<.99999){
      ctx.fillStyle="#080921"; ctx.fillRect(-832,-950,2496,1500);
      // Vis kun himmel ved siderne. Spejlede platforme ligner landingssteder.
      const side=Math.min(832,Math.ceil(416*(1/zoom-1)));
      for(const dir of [-1,1]){
        ctx.save();
        ctx.translate(dir<0?0:832,0);ctx.scale(dir,1);
        ctx.drawImage(cache,dir<0?0:989,0,35,1200,0,top,side,549.25-top);
        const shade=ctx.createLinearGradient(0,0,side,0);
        shade.addColorStop(0,"#080921ac");
        shade.addColorStop(1,"#080921fa");
        ctx.fillStyle=shade;ctx.fillRect(0,-950,side,1500);
        ctx.fillStyle="#8abfff96";ctx.fillRect(0,-950,2,1500);
        ctx.restore();
      }
    }
    if(zoom===1) ctx.drawImage(cache,0,pad,1024,576,0,0,832,468);
    else ctx.drawImage(cache,0,top,832,549.25-top);
    ctx.restore();
  }
  return {list,prepare,paint,get mirrorAtlas(){return images.get("mirror-atlas")}};
})();
