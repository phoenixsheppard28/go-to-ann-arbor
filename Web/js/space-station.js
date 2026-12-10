import * as THREE from 'three/webgpu';

function createSpaceStation() {
  const station = new THREE.Group();
  station.name = 'Space station';

  const white = new THREE.MeshStandardNodeMaterial({ color: 0xd9ddd8, metalness: 0.72, roughness: 0.34 });
  const silver = new THREE.MeshStandardNodeMaterial({ color: 0x8e9da3, metalness: 0.82, roughness: 0.28 });
  const dark = new THREE.MeshStandardNodeMaterial({ color: 0x252e37, metalness: 0.62, roughness: 0.42 });
  const gold = new THREE.MeshStandardNodeMaterial({ color: 0xb68b44, metalness: 0.7, roughness: 0.36 });
  const glass = new THREE.MeshStandardNodeMaterial({ color: 0x153b5c, metalness: 0.45, roughness: 0.15 });
  const cell = new THREE.MeshStandardNodeMaterial({ color: 0x172c59, metalness: 0.3, roughness: 0.42, side: THREE.DoubleSide });
  const grid = new THREE.MeshStandardNodeMaterial({ color: 0x8799a9, metalness: 0.72, roughness: 0.35 });

  const add = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const beam = (parent, a, b, radius, material = silver) => {
    const direction = new THREE.Vector3().subVectors(b, a);
    const mesh = add(parent, new THREE.CylinderGeometry(radius, radius, direction.length(), 8), material);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    return mesh;
  };
  const point = (x, y, z) => new THREE.Vector3(x, y, z);

  for (let index = -6; index < 6; index++) {
    const x0 = index * 0.7, x1 = (index + 1) * 0.7;
    for (const y of [-0.34, 0.34]) {
      for (const z of [-0.34, 0.34]) beam(station, point(x0, y, z), point(x1, y, z), 0.035);
    }
    for (const x of [x0, x1]) {
      for (const y of [-0.34, 0.34]) beam(station, point(x, y, -0.34), point(x, y, 0.34), 0.028);
      for (const z of [-0.34, 0.34]) beam(station, point(x, -0.34, z), point(x, 0.34, z), 0.028);
    }
    beam(station, point(x0, -0.34, -0.34), point(x1, 0.34, -0.34), 0.019);
    beam(station, point(x0, 0.34, 0.34), point(x1, -0.34, 0.34), 0.019);
  }

  const module = (x, y, z, length, radius, axis = 'z') => {
    const body = add(station, new THREE.CylinderGeometry(radius, radius, length, 16), white, x, y, z);
    body.rotation.x = axis === 'z' ? Math.PI / 2 : 0;
    if (axis === 'x') body.rotation.z = Math.PI / 2;
    for (const end of [-1, 1]) {
      const cap = add(station, new THREE.CylinderGeometry(radius * 1.06, radius * 1.06, 0.09, 16), silver,
        x + (axis === 'x' ? end * length * 0.48 : 0), y + (axis === 'y' ? end * length * 0.48 : 0), z + (axis === 'z' ? end * length * 0.48 : 0));
      if (axis === 'z') cap.rotation.x = Math.PI / 2;
      if (axis === 'x') cap.rotation.z = Math.PI / 2;
    }
    for (let band = -1; band <= 1; band++) {
      const collar = add(station, new THREE.CylinderGeometry(radius * 1.025, radius * 1.025, 0.055, 16), dark,
        x + (axis === 'x' ? band * length * 0.3 : 0), y + (axis === 'y' ? band * length * 0.3 : 0), z + (axis === 'z' ? band * length * 0.3 : 0));
      if (axis === 'z') collar.rotation.x = Math.PI / 2;
      if (axis === 'x') collar.rotation.z = Math.PI / 2;
    }
  };

  module(0, -0.9, 0.25, 3.8, 0.62);
  module(0, -0.9, -1.95, 1.25, 0.48);
  module(0, -0.9, 2.2, 1.4, 0.5);
  module(0, -0.9, 0.3, 2.8, 0.43, 'x');
  module(0, -1.85, 0.35, 1.4, 0.42, 'y');
  add(station, new THREE.SphereGeometry(0.52, 16, 12), gold, 0, -1.85, 0.35);

  const cupola = add(station, new THREE.CylinderGeometry(0.38, 0.48, 0.42, 8), white, 0, -1.55, 1.6);
  cupola.rotation.x = Math.PI / 2;
  for (let index = 0; index < 8; index++) {
    const angle = index * Math.PI / 4;
    const window = add(station, new THREE.BoxGeometry(0.21, 0.24, 0.025), glass,
      Math.sin(angle) * 0.42, -1.55 + Math.cos(angle) * 0.42, 1.6);
    window.rotation.z = -angle;
  }

  for (const side of [-1, 1]) {
    for (const inner of [2.1, 3.25]) {
      const x = side * inner;
      beam(station, point(x, 0, 0), point(x, 0.4, 0), 0.08, dark);
      for (const z of [-1.9, 1.9]) {
        const wing = add(station, new THREE.BoxGeometry(1.05, 0.035, 3.15), cell, x, 0.48, z);
        add(station, new THREE.BoxGeometry(1.12, 0.045, 0.045), grid, x, 0.51, z);
        for (let stripe = -4; stripe <= 4; stripe++) {
          add(station, new THREE.BoxGeometry(0.025, 0.05, 3.15), grid, x + stripe * 0.13, 0.51, z);
        }
        for (let stripe = -11; stripe <= 11; stripe++) {
          add(station, new THREE.BoxGeometry(1.05, 0.05, 0.018), grid, x, 0.51, z + stripe * 0.13);
        }
        wing.rotation.x = -0.08 * side;
      }
    }
  }

  for (const side of [-1, 1]) {
    for (let index = 0; index < 3; index++) {
      const radiator = add(station, new THREE.BoxGeometry(0.025, 1.35, 0.8), white, side * (0.95 + index * 0.32), 0.95, -1.25);
      radiator.rotation.z = side * 0.06;
    }
  }

  for (const side of [-1, 1]) {
    beam(station, point(side * 0.5, 0.45, 0), point(side * 1.5, 1.35, 0.45), 0.025);
    add(station, new THREE.SphereGeometry(0.08, 8, 6), gold, side * 1.5, 1.35, 0.45);
  }
  add(station, new THREE.CylinderGeometry(0.15, 0.15, 0.3, 12), dark, 0, -0.9, 2.98).rotation.x = Math.PI / 2;

  station.position.set(3.2, -2.2, 4);
  return station;
}

export { createSpaceStation };
