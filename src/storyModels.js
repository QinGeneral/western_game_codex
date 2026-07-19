import * as THREE from "three";

function material(color, roughness = 0.9, metalness = 0.02) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function mesh(geometry, surface, shadows = true) {
  const object = new THREE.Mesh(geometry, surface);
  object.castShadow = shadows;
  object.receiveShadow = shadows;
  return object;
}

function addBox(parent, size, surface, position, rotation = null) {
  const object = mesh(new THREE.BoxGeometry(...size), surface);
  object.position.set(...position);
  if (rotation) object.rotation.set(...rotation);
  parent.add(object);
  return object;
}

function addCylinder(
  parent,
  radii,
  height,
  surface,
  position,
  rotation = null,
  segments = 12,
) {
  const object = mesh(
    new THREE.CylinderGeometry(radii[0], radii[1], height, segments),
    surface,
  );
  object.position.set(...position);
  if (rotation) object.rotation.set(...rotation);
  parent.add(object);
  return object;
}

export function createAdaVaughn() {
  const root = new THREE.Group();
  root.name = "ada-vaughn";

  const skirtSurface = material(0x4c2529, 0.96);
  const coatSurface = material(0x63332f, 0.9);
  const blouseSurface = material(0xd0b995, 0.82);
  const leather = material(0x2d211b, 0.98);
  const skin = material(0x9b6d52, 0.88);
  const hair = material(0x211917, 0.96);
  const brass = material(0xbb8d4c, 0.45, 0.48);
  const eyeSurface = material(0x171311, 0.82);
  const lipSurface = material(0x74352f, 0.9);
  const gloveSurface = material(0x352720, 0.98);

  const body = new THREE.Group();
  root.add(body);

  const skirt = mesh(
    new THREE.CylinderGeometry(0.63, 0.38, 1.18, 16),
    skirtSurface,
  );
  skirt.position.set(0, 0.64, 0);
  body.add(skirt);

  const torso = addBox(
    body,
    [0.68, 0.82, 0.34],
    coatSurface,
    [0, 1.48, 0],
  );
  addBox(body, [0.3, 0.58, 0.04], blouseSurface, [0, 1.52, 0.19]);
  addBox(body, [0.69, 0.08, 0.37], leather, [0, 1.08, 0]);

  const head = mesh(new THREE.SphereGeometry(0.245, 16, 12), skin);
  head.position.set(0, 2.12, 0);
  head.scale.set(0.88, 1.04, 0.9);
  body.add(head);

  const hairBack = mesh(new THREE.SphereGeometry(0.26, 14, 10), hair);
  hairBack.position.set(0, 2.15, -0.08);
  hairBack.scale.set(0.95, 1.16, 0.76);
  body.add(hairBack);
  head.renderOrder = 1;

  for (const x of [-0.082, 0.082]) {
    const eyeWhite = mesh(
      new THREE.SphereGeometry(0.035, 10, 7),
      material(0xd8cbb3, 0.78),
    );
    eyeWhite.position.set(x, 2.16, 0.221);
    eyeWhite.scale.set(1, 0.62, 0.5);
    body.add(eyeWhite);
    const pupil = mesh(new THREE.SphereGeometry(0.014, 8, 6), eyeSurface);
    pupil.position.set(x, 2.16, 0.242);
    body.add(pupil);
    addBox(
      body,
      [0.105, 0.018, 0.018],
      hair,
      [x, 2.22, 0.229],
      [0, 0, x < 0 ? -0.08 : 0.08],
    );
  }
  const nose = mesh(new THREE.ConeGeometry(0.037, 0.115, 8), skin);
  nose.position.set(0, 2.09, 0.255);
  nose.rotation.x = Math.PI / 2;
  body.add(nose);
  addBox(body, [0.105, 0.022, 0.025], lipSurface, [0, 2.015, 0.239]);
  addBox(body, [0.24, 0.14, 0.055], blouseSurface, [0, 1.87, 0.2], [0.12, 0, 0]);
  const brooch = mesh(new THREE.OctahedronGeometry(0.06, 0), brass);
  brooch.position.set(0, 1.84, 0.245);
  brooch.rotation.z = Math.PI / 4;
  body.add(brooch);

  const hatBrim = addCylinder(
    body,
    [0.4, 0.4],
    0.045,
    leather,
    [0, 2.36, 0],
    null,
    20,
  );
  const hatCrown = addCylinder(
    body,
    [0.23, 0.27],
    0.28,
    leather,
    [0, 2.52, 0],
    null,
    16,
  );
  const hatBand = addCylinder(
    body,
    [0.275, 0.275],
    0.055,
    brass,
    [0, 2.41, 0],
    null,
    16,
  );

  const leftArm = addCylinder(
    body,
    [0.09, 0.11],
    0.78,
    coatSurface,
    [-0.42, 1.46, 0],
    [0.05, 0, -0.18],
  );
  const rightArm = addCylinder(
    body,
    [0.09, 0.11],
    0.78,
    coatSurface,
    [0.42, 1.46, 0],
    [-0.05, 0, 0.18],
  );
  addCylinder(body, [0.1, 0.095], 0.2, gloveSurface, [-0.49, 1.08, 0.03], [0.05, 0, -0.18]);
  addCylinder(body, [0.1, 0.095], 0.2, gloveSurface, [0.49, 1.08, 0.03], [-0.05, 0, 0.18]);
  addBox(body, [0.56, 0.46, 0.16], leather, [0.52, 1.0, -0.12], [0, 0, -0.1]);
  const satchelClasp = addBox(
    body,
    [0.08, 0.08, 0.025],
    brass,
    [0.52, 1.03, -0.025],
  );
  addBox(body, [0.34, 0.48, 0.045], material(0x806e4f, 0.98), [-0.28, 1.22, -0.21], [0.08, 0.08, -0.1]);
  for (const x of [-0.26, 0.26]) {
    addBox(body, [0.27, 0.16, 0.42], leather, [x, 0.16, 0.08]);
  }

  root.userData.parts = {
    body,
    head,
    skirt,
    leftArm,
    rightArm,
    hatBrim,
    hatCrown,
    hatBand,
    satchelClasp,
  };
  root.userData.label = "艾达·沃恩";
  return root;
}

export function createLineman() {
  const root = new THREE.Group();
  root.name = "thomas-quill";

  const shirt = material(0x41535a, 0.96);
  const trousers = material(0x5d4c39, 0.98);
  const leather = material(0x2c211a, 0.98);
  const skin = material(0x9a6b4f, 0.9);
  const hair = material(0x392b23, 0.98);
  const capSurface = material(0x313a3b, 0.98);
  const bandage = material(0xd6c9ad, 0.98);
  const blood = material(0x662d29, 0.96);
  const brass = material(0xb78a46, 0.45, 0.55);
  const eyeSurface = material(0x171311, 0.82);

  const body = new THREE.Group();
  body.rotation.z = -0.09;
  root.add(body);
  const torso = addBox(body, [0.66, 0.82, 0.36], shirt, [0, 1.15, 0], [-0.12, 0, 0]);
  addBox(body, [0.08, 0.9, 0.045], leather, [-0.2, 1.16, 0.205], [0, 0, -0.12]);
  addBox(body, [0.08, 0.9, 0.045], leather, [0.2, 1.16, 0.205], [0, 0, 0.12]);
  for (const y of [0.98, 1.18, 1.38]) {
    addCylinder(body, [0.022, 0.022], 0.026, brass, [0, y, 0.225], [Math.PI / 2, 0, 0], 8);
  }

  const head = mesh(new THREE.SphereGeometry(0.245, 15, 11), skin);
  head.position.set(-0.03, 1.77, 0.02);
  head.scale.set(0.9, 1.04, 0.9);
  head.rotation.z = -0.16;
  body.add(head);
  for (const x of [-0.105, 0.055]) {
    const eye = mesh(new THREE.SphereGeometry(0.022, 8, 6), eyeSurface);
    eye.position.set(x, 1.8, 0.242);
    body.add(eye);
  }
  const nose = mesh(new THREE.ConeGeometry(0.04, 0.12, 8), skin);
  nose.position.set(-0.025, 1.73, 0.265);
  nose.rotation.x = Math.PI / 2;
  body.add(nose);
  addBox(body, [0.22, 0.055, 0.035], hair, [-0.03, 1.64, 0.24], [0, 0, -0.08]);
  const cap = addCylinder(body, [0.255, 0.285], 0.16, capSurface, [-0.03, 1.98, 0.01], null, 14);
  addBox(body, [0.28, 0.035, 0.2], capSurface, [-0.03, 1.91, 0.23], [0.12, 0, 0]);

  const rightArm = addCylinder(
    body,
    [0.09, 0.11],
    0.72,
    shirt,
    [0.4, 1.0, 0.15],
    [0.35, 0, 0.2],
  );
  const leftArm = addCylinder(
    body,
    [0.1, 0.12],
    0.72,
    shirt,
    [-0.38, 1.02, 0.11],
    [0.85, 0, -0.38],
  );
  for (let wrap = 0; wrap < 4; wrap += 1) {
    addCylinder(
      body,
      [0.115, 0.115],
      0.09,
      bandage,
      [-0.52 - wrap * 0.025, 0.82 - wrap * 0.075, 0.28 + wrap * 0.04],
      [0.85, 0, -0.38],
      12,
    );
  }
  addBox(body, [0.06, 0.08, 0.02], blood, [-0.56, 0.73, 0.36], [0.2, 0, -0.22]);

  const leftLeg = addCylinder(
    body,
    [0.13, 0.16],
    0.86,
    trousers,
    [-0.22, 0.43, 0.35],
    [1.12, 0, -0.12],
  );
  const rightLeg = addCylinder(
    body,
    [0.13, 0.16],
    0.94,
    trousers,
    [0.26, 0.37, 0.4],
    [1.34, 0, 0.18],
  );
  addBox(body, [0.31, 0.2, 0.48], leather, [-0.3, 0.16, 0.77], [0.08, -0.08, -0.12]);
  addBox(body, [0.31, 0.2, 0.48], leather, [0.37, 0.12, 0.84], [0.05, 0.08, 0.18]);

  root.userData.label = "托马斯·奎尔";
  root.userData.parts = {
    body,
    torso,
    head,
    cap,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
  };
  return root;
}

export function createTelegraphSatchel() {
  const root = new THREE.Group();
  root.name = "missing-lineman-satchel";

  const leather = material(0x3a2519, 0.98);
  const darkLeather = material(0x201714, 1);
  const paper = material(0xd3bd8b, 0.9);
  const ink = material(0x34241b, 0.88);
  const brass = material(0xaa7b3f, 0.5, 0.5);

  const bag = addBox(root, [0.9, 0.55, 0.28], leather, [0, 0.3, 0]);
  addBox(root, [0.88, 0.28, 0.06], darkLeather, [0, 0.5, 0.16], [-0.18, 0, 0]);
  addBox(root, [0.11, 0.12, 0.04], brass, [0, 0.43, 0.21]);

  const strap = mesh(
    new THREE.TorusGeometry(0.56, 0.035, 6, 24, Math.PI * 1.45),
    darkLeather,
  );
  strap.position.set(-0.15, 0.34, -0.03);
  strap.rotation.set(Math.PI / 2, 0.25, 0.18);
  root.add(strap);

  const telegram = addBox(
    root,
    [0.56, 0.38, 0.018],
    paper,
    [0.18, 0.71, 0.14],
    [0.04, 0.22, 0.08],
  );
  for (let index = 0; index < 4; index += 1) {
    addBox(
      root,
      [0.36 - index * 0.035, 0.018, 0.012],
      ink,
      [0.18, 0.81 - index * 0.065, 0.154],
      [0.04, 0.22, 0.08],
    );
  }

  const clueLight = new THREE.PointLight(0xd6aa63, 1.15, 4.5, 2);
  clueLight.position.set(0, 1.05, 0);
  root.add(clueLight);

  root.userData.bag = bag;
  root.userData.telegram = telegram;
  root.userData.light = clueLight;
  return root;
}

export function createBridgeEvidence() {
  const root = new THREE.Group();
  root.name = "old-bridge-evidence";

  const wood = material(0x49311f, 1);
  const iron = material(0x292a29, 0.48, 0.55);
  const dynamite = material(0x8c3529, 0.9);
  const paper = material(0xc8ad76, 0.94);
  const ink = material(0x31231c, 0.9);
  const brass = material(0xc39448, 0.4, 0.58);

  addBox(root, [1.25, 0.12, 0.88], wood, [0, 0.08, 0]);
  addBox(root, [0.1, 0.58, 0.88], wood, [-0.58, 0.34, 0], [0, 0, -0.12]);
  addBox(root, [0.1, 0.48, 0.88], wood, [0.58, 0.29, 0], [0, 0, 0.2]);

  const sticks = [];
  for (let index = 0; index < 4; index += 1) {
    const stick = addCylinder(
      root,
      [0.075, 0.075],
      0.62,
      dynamite,
      [-0.32 + index * 0.21, 0.23, 0.08],
      [0, 0, Math.PI / 2],
      10,
    );
    sticks.push(stick);
  }
  addBox(root, [0.82, 0.08, 0.5], iron, [0, 0.22, 0.08]);

  const ledger = addBox(
    root,
    [0.66, 0.025, 0.48],
    paper,
    [0.18, 0.43, -0.18],
    [-0.08, -0.42, 0.04],
  );
  for (let index = 0; index < 4; index += 1) {
    addBox(
      root,
      [0.45, 0.014, 0.018],
      ink,
      [0.18, 0.445 + index * 0.004, -0.3 + index * 0.075],
      [-0.08, -0.42, 0.04],
    );
  }

  const seal = mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.035, 18), brass);
  seal.position.set(-0.38, 0.48, -0.22);
  seal.rotation.x = Math.PI / 2;
  root.add(seal);

  const evidenceLight = new THREE.PointLight(0xd6a254, 1.6, 5, 2);
  evidenceLight.position.set(0, 1.1, 0);
  root.add(evidenceLight);

  root.userData.ledger = ledger;
  root.userData.sticks = sticks;
  root.userData.light = evidenceLight;
  return root;
}
