import * as THREE from "three";

const shadow = (mesh) => {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

const mesh = (geometry, material) => shadow(new THREE.Mesh(geometry, material));

const material = (color, roughness = 0.82, metalness = 0.02) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function makeSurfaceTexture({ base = "#aaa", lines = "#555", vertical = false } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  context.fillStyle = base;
  context.fillRect(0, 0, 256, 256);

  let seed = vertical ? 73 : 41;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let index = 0; index < 2400; index += 1) {
    const alpha = 0.025 + random() * 0.07;
    context.fillStyle = random() > 0.5
      ? `rgba(255,255,255,${alpha})`
      : `rgba(0,0,0,${alpha})`;
    context.fillRect(random() * 256, random() * 256, 0.7 + random() * 2, 0.7);
  }

  context.strokeStyle = lines;
  context.globalAlpha = 0.6;
  context.lineWidth = 2;
  for (let offset = 0; offset <= 256; offset += 28) {
    context.beginPath();
    if (vertical) {
      context.moveTo(offset + 0.5, 0);
      context.lineTo(offset + 0.5, 256);
    } else {
      context.moveTo(0, offset + 0.5);
      context.lineTo(256, offset + 0.5);
    }
    context.stroke();
  }

  context.globalAlpha = 0.16;
  context.lineWidth = 1;
  for (let index = 0; index < 65; index += 1) {
    const y = random() * 256;
    context.beginPath();
    context.moveTo(0, y);
    context.bezierCurveTo(72, y + random() * 8, 184, y - random() * 8, 256, y);
    context.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(vertical ? 2 : 2.6, vertical ? 2.8 : 3.8);
  texture.anisotropy = 4;
  return texture;
}

const BUILDING_WOOD_TEXTURE = makeSurfaceTexture({
  base: "#a79d8e",
  lines: "#514b44",
});
const ROOF_TEXTURE = makeSurfaceTexture({
  base: "#77736c",
  lines: "#343330",
  vertical: true,
});

const PALETTE = {
  coat: material(0x211f1c, 0.96),
  coatEdge: material(0x151411, 0.98),
  indigo: material(0x23313a, 0.92),
  oxblood: material(0x632f28, 0.96),
  leather: material(0x4a2f20, 0.92),
  darkLeather: material(0x2c211a, 0.94),
  brass: material(0x8c7043, 0.55, 0.45),
  skin: material(0x8f6247, 0.9),
  hair: material(0x171310, 0.98),
  gunmetal: material(0x252728, 0.4, 0.72),
  boot: material(0x241c17, 0.98),
  horse: material(0x3d2f29, 0.98),
  horseDark: material(0x171615, 0.96),
  horseLight: material(0x69524a, 0.94),
  horseMark: material(0xd2c5ad, 0.95),
  wood: material(0x513724, 0.95),
  fadedRed: material(0x6e352c, 0.98),
};

function addCylinder(parent, radiusTop, radiusBottom, height, mat, position, rotation = null, segments = 8) {
  const part = mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
    mat,
  );
  part.position.set(...position);
  if (rotation) part.rotation.set(...rotation);
  parent.add(part);
  return part;
}

export function createCharacter() {
  const root = new THREE.Group();
  root.name = "frontier-drifter";

  const body = new THREE.Group();
  root.add(body);

  const torso = mesh(new THREE.BoxGeometry(0.68, 0.9, 0.36), PALETTE.indigo);
  torso.position.y = 1.45;
  body.add(torso);

  const coat = mesh(new THREE.BoxGeometry(0.79, 0.92, 0.41), PALETTE.coat);
  coat.position.set(0, 1.48, 0.015);
  body.add(coat);

  const coatOpening = mesh(new THREE.BoxGeometry(0.16, 0.86, 0.025), PALETTE.indigo);
  coatOpening.position.set(0, 1.47, 0.225);
  body.add(coatOpening);

  const leftTail = mesh(new THREE.BoxGeometry(0.33, 0.76, 0.28), PALETTE.coat);
  leftTail.position.set(-0.2, 0.72, 0.03);
  leftTail.rotation.z = -0.055;
  body.add(leftTail);

  const rightTail = leftTail.clone();
  rightTail.position.x = 0.2;
  rightTail.rotation.z = 0.055;
  body.add(rightTail);

  const belt = mesh(new THREE.BoxGeometry(0.78, 0.11, 0.43), PALETTE.leather);
  belt.position.set(0, 1.05, 0.02);
  body.add(belt);

  const buckle = mesh(new THREE.BoxGeometry(0.16, 0.1, 0.04), PALETTE.brass);
  buckle.position.set(0, 1.05, 0.25);
  body.add(buckle);

  const neckerchief = mesh(new THREE.ConeGeometry(0.26, 0.42, 3), PALETTE.oxblood);
  neckerchief.position.set(0, 1.83, 0.24);
  neckerchief.rotation.x = Math.PI;
  body.add(neckerchief);

  const neck = addCylinder(body, 0.15, 0.16, 0.22, PALETTE.skin, [0, 1.96, 0]);
  const head = mesh(new THREE.SphereGeometry(0.27, 14, 10), PALETTE.skin);
  head.position.set(0, 2.22, 0);
  head.scale.set(0.82, 1.08, 0.86);
  body.add(head);

  const beard = mesh(new THREE.SphereGeometry(0.245, 12, 8, 0, Math.PI * 2, 1.25, 1.38), PALETTE.hair);
  beard.position.set(0, 2.17, 0.035);
  beard.scale.set(0.79, 0.62, 0.78);
  body.add(beard);

  const nose = mesh(new THREE.ConeGeometry(0.045, 0.14, 6), PALETTE.skin);
  nose.position.set(0, 2.24, 0.245);
  nose.rotation.x = Math.PI / 2;
  body.add(nose);

  const hair = mesh(new THREE.SphereGeometry(0.278, 12, 8, 0, Math.PI * 2, 0, 1.35), PALETTE.hair);
  hair.position.set(0, 2.33, -0.01);
  hair.scale.set(0.88, 0.68, 0.9);
  body.add(hair);

  const hatBrim = mesh(new THREE.CylinderGeometry(0.43, 0.45, 0.055, 16), PALETTE.darkLeather);
  hatBrim.position.set(0, 2.47, 0);
  hatBrim.rotation.z = -0.045;
  body.add(hatBrim);

  const hatCrown = mesh(new THREE.CylinderGeometry(0.25, 0.29, 0.36, 12), PALETTE.darkLeather);
  hatCrown.position.set(-0.01, 2.65, 0);
  hatCrown.rotation.z = -0.045;
  body.add(hatCrown);

  const hatBand = mesh(new THREE.CylinderGeometry(0.292, 0.297, 0.07, 12), PALETTE.leather);
  hatBand.position.set(0, 2.5, 0);
  body.add(hatBand);

  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.48, 1.75, 0);
  rightArmPivot.position.set(0.48, 1.75, 0);
  body.add(leftArmPivot, rightArmPivot);

  const leftArm = addCylinder(
    leftArmPivot,
    0.12,
    0.1,
    0.82,
    PALETTE.coat,
    [0, -0.38, 0],
    [0, 0, 0.05],
  );
  const rightArm = addCylinder(
    rightArmPivot,
    0.12,
    0.1,
    0.82,
    PALETTE.coat,
    [0, -0.38, 0],
    [0, 0, -0.05],
  );

  addCylinder(leftArmPivot, 0.095, 0.085, 0.22, PALETTE.skin, [-0.02, -0.86, 0]);
  addCylinder(rightArmPivot, 0.095, 0.085, 0.22, PALETTE.skin, [0.02, -0.86, 0]);

  const leftLegPivot = new THREE.Group();
  const rightLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.2, 0.7, 0);
  rightLegPivot.position.set(0.2, 0.7, 0);
  body.add(leftLegPivot, rightLegPivot);

  addCylinder(leftLegPivot, 0.14, 0.125, 0.78, PALETTE.coatEdge, [0, -0.35, 0]);
  addCylinder(rightLegPivot, 0.14, 0.125, 0.78, PALETTE.coatEdge, [0, -0.35, 0]);

  const leftBoot = mesh(new THREE.BoxGeometry(0.25, 0.36, 0.42), PALETTE.boot);
  leftBoot.position.set(0, -0.84, 0.08);
  leftLegPivot.add(leftBoot);
  const rightBoot = leftBoot.clone();
  rightLegPivot.add(rightBoot);

  const holster = mesh(new THREE.BoxGeometry(0.17, 0.48, 0.18), PALETTE.leather);
  holster.position.set(0.43, 0.84, 0.13);
  holster.rotation.z = -0.12;
  body.add(holster);

  const revolver = new THREE.Group();
  revolver.position.set(0.43, 1.03, 0.2);
  revolver.rotation.z = -0.1;
  body.add(revolver);
  const barrel = mesh(new THREE.BoxGeometry(0.07, 0.08, 0.38), PALETTE.gunmetal);
  barrel.position.z = 0.08;
  revolver.add(barrel);
  const grip = mesh(new THREE.BoxGeometry(0.11, 0.26, 0.1), PALETTE.wood);
  grip.position.set(0, -0.14, -0.08);
  grip.rotation.z = -0.15;
  revolver.add(grip);

  const compass = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 16), PALETTE.brass);
  compass.position.set(0.14, 1.45, 0.25);
  compass.rotation.x = Math.PI / 2;
  body.add(compass);

  body.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  root.userData.parts = {
    body,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftTail,
    rightTail,
    neck,
  };

  return root;
}

export function createHorse() {
  const root = new THREE.Group();
  root.name = "bay-roan-horse";

  const body = mesh(new THREE.SphereGeometry(0.88, 16, 12), PALETTE.horse);
  body.position.set(0, 1.52, 0);
  body.scale.set(0.82, 0.74, 1.45);
  root.add(body);

  const chest = mesh(new THREE.SphereGeometry(0.63, 14, 10), PALETTE.horseLight);
  chest.position.set(0, 1.58, 0.68);
  chest.scale.set(0.8, 0.94, 0.74);
  root.add(chest);

  const neck = mesh(new THREE.CylinderGeometry(0.34, 0.5, 1.2, 10), PALETTE.horse);
  neck.position.set(0, 2.06, 0.82);
  neck.rotation.x = -0.42;
  root.add(neck);

  const head = mesh(new THREE.SphereGeometry(0.39, 14, 10), PALETTE.horse);
  head.position.set(0, 2.62, 1.16);
  head.scale.set(0.72, 0.82, 1.15);
  head.rotation.x = -0.12;
  root.add(head);

  const muzzle = mesh(new THREE.SphereGeometry(0.28, 12, 8), PALETTE.horseDark);
  muzzle.position.set(0, 2.48, 1.51);
  muzzle.scale.set(0.88, 0.7, 0.9);
  root.add(muzzle);

  const star = mesh(new THREE.SphereGeometry(0.115, 8, 6), PALETTE.horseMark);
  star.position.set(0, 2.79, 1.43);
  star.scale.set(0.65, 1.3, 0.18);
  star.rotation.z = 0.2;
  root.add(star);

  const ears = [];
  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.09, 0.38, 7), PALETTE.horseDark);
    ear.position.set(side * 0.18, 3.02, 1.05);
    ear.rotation.z = side * -0.12;
    root.add(ear);
    ears.push(ear);
  }

  const mane = mesh(new THREE.BoxGeometry(0.12, 1.18, 0.34), PALETTE.horseDark);
  mane.position.set(0, 2.25, 0.55);
  mane.rotation.x = -0.43;
  root.add(mane);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.78, -1.2);
  root.add(tailPivot);
  const tail = mesh(new THREE.CylinderGeometry(0.11, 0.26, 1.5, 7), PALETTE.horseDark);
  tail.position.set(0, -0.58, -0.16);
  tail.rotation.x = -0.24;
  tailPivot.add(tail);

  const blanket = mesh(new THREE.BoxGeometry(1.16, 0.12, 1.24), PALETTE.fadedRed);
  blanket.position.set(0, 2.19, -0.1);
  root.add(blanket);

  const saddle = mesh(new THREE.BoxGeometry(0.78, 0.26, 0.9), PALETTE.darkLeather);
  saddle.position.set(0, 2.35, -0.1);
  saddle.rotation.x = -0.04;
  root.add(saddle);

  const saddleHorn = addCylinder(root, 0.055, 0.08, 0.35, PALETTE.darkLeather, [0, 2.62, 0.22]);

  const bagLeft = mesh(new THREE.BoxGeometry(0.34, 0.5, 0.58), PALETTE.leather);
  bagLeft.position.set(-0.66, 1.97, -0.4);
  root.add(bagLeft);
  const bagRight = bagLeft.clone();
  bagRight.position.x = 0.66;
  root.add(bagRight);

  const bedroll = mesh(new THREE.CylinderGeometry(0.2, 0.2, 1, 10), PALETTE.leather);
  bedroll.position.set(0, 2.42, -0.66);
  bedroll.rotation.z = Math.PI / 2;
  root.add(bedroll);

  const legPivots = [];
  const legPositions = [
    [-0.47, 1.26, 0.67],
    [0.47, 1.26, 0.67],
    [-0.47, 1.26, -0.69],
    [0.47, 1.26, -0.69],
  ];
  legPositions.forEach(([x, y, z], index) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    root.add(pivot);
    const upper = addCylinder(pivot, 0.16, 0.12, 0.82, PALETTE.horse, [0, -0.35, 0], null, 7);
    const lowerMat = index === 2 ? PALETTE.horseMark : PALETTE.horseDark;
    addCylinder(pivot, 0.105, 0.075, 0.72, lowerMat, [0, -1.02, 0], null, 7);
    const hoof = mesh(new THREE.BoxGeometry(0.22, 0.14, 0.34), PALETTE.horseDark);
    hoof.position.set(0, -1.42, 0.05);
    pivot.add(hoof);
    legPivots.push(pivot);
  });

  const bridle = new THREE.TorusGeometry(0.27, 0.025, 5, 16);
  const bridleMesh = mesh(bridle, PALETTE.darkLeather);
  bridleMesh.position.set(0, 2.58, 1.34);
  bridleMesh.rotation.x = Math.PI / 2.2;
  root.add(bridleMesh);

  root.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  root.userData.parts = {
    body,
    head,
    tailPivot,
    legPivots,
    ears,
    saddleHorn,
  };

  return root;
}

export function createTarget() {
  const root = new THREE.Group();
  const wood = material(0x5f4128, 0.98);
  const paint = material(0x8f3b2b, 0.88);
  const metal = material(0x4b4b45, 0.65, 0.25);

  const post = mesh(new THREE.BoxGeometry(0.16, 2.15, 0.16), wood);
  post.position.y = 1.08;
  root.add(post);

  const board = mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.12, 20), wood);
  board.position.set(0, 1.86, 0);
  board.rotation.x = Math.PI / 2;
  root.add(board);

  const ring = mesh(new THREE.TorusGeometry(0.31, 0.055, 8, 22), paint);
  ring.position.set(0, 1.86, 0.07);
  root.add(ring);

  const center = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 14), metal);
  center.position.set(0, 1.86, 0.09);
  center.rotation.x = Math.PI / 2;
  root.add(center);

  root.userData.board = board;
  root.userData.hitMeshes = [board, ring, center];
  root.userData.hp = 1;
  root.userData.active = true;
  root.userData.fall = 0;
  root.userData.flash = 0;
  return root;
}

export function createBuilding({
  width = 5,
  depth = 5,
  height = 3.5,
  wallColor = 0x5a402c,
  roofColor = 0x30261e,
  storefront = true,
} = {}) {
  const root = new THREE.Group();
  const wallTint = new THREE.Color(wallColor).lerp(new THREE.Color(0xffffff), 0.18);
  const roofTint = new THREE.Color(roofColor).lerp(new THREE.Color(0xffffff), 0.1);
  const wallMat = new THREE.MeshStandardMaterial({
    color: wallTint,
    map: BUILDING_WOOD_TEXTURE,
    roughness: 0.98,
  });
  const trimMat = material(0x2f261f, 0.98);
  const roofMat = new THREE.MeshStandardMaterial({
    color: roofTint,
    map: ROOF_TEXTURE,
    roughness: 0.94,
    metalness: 0.03,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x3c4140,
    roughness: 0.3,
    metalness: 0.05,
    emissive: 0x5e3d22,
    emissiveIntensity: 0.42,
  });

  const walls = mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  walls.position.y = height / 2;
  root.add(walls);

  const roof = mesh(new THREE.ConeGeometry(Math.max(width, depth) * 0.72, 1.5, 4), roofMat);
  roof.position.y = height + 0.68;
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = depth / Math.max(width, depth);
  root.add(roof);

  const roofCap = mesh(new THREE.BoxGeometry(width + 0.35, 0.12, 0.12), trimMat);
  roofCap.position.set(0, height + 1.4, 0);
  root.add(roofCap);

  if (storefront) {
    const facade = mesh(new THREE.BoxGeometry(width + 0.25, 1.15, 0.18), trimMat);
    facade.position.set(0, height + 0.15, depth / 2 + 0.05);
    root.add(facade);

    const porch = mesh(new THREE.BoxGeometry(width + 1.15, 0.15, 1.5), trimMat);
    porch.position.set(0, 0.18, depth / 2 + 0.66);
    root.add(porch);

    const awning = mesh(new THREE.BoxGeometry(width + 0.5, 0.16, 1.5), roofMat);
    awning.position.set(0, height * 0.62, depth / 2 + 0.65);
    awning.rotation.x = -0.05;
    root.add(awning);

    for (const x of [-width / 2 + 0.35, width / 2 - 0.35]) {
      const support = mesh(new THREE.BoxGeometry(0.12, height * 0.62, 0.12), trimMat);
      support.position.set(x, height * 0.31, depth / 2 + 1.18);
      root.add(support);
    }

    if (height > 4) {
      const balcony = mesh(new THREE.BoxGeometry(width + 0.85, 0.13, 1.15), trimMat);
      balcony.position.set(0, height * 0.58, depth / 2 + 0.5);
      root.add(balcony);
      for (let x = -width / 2; x <= width / 2; x += 0.55) {
        const spindle = mesh(new THREE.BoxGeometry(0.055, 0.62, 0.055), trimMat);
        spindle.position.set(x, height * 0.58 + 0.34, depth / 2 + 1);
        root.add(spindle);
      }
      const balconyRail = mesh(new THREE.BoxGeometry(width + 0.55, 0.07, 0.07), trimMat);
      balconyRail.position.set(0, height * 0.58 + 0.65, depth / 2 + 1);
      root.add(balconyRail);
    }
  }

  const door = mesh(new THREE.BoxGeometry(0.82, 1.85, 0.08), trimMat);
  door.position.set(0, 0.95, depth / 2 + 0.1);
  root.add(door);

  for (const x of [-width * 0.29, width * 0.29]) {
    const windowMesh = mesh(new THREE.BoxGeometry(0.72, 0.8, 0.06), glassMat);
    windowMesh.position.set(x, 1.78, depth / 2 + 0.11);
    root.add(windowMesh);
    const topTrim = mesh(new THREE.BoxGeometry(0.88, 0.075, 0.08), trimMat);
    topTrim.position.set(x, 2.22, depth / 2 + 0.15);
    root.add(topTrim);
    const leftTrim = mesh(new THREE.BoxGeometry(0.07, 0.9, 0.08), trimMat);
    leftTrim.position.set(x - 0.4, 1.78, depth / 2 + 0.15);
    root.add(leftTrim);
    const rightTrim = leftTrim.clone();
    rightTrim.position.x = x + 0.4;
    root.add(rightTrim);
  }

  const chimney = mesh(
    new THREE.BoxGeometry(0.48, 1.25, 0.48),
    material(0x3a342e, 0.9),
  );
  chimney.position.set(width * 0.28, height + 1.1, -depth * 0.16);
  root.add(chimney);

  root.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = false;
      object.receiveShadow = true;
    }
  });
  walls.castShadow = true;
  roof.castShadow = true;
  chimney.castShadow = true;

  return root;
}

export function createWaterTower() {
  const root = new THREE.Group();
  const wood = material(0x4e3927, 0.98);
  const iron = material(0x292d2c, 0.58, 0.45);

  for (const [x, z] of [
    [-0.75, -0.75],
    [0.75, -0.75],
    [-0.75, 0.75],
    [0.75, 0.75],
  ]) {
    const leg = mesh(new THREE.BoxGeometry(0.18, 5.1, 0.18), wood);
    leg.position.set(x, 2.55, z);
    leg.rotation.z = -x * 0.025;
    root.add(leg);
  }

  const platform = mesh(new THREE.BoxGeometry(2.4, 0.22, 2.4), wood);
  platform.position.y = 4.8;
  root.add(platform);

  const tank = mesh(new THREE.CylinderGeometry(1.05, 1.12, 1.75, 16), iron);
  tank.position.y = 5.76;
  root.add(tank);

  const cap = mesh(new THREE.ConeGeometry(1.14, 0.7, 16), iron);
  cap.position.y = 6.98;
  root.add(cap);
  return root;
}

export function createTree(scale = 1) {
  const root = new THREE.Group();
  const trunkMat = material(0x443326, 0.98);
  const leafMat = material(0x3e5136, 0.97);

  const trunk = mesh(new THREE.CylinderGeometry(0.15 * scale, 0.24 * scale, 2.3 * scale, 7), trunkMat);
  trunk.position.y = 1.15 * scale;
  root.add(trunk);

  for (const side of [-1, 1]) {
    const branch = mesh(
      new THREE.CylinderGeometry(0.055 * scale, 0.11 * scale, 1.2 * scale, 7),
      trunkMat,
    );
    branch.position.set(side * 0.24 * scale, 1.95 * scale, 0);
    branch.rotation.z = side * -0.72;
    root.add(branch);
  }

  for (const [x, y, z, s] of [
    [0, 2.55, 0, 1],
    [0.45, 2.45, 0.12, 0.72],
    [-0.42, 2.36, -0.05, 0.7],
    [0.12, 2.85, -0.22, 0.68],
    [-0.18, 2.72, 0.3, 0.62],
    [0.38, 2.74, -0.2, 0.58],
  ]) {
    const crown = mesh(new THREE.IcosahedronGeometry(0.72 * scale * s, 1), leafMat);
    crown.position.set(x * scale, y * scale, z * scale);
    crown.scale.y = 0.78;
    root.add(crown);
  }
  return root;
}

export function createRock(scale = 1) {
  const rockMat = material(0x725640, 1);
  const rock = mesh(new THREE.DodecahedronGeometry(0.7 * scale, 0), rockMat);
  rock.scale.set(1.2, 0.62, 0.9);
  rock.rotation.set(0.12, 0.4, -0.05);
  return rock;
}
