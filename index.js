const canvas = { width: 1024, height: 576 };

const screenCanvas = document.querySelector("canvas");
let c = screenCanvas.getContext("2d");

screenCanvas.width = canvas.width;
screenCanvas.height = canvas.height;

c.imageSmoothingQuality = "low";

const fps = 60;
const ground = 330;
const gravity = 0.7 * 0.77;

const clock = document.querySelector("#timer");
const result = document.querySelector("#displayText");

// =====================================================
// HUD
// =====================================================

document.querySelector("#hud").style.padding = "8px 60px";

// Én samlet pulje. De øverste 50 point er skjold, resten er liv.
const maxLife = 100;
const maxShield = 50;
const startingHealth = maxLife + maxShield;

for (const bar of document.querySelectorAll(".health")) {
  Object.assign(bar.style, {
    height: "20px",
    borderWidth: "2px",
    background: "#210f1b",
  });
}

function makeHealthMeter(id, label) {
  const life = document.querySelector(id);
  const shield = document.createElement("div");
  Object.assign(life.style, {
    background: "linear-gradient(#ff6565, #ef282e 35%, #c61124 85%, #a70f21)",
  });
  Object.assign(shield.style, {
    height: "100%",
    marginLeft: id === "#playerHealth" ? "auto" : "0",
    background: "repeating-linear-gradient(115deg, #ffffff15 0 5px, transparent 5px 11px), linear-gradient(#e2e5e9, #aaafb7 32%, #818893 85%, #5f6470)",
  });
  life.append(shield);
  life.setAttribute("role", "meter");
  life.setAttribute("aria-label", label);
  life.setAttribute("aria-valuemin", "0");
  life.setAttribute("aria-valuemax", startingHealth);
  return { life, shield };
}
const humanMeter = makeHealthMeter("#playerHealth", "Dit liv og skjold");
const botMeter = makeHealthMeter("#enemyHealth", "Modstanderens liv og skjold");

Object.assign(clock.style, {
  width: "68px",
  height: "30px",
  borderWidth: "2px",
  fontSize: "13px",
});

// =====================================================
// ANTON
// =====================================================

const ANTON_REACH = 96;

class Anton extends Fighter {
  attack() {
    super.attack();
    const chicken = this.sprites.chicken.image;
    this.useChicken = chicken.complete && chicken.naturalWidth > 0 && Math.random() < 0.2;

    this.framesElapsed = 0;
    this.framesCurrent = 0;

    this.attackBox.offset.x = -ANTON_REACH;
    this.attackBox.width = ANTON_REACH;
  }

  update() {
    const vy = this.velocity.y;

    if (this.image === this.sprites.attack1.image) {
      this.punchFrame = this.framesCurrent;

      const box = this.attackBox;

      if (this.punchFrame === 1) {
        box.offset.y = 27;
        box.height = 43;
      } else if (this.punchFrame === 3) {
        box.offset.y = 24;
        box.height = 45;
      } else if (this.punchFrame === 5) {
        box.offset.y = 12;
        box.height = 51;
      }
    }

    super.update();

    // Langsommere fald med paraplyen

    if (vy >= 0 && this.velocity.y > 0) {
      this.velocity.y = vy + gravity * 0.7 ** 2;
    }
  }

  animateFrames() {
    if (this.image !== this.sprites.attack1.image) {
      return super.animateFrames();
    }

    this.framesElapsed++;

    this.framesCurrent = Math.min(7, Math.floor(this.framesElapsed / 4));

    if (this.framesElapsed >= 32) {
      this.isAttacking = false;
    }
  }

  switchSprite(name) {
    if (this.image === this.sprites.attack1.image && this.framesElapsed < 32 && ["idle", "run", "jump", "fall"].includes(name)) {
      return;
    }

    super.switchSprite(name);
  }

  draw() {
    const img = this.useChicken && this.image === this.sprites.attack1.image
      ? this.sprites.chicken.image
      : this.image;
    if (!img.complete || !img.naturalWidth) return;

    const w = img.naturalWidth / this.framesMax;
    const h = img.naturalHeight;
    const size = 200 * this.scale;

    const hit = img === this.sprites.takeHit.image;

    const lastSpark = hit && this.framesCurrent === 1 && this.framesElapsed % this.framesHold >= 3;

    const cell = lastSpark ? 2 : this.framesCurrent;

    c.drawImage(img, cell * w, 0, w, h, this.position.x - this.offset.x, this.position.y - this.offset.y, (size * w) / h, size);

    // Av! tekst
    if (finished || this.health <= 0) {
      this.avUntil = 0;
      return;
    }

    if (hit) this.avUntil = frame + 12;

    if (!(frame < this.avUntil)) return;

    const left = this.avUntil - frame;

    const x = orbit.active ? mid(this) + this.facing * 28 : clamp(mid(this) + this.facing * 28, 22, canvas.width - 22);

    const y = Math.max(75, this.position.y + 3);

    c.save();

    // Undgå spejlvendt tekst
    if (orbit.active ? this.facing === 1 : c.getTransform().a < 0) {
      c.translate(2 * mid(this), 0);
      c.scale(-1, 1);
    }

    c.globalAlpha = Math.min(1, left / 8);

    fightText("Av!", x, y, 17, 9);

    c.restore();
  }
}

// =====================================================
// BAGGRUND
// =====================================================

const background = new Sprite({
  position: { x: 0, y: 0 },
  imageSrc: "./img/background.png",
});

const shop = new Sprite({
  position: { x: 600, y: 128 },
  imageSrc: "./img/shop.png",
  scale: 2.75,
  framesMax: 6,
});

// =====================================================
// KARAKTERER
// =====================================================

function makeFighter(isAnton) {
  const folder = isAnton ? "Anton" : "samuraiMack";
  const Type = isAnton ? Anton : Fighter;

  const sheet = (file, framesMax) => ({
    imageSrc: "./img/" + folder + "/" + file + ".png",
    framesMax,
  });

  const sprites = {
    idle: sheet("Idle", isAnton ? 4 : 8),
    run: sheet("Run", 8),
    jump: sheet("Jump", 2),
    fall: sheet("Fall", 2),

    attack1: sheet("Attack1", isAnton ? 8 : 6),
    ...(isAnton ? { chicken: sheet("AttackChicken", 8) } : {}),

    takeHit: isAnton ? sheet("Take hit", 3) : sheet("Take Hit - white silhouette", 4),

    death: sheet("Death", isAnton ? 7 : 6),
  };

  const f = new Type({
    position: {
      x: isAnton ? 822.5 : 152.5,
      y: ground,
    },

    velocity: {
      x: 0,
      y: 0,
    },

    ...sprites.idle,

    sprites,

    scale: 2.25,

    offset: {
      x: 193.5,
      y: isAnton ? 135.3 : 126.3,
    },

    attackBox: {
      offset: {
        x: isAnton ? -ANTON_REACH : 90,
        y: 60,
      },

      width: isAnton ? ANTON_REACH : 144,
      height: 45,
    },
  });

  f.width = 45;
  f.hitTop = 15;
  f.facing = isAnton ? -1 : 1;

  if (isAnton) {
    for (const sprite of Object.values(sprites)) {
      checkPath(sprite.image);
    }
  }

  return f;
}

// =====================================================
// KRÜGER – SPRITES, ISLASER OG PSYDUCK
// =====================================================

// Krüger. Alle billedark i mappen vender mod venstre og har én række.
// x og y er fodpunktet i én frame, før skalering.
const krugerPath = "./img/Kruger/";
const laserReach = [0, 0, 0, 146, 230, 230, 0, 0];
const duckImage = new Image();
duckImage.src = krugerPath + "Psyduck.png";
let duck = null, nextDuck = 0;
let nextDragon = 0;
const dragonReach = [0, 0, 0, 141, 174, 160, 0, 0];

class Kruger extends Fighter {
  constructor() {
    const sheet = (file, framesMax, hold, x = 256, y = 352, scale = 0.5) => ({
      imageSrc: krugerPath + file + ".png", framesMax, hold, x, y, scale
    });
    const sprites = {
      idle: sheet("Idle", 8, 10),
      attack1: sheet("Attack1", 8, 5, 388, 263, 0.625),
      attack2: sheet("Attack2", 8, 5),
      attack3: sheet("Attack3", 8, 5, 376, 352),
      victory: sheet("Victory", 10, 5, 192, 352),
      death: sheet("Death", 7, 5)
    };
    super({
      position: { x: 152.5, y: ground }, velocity: { x: 0, y: 0 },
      ...sprites.idle, sprites,
      attackBox: { offset: { x: 0, y: 45 }, width: 0, height: 12 }
    });
    // Disse ark kan lægges ind senere. Indtil da animeres Idle i draw().
    const extra = {
      run: sheet("Run", 8, 4), jump: sheet("Jump", 2, 6),
      fall: sheet("Fall", 2, 6), block: sheet("Block", 4, 4),
      takeHit: sheet("Take hit", 3, 5)
    };
    Object.assign(sprites, extra);
    this.width = 45;
    this.hitTop = 15;
    this.facing = 1;
    this.resetPose();
  }

  resetPose() {
    this.pose = "idle";
    this.image = this.sprites.idle.image;
    this.framesMax = this.sprites.idle.framesMax;
    this.framesCurrent = this.framesElapsed = this.reach = 0;
    this.framesHold = this.sprites.idle.hold;
  }

  get locked() {
    return ["attack1", "attack2", "attack3", "takeHit"].includes(this.pose) &&
      this.framesElapsed < this.framesMax * this.framesHold;
  }

  switchSprite(name) {
    if (this.pose === "death") return;
    const hurt = name === "takeHit" || name === "death";
    if (this.locked && !hurt && name !== "victory") return;
    if (!hurt && this.guard.active) name = "block";
    if (name === this.pose && !hurt && !name.startsWith("attack")) return;
    const sprite = this.sprites[name];
    if (!sprite.image) {
      sprite.image = new Image();
      sprite.image.src = sprite.imageSrc;
    }
    this.image = sprite.image;
    this.pose = name;
    this.framesMax = sprite.framesMax;
    this.framesHold = sprite.hold;
    this.framesCurrent = this.framesElapsed = this.reach = 0;
    this.isAttacking = name === "attack1" || name === "attack3";
  }

  animateFrames() {
    this.framesElapsed++;
    const n = Math.floor(this.framesElapsed / this.framesHold);
    const loop = this.pose === "run" || this.pose === "idle" || this.pose === "jump";
    this.framesCurrent = loop ? n % this.framesMax : Math.min(n, this.framesMax - 1);
    if (n >= this.framesMax) {
      if (this.pose === "death") this.dead = true;
      if (this.pose === "attack1" || this.pose === "attack3") this.isAttacking = false;
    }
  }

  update() {
    // Mål og udløs effekter på den frame, der faktisk vises.
    const dragon = this.pose === "attack3";
    this.attackY = this.position.y + this.height - (dragon ? 125 : 105);
    this.reach = dragon ? dragonReach[this.framesCurrent] :
      this.pose === "attack1" ? laserReach[this.framesCurrent] : 0;
    if (!finished && this.pose === "attack2" && this.framesElapsed === 4 * this.framesHold) {
      duck = { x: mid(this) + this.facing * 54, dir: this.facing, age: 0, hit: false };
    }
    super.update();
  }

  draw() {
    const current = this.sprites[this.pose];
    const fallback = !current.image.naturalWidth;
    const sprite = fallback ? this.sprites.idle : current;
    const img = sprite.image;
    if (!img.naturalWidth || !img.complete) return;
    const i = fallback ? Math.floor(frame / sprite.hold) % sprite.framesMax : this.framesCurrent;
    const w = img.naturalWidth / sprite.framesMax, h = img.naturalHeight;
    const ticks = this.framesElapsed;
    c.save();
    c.translate(mid(this), this.position.y + this.height);
    if (fallback) {
      if (this.pose === "run") {
        c.translate(0, -Math.abs(Math.sin(ticks * 0.28)) * 5);
        c.rotate(-0.09 * Math.sign(this.velocity.x) * this.facing);
      } else if (this.pose === "jump" || this.pose === "fall") {
        c.rotate(this.pose === "jump" ? -0.10 : 0.09);
      } else if (this.pose === "block") {
        c.scale(1, 0.92);
      } else if (this.pose === "takeHit") {
        c.rotate(0.13 * Math.sin(Math.PI * ticks / 15));
        if (ticks % 6 < 3) c.globalAlpha = 0.65;
      } else if (this.pose === "death") {
        const t = Math.min(1, ticks / 29);
        c.translate(0, -33 * t);
        c.rotate(Math.PI / 2 * t * t);
        c.globalAlpha = 1 - t * 0.32;
      }
    }
    c.scale(sprite.scale, sprite.scale);
    // Teksten ligger i et separat felt i toppen af de to ark.
    const top = this.pose === "block" ? 96 : (this.pose === "fall" || this.pose === "takeHit") ? 64 : 0;
    if (top && !fallback && this.facing === 1) {
      c.drawImage(img, i * w, top, w, h - top, -sprite.x, top - sprite.y, w, h - top);
      c.scale(-1, 1);
      c.drawImage(img, i * w, 0, w, top, sprite.x - w, -sprite.y, w, top);
    } else {
      c.drawImage(img, i * w, 0, w, h, -sprite.x, -sprite.y, w, h);
    }
    c.restore();
  }
}

function canUseDragon() {
  return frame >= nextDragon && grounded(kruger) && kruger.sprites.attack3.image.naturalWidth > 0;
}

function inkDragon() {
  kruger.velocity.x = 0;
  kruger.switchSprite("attack3");
  nextDragon = frame + 3 * fps;
}

function summonDuck() {
  kruger.velocity.x = 0;
  kruger.switchSprite("attack2");
  nextDuck = frame + 3 * fps;
}

function canSummon() {
  return !duck && frame >= nextDuck && grounded(kruger) &&
    duckImage.naturalWidth && kruger.sprites.attack2.image.naturalWidth;
}

function updateDuck() {
  if (!duck) return null;
  const d = duck;
  const target = kruger === player ? enemy : player;
  const t = Math.min(1, d.age / (0.16 * fps));
  const y = feet - 37 * (1 - t * t);
  const cell = Math.floor(d.age * 16 / fps) % 8;
  c.save();
  orbit.local(d.x);
  c.translate(d.x, y);
  c.scale(-d.dir, 1);
  c.imageSmoothingEnabled = false;
  c.drawImage(duckImage, cell * 64, 0, 64, 64, -32, -58, 64, 64);
  c.restore();

  // Kun selve Psyduck kan ramme. Fortsæt turen efter første kontakt.
  const contact = !d.hit && touches({
    position: { x: d.x - 16, y: y - 40 }, width: 32, height: 35
  }, target);
  if (contact) d.hit = true;
  d.age++;
  d.x += d.dir * 465 / fps;
  if (orbit.active ? d.age * 465 / fps >= orbit.period : d.x < -32 || d.x > canvas.width + 32) duck = null;
  return contact ? target : null;
}

// Bathan – alle ark har fodpunkt (192, 352). Kun Skyggebrud vender mod venstre.
const bathanLevels = {
  Easy:   { speed: 2.5, wait: 98, jump: 0.12, block: 0.05, parry: 0,    reach: 100 },
  Medium: { speed: 3.5, wait: 64, jump: 0.25, block: 0.18, parry: 0.06, reach: 109 },
  Hard:   { speed: 4.4, wait: 44, jump: 0.34, block: 0.24, parry: 0.32, reach: 114 }
};

// Kontaktpunkt på billedet og ildens yderkant i spillets koordinater.
const fireCombo = {
  2: { x: 63, y: 109, reach: 94 },
  4: { x: 58, y: 114, reach: 98 },
  6: { x: 74, y: 96, reach: 112 }
};

// Starttid i spilticks og samlet fremryk i banens koordinater.
const kickTicks = [0, 11, 16, 22, 26, 33, 45, 53];
const kickTravel = [0, 3, 7, 36, 195, 312, 326, 326];
const bathanPath = "./img/Bathan/";

class Bathan extends Fighter {
  constructor() {
    const sheet = (file, framesMax, hold, times) => ({
      imageSrc: bathanPath + file + ".png", framesMax, hold, times
    });
    const idle = sheet("Idle", 8, 8);
    super({
      position: { x: 152.5, y: ground }, velocity: { x: 0, y: 0 },
      ...idle, sprites: { idle }, scale: 0.5
    });
    // Kun Idle skal hentes til forsiden. Hent resten ved valg af Bathan.
    Object.assign(this.sprites, {
      run: sheet("Run", 8, 4), block: sheet("Block", 8, 4),
      jump: sheet("Jump", 6, 5), fall: sheet("Fall", 4, 7),
      attack1: sheet("Attack1", 8, 5),
      attack2: sheet("Attack2", 8, 6),
      attack3: sheet("Attack3", 8, 7, kickTicks),
      victory: sheet("Victory", 8, 11, [0, 14, 26, 38, 50, 64, 74, 84]),
      death: sheet("Death", 10, 9, [0, 11, 18, 23, 30, 38, 44, 56, 68, 82])
    });
    this.width = 45;
    this.hitTop = 15;
    this.stars = [];
    this.resetPose();
  }

  loadMoves() {
    if (this.starImage) return;
    for (const sprite of Object.values(this.sprites)) {
      if (sprite.image) continue;
      sprite.image = new Image();
      sprite.image.src = sprite.imageSrc;
    }
    this.starImage = new Image();
    this.starImage.src = bathanPath + "Shuriken.png";
    // Brug kampstillingen uden skjold som kort træfreaktion.
    this.sprites.takeHit = { ...this.sprites.block, framesMax: 1, hold: 13 };
  }

  resetPose() {
    this.stars.length = 0;
    this.nextStars = this.nextKick = 0;
    this.pose = "reset";
    if (this.guard) this.guard.active = false;
    this.switchSprite("idle");
  }

  get locked() {
    return (this.pose.startsWith("attack") || this.pose === "takeHit") &&
      this.framesElapsed < this.framesMax * this.framesHold;
  }

  switchSprite(name) {
    const hurt = name === "takeHit" || name === "death";
    if (this.pose === "death" || this.pose === "victory") return;
    if (this.locked && !hurt && name !== "victory") return;
    if (!hurt && name !== "victory" && this.guard?.active) name = "block";
    if (name === this.pose && name !== "takeHit" && !name.startsWith("attack")) return;
    const sprite = this.sprites[name];
    this.pose = name;
    this.image = sprite.image;
    this.framesMax = sprite.framesMax;
    this.framesHold = sprite.hold;
    this.framesCurrent = this.framesElapsed = this.freeze = 0;
    this.lastContact = -1;
    this.isAttacking = name === "attack1" || name === "attack3";
  }

  special(name) {
    const kick = name === "attack3";
    if (!grounded(this) || !this.sprites[name].image.naturalWidth) return false;
    if (kick) {
      if (frame < this.nextKick) return false;
      this.nextKick = frame + 3 * fps;
    } else {
      if (frame < this.nextStars || !this.starImage.naturalWidth) return false;
      this.nextStars = frame + 3 * fps;
    }
    this.velocity.x = 0;
    this.switchSprite(name);
    return true;
  }

  // Flyt den virkelige figur, så slag, blokering og kamera følger med.
  stepKick(target) {
    if (this.pose !== "attack3" || this.freeze || finished) return;
    const t = this.framesElapsed;
    if (!t || t > kickTicks[7]) return;
    const j = kickTicks.findIndex(start => start >= t);
    const step = (kickTravel[j] - kickTravel[j-1]) / (kickTicks[j] - kickTicks[j-1]);
    const gap = orbit.delta(mid(target) - mid(this)) * this.facing;
    const room = grounded(target) ? Math.max(0, gap - 72) : Infinity;
    this.position.x += this.facing * Math.min(step, room);
    if (!orbit.active) this.position.x = clamp(this.position.x, 0, canvas.width - this.width);
  }

  animateFrames() {
    if (this.freeze > 0) { this.freeze--; return; }
    const sprite = this.sprites[this.pose];
    const t = ++this.framesElapsed;
    if (sprite.times) {
      if (t >= sprite.times[this.framesCurrent + 1]) this.framesCurrent++;
    } else {
      const n = Math.floor(t / this.framesHold);
      if (this.pose === "idle" || this.pose === "run") this.framesCurrent = n % this.framesMax;
      else if (this.pose === "block" && n >= 5) this.framesCurrent = 5 + (n - 5) % 3;
      else this.framesCurrent = Math.min(n, this.framesMax - 1);
    }
    if (!this.locked) this.isAttacking = false;
  }

  draw() {
    const pose = this.pose;
    const sprite = this.sprites[pose];
    const ready = sprite.image.naturalWidth && sprite.image.complete;
    const image = ready ? sprite.image : this.sprites.idle.image;
    if (!image.naturalWidth) return;
    // Slutposer skal også nå sidste billede, når K.O. kører i slowmotion.
    const ending = pose === "death" || pose === "victory";
    if (ending && duel?.phase === "outro") {
      while (duel.age >= sprite.times[this.framesCurrent + 1]) this.framesCurrent++;
    }
    const i = ready ? this.framesCurrent : 0;
    this.shown = i;
    const x = ending && !orbit.active ? clamp(mid(this), pose === "death" ? 98 : 65, canvas.width - 65) : mid(this);
    c.save();
    c.translate(x, this.position.y + this.height);
    if (pose === "takeHit") {
      c.rotate(-0.15 * Math.sin(Math.PI * this.framesElapsed / 13));
      if (this.framesElapsed < 5) c.globalAlpha = 0.65;
    }
    c.scale(this.scale, this.scale);
    c.drawImage(image, i * 384, 0, 384, 384, -192, -352, 384, 384);
    c.restore();
    if (pose === "attack1" && i >= 2 && !finished) {
      this.drawFire(x, this.position.y + this.height, i);
    }

    if (pose === "attack2" && !finished && this.framesElapsed === 24) {
      // Det femte billede slipper tre stjerner fra samme hånd.
      for (const angle of [-0.195, 0, 0.195]) {
        const speed = (angle === 0 ? 978 : 840) / fps;
        this.stars.push({
          x: mid(this) + this.facing * 70, y: feet - 114, dir: this.facing,
          vx: speed * Math.cos(angle) * this.facing, vy: speed * Math.sin(angle), angle, age: 0
        });
      }
    }
  }

  drawFire(x, floor, i) {
    const strike = i - i % 2;
    const hit = fireCombo[strike];
    if (!hit) return;
    const t = (this.framesElapsed % this.framesHold) / this.framesHold;
    const active = i === strike;
    const kick = strike === 6;
    const len = hit.reach - hit.x;
    const wave = reducedMotion?.matches ? 0 : Math.sin(t * 7 + i) * 3;
    c.save();
    c.translate(x + hit.x, floor - hit.y);
    c.rotate(kick ? -0.21 : strike === 4 ? -0.12 : -0.035);
    if (active) {
      const glow = c.createRadialGradient(7, 0, 1, 7, 0, kick ? 40 : 30);
      glow.addColorStop(0, "#ffea7acf");
      glow.addColorStop(0.42, "#ff64118a");
      glow.addColorStop(1, "#ff340000");
      c.fillStyle = glow;
      c.fillRect(-34, -41, 82, 82);
      // Tre lag med fælles spids. Ekstra bred flamme på sidste spark.
      c.save();
      c.scale(len / 40, kick ? 1.22 : 0.94);
      for (let k = 0; k < 3; k++) {
        c.fillStyle = k === 0 ? "#e53608" : k === 1 ? "#ff9f09" : "#fff8a4";
        c.beginPath();
        c.moveTo(-26, -5);
        c.bezierCurveTo(-3, -3, -7, -21 + wave, 15, -16 + wave);
        c.quadraticCurveTo(8, -14, 8, -9);
        c.bezierCurveTo(18, -14, 27, -6, 34, -12 - wave);
        c.quadraticCurveTo(32, -6, 23, -4);
        c.quadraticCurveTo(29, -1, 40, -3);
        c.bezierCurveTo(32, 3, 25, 10 + wave, 10, 7);
        c.quadraticCurveTo(12, 11, 23, 12);
        c.bezierCurveTo(3, 18 - wave, -6, 5, -25, 9);
        c.quadraticCurveTo(-21, 4, -7, 2);
        c.closePath();
        c.fill();
        c.scale(0.84, 0.65);
      }
      c.restore();
    }
    // Gløderne dør ud, når hånden eller foden trækkes tilbage.
    if (!reducedMotion?.matches) {
      const age = active ? t : t + 1;
      c.globalAlpha = active ? 1 : 1 - t;
      for (let j = 0; j < (kick ? 13 : 9); j++) {
        const px = ((j * 17 + strike) % 46) - 19 + age * (6 + j % 4 * 3);
        const py = (j % 2 ? 1 : -1) * (8 + j % 5 + age * (j % 3 + 2) * 2) - age * age * 3;
        c.fillStyle = j % 3 ? "#ff7912" : "#fff593";
        c.beginPath();
        c.moveTo(px - 6, py + 2);
        c.lineTo(px, py - 1);
        c.lineTo(px + 2, py + 0.5);
        c.fill();
      }
    }
    c.restore();
  }

  connects(target) {
    const i = this.shown;
    if (this.lastContact === i) return false;
    const kick = this.pose === "attack3";
    if (kick ? i !== 5 : !fireCombo[i]) return false;
    const reach = kick ? 83 : fireCombo[i].reach;
    const height = kick ? 36 : 30;
    const above = kick ? 84 : fireCombo[i].y;
    const box = {
      position: { x: mid(this) - (this.facing < 0 ? reach : 0),
        y: this.position.y + this.height - above - height / 2 },
      width: reach, height
    };
    if (!touches(box, target)) return false;
    this.lastContact = i;
    if (kick) this.freeze = 6;
    return true;
  }

  get hitKind() {
    return this.pose === "attack3" ? "skyggebrud" : this.shown === 6 ? "sidekick" : "jab";
  }

  updateStars(target) {
    let count = 0;
    for (let j = this.stars.length - 1; j >= 0; j--) {
      const s = this.stars[j];
      c.save();
      orbit.local(s.x);
      c.translate(s.x, s.y);
      c.scale(s.dir * this.scale, this.scale);
      c.rotate(s.angle);
      const cell = Math.floor(s.age * 25 / fps) % 8;
      c.drawImage(this.starImage, cell * 192, 0, 192, 96, -144, -48, 192, 96);
      c.restore();
      const contact = touches({ position: { x: s.x - 12, y: s.y - 12 }, width: 24, height: 24 }, target);
      if (contact) count++;
      s.age++;
      s.x += s.vx;
      s.y += s.vy;
      const outside = orbit.active ? s.age * Math.abs(s.vx) >= orbit.period : s.x < -24 || s.x > canvas.width + 24;
      if (contact || outside || s.y > feet + 12 || s.y < -12) this.stars.splice(j, 1);
    }
    return count;
  }
}

const samurai = makeFighter(false);
const anton = makeFighter(true);
const kruger = new Kruger();
const bathan = new Bathan();
const roster = [samurai, anton, kruger, bathan];
let player = samurai, enemy = anton;

// =====================================================
// HJÆLPEFUNKTIONER
// =====================================================

const mid = (f) => f.position.x + f.width / 2;

const clamp = (x, min, max) => {
  return Math.max(min, Math.min(max, x));
};

function checkPath(img) {
  img.onerror = () => {
    img.onerror = null;
    img.src = img.src.replace("/Anton/", "/anton/");
  };
}

function load(name) {
  const image = new Image();

  checkPath(image);

  image.src = "./img/Anton/" + name + ".png";

  return image;
}

// =====================================================
// SPECIAL SPRITES
// =====================================================

const imprint = load("Impact");
const beamImage = load("Kamehameha");
const dashImage = load("Kapoow");
const sheet = load("Block");

// =====================================================
// KAMEHAMEHA INDSTILLINGER
// =====================================================

const lengths = [0, 0, 0, 0, 350, 795, 1210, 1210];

const beamHold = 7;
const beamScale = 0.85;

// =====================================================
// BUBBLEGUM ROLL INDSTILLINGER
// =====================================================

const dashHold = 2;
const dashDuration = 50 * dashHold;
const blastTime = 32 * dashHold;

const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");

// =====================================================
// GAME STATE
// =====================================================

let frame = 0;
let finished = true;

let mark = null;
let beam = null;
let dash = null;

let nextBeam = 0;
let nextDash = 0;

let shake = 0;
let pushLeft = 0;
let pushDir = 0;

// =====================================================
// DAMAGE INDSTILLINGER
// =====================================================

// Her kan vi nemt justere skaden senere

const damagePoints = {
  melee: 15,
  beam: 18,
  roll: 18,
  laser: 15,
  dragon: 22,
  duck: 18,
  jab: 4, sidekick: 7, shuriken: 6, skyggebrud: 22,
  block: 3,
};

// =====================================================
// SAMURAI MACK SVÆRHEDSGRADER
// =====================================================

const samuraiLevels = {
  Easy: {
    speed: 2.9,
    wait: 75,
    jump: 0.18,
    block: 0.08,
    parry: 0.01,
    reach: 175,
  },

  Medium: {
    speed: 3.4,
    wait: 58,
    jump: 0.28,
    block: 0.18,
    parry: 0.06,
    reach: 188,
  },

  Hard: {
    speed: 4.3,
    wait: 40,
    jump: 0.33,
    block: 0.22,
    parry: 0.38,
    reach: 207,
  },
};

// =====================================================
// ANTON SVÆRHEDSGRADER
// =====================================================

// =====================================================
// ANTON SVÆRHEDSGRADER
// =====================================================

const antonLevels = {
  Easy: {
    speed: 2.5,
    wait: 110,
    jump: 0.13,
    block: 0.05,
    parry: 0,
  },

  Medium: {
    speed: 3.7,
    wait: 50,
    jump: 0.34,
    block: 0.23,
    parry: 0.09,
  },

  Hard: {
    speed: 5,
    wait: 29,
    jump: 0.38,
    block: 0,
    parry: 1,
  },
};

// =====================================================
// KRÜGER SVÆRHEDSGRADER
// =====================================================

const krugerLevels = {
  Easy:   { speed: 2.5, wait: 98, jump: 0.12, block: 0.05, parry: 0, reach: 185 },
  Medium: { speed: 3.5, wait: 60, jump: 0.25, block: 0.18, parry: 0.06, reach: 218 },
  Hard:   { speed: 4.4, wait: 42, jump: 0.34, block: 0.24, parry: 0.32, reach: 242 }
};

let human;
let bot;
let ai;
let level;

// =====================================================
// KEYBOARD
// =====================================================

const keys = new Set();
const pressed = new Set();

function clearInput() {
  keys.clear();
  pressed.clear();
}

window.addEventListener("keydown", (e) => {
  if (finished || e.metaKey || e.ctrlKey || e.altKey || !/^Key[WASDUIOJ]$/.test(e.code)) {
    return;
  }

  e.preventDefault();

  if (e.repeat || keys.has(e.code)) return;

  keys.add(e.code);
  pressed.add(e.code);
});

window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
});

window.addEventListener("blur", clearInput);

// =====================================================
// KARAKTER STATUS
// =====================================================

const feet = ground + enemy.height;

const grounded = (f) => {
  return f.position.y >= ground && f.velocity.y === 0;
};

const teleporting = () => {
  return enemy === anton && frame - anton.guard.perfect < 16;
};

const facing = (f, t) => {
  return Math.sign(orbit.delta(mid(t) - mid(f))) || f.facing;
};

function busy(f) {
  if (f === kruger || f === bathan) return f.health <= 0 || f.locked;

  return f.health <= 0 || f.image === f.sprites.attack1.image || f.image === f.sprites.takeHit.image || (f === enemy && (beam || dash || teleporting()));
}

function canBlock(f) {
  return grounded(f) && !busy(f) && frame >= f.guard.broken && !(f === player && pushLeft > 0);
}

// =====================================================
// DARK TOWEL SPRITES
// =====================================================

function drawCell(n, x, y, size) {
  if (sheet.naturalWidth !== 1536 || sheet.naturalHeight !== 1024) {
    return;
  }

  c.drawImage(sheet, (n % 6) * 256, Math.floor(n / 6) * 256, 256, 256, x - size / 2, y - size / 2, size, size);
}

const oldDraw = anton.draw.bind(anton);

anton.draw = function () {
  const g = anton.guard;

  if (finished || (!g.active && !teleporting()) || sheet.naturalWidth !== 1536 || sheet.naturalHeight !== 1024) {
    return oldDraw();
  }

  const age = frame - g.perfect;

  if (age < 7) return;

  const n = teleporting() ? Math.floor((15 - age) / 2.5) : Math.min(3, Math.floor((frame - g.since) / 2));

  drawCell(n, mid(anton), feet - 71, 170);
};

// =====================================================
// HEALTHBAR
// =====================================================

function healthBar(f) {
  const meter = f === human ? humanMeter : botMeter;
  const life = Math.min(maxLife, f.health);
  const shield = Math.max(0, f.health - maxLife);
  meter.life.style.width = (100 * life / maxLife) + "%";
  meter.shield.style.width = (100 * shield / maxShield) + "%";
  meter.life.setAttribute("aria-valuenow", f.health);
  meter.life.setAttribute("aria-valuetext", life + " liv, " + shield + " skjold");
}

// =====================================================
// DAMAGE OG BLOCK SYSTEM
// =====================================================

function damage(f, kind = "melee") {
  const g = f.guard;

  const attacker = f === player ? enemy : player;

  // Kun Anton på Hard kan afbryde
  // sit eget nærangreb for at parere.

  if (f === bot && level === antonLevels.Hard && grounded(f) && frame >= g.broken && f.isAttacking && f.image === f.sprites.attack1.image && f.framesCurrent < (f === player ? 4 : 1)) {
    f.isAttacking = false;

    f.framesCurrent = f.framesMax - 1;
    f.framesElapsed = 32;

    f.switchSprite("idle");
  }

  // ===================================================
  // AI BLOCK
  // ===================================================

  if (f === bot && canBlock(f)) {
    const roll = Math.random();

    g.active = roll < level.parry + level.block;

    if (g.active) {
      g.since = roll < level.parry ? frame : frame - 12;

      f.facing = facing(f, attacker);

      ai.hold = frame + 8;
    }
  }

  // ===================================================
  // INGEN BLOCK
  // ===================================================

  if (!g.active) {
    if (kind === "beam") {
      pushDir = enemy.facing;
      pushLeft = 14;
    }

    takeDamage(f, damagePoints[kind]);

    return;
  }

  g.hit = frame;
  g.contact = mid(f) + f.facing * 29;

  // ===================================================
  // PERFECT BLOCK
  // ===================================================

  if (frame - g.since < 12) {
    g.perfect = frame;
    g.count = 0;
    g.active = false;

    if (f === bot) {
      ai.attack = frame + 1;
      ai.hold = 0;
      ai.retreat = 0;
      ai.jump = frame + 60;
    }

    // Anton teleporterer

    if (f === anton) {
      g.from = mid(enemy);

      const dir = player.facing;
      const max = canvas.width - enemy.width;
      const p = player.position;

      if (!orbit.active) p.x = dir > 0 ? Math.max(75, p.x) : Math.min(max - 75, p.x);

      enemy.position.x = orbit.active ? p.x - dir * 100 : clamp(p.x - dir * 100, 0, max);

      enemy.facing = dir;

      g.to = mid(enemy);
    }

    return;
  }

  // ===================================================
  // NORMAL BLOCK
  // ===================================================

  f.health = Math.max(0, f.health - damagePoints.block);

  healthBar(f);

  // Guard break efter tre blocks

  if (++g.count >= 3 || !f.health) {
    g.active = false;
    g.count = 0;

    g.broken = frame + 91;

    f.switchSprite(f.health ? "takeHit" : "death");
  }
}

// =====================================================
// BLOCK ANIMATIONER
// =====================================================

function drawGuard(f) {
  const g = f.guard;

  const age = frame - g.perfect;
  const hit = frame - g.hit;

  c.save();

  const flash = (n,x,y,size) => {
    c.save(); orbit.local(x); drawCell(n,x,y,size); c.restore();
  };
  // Antons håndklæde og teleport

  if (f === anton) {
    if (hit < 12) {
      flash(4 + Math.floor(hit / 3), g.contact, feet - 80, 146);
    }

    if (age < 32) {
      flash(8 + Math.floor(age / 2), g.from, feet - 83, 295);
    }

    if (age >= 6 && age < 38) {
      flash(8 + Math.floor((age - 6) / 2), g.to, feet - 83, 250);
    }
  }

  orbit.local(mid(f));
  // Samurai Mack energiskjold

  if (f !== kruger && f !== bathan && (g.active || hit < 10) && (f !== anton || !sheet.naturalWidth || age < 10)) {
    c.save();

    c.translate(mid(f), feet - 75);

    c.scale(f.facing, 1);

    c.beginPath();

    c.ellipse(0, 0, 60, 78, 0, -1.25, 1.25);

    c.strokeStyle = hit < 10 ? "#fff4af" : "#87eaff";

    c.lineWidth = hit < 10 ? 7 : 3;
    c.fillStyle = "#64dbff44";

    c.fill();
    c.stroke();

    c.restore();
  }

  // Perfect block tekst

  if (f === anton && age >= 10 && age < 64) {
    const x = orbit.active ? mid(f) : clamp(mid(f), 90, canvas.width - 90);

    const y = Math.max(86, f.position.y - 20);

    const text = "I'm Batman!";

    c.font = "italic 900 22px Arial, sans-serif";
    c.textAlign = "center";
    c.lineWidth = 5;
    c.strokeStyle = "#090e26";

    c.fillStyle = "#89ebff";

    c.strokeText(text, x, y);
    c.fillText(text, x, y);
  }

  c.restore();
}

// =====================================================
// HOP
// =====================================================

function jump(f) {
  if (f === anton) {
    mark = {
      x: mid(f),
      age: 0,
    };
  }

  f.velocity.y = -15.4;
}

// =====================================================
// NORMAL ATTACK OG ANTI-SPAM
// =====================================================

function strike(f) {
  const combo = f.combo;

  // Angrebet er på cooldown

  if ((f === kruger || f === bathan) && !f.sprites.attack1.image.naturalWidth) return;
  if (frame < combo.unlock) return;

  combo.used++;
  combo.last = frame;

  // Tre hurtige angreb giver en pause

  if (combo.used === 3) {
    const duration = (f === kruger || f === bathan) ? 40 : f === anton ? 33 : (f.sprites.attack1.framesMax - 1) * f.framesHold + 1;

    // Et sekunds cooldown efter animationen

    combo.unlock = frame + duration + fps;
  }

  f.velocity.x = 0;
  if (f !== kruger) f.framesElapsed = 0;

  f.attack();
}

// =====================================================
// START KAMEHAMEHA
// =====================================================

function fireBeam() {
  beam = {
    start: frame,
    hit: false,
  };

  nextBeam = frame + 180;

  enemy.isAttacking = false;
}

// =====================================================
// START BUBBLEGUM ROLL
// =====================================================

function kapoow() {
  dash = {
    start: frame,

    x: enemy.position.x,
    dir: enemy.facing,

    air: !grounded(enemy),

    fall: Math.max(2, enemy.velocity.y),
  };

  enemy.velocity.x = 0;
  enemy.velocity.y = 0;

  enemy.isAttacking = false;

  nextDash = frame + 180;
}

// =====================================================
// SPILLERSTYRING
// =====================================================

function humanControls() {
  const f = human;
  const g = f.guard;

  if (busy(f)) return;

  f.facing = facing(f, bot);

  // J = BLOCK

  if ((keys.has("KeyJ") || pressed.has("KeyJ")) && canBlock(f)) {
    if (!g.active || pressed.has("KeyJ")) {
      g.since = pressed.has("KeyJ") ? frame : frame - 12;
    }

    g.active = true;

    return;
  }

  g.active = false;

  if (f === bathan) {
    if (pressed.has("KeyO") && bathan.special("attack3")) return;
    if (pressed.has("KeyI") && bathan.special("attack2")) return;
  }

  if (f === kruger && pressed.has("KeyO") && canUseDragon()) {
    return inkDragon();
  }

  // Krüger sender Psyduck afsted fra jorden

  if (f === kruger && pressed.has("KeyI") && canSummon()) {
    return summonDuck();
  }

  // Antons specialangreb

  if (f === anton) {
    // O = BUBBLEGUM ROLL

    if (pressed.has("KeyO") && frame >= nextDash && dashImage.naturalWidth) {
      return kapoow();
    }

    // I = KAMEHAMEHA

    if (pressed.has("KeyI") && grounded(f) && frame >= nextBeam && beamImage.naturalWidth) {
      return fireBeam();
    }
  }

  // A og D = BEVÆGELSE

  f.velocity.x = 5 * (keys.has("KeyD") - keys.has("KeyA"));

  // W = HOP

  if (pressed.has("KeyW") && grounded(f)) {
    jump(f);
  }

  // S = HURTIGERE FALD

  if (keys.has("KeyS") && f.velocity.y > 0) {
    f.velocity.y = Math.max(10, f.velocity.y);
  }

  // U = NORMAL ATTACK

  if (pressed.has("KeyU")) {
    strike(f);
  }
}

// =====================================================
// AI STYRING
// =====================================================

function botControls() {
  const f = bot;

  if (busy(f)) return;

  const hard = level === antonLevels.Hard || level === samuraiLevels.Hard || level === krugerLevels.Hard || level === bathanLevels.Hard;

  const dir = facing(f, human);
  const dist = Math.abs(orbit.delta(mid(f) - mid(human)));
  const speed = level.speed;

  f.facing = dir;

  // Normalt block

  f.guard.active = frame < ai.hold && canBlock(f);

  if (f.guard.active) return;

  // ===================================================
  // AI I LUFTEN
  // ===================================================

  if (!grounded(f)) {
    f.velocity.x = clamp(orbit.delta(ai.land - f.position.x), -5, 5);

    // Anton kan angribe fra luften

    if (f === anton && ai.airDash && f.velocity.y > 0 && dist >= 140 && dist <= 320 && frame >= nextDash && frame >= ai.attack && dashImage.naturalWidth) {
      kapoow();

      ai.airDash = false;
      ai.attack = frame + 110;
    }

    return;
  }

  // ===================================================
  // IDENTIFICER MODSTANDERENS ANGREB
  // ===================================================

  const playsAnton = human === anton;
  const melee = human.isAttacking && dist < (playsAnton ? 185 : human === kruger ? 255 : 235) && (playsAnton || !hard || frame - f.guard.perfect > 24 || human.framesCurrent >= 2);

  const incomingDuck = duck && !duck.hit && human === kruger &&
    (orbit.delta(mid(f) - duck.x)) * duck.dir >= 0 && Math.abs(orbit.delta(mid(f) - duck.x)) < 170;

  const incomingStar = human === bathan && bathan.stars.some(s => {
    const d = orbit.delta(mid(f) - s.x) * s.dir;
    return d >= 0 && d < 180 && Math.abs(s.y - (f.position.y + 75)) < 90;
  });
  const laser = beam && !beam.hit && dist < 525;

  const blast = dash && frame - dash.start <= blastTime && dist < 185;

  // Hard forsøger at gøre sig klar til block

  if (hard && canBlock(f) && (melee || laser || blast || incomingDuck || incomingStar)) {
    return;
  }

  // ===================================================
  // HOP OG UNDVIGELSE
  // ===================================================

  if (frame >= ai.jump && !(laser && frame - beam.start < 11)) {
    const follow = human.velocity.y < -4 && dist < 320;

    const danger = incomingDuck || incomingStar || laser || (blast && frame - dash.start >= 35);

    const chance = danger ? level.jump * 2 : melee || follow ? level.jump * 1.6 : level.jump;

    const ready = hard && dist <= 235 && grounded(human);

    ai.jump = frame + 18;

    if (!ready && (dist < 380 || danger) && (frame >= ai.jumpBy || Math.random() < chance)) {
      const cross = dist < 185 && !blast;

      const goal = blast ? f.position.x - dir * 175 : human.position.x + dir * (cross ? 100 : -105);

      ai.land = orbit.active ? goal : clamp(goal, 0, canvas.width - f.width);

      ai.jump = frame + 120 + Math.floor(Math.random() * 61);

      ai.jumpBy = frame + 270;

      ai.airDash = f === anton && !cross && Math.random() < (hard ? 0.8 : 0.45);

      jump(f);

      f.velocity.x = clamp(orbit.delta(ai.land - f.position.x), -5, 5);

      return;
    }
  }

  // ===================================================
  // POSITIONERING
  // ===================================================

  const room = orbit.active || (dir === 1 ? f.position.x > 0 : f.position.x < canvas.width - f.width);

  // Samurai skal have afstand til sit sværd

  if (f === samurai && dist < 65) {
    if (!room) {
      ai.land = clamp(human.position.x + dir * 110, 0, canvas.width - f.width);

      jump(f);
    }

    f.velocity.x = (room ? -dir : dir) * speed;

    return;
  }

  if (frame < ai.retreat && room && dist < 245) {
    f.velocity.x = -dir * speed;

    return;
  }

  // ===================================================
  // VÆLG ANGREB
  // ===================================================

  const reach = f === anton
    ? ANTON_REACH + (f.width + human.width) / 2
    : level.reach || 170;

  if (frame >= ai.attack && human.position.y > ground - 86) {
    if (f === bathan) {
      const kickRange = dist > reach && dist <= 385;
      if ((kickRange && bathan.special("attack3")) ||
          (dist > 195 && dist < 780 && bathan.special("attack2"))) {
        ai.attack = frame + level.wait;
        return;
      }
    }
    if (f === kruger && dist <= 175 && canUseDragon() &&
        (frame < f.combo.unlock || Math.random() < 0.4)) {
      inkDragon();
      ai.attack = frame + level.wait;
      return;
    }
    if (f === kruger && canSummon() &&
        (dist > reach || (dist > 50 && frame < f.combo.unlock))) {
      summonDuck();
      ai.attack = frame + level.wait;
      return;
    }

    // AI respekterer også anti-spam

    if (dist <= reach && frame < f.combo.unlock) {
      if (room && dist < 130) {
        f.velocity.x = -dir * speed;
      }

      return;
    }

    // Normalt angreb

    if (dist <= reach) {
      strike(f);

      if (!hard && f === samurai && Math.random() < 0.4) {
        ai.retreat = frame + 48;
      }
    }

    // Bubblegum Roll
    else if (f === anton && dist < 320 && frame >= nextDash && dashImage.naturalWidth) {
      kapoow();
    }

    // Kamehameha
    else if (f === anton && dist < 450 && frame >= nextBeam && beamImage.naturalWidth) {
      fireBeam();
    }

    // Gå tættere på
    else {
      f.velocity.x = dir * speed;

      return;
    }

    ai.attack = frame + level.wait + (hard ? 0 : Math.floor(Math.random() * 30) + (f === anton ? 10 : 0));
  } else if (dist > (hard ? 115 : 140)) {
    f.velocity.x = dir * speed;
  }
}

// =====================================================
// SAMLET STYRING
// =====================================================

function controls() {
  const pushes = duel.pushes;

  if (!finished) {
    for (const f of [player, enemy]) {
      const g = f.guard;
      const combo = f.combo;

      if (frame >= combo.unlock && frame - combo.last >= fps) {
        combo.used = 0;
      }

      if (!g.active && frame - g.hit > 120) {
        g.count = 0;
      }

      if (!canBlock(f)) {
        g.active = false;
      }
    }

    // Ingen styring under knockback
    const pushed = (f) => pushes.has(f) || (f === player && pushLeft > 0);

    if (!pushed(human)) humanControls();
    if (!pushed(bot)) botControls();

    pressed.clear();
  }

  // Kamehameha beholder sit eksisterende skub
  if (pushLeft > 0) {
    player.velocity.x = (pushDir * 240 * pushLeft--) / 210;
  }

  // Knockback for begge karakterer
  for (const [f, push] of pushes) {
    const dx = push.step * push.left;

    if (f === enemy && dash) {
      // Flyt Bubblegum Roll uden at annullere angrebet
      dash.x += dx;
    } else {
      f.velocity.x = dx;
    }

    // Skubbet bliver gradvist mindre
    if (--push.left === 0) {
      pushes.delete(f);
    }
  }
}

// =====================================================
// OPDATER KARAKTERER
// =====================================================

function updateFighter(f, facing) {
  const p = f.position;
  const v = f.velocity;

  if (!orbit.active) v.x = clamp(p.x + v.x, 0, canvas.width - f.width) - p.x;

  const rivalHP = (f === player ? enemy : player).health;
  const endPose = (f === kruger || f === bathan) && duel?.phase === "outro" && grounded(f) && f.health !== rivalHP;
  if (endPose) {
    f.switchSprite(f.health > rivalHP ? "victory" : "death");
  } else if (f.health <= 0) {
    f.switchSprite("death");
  } else if (v.y < 0) {
    f.switchSprite("jump");
  } else if (v.y > 0) {
    f.switchSprite("fall");
  } else {
    f.switchSprite(v.x ? "run" : "idle");
  }

  // Slutposerne er frontvendte, så taleboblerne altid kan læses.
  const front = (f === kruger || f === bathan) && (f.pose === "victory" || f.pose === "death");
  const nativeDir = f === bathan ? (f.pose === "attack3" ? -1 : 1) : f === kruger ? -1 : facing;
  const flip = !front && f.facing !== nativeDir;

  c.save();

  const project = orbit.active && (f.isAttacking || f.image === f.sprites.attack1.image || (f === kruger && f.pose === 'attack3'));
  const world = c, anchor = mid(f);
  if (project) c = orbit.begin(anchor);
  else orbit.local(anchor);
  if (flip) {
    c.translate(2 * mid(f), 0);
    c.scale(-1, 1);
  }

  f.update();
  if (project) { c = world; orbit.end(anchor, f === bathan ? (f.pose === "attack1" ? 144 : 96) : 390); }
  c.restore();

  // Hitbox følger karakterens retning

  const b = f.attackBox;

  b.position.x = p.x + (flip ? f.width - b.offset.x - b.width : b.offset.x);

  b.position.y = p.y + b.offset.y;
}

// =====================================================
// COLLISION
// =====================================================

function touches(box, target) {
  // Sammenlign med den nærmeste kopi af målet på den lukkede bane.
  const center = box.position.x + box.width/2;
  return rectangularCollision({
    rectangle1: {
      attackBox: box,
    },

    rectangle2: {
      position: {
        x: orbit.active ? center + orbit.delta(mid(target)-center) - target.width/2 : target.position.x,
        y: target.position.y + target.hitTop,
      },

      width: target.width,
      height: target.height - target.hitTop,
    },
  });
}

// =====================================================
// NORMALE ANGREB
// =====================================================

function hits(f, target, i) {
  if (!f.isAttacking) return false;
  if (f === bathan) return bathan.connects(target);

  // Islaser og drage kan hver kun ramme én gang pr. angreb.

  if (f === kruger) {
    if (!f.reach) return false;
    const box = {
      position: { x: mid(f) - (f.facing < 0 ? f.reach : 0), y: f.attackY },
      width: f.reach, height: f.pose === "attack3" ? 48 : 12
    };
    if (!touches(box, target)) return false;
    f.isAttacking = false;
    return true;
  }

  // Anton

  if (f === anton) {
    if (f.image !== f.sprites.attack1.image) {
      return false;
    }

    if (![1, 3, 5].includes(f.punchFrame)) {
      return false;
    }

    if (!touches(f.attackBox, target)) {
      return false;
    }

    f.isAttacking = false;

    return true;
  }

  // Samurai Mack

  if (f.framesCurrent !== i) return false;

  f.isAttacking = false;

  return touches(f.attackBox, target);
}

// =====================================================
// BUBBLEGUM ROLL
// =====================================================

function updateDash() {
  const age = frame - dash.start;

  const t = age / dashHold;
  const i = Math.floor(t);

  const a = clamp((t - 6) / 11, 0, 1);
  const b = clamp((t - 17) / 6, 0, 1);
  const d = clamp((t - 23) / 4, 0, 1);

  const k = 1 / 1.8;
  const p = enemy.position;

  const distance = (276 * a + 126 * b + 66 * d) * k;

  p.x = orbit.active ? dash.x + dash.dir * distance : clamp(dash.x + dash.dir * distance, 0, canvas.width - enemy.width);

  // Fra luften

  if (dash.air && i < 17) {
    dash.fall += 0.9;

    p.y = Math.min(ground, p.y + dash.fall);
  }

  // Fra jorden
  else {
    const arc = (x) => 4 * x * (1 - x);

    p.y = ground - k * (180 * arc(a) + 87 * arc(b) + 37 * arc(d));
  }

  const cell = dash.air && i >= 7 && i < 17 ? i + 43 : i;

  const x = mid(enemy);
  const feet = p.y + enemy.height;

  c.save();

  // Skygge

  if (i < 30 && !orbit.active) {
    c.fillStyle = "#100a294d";

    c.beginPath();

    c.ellipse(x, ground + enemy.height, i < 6 ? 35 : 22, 3, 0, 0, Math.PI * 2);

    c.fill();
  }

  if (orbit.active) orbit.local(x);
  c.translate(i >= 30 && !orbit.active ? clamp(x, 115, canvas.width - 115) : x, feet);

  c.scale(i < 30 ? -dash.dir * k : k, k);

  c.drawImage(dashImage, (cell % 10) * 320, Math.floor(cell / 10) * 256, 320, 256, -320, -390, 640, 512);

  c.restore();

  // Skade sker kun ved eksplosionen

  if (age !== blastTime) return false;

  return touches(
    {
      position: {
        x: x - 125,
        y: feet - 170,
      },

      width: 250,
      height: 170,
    },
    player,
  );
}

// =====================================================
// KAMEHAMEHA
// =====================================================

function updateBeam() {
  const age = frame - beam.start;
  const i = Math.floor(age / beamHold);

  const k = enemy.scale / 5;

  const x = mid(enemy);
  const y = enemy.position.y + enemy.height;

  const dir = enemy.facing;

  const sx = (i % 4) * 1600;
  const sy = Math.floor(i / 4) * 600;

  const len = lengths[i];

  c.save();

  c.translate(x, y);
  c.scale(-dir * k, k);

  function part(start, width, dest = start, size = width) {
    c.drawImage(beamImage, (sx + start)/2, sy/2, width/2, 300, dest - 1380, -460, size, 600);
  }

  if (!len) {
    part(0, 1600);
  } else {
    const a = 1424 - len;
    const cut = len * (1 - beamScale);

    part(0, a, cut);

    part(a, 1214 - a, a + cut, 1214 - a - cut);

    part(1214, 386);
  }

  c.restore();

  // ===================================================
  // KAME HAME HAAAAAA
  // ===================================================

  const phase = i < 2 ? 0 : i < 4 ? 1 : 2;

  const text = ["KAME...", "HAME...", "HAAAAAA!"][phase];

  const pop = reducedMotion?.matches ? 1 : 1 + 0.18 * Math.max(0, 1 - (age - phase * 14) / 6);

  const size = [21, 26, 38][phase] * pop * 0.8;

  c.save();

  c.font = "italic 900 " + size + 'px "Arial Black", Arial, sans-serif';

  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";

  const pad = c.measureText(text).width / 2 + 26;

  c.translate(orbit.active ? x : clamp(x, pad, canvas.width - pad), y - 320 * k - 21 - phase * 8);

  c.rotate(-0.07);

  c.strokeStyle = "#061333";
  c.lineWidth = size * 0.24;

  c.strokeText(text, 0, 2);

  c.strokeStyle = "#0068db";
  c.lineWidth = size * 0.12;

  c.strokeText(text, 0, 0);

  const color = c.createLinearGradient(0, -size / 3, 0, size / 3);

  color.addColorStop(0, "white");
  color.addColorStop(0.45, "#ecffff");
  color.addColorStop(1, "#4aeaff");

  c.fillStyle = color;

  c.fillText(text, 0, 0);

  c.restore();

  // ===================================================
  // KAMEHAMEHA HITBOX
  // ===================================================

  const hand = x + dir * 76 * k;

  const width = len * k * beamScale;

  const height = [0, 0, 0, 0, 64, 76, 90, 70][i] * k;

  const hit =
    width > 0 &&
    !beam.hit &&
    touches(
      {
        position: {
          x: dir === 1 ? hand : hand - width,

          y: y - 219 * k - height / 2,
        },

        width,
        height,
      },
      player,
    );

  if (hit) {
    beam.hit = true;
  }

  if (age + 1 >= lengths.length * beamHold) {
    beam = null;
  }

  return hit;
}

// =====================================================
// NYT DAMAGE SYSTEM
// =====================================================

function takeDamage(f, amount) {
  // Bubblegum Roll kan kun afbrydes
  // i de første 30 procent af animationen.

  const armored = f === enemy && dash && frame - dash.start >= dashDuration * 0.3;

  f.isAttacking = false;

  f.health = Math.max(0, f.health - amount);

  healthBar(f);

  // Tag skade uden at stoppe angrebet

  if (armored && f.health > 0) {
    return;
  }

  if (f === enemy) {
    beam = null;

    if (dash && f.position.y < ground) {
      f.velocity.y = 2;
    }

    dash = null;
  }

  f.framesCurrent = f.framesMax - 1;

  f.switchSprite(f.health ? "takeHit" : "death");
}

// =====================================================
// KONTROLBJÆLKE
// =====================================================

function drawControls() {
  if (document.documentElement.classList.contains("touch-device")) return;
  const { guard, combo } = human;

  c.save();

  c.font = "bold 14px Arial, sans-serif";
  c.textBaseline = "middle";

  let x = 14;

  function key(label, action, width, until = 0, img = null) {
    const left = Math.max(0, until - frame);

    const loading = img && !img.naturalWidth;

    const status = loading ? (img.complete ? "Fejl" : "…") : left ? (Math.ceil(left / 6) / 10).toFixed(1).replace(".", ",") + " s" : "";

    const w = label === "A/D" ? 42 : 24;

    // Baggrund

    c.fillStyle = "#080e24ef";

    c.fillRect(x, 521, width, 39);

    // Tast

    c.fillStyle = left || loading ? "#73809c" : "#ffda53";

    c.fillRect(x + 7, 529, w, 23);

    c.fillStyle = "#111529";
    c.textAlign = "center";

    c.fillText(label, x + 7 + w / 2, 541);

    // Navn på handling

    c.fillStyle = "#f5f8ff";
    c.textAlign = "left";

    c.fillText(action, x + w + 14, status ? 533 : 541, width - w - 20);

    // Cooldown

    if (status) {
      c.fillStyle = "#ffca9d";

      c.fillText(status, x + w + 14, 549, width - w - 20);
    }

    x += width + 4;
  }

  // Bevægelse

  key("A/D", "Gå", 87);
  key("W", "Hop", 78);
  key("S", "Fald hurtigt", 122);

  // Normalt angreb

  const normal = human === bathan ? "Dragespark " : human === kruger ? "Islaser " : human === anton ? "Slå " : "Sværd ";
  key("U", normal + (3 - combo.used) + "/3", 128, combo.unlock,
    human === kruger || human === bathan ? human.sprites.attack1.image : null);
  if (human === bathan) {
    key("I", "Stjernevifte", 134, bathan.nextStars,
      bathan.starImage.naturalWidth ? bathan.sprites.attack2.image : bathan.starImage);
    key("O", "Skyggebrud", 138, bathan.nextKick, bathan.sprites.attack3.image);
  }
  if (human === kruger) {
    key("I", "Psyduck", 122, nextDuck,
      duckImage.naturalWidth ? kruger.sprites.attack2.image : duckImage);
    key("O", "Ink Dragon", 136, nextDragon, kruger.sprites.attack3.image);
  }

  // Antons specialangreb

  if (human === anton) {
    key("I", "Kamehameha", 141, nextBeam, beamImage);

    key("O", "Bubblegum Roll", 155, nextDash, dashImage);
  }

  // Block

  key("J", "Block " + (3 - guard.count) + "/3", 113, guard.broken);

  c.restore();
}

// =====================================================
// GAME LOOP
// =====================================================

// ==========================================
// COMBO, BEST OF THREE OG CINEMATIC KO
// ==========================================

let duel = null;
const comboWindow = Math.round(1.8 * fps);

function roundIntro(wins) {
  clearInput();
  finished = true;

  const n = wins[0] + wins[1] + 1;

  duel = {
    wins,
    phase: "intro",
    age: 0,
    chain: null,

    // Nulstil knockback hver runde
    pushes: new Map(),

    title: n === 3 ? "FINAL ROUND" : "ROUND " + n,
  };
}

// ==========================================
// DAMAGE, COMBOS OG KNOCKBACK
// ==========================================

function registerHit(target, kind = "melee") {
  const hp = target.health;

  const attacker = target === enemy ? player : enemy;

  // Find retningen væk fra angriberen
  const dir = Math.sign(orbit.delta(mid(target) - mid(attacker))) || attacker.facing;

  damage(target, kind);

  // Block og perfect block beskytter mod knockback
  if (target.guard.hit === frame || target.health >= hp) {
    duel.chain = null;
    return;
  }

  // ==========================================
  // COMBO SYSTEM
  // ==========================================

  const side = attacker === human ? 0 : 1;
  const prev = duel.chain;

  const next = prev?.side === side && frame - prev.last <= comboWindow;

  duel.chain = {
    side,
    count: next ? prev.count + 1 : 1,
    last: frame,
  };

  // ==========================================
  // KNOCKBACK
  // ==========================================

  // Et nyt slag erstatter et tidligere skub
  duel.pushes.delete(target);

  // Kamehameha har allerede sit eget knockback
  if (kind === "beam") return;

  if (target === player) {
    pushLeft = 0;
  }

  const roll = kind === "roll";
  const kick = kind === "skyggebrud";

  // Hvor langt man bliver skubbet
  const distance = kick ? 258 : kind === "jab" ? 3 : kind === "shuriken" ? 6 : roll ? 52 : kind === "dragon" ? 42 : 18;

  // Hvor mange frames skubbet varer
  const ticks = kick ? 26 : roll ? 10 : 6;

  duel.pushes.set(target, {
    left: ticks,

    step: (dir * distance * 2) / (ticks * (ticks + 1)),
  });

  // ==========================================
  // BUBBLEGUM EXPLOSION
  // ==========================================

  if (kick) target.velocity.y = Math.min(target.velocity.y, -6);
  if (roll) {
    // Send modstanderen lidt op i luften
    target.velocity.y = Math.min(target.velocity.y, -7);
  }

  // AI skal lande det nye sted
  if (target === bot && (roll || !grounded(target))) {
    ai.land = orbit.active ? target.position.x + dir*distance : clamp(target.position.x + dir * distance, 0, canvas.width - target.width);
  }
}

// ==========================================
// ARCADE TEKST
// ==========================================

function fightText(text, x, y, size, age, color = "#ffda53", align = "center") {
  c.save();

  c.translate(x, y);

  if (!reducedMotion?.matches) {
    const pop = 1 + 0.18 * Math.max(0, 1 - age / 9);
    c.scale(pop, pop);
  }

  c.font = "italic 900 " + size + 'px "Arial Black", Arial, sans-serif';

  c.textAlign = align;
  c.textBaseline = "middle";
  c.lineJoin = "round";

  c.lineWidth = size * 0.15;
  c.strokeStyle = "#090e26";

  c.strokeText(text, 0, size * 0.055);
  c.strokeText(text, 0, 0);

  c.fillStyle = color;
  c.fillText(text, 0, 0);

  c.restore();
}

// ==========================================
// RUNDEPOINT OG COMBO TEKST
// ==========================================

function drawScore() {
  c.save();

  c.font = "bold 14px Arial,sans-serif";
  c.textBaseline = "middle";
  c.lineWidth = 3;
  c.strokeStyle = "#080e24";
  for (const f of [human, bot]) {
    const x = f === human ? 111 : 913;
    const label = names[roster.indexOf(f)] + (f === human ? "  ·  DU" : "  ·  AI");
    c.textAlign = f === human ? "left" : "right";
    c.fillStyle = f === human ? "#ffda53" : "#fff";
    c.strokeText(label, x, 50);
    c.fillText(label, x, 50);
  }

  // To cirkler under hver healthbar
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < 2; i++) {
      const x = side ? 954 - i * 22 : 70 + i * 22;

      c.beginPath();
      c.arc(x, 49, 7, 0, 2 * Math.PI);

      c.fillStyle = i < duel.wins[side] ? "#ffda53" : "#10142e";

      c.fill();

      c.lineWidth = 2;
      c.strokeStyle = "#fff";
      c.stroke();
    }
  }

  const h = duel.chain;

  if (h && h.count >= 2) {
    const age = frame - h.last;

    const text = h.count >= 7 ? "STOP HAN HAR FAMILIE!" : h.count >= 5 ? "GOD DAMN!" : h.count >= 3 ? "COMBO!" : "NICE!";

    const x = h.side ? 960 : 64;
    const align = h.side ? "right" : "left";

    // Comboen fader langsomt væk
    c.globalAlpha = clamp((comboWindow - age) / 15, 0, 1);

    fightText(h.count + " HITS", x, 87, 36, age, "#ffda53", align);

    fightText(text, x, 119, 20, age, "#fff", align);
  }

  c.restore();
}

// ==========================================
// AFSLUT RUNDE
// ==========================================

function endRound() {
  duck = null;
  bathan.stars.length = 0;
  clearInput();

  finished = true;

  player.guard.active = false;
  enemy.guard.active = false;

  player.isAttacking = false;
  enemy.isAttacking = false;

  shake = 0;

  const draw = player.health === enemy.health;

  const winner = human.health > bot.health ? 0 : 1;

  if (!draw) {
    duel.wins[winner]++;
  }

  duel.phase = "outro";
  duel.age = 0;

  duel.ko = !player.health || !enemy.health;

  duel.title = draw ? "UAFGJORT!" : duel.ko ? "K.O." : "TIME UP!";

  // Kameraet fokuserer mellem karaktererne
  duel.focus = (mid(player) + mid(enemy)) / 2;

  if (!duel.ko) {
    beam = null;
    dash = null;
  }
}

// ==========================================
// NÆSTE RUNDE ELLER VINDER
// ==========================================

function nextRound() {
  const wins = duel.wins;
  const winner = wins.indexOf(2);

  // En karakter har vundet to runder
  if (winner !== -1) {
    result.textContent = names[roster.indexOf(winner ? bot : human)] + " vinder!  2 – " + wins[1 - winner];

    duel = null;

    showMenu(true);
    return;
  }

  // Behold spillets eksisterende tidsstyring
  const time = lastTime;
  const rest = elapsed;

  // Nulstil karakterer, cooldowns, AI og health
  startFight();

  lastTime = time;
  elapsed = rest;

  // Behold de vundne runder
  roundIntro(wins);
}

// ==========================================
// GAME LOOP
// ==========================================

function tick() {
  if (!playing) return;

  // Start en helt ny kamp
  if (!duel) {
    roundIntro([0, 0]);
  }

  const intro = duel.phase === "intro";
  const outro = duel.phase === "outro";
  const age = duel.age++;

  const slow = outro && duel.ko && !reducedMotion?.matches;

  // Vent på at afslutningsanimationen er færdig
  if (outro && age >= (duel.ko ? 132 : 90)) {
    return nextRound();
  }

  // Slowmotion ved det afgørende slag
  if (slow && age < 90 && age % 3 !== 0) {
    return;
  }

  player.velocity.x = 0;
  enemy.velocity.x = 0;

  controls();
  if (bathan === player || bathan === enemy) {
    bathan.stepKick(bathan === player ? enemy : player);
  }

  // Screen shake
  if (!finished && ((beam && frame - beam.start === 4 * beamHold) || (dash && frame - dash.start === blastTime))) {
    shake = 11;
  }

  c.save();

  // ==========================================
  // CINEMATIC KO ZOOM
  // ==========================================

  if (slow && !orbit.active) {
    let z = 1 + 0.36 * (1 - Math.max(0, 1 - age / 45) ** 3);
    if (player === bathan || enemy === bathan) {
      // Giv plads til bæltet og Shifus taleboble ved K.O. fra lang afstand.
      const extent = Math.max(Math.abs(mid(player) - duel.focus), Math.abs(mid(enemy) - duel.focus));
      z = Math.min(z, Math.max(1, 512 / (extent + 96)));
    }

    c.translate(clamp(512 - duel.focus * z, 1024 * (1 - z), 0), 400 * (1 - z));

    c.scale(z, z);
  } else if (shake && !reducedMotion?.matches) {
    const t = shake-- / 11;

    c.translate(512 + (shake % 2 ? 6 : -6) * t, 288 + Math.sin(shake * 2.4) * 3 * t);

    c.scale(1 + 0.013 * t, 1 + 0.013 * t);

    c.translate(-512, -288);
  }

  // ==========================================
  // BAGGRUND
  // ==========================================

  // Dæk hele lærredet, også ved en mindre bane eller mens billedet hentes.
  const fx = stages[map.selectedIndex].fx;
  if (fx) {
    liveStages.paint(background.image,fx,(arenaTick++ / fps)*(reducedMotion?.matches ? .25 : 1));
    if (orbit.active) {
      orbit.track(human, bot);
      orbit.globe();
      orbit.shadow(player);
      orbit.shadow(enemy);
    } else {
      for (const f of [player,enemy]) {
        c.fillStyle="rgba(9,8,22,.28)";
        c.beginPath(); c.ellipse(mid(f),feet,33,4,0,0,2*Math.PI); c.fill();
      }
    }
  } else {
    const scene = background.image;
  c.fillStyle = "#101128";
  c.fillRect(0, 0, canvas.width, canvas.height);
  if (scene.complete && scene.naturalWidth) {
    const height = scene.naturalHeight < feet ? feet + 34 : canvas.height;
    c.drawImage(scene, 0, 0, canvas.width, height);
  }

  if (stages[map.selectedIndex].shop) {
    shop.update();
  }

  c.fillStyle = "#ffffff26";
  c.fillRect(0, 0, canvas.width, canvas.height);
  }

  // ==========================================
  // AFTRYK FRA HOP
  // ==========================================

  if (mark) {
    const t = mark.age++ / 24;

    if (t >= 1) {
      mark = null;
    } else if (imprint.naturalWidth) {
      const w = 90 + 75 * (1 - (1 - t) ** 4);

      const h = (w * imprint.naturalHeight) / imprint.naturalWidth;

      c.save();

      c.globalAlpha = (1 - t) ** 1.4;

      orbit.local(mark.x);
      c.drawImage(imprint, mark.x - w * 0.48, feet - h * 0.71, w, h);

      c.restore();
    }
  }

  // ==========================================
  // KARAKTERER OG ANGREB
  // ==========================================

  updateFighter(player, 1);

  const krugerHit = kruger.pose === "attack3" ? "dragon" : "laser";
  let kind = dash ? "roll" : beam ? "beam" : enemy === kruger ? krugerHit : "melee";

  let hit;

  if (dash) {
    hit = updateDash();
  } else if (beam) {
    if (orbit.active) {
      const world = c, x = mid(enemy);
      c = orbit.begin(x);
      hit = updateBeam();
      c = world; orbit.end(x,570);
    } else hit = updateBeam();
  } else {
    updateFighter(enemy, -1);

    hit = !finished && hits(enemy, player, 2);
    if (hit && enemy === bathan) kind = bathan.hitKind;
  }

  const duckTarget = !finished && updateDuck();
  const starTarget = bathan === player ? enemy : player;
  const starHits = !finished && bathan.stars.length ? bathan.updateStars(starTarget) : 0;

  c.restore();

  // ==========================================
  // ROUND 1 / ROUND 2 / FINAL ROUND
  // ==========================================

  if (intro) {
    drawScore();
    drawControls();

    if (age < 60) {
      fightText(duel.title, 512, 213, 74, age);
    } else {
      fightText("FIGHT!", 512, 213, 98, age - 60, "#fff");
    }

    // Aktiver styring og AI efter introen
    if (age >= 89) {
      clearInput();

      finished = false;
      duel.phase = "fight";
    }

    return;
  }

  // ==========================================
  // DAMAGE OG COMBOS
  // ==========================================

  if (!outro) {
    const leftHit = hits(player, enemy, 4);

    if (leftHit) {
      registerHit(enemy, player === bathan ? bathan.hitKind : player === kruger ? krugerHit : "melee");
    }

    if (hit) {
      registerHit(player, kind);
    }

    if (duckTarget && duckTarget.health > 0) {
      registerHit(duckTarget, "duck");
    }

    for (let n = 0; n < starHits && starTarget.health > 0; n++) {
      registerHit(starTarget, "shuriken");
    }

    // Begge rammer samtidig
    if ((leftHit || duckTarget === enemy || (starHits && starTarget === enemy)) &&
        (hit || duckTarget === player || (starHits && starTarget === player))) {
      duel.chain = null;
    }

    drawGuard(player);
    drawGuard(enemy);
    drawControls();
  }

  frame++;

  if (dash && frame - dash.start >= dashDuration) {
    dash = null;
  }

  // ==========================================
  // KO ANIMATION
  // ==========================================

  if (outro) {
    if (age >= 9 && age < (duel.ko ? 120 : 80)) {
      fightText(duel.title, 512, 196, duel.title === "K.O." ? 132 : 72, age - 9, "#ffda53");
    }
  } else {
    // ========================================
    // TIMER
    // ========================================

    if (frame % fps === 0) {
      clock.textContent = 60 - frame / fps;
    }

    // Tjek om runden er slut
    if (frame >= 60 * fps || !player.health || !enemy.health) {
      endRound();
    }
  }

  drawScore();
}

// =====================================================
// BANER
// =====================================================

// Animerede baner i spillets logiske koordinater, 1024 x 576.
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

const liveStages = createArenas(c);
const orbit = makeOrbit(c,liveStages.orbitImage);
let arenaTick = 0;
const stages = [
  {
    name: "Tempelgården",
    src: "./img/background.png",
    shop: true,
  },
];

// =====================================================
// STARTMENU
// =====================================================

const hud = document.querySelector("#hud");

const ui = document.createElement("section");

document.querySelector("#overlay").append(ui);

ui.id = "fightMenu";

ui.innerHTML = `
  <style>
    #fightMenu {
      position: absolute;
      inset: 0;
      pointer-events: auto;

      display: grid;
      place-content: center;
      text-align: center;

      font: bold 16px Arial, sans-serif;
      color: white;

      background:
        linear-gradient(
          #08091add,
          #171531ba,
          #060814f5
        ),
        #090b1e var(--map) center/cover;
    }

    #fightMenu [hidden],
    #fightMenu[hidden] {
      display: none !important;
    }

    #fightMenu button,
    #fightMenu select {
      cursor: pointer;
      font: inherit;
      border: 0;
      color: inherit;
    }

    #fightMenu :focus-visible {
      outline: 3px solid white;
      outline-offset: 4px;
    }

    #fightMenu h1 {
      font: italic 1000 55px/1 Arial, sans-serif;
      letter-spacing: -2px;
      margin: 0 0 26px;
      text-shadow: 4px 5px #09091f;
    }

    #fightMenu em {
      color: #ffd54b;
    }

    #fightMenu .duel {
      display: flex;
      gap: 18px;
      justify-content: center;
      position: relative;
    }

    #fightMenu .pick i:empty {
      display: none;
    }

    #fightMenu .pick {
      position: relative;
      overflow: hidden;

      width: 222px;
      height: 228px;

      border: 3px solid #ffffff40;

      background:
        repeating-linear-gradient(
          120deg,
          #ffffff06 0 3px,
          transparent 3px 12px
        ),
        radial-gradient(
          ellipse at 50% 70%,
          var(--glow),
          #11132c
        );

      transform: skew(-5deg);
      transition: .15s;
    }

    #fightMenu .pick:hover {
      filter: brightness(1.2);
    }

    #fightMenu .pick[aria-pressed=true] {
      border-color: #ffd54b;
      box-shadow: 0 0 26px #ffbd322f;
    }

    #fightMenu .pick b {
      position: absolute;

      bottom: 0;
      left: 0;
      right: 0;

      padding: 38px 0 11px;

      background: linear-gradient(
        transparent,
        #090b1ef5
      );

      font: italic 900 25px Arial;
    }

    #fightMenu .pick i {
      position: absolute;

      left: 10px;
      top: 10px;

      padding: 5px 12px;

      font-weight: 900;
      background: #101222;
    }

    #fightMenu [aria-pressed=true] i {
      background: #ffd54b;
      color: #161325;
    }

    #fightMenu .portrait {
      position: absolute;

      left: 50%;
      top: 44%;

      width: var(--cw,548px);
      height: var(--ch,548px);

      transform:
        skew(5deg)
        translate(-50%, -50%);

      background-size: auto 100%;
      background-repeat: no-repeat;

      animation:
        stance .85s steps(var(--n)) infinite;
    }

    @keyframes stance {
      to {
        background-position:
          calc(-1 * var(--cw,548px) * var(--n)) 0;
      }
    }

    #fightMenu .pick.kruger {
      --cw: 344px;
      --ch: 258px;
    }

    #fightMenu .pick.bathan {
      --cw: 258px;
      --ch: 258px;
    }

    #fightMenu .pick.bathan .portrait {
      top: 44%;
      animation-duration: 1.067s;
    }

    #fightMenu .pick.kruger .portrait {
      top: 48%;
      animation-duration: 1.333s;
    }

    @media (prefers-reduced-motion: reduce) {
      #fightMenu .portrait { animation: none; }
    }

    #fightMenu p {
      color: #edeafa;
      margin: 19px 0 23px;
    }

    #fightMenu .actions {
      display: flex;
      gap: 12px;
      justify-content: center;
    }

    #fightMenu label,
    #fightMenu .back {
      display: flex;
      align-items: center;

      padding: 0 14px;
      gap: 10px;

      background: #15172c;
      border: 1px solid #ffffff55;
    }

    #fightMenu .stage:before {
      content: "";

      width: 56px;
      height: 44px;

      background:
        #090b1e var(--map) center/cover;
    }

    #fightMenu select {
      background: #15172c;
      padding: 10px 0;
    }

    #fightMenu .go {
      background: #ffd54b;
      color: #181423;

      font: italic 1000 22px Arial;

      min-width: 218px;
      padding: 19px 22px;

      box-shadow: 0 4px #b96c16;
    }

    #fightMenu .go:hover {
      background: #ffe98e;
    }

    #fightMenu.end {
      background: #09091dbd;
    }
  </style>

  <div id="setup">

    <div class="stepLabel"></div>
    <h1 aria-live="polite">
      VÆLG DIN <em>FIGHTER</em>
    </h1>

    <div class="duel"></div>
    <div class="arenaChoices" hidden></div>

    <p></p>

  </div>

  <h1 id="winner" hidden></h1>

  <div class="actions">

    <button class="stepBack" hidden>← Tilbage</button>
    <label class="stage" hidden>
      BANE
      <select aria-label="Vælg bane"></select>
    </label>

    <label class="rival" hidden>
      MOD
      <select aria-label="Vælg AI-modstander"></select>
    </label>

    <label class="level">
      AI

      <select aria-label="Sværhedsgrad">
        <option>Easy</option>
        <option selected>Medium</option>
        <option>Hard</option>
      </select>
    </label>

    <button class="back" hidden>
      Tilbage til menu
    </button>

    <button class="go">
      START FIGHT
    </button>

  </div>
`;

// =====================================================
// MENU ELEMENTER
// =====================================================

const get = (s) => ui.querySelector(s);

const map = get(".stage select");
const difficulty = get(".level select");
const go = get(".go");

const names = ["Samurai Mack", "Anton", "Krüger", "Bathan"];
document.title = names.join(" · ");
const rival = get(".rival select");
let selected = 1, opponent = 0;
let menuStep = 0;

let playing = false;

// =====================================================
// VÆLG BANE
// =====================================================

stages.push(...liveStages.list);

stages.forEach((s, i) => {
  map.add(new Option(s.name, i));
});

map.onchange = () => {
  ui.style.setProperty("--map", 'url("' + stages[map.selectedIndex].src + '")');
};

map.onchange();

// =====================================================
// KARAKTERKORT
// =====================================================

const cards = roster.map((fighter, i) => {
  const card = document.createElement("button");

  const idle = fighter.sprites.idle;

  card.className = "pick";
  if (fighter === kruger) card.classList.add("kruger");
  if (fighter === bathan) card.classList.add("bathan");

  card.style.setProperty("--glow", ["#c33842", "#127ebe", "#8434c3", "#da6917"][i]);

  card.style.setProperty("--n", idle.framesMax);

  card.innerHTML = '<span class="portrait"></span>' + "<b>" + names[i] + "</b>" + "<i></i>";

  const portrait = () => {
    card.firstChild.style.backgroundImage = 'url("' + idle.image.src + '")';
  };

  idle.image.onload = () => {
    if (fighter === anton && idle.image.naturalWidth===7488 && idle.image.naturalHeight===900) {
      idle.framesMax=12;
      card.style.setProperty("--n",12);
      const p=card.firstChild.style;
      p.setProperty("--cw","312px");p.setProperty("--ch","450px");
      p.marginLeft="-60px";p.top="60%";p.animationDuration="1s";
      if(fighter.image===idle.image) fighter.framesMax=12;
    }
    portrait();
  };
  if(idle.image.complete)idle.image.onload();

  portrait();

  card.onclick = () => {
    if (menuStep === 1) {
      if (i === selected) return;
      opponent = i;
      rival.value = String(i);
    } else return choose(i);
    renderStep();
  };

  get(".duel").append(card);

  return card;
});

// =====================================================
// VÆLG KARAKTER
// =====================================================

function choose(index) {
  const next = Number(index);
  if (next === opponent) opponent = selected;
  selected = next;
  rival.options.length = 0;
  names.forEach((name, i) => {
    if (i !== selected) rival.add(new Option(name, String(i)));
  });
  rival.value = String(opponent);
  renderStep();
}

function refreshCards() {
  if (roster[selected] === bathan || roster[opponent] === bathan) bathan.loadMoves();
  cards.forEach((card, i) => {
    const chosen = i === (menuStep === 1 ? opponent : selected);
    card.hidden = menuStep === 1 && i === selected;
    card.setAttribute("aria-pressed", String(chosen));
    card.lastChild.textContent = chosen ? "VALGT" : "";
  });
  const attacks = [
    "U  Sværdslag",
    "U  Slå   ·   I  Kamehameha   ·   O  Bubblegum Roll",
    "U  Islaser   ·   I  Psyduck   ·   O  Ink Dragon",
    "U  Dragespark   ·   I  Stjernevifte   ·   O  Skyggebrud"
  ];
  get("p").textContent = "A/D  Gå   ·   W  Hop   ·   S  Fald hurtigt   ·   J  Block   ·   " +
    attacks[selected];
}

rival.onchange = () => {
  opponent = Number(rival.value);
  refreshCards();
};

// =====================================================
// VIS MENU
// =====================================================

function showMenu(end) {
  playing = false;
  finished = true;

  ui.hidden = false;

  hud.style.display = "none";
  result.style.display = "none";

  ui.classList.toggle("end", end);

  get("#setup").hidden = end;
  get(".level").hidden = true;
  stepBack.hidden = true;

  get("#winner").hidden = !end;
  get(".back").hidden = !end;

  get("#winner").textContent = result.textContent;

  if (end) go.textContent = "RESTART FIGHT";
  else {
    menuStep = 0;
    renderStep();
  }

  go.focus();
}

// =====================================================
// START OG RESTART FIGHT
// =====================================================

function startFight() {
  // Vælg den korrekte AI og sværhedsgrad

  human = roster[selected];
  bot = roster[opponent];
  // Angrebslogikken bruger faste roller for Anton og samuraien uanset startside.
  player = bot === samurai || human === anton ? bot : human;
  enemy = player === human ? bot : human;
  const levels = bot === bathan ? bathanLevels : bot === kruger ? krugerLevels : bot === anton ? antonLevels : samuraiLevels;
  level = levels[difficulty.value] || levels.Medium;
  duel = duck = null;
  nextDuck = 0;
  nextDragon = 0;
  kruger.resetPose();
  bathan.resetPose();

  // Nulstil AI

  ai = {
    hold: 0,
    attack: 0,
    retreat: 0,

    jump: 30,
    jumpBy: 210,

    airDash: false,
  };

  // Valgt bane

  const stage = stages[map.selectedIndex];
  arenaTick = 0;
  orbit.reset(stage.fx === "sky");

  if (background.image.getAttribute("src") !== stage.src) {
    background.image.src = stage.src;
  }

  // Samme startside som på HUD'en i alle runder, også ved genstart.
  for (const f of [human, bot]) {
    const right = f === bot;
    Object.assign(f, {
      health: startingHealth,

      dead: false,
      isAttacking: false,

      image: f.sprites.idle.image,
      framesMax: f.sprites.idle.framesMax,

      framesCurrent: 0,
      framesElapsed: 0,

      punchFrame: 0,

      // Nulstil anti-spam

      combo: {
        used: 0,
        last: -999,
        unlock: 0,
      },

      // Nulstil block

      guard: {
        active: false,
        since: -999,
        hit: -999,
        perfect: -999,

        broken: 0,
        count: 0,
      },

      facing: right ? -1 : 1,
    });

    f.position.x = orbit.active
      ? 512 - f.width / 2 + (right ? 158 : -158)
      : right ? 822.5 : stage.fx === "tag" ? 280 : 152.5;
    f.position.y = ground;

    f.velocity.x = 0;
    f.velocity.y = 0;
  }

  // Nulstil healthbars

  healthBar(human);
  healthBar(bot);

  // Nulstil spillet

  frame = 0;
  elapsed = 0;

  shake = 0;

  pushLeft = 0;
  pushDir = 0;

  nextBeam = 0;
  nextDash = 0;

  ai.land = bot.position.x;

  // Nulstil baggrund

  shop.framesCurrent = 0;
  shop.framesElapsed = 0;

  // Nulstil specialangreb

  beam = null;
  dash = null;
  mark = null;

  clearInput();

  // Nulstil timer

  clock.textContent = 60;
  result.textContent = "";

  hud.style.display = "flex";

  ui.hidden = true;

  finished = false;
  playing = true;

  lastTime = performance.now();

  document.activeElement?.blur();
}

// =====================================================
// MENU KNAPPER
// =====================================================

const arenaChoices = get(".arenaChoices");
const stepBack = get(".stepBack");
const arenaCards = stages.map((stage, i) => {
  const b = document.createElement("button");
  b.className = "arenaChoice";
  const img = document.createElement("img");
  img.alt = "";
  img.src = stage.src;
  const label = document.createElement("span");
  label.textContent = stage.name;
  b.append(img, label);
  b.onclick = () => {
    map.selectedIndex = i;
    map.onchange();
    renderStep();
  };
  arenaChoices.append(b);
  return b;
});

function renderStep() {
  get(".stepLabel").textContent = "TRIN " + (menuStep + 1) + " / 3";
  get("h1").innerHTML = ["VÆLG DIN <em>FIGHTER</em>", "VÆLG DIN <em>MODSTANDER</em>", "VÆLG DIN <em>ARENA</em>"][menuStep];
  get(".duel").hidden = menuStep === 2;
  get("p").hidden = true;
  refreshCards();
  arenaChoices.hidden = menuStep !== 2;
  arenaCards.forEach((b, i) => b.setAttribute("aria-pressed", String(i === map.selectedIndex)));
  get(".level").hidden = menuStep !== 1;
  stepBack.hidden = menuStep === 0;
  go.textContent = menuStep === 2 ? "START FIGHT" : "NÆSTE →";
}

stepBack.onclick = () => {
  menuStep = Math.max(0, menuStep - 1);
  renderStep();
  go.focus();
};
go.onclick = () => {
  if (ui.classList.contains("end") || menuStep === 2) return startFight();
  menuStep++;
  renderStep();
  go.focus();
};

get(".back").onclick = () => {
  showMenu(false);
};

// =====================================================
// MENU KEYBOARD
// =====================================================

window.addEventListener("keydown", (e) => {
  if (playing || e.target === map || e.target === rival || e.target === difficulty || e.repeat) {
    return;
  }

  if (e.key === "Enter" && e.target === document.body) {
    return go.click();
  }

  if (ui.classList.contains("end")) {
    return;
  }

  if (e.code === "Escape" && menuStep > 0) return stepBack.click();
  if (["KeyA", "KeyD", "ArrowLeft", "ArrowRight"].includes(e.code)) {
    e.preventDefault();

    const step = e.code === "KeyD" || e.code === "ArrowRight" ? 1 : -1;
    if (menuStep === 2) {
      map.selectedIndex = (map.selectedIndex + step + stages.length) % stages.length;
      map.onchange();
      renderStep();
    } else if (menuStep === 1) {
      const n = rival.options.length;
      rival.selectedIndex = (rival.selectedIndex + step + n) % n;
      rival.onchange();
    } else choose((selected + step + roster.length) % roster.length);

    go.focus();
  }
});

// =====================================================
// ANIMATION LOOP
// =====================================================

let lastTime = performance.now();
let elapsed = 0;

function animate(now) {
  elapsed += Math.min(now - lastTime, 1000 / fps * 2);

  lastTime = now;

  let steps = 0;
  while (elapsed >= 1000 / fps && steps++ < 2) {
    tick();

    elapsed -= 1000 / fps;
  }

  requestAnimationFrame(animate);
}

// =====================================================
// START SPILLET
// =====================================================

choose(1);

showMenu(false);

requestAnimationFrame(animate);
