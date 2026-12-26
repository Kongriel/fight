// Alle tider er simulationstrin (60 per sekund). Kun aktive kampe tæller.
const StageEvents = (() => {
  const hz = 60;
  const clamp01 = n => Math.max(0, Math.min(1, n));
  const unit = 1280 / 832;
  const center = f => f.position.x + f.width / 2;
  const feet = f => f.position.y + f.height;

  function create(stage, floors) {
    return {
      id: stage.id, clock: 0, message: "", wind: 0, gravity: 1,
      original: floors.slice(), platforms: floors.slice(),
      portals: false, flashes: [], orb: null, collapse: 0, sudden: false,
      leftGate: 174 * unit, rightGate: 658 * unit, gateY: 215 * unit
    };
  }

  function space(e) {
    const t = e.clock % (11 * hz);
    e.low = t >= 150 && t < 408;
    e.gravity = e.low ? .41 : 1;
    e.message = e.low ? "LAV TYNGDEKRAFT  ·  " + Math.ceil((408-t)/hz) + " s"
      : t >= 78 && t < 150 ? "SNART VÆGTLØS" : "";
  }

  function carrier(e) {
    const t = e.clock % 510;
    e.direction = Math.floor(e.clock/510) % 2 ? 1 : -1;
    e.jet = (t-132)/75;
    e.wind = t > 165 && t < 250 ? e.direction * 3.65 * Math.sin(Math.PI * (t-165)/85) : 0;
    const hint = t < 165 ? "KAMPFLY" : "VINDSTØD";
    e.message = t < 75 || t >= 250 ? "" : e.direction > 0 ? hint + "  →→" : "←←  " + hint;
  }

  function temple(e, fighters, blast) {
    const t = e.clock % 474;
    if (t === 100) {
      // Sigt på den, der kontrollerer midten. Lås målet før kuglen affyres.
      const [a,b] = fighters;
      const da = Math.abs(center(a)-640), db = Math.abs(center(b)-640);
      const target = Math.abs(da-db)<1 ? fighters[Math.floor(e.clock/474)%2] : da<db ? a : b;
      const x = Math.max(275, Math.min(1005,center(target)));
      e.orb = { x, y:e.original[0].y, radius:178, age:0 };
    }
    const orb = e.orb;
    if (!orb) return;
    orb.age = t - 100;
    e.message = orb.age<105 ? "DRAGEKUGLE" : "";
    if (orb.age === 105) {
      for (const f of fighters) {
        const dx = center(f)-orb.x;
        const dy = feet(f)-orb.y;
        if (dy >= -110 && dy <= 65 && Math.hypot(dx, dy) < orb.radius) {
          blast(f,Math.sign(dx) || Math.sign(orb.x-640) || 1);
        }
      }
    }
    if (orb.age>=142) e.orb=null;
  }

  function mirror(e, wins) {
    const t = e.clock;
    const main = e.original[0];
    const overtime = t - (wins[0]===1 && wins[1]===1 ? 0 : 25*hz);
    if (overtime>=0) {
      e.sudden = true;
      e.collapse = clamp01((overtime-120)/720);
      e.portals = false;
      e.gateSize = 0;
      e.fade = clamp01(1-overtime/90);
      if (overtime>=90) e.platforms.length = 1;
      const inset = 307*e.collapse;
      main.left = 170*unit + inset;
      main.right = 661*unit - inset;
      e.message = overtime<120 ? "SUDDEN DEATH" : "DIMENSIONEN KOLLAPSER";
      return;
    }
    const cycle = t % 624;
    e.gateSize = clamp01(Math.min((cycle-88)/45, (498-cycle)/45));
    e.portals = e.gateSize===1;
    // Tidligt varsel, derefter er både grafik og kollision slået fra.
    const phase = t % 342;
    e.fade = clamp01((270-phase)/60);
    e.platforms.length = 1;
    if (phase<270) {
      e.platforms.push(e.original[1], e.original[2]);
    } else if (phase===270) {
      const layout = (Math.floor(t/342)+1)%3;
      const next = [
        [[80,210,262],[612,741,294]],
        [[221,351,244],[497,626,265]],
        [[105,235,287],[577,706,244]]
      ][layout];
      next.forEach(([l,r,y],i) => Object.assign(e.original[i+1],
        {left:l*unit, right:r*unit, y:y*unit}));
    }
    e.message = phase>=210 && phase<270 ? "PLATFORME FORSVINDER"
      : e.portals ? "HOP I EN PORTAL" : e.gateSize>0 ? "PORTALER" : "";
  }

  function step(e, fighters, wins, blast) {
    ++e.clock;
    e.message="";
    if(e.flashes.length) e.flashes=e.flashes.filter(f=>++f.age<19);
    switch (e.id) {
      case "zero-gravity": return space(e);
      case "sky-carrier": return carrier(e);
      case "sky-temple": return temple(e,fighters,blast);
      case "mirror-dimension": return mirror(e,wins);
    }
  }

  // Kun et aktivt hop åbner passagen. Almindelig knockback går ikke gennem en portal.
  function teleport(e, f, state) {
    if (!e.portals || !state.leaping || e.clock < state.lock) return;
    const y = feet(f) - 74;
    if (Math.abs(y-e.gateY) > 85) return;
    for (const side of [-1,1]) {
      const from = side<0 ? e.leftGate : e.rightGate;
      if (Math.abs(center(f)-from)>40) continue;
      const to = side<0 ? e.rightGate : e.leftGate;
      // Den modsatte port ligger næsten på kanten. Sigt efter det faste gulv.
      const main = e.platforms[0];
      const inset = f.width/2 + 80;
      f.position.x = (side<0 ? main.right-inset : main.left+inset) - f.width/2;
      state.exit = side;
      state.lock = e.clock + 52;
      state.leaping = false;
      e.flashes.push({x:from,y,age:0},{x:to,y,age:0});
      return;
    }
  }
  return {create,step,teleport};
})();
