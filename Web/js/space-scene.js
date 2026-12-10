import * as THREE from 'three/webgpu';
import { PersonCrowd, PersonRig, PERSON_BONES } from './pedestrians.js';
import { createSpaceStation } from './space-station.js';
import { createSolarSystem } from './solar-system.js';

function earthTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const context = canvas.getContext('2d');
  context.fillStyle = '#125679';
  context.fillRect(0, 0, canvas.width, canvas.height);

  const land = [
    [[-168,71],[-146,71],[-136,61],[-126,54],[-124,43],[-117,32],[-109,29],[-105,24],[-97,17],[-87,15],[-82,23],[-80,30],[-67,44],[-55,52],[-61,61],[-77,63],[-83,72],[-99,73],[-111,68],[-130,72],[-151,61]],
    [[-82,12],[-72,12],[-61,9],[-52,4],[-47,-1],[-50,-15],[-44,-23],[-52,-33],[-69,-55],[-74,-42],[-69,-30],[-78,-15],[-81,-1]],
    [[-53,60],[-42,60],[-38,70],[-46,81],[-60,83],[-65,75]],
    [[-11,36],[-17,21],[-17,11],[-9,5],[10,-5],[12,-17],[18,-35],[33,-35],[43,-11],[51,12],[43,20],[34,30],[19,37],[10,36]],
    [[-11,36],[-10,44],[-2,45],[0,50],[-10,55],[-7,59],[12,55],[21,59],[29,70],[42,69],[51,74],[69,73],[88,76],[112,71],[136,59],[156,61],[177,52],[159,44],[142,36],[128,35],[121,22],[109,18],[105,3],[119,-8],[105,-8],[99,7],[91,21],[80,8],[70,25],[59,25],[52,17],[43,12],[34,30],[25,36],[17,44],[7,43]],
    [[113,-11],[128,-12],[138,-17],[153,-27],[148,-39],[131,-38],[115,-31]],
    [[46,-13],[50,-15],[49,-25],[44,-24]],
    [[-180,-76],[-120,-78],[-60,-75],[0,-79],[60,-75],[120,-79],[180,-76],[180,-90],[-180,-90]]
  ];
  const toX = (lon) => (lon + 180) * canvas.width / 360;
  const toY = (lat) => (90 - lat) * canvas.height / 180;

  context.fillStyle = '#ffffff';
  for (const polygon of land) {
    context.beginPath();
    polygon.forEach(([lon, lat], index) => {
      if (index === 0) context.moveTo(toX(lon), toY(lat));
      else context.lineTo(toX(lon), toY(lat));
    });
    context.closePath();
    context.fill();
  }

  const mask = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const pixels = context.createImageData(canvas.width, canvas.height);
  const hash = (x, y) => {
    let value = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    value = Math.imul(value ^ value >>> 13, 1274126177);
    return ((value ^ value >>> 16) >>> 0) / 4294967295;
  };
  const noise = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const upper = hash(ix, iy) * (1 - sx) + hash(ix + 1, iy) * sx;
    const lower = hash(ix, iy + 1) * (1 - sx) + hash(ix + 1, iy + 1) * sx;
    return upper * (1 - sy) + lower * sy;
  };
  const fractal = (x, y) => 0.52 * noise(x, y) + 0.3 * noise(x * 2, y * 2) + 0.18 * noise(x * 4, y * 4);

  for (let y = 0; y < canvas.height; y++) {
    const latitude = Math.abs(90 - y * 180 / canvas.height);
    for (let x = 0; x < canvas.width; x++) {
      const index = (y * canvas.width + x) * 4;
      const terrain = fractal(x / 44, y / 44);
      const detail = fractal(x / 7, y / 7);
      const baseLand = mask[index] > 200;
      const left = mask[(y * canvas.width + Math.max(0, x - 7)) * 4] > 200;
      const right = mask[(y * canvas.width + Math.min(canvas.width - 1, x + 7)) * 4] > 200;
      const north = mask[(Math.max(0, y - 7) * canvas.width + x) * 4] > 200;
      const south = mask[(Math.min(canvas.height - 1, y + 7) * canvas.width + x) * 4] > 200;
      const coastal = left !== right || north !== south;
      const isLand = coastal ? terrain + (baseLand ? 0.15 : -0.15) > 0.5 : baseLand;
      const ice = latitude > 68 + terrain * 17;
      let red, green, blue;

      if (isLand) {
        const arid = latitude > 15 && latitude < 38 && terrain > 0.45;
        const mountain = terrain > 0.69;
        red = ice ? 211 : mountain ? 125 : arid ? 172 : 57;
        green = ice ? 225 : mountain ? 126 : arid ? 153 : 106;
        blue = ice ? 220 : mountain ? 117 : arid ? 101 : 72;
        const variation = (detail - 0.5) * 90;
        red += variation;
        green += variation;
        blue += variation * 0.65;
      } else {
        const depth = terrain * 25 + detail * 14;
        red = ice ? 174 : 11 + depth * 0.25;
        green = ice ? 207 : 62 + depth;
        blue = ice ? 222 : 102 + depth * 1.25;
      }

      pixels.data[index] = red;
      pixels.data[index + 1] = green;
      pixels.data[index + 2] = blue;
      pixels.data[index + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createSpaceScene(canvas) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030714);
  const camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 500);
  camera.position.set(0, 0, 15);
  camera.lookAt(0, 0, -12);

  const earthGroup = new THREE.Group();
  earthGroup.position.set(0, -48, -75);
  scene.add(earthGroup);
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(65, 96, 64),
    new THREE.MeshStandardNodeMaterial({ map: earthTexture(), roughness: 1 })
  );
  earth.name = 'Earth';
  earthGroup.add(earth);

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(65.9, 64, 48),
    new THREE.MeshBasicNodeMaterial({ color: 0x479ed8, transparent: true, opacity: 0.11, depthWrite: false, side: THREE.BackSide })
  );
  earthGroup.add(atmosphere);

  const cloudGeometry = new THREE.SphereGeometry(65.3, 96, 64);
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 1024;
  cloudCanvas.height = 512;
  const cloudContext = cloudCanvas.getContext('2d');
  for (let cluster = 0; cluster < 105; cluster++) {
    const x = cluster * 367 % 1024, y = cluster * 211 % 512;
    const stretch = 8 + cluster % 19;
    for (let puff = 0; puff < 7; puff++) {
      cloudContext.fillStyle = `rgba(255,255,255,${0.025 + (puff % 3) * 0.012})`;
      cloudContext.beginPath();
      cloudContext.ellipse(x + puff * stretch * 0.55, y + Math.sin(cluster + puff) * 5, stretch, 3 + puff % 5, cluster * 0.23, 0, Math.PI * 2);
      cloudContext.fill();
    }
  }
  const clouds = new THREE.Mesh(cloudGeometry, new THREE.MeshBasicNodeMaterial({ map: new THREE.CanvasTexture(cloudCanvas), transparent: true, depthWrite: false }));
  earthGroup.add(clouds);

  scene.add(new THREE.AmbientLight(0x7696c5, 0.6));
  const sunlight = new THREE.DirectionalLight(0xfff4db, 3.2);
  sunlight.position.set(-20, 12, 24);
  scene.add(sunlight);

  const starGeometry = new THREE.SphereGeometry(0.055, 5, 4);
  const stars = new THREE.InstancedMesh(starGeometry, new THREE.MeshBasicNodeMaterial({ color: 0xffffff }), 110);
  const starMatrix = new THREE.Matrix4();
  for (let index = 0; index < 110; index++) {
    const angle = index * 2.39996;
    const radius = 105 + (index * 17 % 70);
    starMatrix.makeTranslation(Math.cos(angle) * radius, Math.sin(angle) * radius, -85 - (index * 13 % 70));
    stars.setMatrixAt(index, starMatrix);
  }
  stars.instanceMatrix.needsUpdate = true;
  scene.add(stars);
  const solarSystem = createSolarSystem(scene, earthGroup);

  const craft = createSpaceStation();
  scene.add(craft);
  const tetherAnchor = craft.localToWorld(new THREE.Vector3(0, -0.9, 3.2));

  const astronaut = new THREE.Group();
  astronaut.position.copy(tetherAnchor).add(new THREE.Vector3(-1.5, 0, 0.8));
  scene.add(astronaut);
  const crowd = new PersonCrowd(1, { farDistance: Infinity, castShadow: false });
  crowd.meshes.forEach((mesh) => astronaut.add(mesh));
  const rig = new PersonRig({ seed: 4.2, scale: 1, girth: 1.02, hair: 0.18, armSwing: 1 });
  const helmet = new THREE.Group();
  helmet.add(new THREE.Mesh(new THREE.SphereGeometry(0.29, 24, 16), new THREE.MeshBasicNodeMaterial({ color: 0xc9e9ff, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide })));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.028, 8, 32), new THREE.MeshStandardNodeMaterial({ color: 0xe3e9e6, metalness: 0.5, roughness: 0.3 }));
  rim.position.y = -0.16;
  rim.rotation.x = Math.PI / 2;
  helmet.add(rim);
  astronaut.add(helmet);
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.2), new THREE.MeshStandardNodeMaterial({ color: 0xb6c5c8, metalness: 0.45, roughness: 0.44 }));
  astronaut.add(backpack);
  const nozzles = new THREE.Group();
  for (const side of [-1, 1]) {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 0.19, 12), new THREE.MeshStandardNodeMaterial({ color: 0x303841, metalness: 0.7 }));
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(side * 0.13, -0.13, -0.16);
    nozzles.add(nozzle);
  }
  backpack.add(nozzles);
  const exhaust = new THREE.Group();
  const flameMaterial = new THREE.MeshBasicNodeMaterial({ color: 0x73cfff, transparent: true, opacity: 0.8, depthWrite: false });
  for (const side of [-1, 1]) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.52, 12), flameMaterial);
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(side * 0.13, -0.13, -0.52);
    exhaust.add(flame);
  }
  exhaust.visible = false;
  backpack.add(exhaust);
  const thrusterLight = new THREE.PointLight(0x71cfff, 0, 3);
  backpack.add(thrusterLight);
  const plume = Array.from({ length: 24 }, () => {
    const material = new THREE.MeshBasicNodeMaterial({ color: 0x8ddcff, transparent: true, opacity: 0, depthWrite: false });
    const particle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), material);
    particle.visible = false;
    scene.add(particle);
    return { particle, age: 1 };
  });
  const plumeOrigin = new THREE.Vector3();
  let plumeClock = 0, plumeIndex = 0;
  const headQuaternion = new THREE.Quaternion();
  const chestQuaternion = new THREE.Quaternion();
  const placeAttachment = (mesh, bone, quaternion, localOffset) => {
    const pose = rig.pose;
    const index = bone * 8;
    quaternion.set(pose[index], pose[index + 1], pose[index + 2], pose[index + 3]);
    mesh.quaternion.copy(quaternion);
    mesh.position.copy(rig.bind[bone]).add(localOffset).applyQuaternion(quaternion).multiplyScalar(pose[index + 7]);
    mesh.position.add(new THREE.Vector3(pose[index + 4], pose[index + 5], pose[index + 6]));
    mesh.scale.setScalar(pose[index + 7]);
  };

  const tetherLimit = 32;
  const tetherPositions = new Float32Array(6);
  const tetherGeometry = new THREE.BufferGeometry();
  tetherGeometry.setAttribute('position', new THREE.BufferAttribute(tetherPositions, 3));
  const tether = new THREE.Line(tetherGeometry, new THREE.LineBasicNodeMaterial({ color: 0xffd369 }));
  scene.add(tether);
  const velocity = new THREE.Vector3();
  const rotation = new THREE.Euler(0, 0, 0, 'YXZ');
  const thrust = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const keys = new Set();
  const onKeyDown = (event) => { if (space.active) keys.add(event.code); };
  const onKeyUp = (event) => keys.delete(event.code);
  const onBlur = () => keys.clear();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  let yaw = 0, pitch = 0.3, distance = 14;
  let firstPerson = false;
  let pointer = null;
  const onPointerDown = (event) => {
    if (!space.active || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event) => {
    if (!space.active || pointer?.id !== event.pointerId) return;
    yaw -= (event.clientX - pointer.x) * 0.006;
    pitch = THREE.MathUtils.clamp(pitch + (event.clientY - pointer.y) * 0.005, -1.35, 1.35);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  };
  const onPointerUp = (event) => { if (pointer?.id === event.pointerId) pointer = null; };
  const onWheel = (event) => {
    if (!space.active) return;
    event.preventDefault();
    distance = THREE.MathUtils.clamp(distance + event.deltaY * 0.015, 8, 24);
  };
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  const cameraTarget = new THREE.Vector3();
  const cameraDesired = new THREE.Vector3();
  const viewDirection = new THREE.Vector3();

  const space = {
    scene, camera, craft, astronaut, earthGroup, active: false,
    get tetherDistance() { return astronaut.position.distanceTo(tetherAnchor); },
    tetherLimit,
    get firstPerson() { return firstPerson; },
    toggleView() { firstPerson = !firstPerson; },
    resize(width, height) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
    update(dt) {
      earth.rotation.y += dt * 0.015;
      clouds.rotation.y += dt * 0.018;
      solarSystem.update(dt);

      rotation.y += (Number(keys.has('KeyL')) - Number(keys.has('KeyJ'))) * 1.35 * dt;
      rotation.x = THREE.MathUtils.clamp(rotation.x + (Number(keys.has('KeyI')) - Number(keys.has('KeyK'))) * 1.35 * dt, -1.45, 1.45);
      rotation.z += (Number(keys.has('KeyO')) - Number(keys.has('KeyU'))) * 1.35 * dt;
      astronaut.quaternion.setFromEuler(rotation);

      thrust.set(Number(keys.has('KeyD')) - Number(keys.has('KeyA')),
        Number(keys.has('KeyE')) - Number(keys.has('KeyQ')),
        Number(keys.has('KeyS')) - Number(keys.has('KeyW')));
      const firing = thrust.lengthSq() > 0;
      if (firing) thrust.normalize().applyQuaternion(astronaut.quaternion).multiplyScalar(4.5 * dt);
      velocity.add(thrust);
      if (keys.has('KeyR')) {
        offset.copy(astronaut.position).sub(tetherAnchor);
        if (offset.lengthSq() > 0.01) velocity.addScaledVector(offset.normalize(), -6 * dt);
      }
      velocity.multiplyScalar(Math.exp(-1.5 * dt));
      astronaut.position.addScaledVector(velocity, dt);
      offset.copy(astronaut.position).sub(tetherAnchor);
      if (offset.length() > tetherLimit) {
        offset.normalize();
        astronaut.position.copy(tetherAnchor).addScaledVector(offset, tetherLimit);
        velocity.addScaledVector(offset, -Math.max(0, velocity.dot(offset)));
      }
      exhaust.visible = firing;
      if (firing) exhaust.scale.z = 0.8 + 0.2 * Math.sin(performance.now() * 0.05);
      thrusterLight.intensity = firing ? 1.5 : 0;
      tetherPositions.set([tetherAnchor.x, tetherAnchor.y, tetherAnchor.z, astronaut.position.x, astronaut.position.y + 0.2, astronaut.position.z]);
      tetherGeometry.attributes.position.needsUpdate = true;
      rig.skydive(dt, 0, 0, 0, 0, 0, 0, 0, 0.6);
      crowd.begin();
      crowd.add(rig, 0);
      crowd.end();
      placeAttachment(helmet, PERSON_BONES.HEAD, headQuaternion, new THREE.Vector3(0, 0.06, 0));
      placeAttachment(backpack, PERSON_BONES.CHEST, chestQuaternion, new THREE.Vector3(0, 0, -0.34));
      astronaut.updateMatrixWorld(true);
      for (const puff of plume) {
        if (puff.age >= 1) continue;
        puff.age = Math.min(1, puff.age + dt * 3);
        puff.particle.position.addScaledVector(velocity, dt * 0.2);
        puff.particle.scale.setScalar(1 + puff.age * 2);
        puff.particle.material.opacity = (1 - puff.age) * 0.65;
        puff.particle.visible = puff.age < 1;
      }
      plumeClock += dt;
      if (firing && plumeClock > 0.035) {
        plumeClock = 0;
        const puff = plume[plumeIndex++ % plume.length];
        backpack.localToWorld(plumeOrigin.set((plumeIndex % 2 ? -1 : 1) * 0.13, -0.13, -0.55));
        puff.particle.position.copy(plumeOrigin);
        puff.particle.scale.setScalar(1);
        puff.particle.material.opacity = 0.65;
        puff.particle.visible = true;
        puff.age = 0;
      }

      if (firstPerson) {
        crowd.meshes.forEach((mesh) => { mesh.visible = false; });
        helmet.visible = false;
        backpack.visible = false;
        camera.position.copy(astronaut.position).add(new THREE.Vector3(0, 0.68, 0).applyQuaternion(astronaut.quaternion));
        viewDirection.set(0, 0, -1).applyEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')).applyQuaternion(astronaut.quaternion);
        camera.lookAt(cameraTarget.copy(camera.position).add(viewDirection));
        return;
      }

      helmet.visible = true;
      backpack.visible = true;
      cameraTarget.copy(astronaut.position);
      cameraDesired.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      cameraDesired.multiplyScalar(distance).add(cameraTarget);
      camera.position.lerp(cameraDesired, 1 - Math.exp(-dt * 5));
      camera.lookAt(cameraTarget);
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      scene.traverse((object) => {
        object.geometry?.dispose();
        object.material?.map?.dispose();
        object.material?.dispose();
      });
    }
  };
  return space;
}

export { createSpaceScene };
