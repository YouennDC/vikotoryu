// rank.js: hidden difficulty that settles where the player is hit about once every `targetGap` seconds
export class Rank {
  constructor({ start = 0.35, min = 0, max = 1, perHit = 0.08, targetGap = 40 } = {}) {
    Object.assign(this, { value: start, min, max, perHit, up: perHit / targetGap });
  }
  add(d) { this.value = Math.max(this.min, Math.min(this.max, this.value + d)); }
  tick(dt, underFire) { if (underFire) this.add(this.up * dt); }  // idle time must not raise it
  hit() { this.add(-this.perHit); }
  death() { this.add(-this.perHit * 2); }
}
