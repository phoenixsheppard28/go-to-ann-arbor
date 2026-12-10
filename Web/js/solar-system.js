import * as THREE from 'three/webgpu';

function planetTexture(colors, seed) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  const random = (x, y) => {
    const value = Math.sin(x * 127.1 + y * 311.7 + seed * 71.3) * 43758.5453;
    return value - Math.floor(value);
  };

  for (let y = 0; y < canvas.height; y++) {
    const band = Math.sin(y * 0.17 + seed) * 0.25 + Math.sin(y * 0.52 + seed * 2) * 0.1;
    const color = new THREE.Color(colors[Math.floor((band + 0.5) * colors.length) % colors.length]).convertLinearToSRGB();
    for (let x = 0; x < canvas.width; x += 4) {
      const variation = 0.78 + random(Math.floor(x / 4), Math.floor(y / 3)) * 0.4;
      context.fillStyle = `rgb(${Math.round(color.r * 255 * variation)}, ${Math.round(color.g * 255 * variation)}, ${Math.round(color.b * 255 * variation)})`;
      context.fillRect(x, y, 4, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createSolarSystem(scene, earthGroup) {
  const sun = new THREE.Mesh(new THREE.SphereGeometry(12, 32, 24), new THREE.MeshBasicNodeMaterial({ color: 0xffba52 }));
  sun.name = 'Sun';
  sun.position.set(-105, 65, -190);
  scene.add(sun);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(14, 24, 16), new THREE.MeshBasicNodeMaterial({ color: 0xffb647, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.BackSide }));
  sun.add(glow);

  const definitions = [
    { name: 'Mercury', radius: 1.8, at: [-58, 28, -130], colors: ['#74706c', '#aaa39a', '#595857'] },
    { name: 'Venus', radius: 3.1, at: [-27, 34, -155], colors: ['#c69d61', '#e1c596', '#a67643'] },
    { name: 'Mars', radius: 2.5, at: [38, 31, -135], colors: ['#8c3f2d', '#bb6843', '#d59662'] },
    { name: 'Jupiter', radius: 8, at: [91, 40, -185], colors: ['#aa7154', '#e0c6a4', '#bd8d70', '#f1d9b3'] },
    { name: 'Saturn', radius: 6.4, at: [-88, -10, -145], colors: ['#b3956b', '#dfcb9e', '#c8ab78'] },
    { name: 'Uranus', radius: 4.2, at: [110, -20, -190], colors: ['#8cc5ca', '#b4d8d4', '#74afb9'] },
    { name: 'Neptune', radius: 4, at: [-125, 16, -205], colors: ['#264f9f', '#447ac5', '#183c88'] }
  ];
  const planets = definitions.map((definition, index) => {
    const group = new THREE.Group();
    group.name = definition.name;
    group.position.set(...definition.at);
    const material = new THREE.MeshStandardNodeMaterial({ map: planetTexture(definition.colors, index + 1), roughness: 1 });
    const globe = new THREE.Mesh(new THREE.SphereGeometry(definition.radius, 32, 24), material);
    group.add(globe);
    if (definition.name === 'Saturn' || definition.name === 'Uranus') {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(definition.radius * 1.3, definition.radius * 2.15, 64),
        new THREE.MeshStandardNodeMaterial({ color: definition.name === 'Saturn' ? 0xc8b484 : 0x9fc9cb, transparent: true, opacity: 0.75, side: THREE.DoubleSide, roughness: 1 })
      );
      ring.rotation.x = 0.4;
      group.add(ring);
    }
    scene.add(group);
    return { group, globe, at: definition.at, speed: 0.012 / (index + 1), phase: index * 1.7 };
  });

  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.6, 24, 16),
    new THREE.MeshStandardNodeMaterial({ map: planetTexture(['#777d82', '#b9b9b0', '#8f9293'], 10), roughness: 1 }));
  moon.name = 'Moon';
  earthGroup.add(moon);
  let time = 0;

  return {
    update(dt) {
      time += dt;
      sun.rotation.y += dt * 0.002;
      moon.position.set(Math.cos(time * 0.035) * 76, Math.sin(time * 0.02) * 12, Math.sin(time * 0.035) * 76);
      moon.rotation.y += dt * 0.008;
      for (const planet of planets) {
        planet.globe.rotation.y += dt * (0.007 + planet.speed);
        planet.group.position.x = planet.at[0] + Math.sin(time * planet.speed + planet.phase) * 5;
        planet.group.position.z = planet.at[2] + Math.cos(time * planet.speed + planet.phase) * 5;
      }
    }
  };
}

export { createSolarSystem };
