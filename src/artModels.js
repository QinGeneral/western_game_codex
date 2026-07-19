import * as THREE from "three";
import { createRifleModel, createShotgunModel } from "./weaponModels.js";

const shadow = (object) => {
  object.castShadow = true;
  object.receiveShadow = true;
  return object;
};

const mesh = (geometry, material) => shadow(new THREE.Mesh(geometry, material));

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function makeWeatheredTexture({
  base = "#2a2926",
  grain = "#6a5d49",
  seams = "#151513",
  seed = 1,
  boards = false,
  roan = false,
} = {}) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  const random = seededRandom(seed);

  context.fillStyle = base;
  context.fillRect(0, 0, size, size);

  for (let index = 0; index < 5200; index += 1) {
    const alpha = 0.025 + random() * 0.075;
    context.fillStyle = random() > 0.48
      ? `rgba(255, 238, 207, ${alpha})`
      : `rgba(14, 10, 7, ${alpha * 1.3})`;
    const x = random() * size;
    const y = random() * size;
    const width = roan ? 0.6 + random() * 2.4 : 0.4 + random() * 1.4;
    context.fillRect(x, y, width, width * (0.5 + random()));
  }

  if (roan) {
    context.fillStyle = "rgba(219, 207, 187, 0.18)";
    for (let index = 0; index < 850; index += 1) {
      const radius = 0.45 + random() * 1.15;
      context.beginPath();
      context.arc(random() * size, random() * size, radius, 0, Math.PI * 2);
      context.fill();
    }
  }

  if (boards) {
    context.strokeStyle = seams;
    context.lineWidth = 3;
    for (let y = 0; y < size; y += 32) {
      context.beginPath();
      context.moveTo(0, y + 0.5);
      context.lineTo(size, y + 0.5);
      context.stroke();
    }
  }

  context.globalAlpha = 0.16;
  context.strokeStyle = grain;
  context.lineWidth = 1;
  for (let index = 0; index < 90; index += 1) {
    const y = random() * size;
    context.beginPath();
    context.moveTo(0, y);
    context.bezierCurveTo(
      size * 0.3,
      y + random() * 9 - 4,
      size * 0.7,
      y + random() * 9 - 4,
      size,
      y + random() * 7 - 3,
    );
    context.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function standardMaterial({
  color = 0xffffff,
  map = null,
  roughness = 0.9,
  metalness = 0.02,
  emissive = 0x000000,
  emissiveIntensity = 1,
} = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    map,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
}

const TEXTURES = {
  coat: makeWeatheredTexture({
    base: "#282724",
    grain: "#7d6d55",
    seams: "#151412",
    seed: 10,
  }),
  indigo: makeWeatheredTexture({
    base: "#26333a",
    grain: "#62717a",
    seams: "#10181b",
    seed: 21,
  }),
  leather: makeWeatheredTexture({
    base: "#503321",
    grain: "#ac7b4e",
    seams: "#20140d",
    seed: 32,
  }),
  darkLeather: makeWeatheredTexture({
    base: "#2d231c",
    grain: "#77614b",
    seams: "#120d09",
    seed: 43,
  }),
  redCloth: makeWeatheredTexture({
    base: "#713a31",
    grain: "#a76a5a",
    seams: "#2a1412",
    seed: 54,
  }),
  roan: makeWeatheredTexture({
    base: "#4b3b35",
    grain: "#98857a",
    seams: "#211a17",
    seed: 65,
    roan: true,
  }),
  wood: makeWeatheredTexture({
    base: "#5b3923",
    grain: "#b07949",
    seams: "#21140b",
    seed: 76,
  }),
};

TEXTURES.coat.repeat.set(1.5, 2.4);
TEXTURES.indigo.repeat.set(2, 3);
TEXTURES.leather.repeat.set(2, 2);
TEXTURES.darkLeather.repeat.set(2, 2);
TEXTURES.redCloth.repeat.set(2, 2);
TEXTURES.roan.repeat.set(2.2, 1.6);
TEXTURES.wood.repeat.set(2.5, 1.2);

const MATERIALS = {
  coat: standardMaterial({ map: TEXTURES.coat, roughness: 0.98 }),
  coatDark: standardMaterial({ color: 0x181816, map: TEXTURES.coat, roughness: 1 }),
  indigo: standardMaterial({ map: TEXTURES.indigo, roughness: 0.96 }),
  oxblood: standardMaterial({ map: TEXTURES.redCloth, roughness: 0.98 }),
  leather: standardMaterial({ map: TEXTURES.leather, roughness: 0.92 }),
  darkLeather: standardMaterial({ map: TEXTURES.darkLeather, roughness: 0.94 }),
  brass: standardMaterial({ color: 0xa1814d, roughness: 0.46, metalness: 0.62 }),
  skin: standardMaterial({ color: 0x9b6b4e, roughness: 0.9 }),
  skinDark: standardMaterial({ color: 0x734733, roughness: 0.94 }),
  hair: standardMaterial({ color: 0x171310, roughness: 1 }),
  eye: standardMaterial({
    color: 0x161917,
    roughness: 0.28,
    emissive: 0x070807,
    emissiveIntensity: 0.4,
  }),
  eyeWhite: standardMaterial({ color: 0xcabca6, roughness: 0.7 }),
  gunmetal: standardMaterial({ color: 0x2b2e2f, roughness: 0.34, metalness: 0.76 }),
  boot: standardMaterial({ color: 0x211a15, map: TEXTURES.darkLeather, roughness: 0.97 }),
  roan: standardMaterial({ map: TEXTURES.roan, roughness: 0.98 }),
  horseDark: standardMaterial({ color: 0x191716, roughness: 0.98 }),
  horseLight: standardMaterial({ color: 0x665149, map: TEXTURES.roan, roughness: 0.97 }),
  horseMark: standardMaterial({ color: 0xc8baa1, roughness: 0.96 }),
  wood: standardMaterial({ map: TEXTURES.wood, roughness: 0.92 }),
  fadedRed: standardMaterial({ map: TEXTURES.redCloth, roughness: 0.98 }),
  rope: standardMaterial({ color: 0x89704d, roughness: 1 }),
};

function createTaperedPrism(topWidth, bottomWidth, height, depth, material) {
  const top = topWidth / 2;
  const bottom = bottomWidth / 2;
  const halfHeight = height / 2;
  const halfDepth = depth / 2;
  const positions = new Float32Array([
    -bottom, -halfHeight, -halfDepth,
    bottom, -halfHeight, -halfDepth,
    bottom, -halfHeight, halfDepth,
    -bottom, -halfHeight, halfDepth,
    -top, halfHeight, -halfDepth,
    top, halfHeight, -halfDepth,
    top, halfHeight, halfDepth,
    -top, halfHeight, halfDepth,
  ]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setIndex([
    0, 1, 2, 0, 2, 3,
    4, 6, 5, 4, 7, 6,
    0, 4, 5, 0, 5, 1,
    1, 5, 6, 1, 6, 2,
    2, 6, 7, 2, 7, 3,
    3, 7, 4, 3, 4, 0,
  ]);
  geometry.computeVertexNormals();
  return mesh(geometry, material);
}

function addCapsule(parent, radius, length, material, position, scale = null) {
  const part = mesh(new THREE.CapsuleGeometry(radius, length, 6, 12), material);
  part.position.set(...position);
  if (scale) part.scale.set(...scale);
  parent.add(part);
  return part;
}

function addCylinder(
  parent,
  radiusTop,
  radiusBottom,
  height,
  material,
  position,
  rotation = null,
  segments = 12,
) {
  const part = mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
    material,
  );
  part.position.set(...position);
  if (rotation) part.rotation.set(...rotation);
  parent.add(part);
  return part;
}

function addTube(parent, points, radius, material, segments = 22) {
  const curve = new THREE.CatmullRomCurve3(points);
  const tube = mesh(new THREE.TubeGeometry(curve, segments, radius, 6, false), material);
  parent.add(tube);
  return tube;
}

function createRevolver(scale = 1) {
  const root = new THREE.Group();
  const frame = mesh(
    new THREE.BoxGeometry(0.11 * scale, 0.12 * scale, 0.32 * scale),
    MATERIALS.gunmetal,
  );
  frame.position.z = 0.04 * scale;
  root.add(frame);

  const barrel = mesh(
    new THREE.CylinderGeometry(0.032 * scale, 0.032 * scale, 0.42 * scale, 10),
    MATERIALS.gunmetal,
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.z = 0.32 * scale;
  root.add(barrel);

  const cylinder = mesh(
    new THREE.CylinderGeometry(0.075 * scale, 0.075 * scale, 0.13 * scale, 12),
    MATERIALS.gunmetal,
  );
  cylinder.rotation.z = Math.PI / 2;
  cylinder.position.z = 0.02 * scale;
  root.add(cylinder);

  const grip = createTaperedPrism(
    0.1 * scale,
    0.15 * scale,
    0.27 * scale,
    0.1 * scale,
    MATERIALS.wood,
  );
  grip.position.set(0, -0.18 * scale, -0.06 * scale);
  grip.rotation.x = -0.18;
  root.add(grip);

  const hammer = mesh(
    new THREE.BoxGeometry(0.05 * scale, 0.09 * scale, 0.08 * scale),
    MATERIALS.gunmetal,
  );
  hammer.position.set(0, 0.09 * scale, -0.1 * scale);
  hammer.rotation.x = -0.35;
  root.add(hammer);
  return root;
}

function createCarbine() {
  const root = new THREE.Group();
  const stock = createTaperedPrism(0.2, 0.35, 0.78, 0.16, MATERIALS.wood);
  stock.rotation.x = Math.PI / 2;
  stock.rotation.z = Math.PI / 2;
  stock.position.x = -0.55;
  root.add(stock);

  const receiver = mesh(new THREE.BoxGeometry(0.42, 0.18, 0.16), MATERIALS.gunmetal);
  receiver.position.x = -0.03;
  root.add(receiver);

  const barrel = mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 1.3, 10),
    MATERIALS.gunmetal,
  );
  barrel.rotation.z = Math.PI / 2;
  barrel.position.x = 0.8;
  root.add(barrel);

  const foreEnd = mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.62, 10), MATERIALS.wood);
  foreEnd.rotation.z = Math.PI / 2;
  foreEnd.position.x = 0.45;
  root.add(foreEnd);

  const lever = mesh(new THREE.TorusGeometry(0.13, 0.018, 6, 16, Math.PI * 1.45), MATERIALS.gunmetal);
  lever.position.set(-0.08, -0.13, 0);
  lever.rotation.y = Math.PI / 2;
  root.add(lever);
  return root;
}

export function createCharacter() {
  const root = new THREE.Group();
  root.name = "frontier-drifter-concept-match";

  const body = new THREE.Group();
  root.add(body);

  const hips = mesh(new THREE.CapsuleGeometry(0.31, 0.18, 6, 12), MATERIALS.coatDark);
  hips.position.y = 1.02;
  hips.scale.z = 0.63;
  body.add(hips);

  const shirt = createTaperedPrism(0.58, 0.66, 0.84, 0.32, MATERIALS.indigo);
  shirt.position.set(0, 1.5, 0.055);
  body.add(shirt);

  const coatBack = createTaperedPrism(0.72, 0.64, 0.93, 0.34, MATERIALS.coat);
  coatBack.position.set(0, 1.51, -0.035);
  body.add(coatBack);

  const leftFront = createTaperedPrism(0.31, 0.27, 0.89, 0.08, MATERIALS.coat);
  leftFront.position.set(-0.22, 1.5, 0.215);
  leftFront.rotation.z = 0.025;
  body.add(leftFront);
  const rightFront = leftFront.clone();
  rightFront.position.x = 0.22;
  rightFront.rotation.z = -0.025;
  body.add(rightFront);

  const leftLap = createTaperedPrism(0.08, 0.22, 0.58, 0.055, MATERIALS.coatDark);
  leftLap.position.set(-0.12, 1.72, 0.27);
  leftLap.rotation.z = -0.23;
  body.add(leftLap);
  const rightLap = leftLap.clone();
  rightLap.position.x = 0.12;
  rightLap.rotation.z = 0.23;
  body.add(rightLap);

  const leftTail = createTaperedPrism(0.32, 0.45, 1.13, 0.13, MATERIALS.coat);
  leftTail.position.set(-0.21, 0.72, -0.07);
  leftTail.rotation.z = -0.04;
  leftTail.rotation.x = -0.03;
  body.add(leftTail);
  const rightTail = leftTail.clone();
  rightTail.position.x = 0.21;
  rightTail.rotation.z = 0.04;
  body.add(rightTail);

  const collarLeft = createTaperedPrism(0.17, 0.1, 0.34, 0.1, MATERIALS.coatDark);
  collarLeft.position.set(-0.16, 1.9, 0.02);
  collarLeft.rotation.z = -0.36;
  body.add(collarLeft);
  const collarRight = collarLeft.clone();
  collarRight.position.x = 0.16;
  collarRight.rotation.z = 0.36;
  body.add(collarRight);

  const belt = mesh(new THREE.TorusGeometry(0.37, 0.05, 8, 30), MATERIALS.leather);
  belt.position.set(0, 1.07, 0);
  belt.rotation.x = Math.PI / 2;
  belt.scale.z = 0.58;
  body.add(belt);

  const buckle = mesh(new THREE.BoxGeometry(0.15, 0.1, 0.04), MATERIALS.brass);
  buckle.position.set(0, 1.07, 0.23);
  body.add(buckle);

  for (let index = 0; index < 5; index += 1) {
    const loop = mesh(new THREE.TorusGeometry(0.035, 0.011, 5, 10), MATERIALS.brass);
    loop.position.set(-0.26 + index * 0.13, 1.06, 0.235);
    loop.rotation.x = Math.PI / 2;
    body.add(loop);
  }

  const scarf = mesh(new THREE.TorusGeometry(0.2, 0.075, 8, 18), MATERIALS.oxblood);
  scarf.position.set(0, 1.94, 0.01);
  scarf.rotation.x = Math.PI / 2;
  scarf.scale.z = 0.76;
  body.add(scarf);
  const scarfTail = createTaperedPrism(0.16, 0.06, 0.46, 0.035, MATERIALS.oxblood);
  scarfTail.position.set(0.06, 1.76, 0.25);
  scarfTail.rotation.z = -0.12;
  body.add(scarfTail);

  const neck = addCylinder(body, 0.14, 0.15, 0.23, MATERIALS.skin, [0, 2.02, 0]);
  const head = mesh(new THREE.SphereGeometry(0.275, 24, 18), MATERIALS.skin);
  head.position.set(0, 2.27, 0.015);
  head.scale.set(0.82, 1.08, 0.88);
  body.add(head);

  const leftEar = mesh(new THREE.SphereGeometry(0.052, 10, 7), MATERIALS.skinDark);
  leftEar.position.set(-0.235, 2.28, 0.015);
  leftEar.scale.set(0.55, 1, 0.45);
  body.add(leftEar);
  const rightEar = leftEar.clone();
  rightEar.position.x = 0.235;
  body.add(rightEar);

  const beard = mesh(
    new THREE.SphereGeometry(0.253, 20, 12, 0, Math.PI * 2, 1.12, 1.48),
    MATERIALS.hair,
  );
  beard.position.set(0, 2.22, 0.032);
  beard.scale.set(0.82, 0.72, 0.84);
  body.add(beard);

  const nose = mesh(new THREE.ConeGeometry(0.045, 0.15, 10), MATERIALS.skin);
  nose.position.set(0, 2.29, 0.265);
  nose.rotation.x = Math.PI / 2;
  body.add(nose);

  for (const side of [-1, 1]) {
    const white = mesh(new THREE.SphereGeometry(0.035, 10, 7), MATERIALS.eyeWhite);
    white.position.set(side * 0.086, 2.35, 0.23);
    white.scale.set(1.25, 0.58, 0.38);
    body.add(white);
    const pupil = mesh(new THREE.SphereGeometry(0.019, 8, 6), MATERIALS.eye);
    pupil.position.set(side * 0.086, 2.35, 0.249);
    pupil.scale.y = 0.8;
    body.add(pupil);
    const brow = mesh(new THREE.BoxGeometry(0.11, 0.018, 0.025), MATERIALS.hair);
    brow.position.set(side * 0.09, 2.405, 0.238);
    brow.rotation.z = side * -0.08;
    body.add(brow);
  }

  const scar = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.15, 6), MATERIALS.skinDark);
  scar.position.set(-0.1, 2.39, 0.251);
  scar.rotation.z = -0.45;
  body.add(scar);

  const mustacheLeft = addCapsule(body, 0.026, 0.11, MATERIALS.hair, [-0.055, 2.245, 0.244]);
  mustacheLeft.rotation.z = -0.92;
  const mustacheRight = addCapsule(body, 0.026, 0.11, MATERIALS.hair, [0.055, 2.245, 0.244]);
  mustacheRight.rotation.z = 0.92;

  const hairCap = mesh(
    new THREE.SphereGeometry(0.286, 20, 12, 0, Math.PI * 2, 0, 1.34),
    MATERIALS.hair,
  );
  hairCap.position.set(0, 2.4, -0.015);
  hairCap.scale.set(0.86, 0.67, 0.9);
  body.add(hairCap);

  const hatBrim = mesh(
    new THREE.CylinderGeometry(0.43, 0.46, 0.035, 32),
    MATERIALS.darkLeather,
  );
  hatBrim.position.set(0, 2.515, 0);
  hatBrim.scale.z = 0.84;
  hatBrim.rotation.z = -0.045;
  body.add(hatBrim);

  const hatCrown = mesh(
    new THREE.CylinderGeometry(0.235, 0.3, 0.38, 20),
    MATERIALS.darkLeather,
  );
  hatCrown.position.set(-0.01, 2.69, 0);
  hatCrown.scale.z = 0.88;
  hatCrown.rotation.z = -0.045;
  body.add(hatCrown);

  const hatBand = mesh(new THREE.TorusGeometry(0.285, 0.027, 6, 24), MATERIALS.leather);
  hatBand.position.set(0, 2.555, 0);
  hatBand.rotation.x = Math.PI / 2;
  hatBand.scale.z = 0.87;
  body.add(hatBand);

  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.46, 1.77, 0);
  rightArmPivot.position.set(0.46, 1.77, 0);
  body.add(leftArmPivot, rightArmPivot);

  addCapsule(leftArmPivot, 0.105, 0.57, MATERIALS.coat, [0, -0.36, 0], [1, 1, 0.9]);
  addCapsule(rightArmPivot, 0.105, 0.57, MATERIALS.coat, [0, -0.36, 0], [1, 1, 0.9]);
  addCapsule(leftArmPivot, 0.08, 0.15, MATERIALS.skin, [0, -0.79, 0.01]);
  addCapsule(rightArmPivot, 0.08, 0.15, MATERIALS.skin, [0, -0.79, 0.01]);

  const leftLegPivot = new THREE.Group();
  const rightLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.18, 0.82, 0);
  rightLegPivot.position.set(0.18, 0.82, 0);
  body.add(leftLegPivot, rightLegPivot);

  addCapsule(leftLegPivot, 0.12, 0.52, MATERIALS.coatDark, [0, -0.33, 0]);
  addCapsule(rightLegPivot, 0.12, 0.52, MATERIALS.coatDark, [0, -0.33, 0]);
  const leftBoot = addCapsule(leftLegPivot, 0.13, 0.25, MATERIALS.boot, [0, -0.78, 0.04], [1, 1, 1.15]);
  leftBoot.rotation.x = 0.06;
  const rightBoot = addCapsule(rightLegPivot, 0.13, 0.25, MATERIALS.boot, [0, -0.78, 0.04], [1, 1, 1.15]);
  rightBoot.rotation.x = 0.06;

  const leftSpur = mesh(new THREE.TorusGeometry(0.11, 0.014, 5, 16, Math.PI), MATERIALS.gunmetal);
  leftSpur.position.set(0, -0.9, -0.12);
  leftSpur.rotation.x = Math.PI / 2;
  leftLegPivot.add(leftSpur);
  const rightSpur = leftSpur.clone();
  rightLegPivot.add(rightSpur);

  const holster = createTaperedPrism(0.16, 0.22, 0.48, 0.12, MATERIALS.leather);
  holster.position.set(0.39, 0.86, 0.13);
  holster.rotation.z = -0.1;
  body.add(holster);

  const holsteredRevolver = createRevolver(0.7);
  holsteredRevolver.position.set(0.39, 1.04, 0.18);
  holsteredRevolver.rotation.z = -0.1;
  body.add(holsteredRevolver);

  const drawnRevolver = createRevolver(0.72);
  drawnRevolver.position.set(0, -0.91, 0.14);
  drawnRevolver.visible = false;
  rightArmPivot.add(drawnRevolver);

  const drawnRifle = createRifleModel(0.54);
  drawnRifle.position.set(0.06, -0.9, 0.3);
  drawnRifle.rotation.y = -Math.PI / 2;
  drawnRifle.visible = false;
  rightArmPivot.add(drawnRifle);

  const drawnShotgun = createShotgunModel(0.58);
  drawnShotgun.position.set(0.06, -0.9, 0.3);
  drawnShotgun.rotation.y = -Math.PI / 2;
  drawnShotgun.visible = false;
  rightArmPivot.add(drawnShotgun);

  const slungRifle = createRifleModel(0.5);
  slungRifle.position.set(-0.12, 1.42, -0.34);
  slungRifle.rotation.set(0, 0, -0.82);
  slungRifle.visible = false;
  body.add(slungRifle);

  const slungShotgun = createShotgunModel(0.54);
  slungShotgun.position.set(-0.12, 1.42, -0.35);
  slungShotgun.rotation.set(0, 0, -0.82);
  slungShotgun.visible = false;
  body.add(slungShotgun);

  const satchel = mesh(new THREE.BoxGeometry(0.52, 0.58, 0.22), MATERIALS.leather);
  satchel.position.set(-0.42, 1.2, -0.28);
  satchel.rotation.z = -0.1;
  body.add(satchel);
  const satchelFlap = createTaperedPrism(0.46, 0.5, 0.3, 0.05, MATERIALS.darkLeather);
  satchelFlap.position.set(-0.42, 1.38, -0.405);
  satchelFlap.rotation.x = Math.PI;
  satchelFlap.rotation.z = -0.1;
  body.add(satchelFlap);
  addTube(
    body,
    [
      new THREE.Vector3(0.26, 1.88, -0.18),
      new THREE.Vector3(-0.04, 1.55, -0.26),
      new THREE.Vector3(-0.38, 1.18, -0.38),
    ],
    0.025,
    MATERIALS.darkLeather,
  );

  addTube(
    body,
    [
      new THREE.Vector3(-0.02, 1.92, 0.24),
      new THREE.Vector3(0.05, 1.68, 0.255),
      new THREE.Vector3(0.13, 1.48, 0.25),
    ],
    0.008,
    MATERIALS.brass,
  );
  const compass = mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.024, 20),
    MATERIALS.brass,
  );
  compass.position.set(0.13, 1.45, 0.25);
  compass.rotation.x = Math.PI / 2;
  body.add(compass);
  const compassFace = mesh(
    new THREE.CylinderGeometry(0.057, 0.057, 0.008, 20),
    standardMaterial({ color: 0x2e342e, roughness: 0.52, metalness: 0.25 }),
  );
  compassFace.position.set(0.13, 1.45, 0.266);
  compassFace.rotation.x = Math.PI / 2;
  body.add(compassFace);

  root.userData.parts = {
    body,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftTail,
    rightTail,
    neck,
    holsteredRevolver,
    drawnRevolver,
    drawnRifle,
    drawnShotgun,
    slungRifle,
    slungShotgun,
  };

  body.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  return root;
}

export function createHorse() {
  const root = new THREE.Group();
  root.name = "dark-bay-roan-concept-match";

  const barrel = mesh(new THREE.SphereGeometry(0.9, 24, 16), MATERIALS.roan);
  barrel.position.set(0, 1.52, -0.08);
  barrel.scale.set(0.83, 0.73, 1.48);
  root.add(barrel);

  const shoulder = mesh(new THREE.SphereGeometry(0.62, 20, 14), MATERIALS.horseLight);
  shoulder.position.set(0, 1.6, 0.68);
  shoulder.scale.set(0.78, 1.03, 0.78);
  root.add(shoulder);

  const haunch = mesh(new THREE.SphereGeometry(0.68, 20, 14), MATERIALS.roan);
  haunch.position.set(0, 1.56, -0.8);
  haunch.scale.set(0.83, 0.94, 0.9);
  root.add(haunch);

  const neck = mesh(new THREE.CylinderGeometry(0.34, 0.53, 1.24, 16), MATERIALS.roan);
  neck.position.set(0, 2.1, 0.78);
  neck.rotation.x = -0.39;
  root.add(neck);

  const head = mesh(new THREE.SphereGeometry(0.41, 20, 14), MATERIALS.roan);
  head.position.set(0, 2.68, 1.16);
  head.scale.set(0.7, 0.84, 1.18);
  head.rotation.x = -0.12;
  root.add(head);

  const muzzle = mesh(new THREE.SphereGeometry(0.29, 18, 12), MATERIALS.horseDark);
  muzzle.position.set(0, 2.52, 1.52);
  muzzle.scale.set(0.9, 0.7, 0.94);
  root.add(muzzle);

  for (const side of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.043, 10, 8), MATERIALS.eye);
    eye.position.set(side * 0.245, 2.77, 1.38);
    root.add(eye);
    const nostril = mesh(new THREE.SphereGeometry(0.032, 8, 6), MATERIALS.eye);
    nostril.position.set(side * 0.105, 2.57, 1.76);
    nostril.scale.set(1.1, 0.55, 0.35);
    root.add(nostril);
  }

  const star = createTaperedPrism(0.08, 0.2, 0.48, 0.022, MATERIALS.horseMark);
  star.position.set(0, 2.83, 1.46);
  star.rotation.x = -0.12;
  star.rotation.z = 0.1;
  root.add(star);

  const ears = [];
  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.095, 0.4, 10), MATERIALS.horseDark);
    ear.position.set(side * 0.18, 3.1, 1.04);
    ear.rotation.z = side * -0.12;
    root.add(ear);
    ears.push(ear);
  }

  for (let index = 0; index < 8; index += 1) {
    const maneTuft = mesh(new THREE.ConeGeometry(0.12, 0.44, 5), MATERIALS.horseDark);
    maneTuft.position.set(0, 2.86 - index * 0.14, 0.9 - index * 0.1);
    maneTuft.rotation.x = -0.46;
    maneTuft.rotation.z = index % 2 === 0 ? 0.12 : -0.08;
    root.add(maneTuft);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.84, -1.22);
  root.add(tailPivot);
  for (let index = 0; index < 6; index += 1) {
    const strand = mesh(
      new THREE.ConeGeometry(0.07 + index * 0.008, 1.55 - index * 0.05, 7),
      MATERIALS.horseDark,
    );
    strand.position.set((index - 2.5) * 0.045, -0.62, -0.14 - Math.abs(index - 2.5) * 0.02);
    strand.rotation.x = -0.22;
    strand.rotation.z = (index - 2.5) * 0.035;
    tailPivot.add(strand);
  }

  const blanket = createTaperedPrism(1.16, 1.32, 1.32, 0.11, MATERIALS.fadedRed);
  blanket.position.set(0, 2.2, -0.1);
  blanket.rotation.x = Math.PI / 2;
  root.add(blanket);

  const saddle = mesh(new THREE.CapsuleGeometry(0.37, 0.28, 6, 14), MATERIALS.darkLeather);
  saddle.position.set(0, 2.36, -0.08);
  saddle.rotation.x = Math.PI / 2;
  saddle.scale.set(1, 1, 0.86);
  root.add(saddle);

  const cantle = mesh(
    new THREE.TorusGeometry(0.36, 0.075, 8, 20, Math.PI * 1.25),
    MATERIALS.darkLeather,
  );
  cantle.position.set(0, 2.52, -0.42);
  cantle.rotation.set(Math.PI / 2, 0, -0.42);
  root.add(cantle);
  const saddleHorn = addCylinder(root, 0.06, 0.085, 0.38, MATERIALS.darkLeather, [0, 2.62, 0.22]);

  const bedroll = mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 1.08, 14),
    MATERIALS.leather,
  );
  bedroll.position.set(0, 2.43, -0.7);
  bedroll.rotation.z = Math.PI / 2;
  root.add(bedroll);

  for (const side of [-1, 1]) {
    const bag = mesh(new THREE.BoxGeometry(0.37, 0.54, 0.62), MATERIALS.leather);
    bag.position.set(side * 0.67, 1.99, -0.42);
    root.add(bag);
    const flap = createTaperedPrism(0.33, 0.37, 0.25, 0.04, MATERIALS.darkLeather);
    flap.position.set(side * 0.67, 2.13, -0.745);
    root.add(flap);

    const stirrupStrap = mesh(
      new THREE.BoxGeometry(0.035, 1.15, 0.04),
      MATERIALS.darkLeather,
    );
    stirrupStrap.position.set(side * 0.54, 1.73, 0.02);
    root.add(stirrupStrap);

    const stirrup = mesh(
      new THREE.TorusGeometry(0.16, 0.025, 7, 18, Math.PI * 1.55),
      MATERIALS.gunmetal,
    );
    stirrup.position.set(side * 0.54, 1.17, 0.03);
    stirrup.rotation.y = Math.PI / 2;
    root.add(stirrup);
  }

  const lariat = mesh(new THREE.TorusGeometry(0.31, 0.035, 7, 30), MATERIALS.rope);
  lariat.position.set(-0.5, 2.25, 0.16);
  lariat.rotation.y = Math.PI / 2;
  root.add(lariat);

  const canteen = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 16), MATERIALS.gunmetal);
  canteen.position.set(0.69, 1.88, -0.18);
  canteen.rotation.z = Math.PI / 2;
  root.add(canteen);

  const scabbard = createTaperedPrism(0.2, 0.3, 1.75, 0.18, MATERIALS.darkLeather);
  scabbard.position.set(-0.67, 1.84, -0.02);
  scabbard.rotation.x = Math.PI / 2;
  scabbard.rotation.z = 0.13;
  root.add(scabbard);
  const carbine = createCarbine();
  carbine.scale.setScalar(0.66);
  carbine.position.set(-0.78, 2.05, -0.05);
  carbine.rotation.set(0, Math.PI / 2, 0.1);
  root.add(carbine);

  const legPivots = [];
  const legPositions = [
    [-0.46, 1.28, 0.69],
    [0.46, 1.28, 0.69],
    [-0.46, 1.28, -0.72],
    [0.46, 1.28, -0.72],
  ];
  legPositions.forEach(([x, y, z], index) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    root.add(pivot);
    addCapsule(pivot, 0.145, 0.47, MATERIALS.roan, [0, -0.33, 0], [1, 1, 0.9]);
    const lowerMaterial = index === 2 ? MATERIALS.horseMark : MATERIALS.horseDark;
    addCapsule(pivot, 0.095, 0.51, lowerMaterial, [0, -0.93, 0], [0.92, 1, 0.9]);
    const hoof = mesh(new THREE.BoxGeometry(0.23, 0.16, 0.35), MATERIALS.horseDark);
    hoof.position.set(0, -1.36, 0.06);
    hoof.rotation.x = -0.08;
    pivot.add(hoof);
    legPivots.push(pivot);
  });

  addTube(
    root,
    [
      new THREE.Vector3(-0.24, 2.82, 1.38),
      new THREE.Vector3(-0.27, 2.62, 1.55),
      new THREE.Vector3(-0.21, 2.5, 1.7),
    ],
    0.024,
    MATERIALS.darkLeather,
  );
  addTube(
    root,
    [
      new THREE.Vector3(0.24, 2.82, 1.38),
      new THREE.Vector3(0.27, 2.62, 1.55),
      new THREE.Vector3(0.21, 2.5, 1.7),
    ],
    0.024,
    MATERIALS.darkLeather,
  );
  addTube(
    root,
    [
      new THREE.Vector3(-0.2, 2.55, 1.64),
      new THREE.Vector3(-0.3, 2.15, 1.92),
      new THREE.Vector3(-0.52, 1.84, 1.18),
    ],
    0.018,
    MATERIALS.darkLeather,
  );
  addTube(
    root,
    [
      new THREE.Vector3(0.2, 2.55, 1.64),
      new THREE.Vector3(0.3, 2.15, 1.92),
      new THREE.Vector3(0.52, 1.84, 1.18),
    ],
    0.018,
    MATERIALS.darkLeather,
  );

  root.userData.parts = {
    body: barrel,
    head,
    tailPivot,
    legPivots,
    ears,
    saddleHorn,
  };

  root.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  return root;
}
