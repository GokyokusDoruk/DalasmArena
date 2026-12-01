// Element arenaları: zemin rengi, gökyüzü ve havada uçuşan parçacıklar.
import * as THREE from 'three';
import { ARENA } from '../battle/sim.js';

const PLAIN = { sky: 0x131c28, tint: 0xffffff };
// rise: parçacığın dikey hızı, drift: yatay hız
const THEMES = {
  ates: { sky: 0x2a0f0a, tint: 0xff8a5a, color: 0xff7a1a, rise: 1.6, drift: 0.3, size: 0.16 },
  su: { sky: 0x08203a, tint: 0x6fb8ff, color: 0xaee4ff, rise: -6, drift: 0.2, size: 0.09 },
  toprak: { sky: 0x241a0e, tint: 0xd8a868, color: 0xcfae78, rise: -0.5, drift: 0.8, size: 0.13 },
  hava: { sky: 0x1d3a42, tint: 0xd8fff6, color: 0xffffff, rise: 0.1, drift: 7, size: 0.11 },
};

export class ArenaTheme {
  constructor(scene) {
    this.scene = scene;
    this.points = null;
    this.look = null;
  }

  set(element) {
    this.look = element ? THEMES[element.id] : null;
    const base = this.look ?? PLAIN;
    this.scene.background.setHex(base.sky);
    this.scene.fog.color.setHex(base.sky);
    this.scene.userData.floor.material.color.setHex(base.tint);
    if (this.points) {
      this.scene.remove(this.points);
      this.points.geometry.dispose();
      this.points.material.dispose();
      this.points = null;
    }
    if (!this.look) return;
    const count = 220;
    const position = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      position.set([(Math.random() - 0.5) * ARENA.w * 2.6, Math.random() * 8, (Math.random() - 0.5) * ARENA.h * 2.6], i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    this.points = new THREE.Points(geometry, new THREE.PointsMaterial({ color: this.look.color, size: this.look.size * 1.4, transparent: true, opacity: 0.8, depthWrite: false }));
    this.scene.add(this.points);
  }

  tick(dt, time) {
    if (!this.points) return;
    const p = this.points.geometry.attributes.position;
    const limit = ARENA.w * 1.3;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i) + this.look.drift * dt * (1 + Math.sin(time + i) * 0.4);
      let y = p.getY(i) + this.look.rise * dt;
      if (x > limit) x -= limit * 2;
      if (y > 8) y -= 8;
      if (y < 0) y += 8;
      p.setXY(i, x, y);
    }
    p.needsUpdate = true;
  }
}
