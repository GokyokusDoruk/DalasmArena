// Efektlerde kullanılan geometri ve malzeme araçları.
import * as THREE from 'three';

const G = {
  ball: new THREE.IcosahedronGeometry(1, 1),
  rock: new THREE.DodecahedronGeometry(1, 0),
  cone: new THREE.ConeGeometry(1, 2, 7),
  openCone: new THREE.ConeGeometry(1, 2, 18, 1, true),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
  box: new THREE.BoxGeometry(1, 1, 1),
  crystal: new THREE.OctahedronGeometry(1, 0),
  torus: new THREE.TorusGeometry(1, 0.08, 6, 40),
  thickTorus: new THREE.TorusGeometry(1, 0.22, 8, 28, Math.PI * 1.25),
  disc: new THREE.CircleGeometry(1, 40),
  ring: new THREE.RingGeometry(0.9, 1, 48),
};

/** Her çağrıda yeni malzeme: saydamlığı nesne başına değiştirilebilir. */
export const light = (color, opacity = 1) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
export const soft = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });

export function mesh(parent, geo, material, pos = [0, 0, 0], scale = 1, rot = [0, 0, 0]) {
  const m = new THREE.Mesh(G[geo], material);
  m.position.set(...pos);
  m.scale.set(...(Array.isArray(scale) ? scale : [scale, scale, scale]));
  m.rotation.set(...rot);
  parent.add(m);
  return m;
}
export const flat = [-Math.PI / 2, 0, 0];
export const yawOf = (x, y) => Math.atan2(-y, x);


export const fade = (m, z, base) => { m.material.opacity = base * Math.min(1, Math.max(0, z.life) * 4); };
