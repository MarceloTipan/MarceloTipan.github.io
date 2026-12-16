// Marbles that drop onto the hero's point field and roll on it.
//
// A few seconds after the page opens, three marbles fall on the right side
// of the field. They sit on the surface and roll down its slopes; the bump
// the cursor (or a finger) raises pushes them away, so they can be steered.
// A marble that rolls past the visible edge of the field falls off and
// fades. When all three are gone, three new ones drop.
//
// The physics runs on the sheet's own (local) coordinates: x across, y into
// the distance, z the height. heightAt(x, y) gives the surface height there,
// the same formula the shader uses to move the points.

import * as THREE from "three";

const COUNT = 3;
const FIRST_DROP = 3.5;      // seconds after the page opens
const NEXT_DROP = 1.5;       // seconds after the last marble is gone
const DROP_HEIGHT = 7;       // how high above the surface they start
const GRAVITY = 30;          // for the drop and the fall off the edge
const SLOPE_PULL = 16;       // how strongly a slope makes them roll
const FRICTION = 1.1;        // speed lost per second (1/s), so they settle
const MAX_SPEED = 9;
const BOUNCE = 0.35;         // share of the speed kept when landing
const FADE_TIME = 0.9;       // seconds to vanish after leaving the field

export class Marbles {
  /**
   * @param {THREE.Object3D} field The point field; marbles live in its coordinates.
   * @param {(x: number, y: number) => number} heightAt Surface height at (x, y).
   */
  constructor(field, heightAt) {
    this.heightAt = heightAt;
    this.marbles = [];
    this.waitFor = FIRST_DROP;
    this.bounds = { minX: -10, maxX: 10, minY: -8, maxY: 8 };
    this.radius = 0.34;
    this.dropArea = { x: [0.6, 0.85], y: [0.35, 0.7] };   // shares of the visible field

    const material = new THREE.MeshStandardMaterial({
      color: 0xf4f1ff,
      emissive: 0xffffff,
      emissiveIntensity: 0.18,
      roughness: 0.18,
      metalness: 0.05,
    });
    // A unit sphere, scaled to the radius when drawn
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 32, 20), material, COUNT);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    field.add(this.mesh);

    // A soft dark spot under each marble, so it looks like it rests on the field
    this.shadows = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
      COUNT,
    );
    this.shadows.count = 0;
    this.shadows.frustumCulled = false;
    field.add(this.shadows);
    this._matrix = new THREE.Matrix4();
    this._scale = new THREE.Vector3();
    this._position = new THREE.Vector3();
    this._rotation = new THREE.Quaternion();
  }

  /**
   * Fit the marbles to the layout.
   * @param bounds The part of the field on screen: past it, a marble falls off.
   * @param radius Marble size (smaller on phones, where the camera is closer).
   * @param dropArea Where they fall: {x: [from, to], y: [from, to]}, as shares
   *     of the visible field (0 = left / near edge, 1 = right / far edge).
   */
  setLayout(bounds, radius, dropArea) {
    this.bounds = bounds;
    this.radius = radius;
    this.dropArea = dropArea;
  }

  update(dt) {
    if (this.marbles.length === 0) {
      this.waitFor -= dt;
      if (this.waitFor <= 0) this._drop();
    }
    for (const marble of this.marbles) this._move(marble, dt);
    this._collide();
    this.marbles = this.marbles.filter((marble) => marble.fade < 1);
    if (this.marbles.length === 0 && this.waitFor <= 0) this.waitFor = NEXT_DROP;
    this._draw();
  }

  // Three marbles over the right side of the field, apart from each other
  _drop() {
    const { minX, maxX, minY, maxY } = this.bounds;
    const { x: areaX, y: areaY } = this.dropArea;
    const lerp = (a, b, t) => a + (b - a) * t;
    const pick = ([from, to]) => from + Math.random() * (to - from);
    for (let tries = 0; this.marbles.length < COUNT && tries < 200; tries++) {
      const x = lerp(minX, maxX, pick(areaX));
      const y = lerp(minY, maxY, pick(areaY));
      // Apart from each other (less strict if the area is small)
      const gap = this.radius * (tries < 100 ? 5 : 2.2);
      if (this.marbles.some((m) => Math.hypot(m.x - x, m.y - y) < gap)) continue;
      this.marbles.push({
        x, y,
        z: this.heightAt(x, y) + this.radius + DROP_HEIGHT * (1 + Math.random() * 0.4),
        vx: 0, vy: 0, vz: 0,
        state: "dropping",
        fade: 0,
      });
    }
  }

  _move(marble, dt) {
    const ground = this.heightAt(marble.x, marble.y) + this.radius;

    if (marble.state === "falling") {   // off the edge: drop and fade away
      marble.vz -= GRAVITY * dt;
      marble.x += marble.vx * dt;
      marble.y += marble.vy * dt;
      marble.z += marble.vz * dt;
      marble.fade = Math.min(1, marble.fade + dt / FADE_TIME);
      return;
    }

    if (marble.state === "dropping") {
      marble.vz -= GRAVITY * dt;
      marble.z += marble.vz * dt;
      if (marble.z > ground) return;
      marble.z = ground;
      marble.vz = -marble.vz * BOUNCE;
      if (marble.vz < 1.5) marble.state = "rolling";   // a small bounce, then it rolls
      return;
    }

    // Rolling: the slope under the marble pulls it downhill
    const e = 0.05;
    const slopeX = (this.heightAt(marble.x + e, marble.y) - this.heightAt(marble.x - e, marble.y)) / (2 * e);
    const slopeY = (this.heightAt(marble.x, marble.y + e) - this.heightAt(marble.x, marble.y - e)) / (2 * e);
    marble.vx -= slopeX * SLOPE_PULL * dt;
    marble.vy -= slopeY * SLOPE_PULL * dt;
    const keep = Math.exp(-FRICTION * dt);
    marble.vx *= keep;
    marble.vy *= keep;
    const speed = Math.hypot(marble.vx, marble.vy);
    if (speed > MAX_SPEED) {
      marble.vx *= MAX_SPEED / speed;
      marble.vy *= MAX_SPEED / speed;
    }
    marble.x += marble.vx * dt;
    marble.y += marble.vy * dt;
    marble.z = this.heightAt(marble.x, marble.y) + this.radius;

    const { minX, maxX, minY, maxY } = this.bounds;
    if (marble.x < minX || marble.x > maxX || marble.y < minY || marble.y > maxY) {
      marble.state = "falling";
      marble.vz = 0;
    }
  }

  // Marbles bounce off each other like billiard balls of the same weight
  _collide() {
    const live = this.marbles.filter((m) => m.state !== "falling");
    const touching = this.radius * 2;
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const a = live[i];
        const b = live[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist >= touching || dist === 0) continue;
        const nx = dx / dist, ny = dy / dist, nz = dz / dist;
        // Push them apart so they never overlap
        const push = (touching - dist) / 2;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        // Trade the part of their speed along the line between them
        const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny + (a.vz - b.vz) * nz;
        if (closing <= 0) continue;   // already moving apart
        const impulse = closing * 0.95;
        a.vx -= impulse * nx; a.vy -= impulse * ny; a.vz -= impulse * nz;
        b.vx += impulse * nx; b.vy += impulse * ny; b.vz += impulse * nz;
      }
    }
  }

  _draw() {
    this.mesh.count = this.shadows.count = this.marbles.length;
    this.marbles.forEach((marble, i) => {
      const size = this.radius * (1 - marble.fade);
      this._position.set(marble.x, marble.y, marble.z);
      this._scale.setScalar(Math.max(size, 0.0001));
      this._matrix.compose(this._position, this._rotation, this._scale);
      this.mesh.setMatrixAt(i, this._matrix);

      // The shadow stays on the surface; it grows and darkens as the marble
      // comes down, and is gone once it falls off the edge
      const ground = this.heightAt(marble.x, marble.y);
      const height = Math.max(0, marble.z - this.radius - ground);
      const near = marble.state === "falling" ? 0 : 1 / (1 + height * 0.35);
      this._position.set(marble.x, marble.y, ground + 0.02);
      this._scale.setScalar(Math.max(this.radius * 3.2 * near, 0.0001));
      this._matrix.compose(this._position, this._rotation, this._scale);
      this.shadows.setMatrixAt(i, this._matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.shadows.instanceMatrix.needsUpdate = true;
  }
}

// A round, soft-edged dark spot, drawn once on a small canvas
function shadowTexture() {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(8, 4, 20, 0.75)");
  gradient.addColorStop(1, "rgba(8, 4, 20, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}
