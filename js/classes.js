class Sprite {
  constructor({ position, imageSrc, scale = 1, framesMax = 1, offset = { x: 0, y: 0 } }) {
    this.position = position;
    this.width = 50;
    this.height = 150;
    this.image = new Image();
    this.image.src = imageSrc;
    this.scale = scale;
    this.framesMax = framesMax;
    this.framesCurrent = 0;
    this.framesElapsed = 0;
    this.framesHold = 5;
    this.offset = offset;
  }

  draw() {
    const img = this.image;

    if (!img.complete || !img.naturalWidth) return;

    const w = img.naturalWidth / this.framesMax;
    const h = img.naturalHeight;

    c.drawImage(img, this.framesCurrent * w, 0, w, h, this.position.x - this.offset.x, this.position.y - this.offset.y, w * this.scale, h * this.scale);
  }

  animateFrames() {
    this.framesElapsed++;

    if (this.framesElapsed % this.framesHold === 0) {
      this.framesCurrent = (this.framesCurrent + 1) % this.framesMax;
    }
  }

  update() {
    this.draw();
    this.animateFrames();
  }
}

// ========================================
// FIGHTER
// ========================================

class Fighter extends Sprite {
  constructor({
    position,
    velocity,
    color = "red",
    imageSrc,
    scale = 1,
    framesMax = 1,
    offset = { x: 0, y: 0 },
    sprites,
    attackBox = {
      offset: { x: 0, y: 0 },
    },
  }) {
    super({
      position,
      imageSrc,
      scale,
      framesMax,
      offset,
    });

    this.velocity = velocity;
    this.color = color;
    this.health = 100;
    this.dead = false;
    this.isAttacking = false;

    this.attackBox = {
      position: {
        ...position,
      },
      offset: attackBox.offset,
      width: attackBox.width,
      height: attackBox.height,
    };

    this.sprites = sprites;

    for (const sprite of Object.values(sprites)) {
      sprite.image = new Image();
      sprite.image.src = sprite.imageSrc;
    }
  }

  // ========================================
  // MARY POPPINS PARAPLY
  // ========================================

  drawUmbrella() {
    const img = this.image;

    const sx = this.framesCurrent * 1000;

    const k = this.scale / 5;

    const x = this.position.x - this.offset.x;
    const y = this.position.y - this.offset.y;

    // Paraplyen folder sig ud under faldet

    const handY = y + 326 * k;

    const open = Math.min(1, Math.max(0.1, (handY - 2) / (136 * k)));

    // Tegn paraplyen

    c.drawImage(img, sx, 190, 1000, 136, x + 405 * k * (1 - open), handY - 136 * k * open, 1000 * k * open, 136 * k * open);

    // Tegn karakteren

    c.drawImage(img, sx, 326, 1000, 674, x, handY, 1000 * k, 674 * k);

    // ========================================
    // TEKST
    // ========================================

    c.save();

    const mid = this.position.x + this.width / 2;

    const flipped = c.getTransform().a < 0;

    // Sørg for at teksten aldrig spejlvendes

    if (flipped) {
      c.translate(2 * mid, 0);
      c.scale(-1, 1);
    }

    let tx = flipped ? 2 * mid - (x + 436 * k) : x + 436 * k;

    let ty = y + 168 * k;

    const half = 145 * k;

    // Flyt teksten ved siden af karakteren
    // hvis der ikke er plads over paraplyen

    if (ty < 90) {
      tx = mid + (mid < canvas.width / 2 ? 1 : -1) * (half + 72);

      ty = 94;
    }

    // Hold teksten inden for banen

    tx = Math.max(half + 4, Math.min(canvas.width - half - 4, tx));

    // Tegn teksten fra spritesheetet

    c.drawImage(img, sx + 291, 147, 290, 42, tx - half, ty - 21 * k, 290 * k, 42 * k);

    c.restore();
  }

  // ========================================
  // UPDATE
  // ========================================

  update() {
    // Brug speciel rendering til Antons paraply

    if (this === enemy && this.image === this.sprites.fall.image && this.image.naturalWidth === 2000 && this.image.naturalHeight === 1000) {
      this.drawUmbrella();
    } else {
      this.draw();
    }

    if (!this.dead) {
      this.animateFrames();
    }

    // Attackbox

    const box = this.attackBox;

    box.position.x = this.position.x + box.offset.x;

    box.position.y = this.position.y + box.offset.y;

    if (Knockout.active) return Knockout.move(this);

    // Bevægelse

    this.position.x += this.velocity.x;
    this.position.y += this.velocity.y;

    // Tyngdekraft

    if (this.position.y + this.height + this.velocity.y >= canvas.height - 96) {
      this.velocity.y = 0;
      this.position.y = 330;
    } else {
      this.velocity.y += gravity;
    }
  }

  // ========================================
  // ATTACK
  // ========================================

  attack() {
    this.switchSprite("attack1");
    this.isAttacking = true;
  }

  // ========================================
  // TAKE HIT
  // ========================================

  takeHit() {
    this.health -= 20;

    this.switchSprite(this.health <= 0 ? "death" : "takeHit");
  }

  // ========================================
  // SKIFT ANIMATION
  // ========================================

  switchSprite(name) {
    const { death, attack1, takeHit } = this.sprites;

    // Death animation

    if (this.image === death.image) {
      if (this.framesCurrent === death.framesMax - 1) {
        this.dead = true;
      }

      return;
    }

    // Vent på at angreb eller damage-animation
    // bliver færdig

    if ((this.image === attack1.image || this.image === takeHit.image) && this.framesCurrent < this.framesMax - 1) {
      return;
    }

    // Find næste animation

    const next = this.sprites[name];

    if (!next || this.image === next.image) {
      return;
    }

    this.image = next.image;
    this.framesMax = next.framesMax;
    this.framesCurrent = 0;
  }
}
