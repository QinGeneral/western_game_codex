import * as THREE from "three";

function material(color, roughness = 0.9, metalness = 0.02) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function mesh(geometry, surface) {
  const object = new THREE.Mesh(geometry, surface);
  object.castShadow = true;
  object.receiveShadow = true;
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
  segments = 10,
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

export function createBandit({ leader = false, index = 0 } = {}) {
  const root = new THREE.Group();
  root.name = leader ? "black-pine-leader" : `black-pine-bandit-${index}`;

  const coat = material(leader ? 0x331f1b : index % 2 ? 0x4d3b2c : 0x3a4035);
  const shirt = material(leader ? 0x5f2e28 : 0x625541);
  const leather = material(0x2b2018, 0.96);
  const skin = material(0x8f6147, 0.88);
  const gunmetal = material(0x242729, 0.42, 0.7);
  const bandana = material(leader ? 0xa13d2d : 0x743329, 0.94);
  const hatSurface = material(leader ? 0x171514 : 0x30271f, 0.98);
  const eyeSurface = material(0x171311, 0.82);
  const brass = material(0xb68a45, 0.5, 0.55);
  const canvas = material(index === 0 ? 0x89613e : 0x625344, 0.98);

  const body = new THREE.Group();
  root.add(body);

  const torso = addBox(
    body,
    [leader ? 0.78 : 0.68, 0.94, 0.38],
    coat,
    [0, 1.45, 0],
  );
  const shirtFront = addBox(body, [0.32, 0.58, 0.035], shirt, [0, 1.5, 0.21]);
  const belt = addBox(body, [0.74, 0.1, 0.42], leather, [0, 1.02, 0]);

  const head = mesh(new THREE.SphereGeometry(0.25, 14, 10), skin);
  head.position.set(0, 2.15, 0);
  head.scale.set(0.88, 1.05, 0.88);
  body.add(head);

  for (const x of [-0.085, 0.085]) {
    const eye = mesh(new THREE.SphereGeometry(0.026, 8, 6), eyeSurface);
    eye.position.set(x, 2.19, 0.222);
    eye.scale.y = 0.72;
    body.add(eye);
  }

  const bandanaMask = addBox(
    body,
    [0.38, 0.16, 0.055],
    bandana,
    [0, 2.06, 0.22],
    [-0.1, 0, 0],
  );
  const hatBrim = addCylinder(
    body,
    [0.42, 0.42],
    0.055,
    hatSurface,
    [0, 2.38, 0],
    null,
    20,
  );
  const hatCrown = addCylinder(
    body,
    [0.25, 0.29],
    leader ? 0.36 : 0.3,
    hatSurface,
    [0, leader ? 2.57 : 2.54, 0],
    null,
    14,
  );

  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.43, 1.8, 0);
  rightArmPivot.position.set(0.43, 1.8, 0);
  body.add(leftArmPivot, rightArmPivot);

  const leftArm = addCylinder(
    leftArmPivot,
    [0.105, 0.12],
    0.78,
    coat,
    [0, -0.36, 0],
  );
  const rightArm = addCylinder(
    rightArmPivot,
    [0.105, 0.12],
    0.78,
    coat,
    [0, -0.36, 0],
  );
  leftArmPivot.rotation.x = -0.92;
  leftArmPivot.rotation.z = 0.12;
  rightArmPivot.rotation.x = -1.08;
  rightArmPivot.rotation.z = -0.18;

  const revolver = new THREE.Group();
  const barrel = addCylinder(
    revolver,
    [0.045, 0.045],
    0.46,
    gunmetal,
    [0, 0, 0.22],
    [Math.PI / 2, 0, 0],
    10,
  );
  const cylinder = addCylinder(
    revolver,
    [0.095, 0.095],
    0.15,
    gunmetal,
    [0, 0, 0],
    [Math.PI / 2, 0, 0],
    12,
  );
  addBox(revolver, [0.09, 0.25, 0.1], leather, [0, -0.17, -0.02], [0.16, 0, 0]);
  revolver.position.set(0, -0.84, 0.16);
  rightArmPivot.add(revolver);

  const leftLegPivot = new THREE.Group();
  const rightLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.2, 1.02, 0);
  rightLegPivot.position.set(0.2, 1.02, 0);
  body.add(leftLegPivot, rightLegPivot);
  const leftLeg = addCylinder(leftLegPivot, [0.11, 0.14], 0.9, leather, [0, -0.44, 0]);
  const rightLeg = addCylinder(rightLegPivot, [0.11, 0.14], 0.9, leather, [0, -0.44, 0]);

  const badge = leader
    ? mesh(new THREE.OctahedronGeometry(0.075, 0), brass)
    : null;
  if (badge) {
    badge.position.set(0.2, 1.67, 0.22);
    badge.rotation.z = 0.4;
    body.add(badge);
  }

  if (leader) {
    const eyePatch = addBox(
      body,
      [0.12, 0.085, 0.035],
      eyeSurface,
      [0.085, 2.19, 0.238],
      [0, 0, -0.1],
    );
    const patchStrap = mesh(
      new THREE.TorusGeometry(0.235, 0.012, 5, 18, Math.PI * 1.22),
      eyeSurface,
    );
    patchStrap.position.set(0.02, 2.18, 0.015);
    patchStrap.rotation.set(Math.PI / 2, 0.06, -0.28);
    body.add(patchStrap);
    addBox(body, [0.31, 0.7, 0.09], coat, [-0.22, 0.78, -0.21], [0.08, 0, 0.04]);
    addBox(body, [0.31, 0.7, 0.09], coat, [0.22, 0.78, -0.21], [0.08, 0, -0.04]);
    eyePatch.userData.banditRoot = root;
  } else if (index === 0) {
    addBox(body, [0.94, 0.18, 0.5], canvas, [0, 1.83, 0]);
    addBox(body, [0.82, 0.54, 0.055], canvas, [0, 1.56, 0.235], [0, 0, 0.08]);
    for (const x of [-0.32, -0.16, 0, 0.16, 0.32]) {
      addCylinder(body, [0.014, 0.014], 0.16, canvas, [x, 1.27, 0.26], null, 6);
    }
  } else if (index === 1) {
    addBox(body, [0.11, 1.2, 0.07], leather, [0, 1.52, 0.235], [0, 0, 0.58]);
    for (let cartridge = 0; cartridge < 6; cartridge += 1) {
      addCylinder(
        body,
        [0.022, 0.022],
        0.13,
        brass,
        [-0.25 + cartridge * 0.095, 1.7 - cartridge * 0.065, 0.29],
        [0, 0, 0.58],
        8,
      );
    }
  } else {
    const fur = material(0x8a7a65, 1);
    addCylinder(body, [0.4, 0.37], 0.16, fur, [0, 1.87, 0], null, 16);
    addBox(body, [0.2, 0.62, 0.06], bandana, [-0.08, 1.53, 0.24], [0, 0, -0.08]);
  }

  const hitMeshes = [
    torso,
    shirtFront,
    head,
    bandanaMask,
    hatCrown,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
  ];
  hitMeshes.forEach((part) => {
    part.userData.banditRoot = root;
  });

  root.userData.hitMeshes = hitMeshes;
  root.userData.flashMesh = torso;
  root.userData.parts = {
    body,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    revolver,
    barrel,
    cylinder,
    hatBrim,
  };
  return root;
}

export function createSheriff() {
  const root = new THREE.Group();
  root.name = "sheriff-harlan-bell";

  const coat = material(0x364238, 0.96);
  const vest = material(0x302c27, 0.92);
  const shirt = material(0xc2b18d, 0.86);
  const trousers = material(0x443a31, 0.98);
  const leather = material(0x271d17, 0.98);
  const skin = material(0xa27457, 0.88);
  const hair = material(0x3a2b22, 0.96);
  const brass = material(0xd0a455, 0.38, 0.66);
  const gunmetal = material(0x292c2e, 0.4, 0.7);
  const eyeSurface = material(0x171311, 0.82);

  const body = new THREE.Group();
  root.add(body);
  const torso = addBox(body, [0.75, 0.9, 0.4], coat, [0, 1.48, 0]);
  addBox(body, [0.48, 0.66, 0.045], vest, [0, 1.52, 0.225]);
  addBox(body, [0.22, 0.55, 0.025], shirt, [0, 1.6, 0.252]);
  addBox(body, [0.8, 0.1, 0.43], leather, [0, 1.03, 0]);
  for (const y of [1.38, 1.56, 1.74]) {
    addCylinder(body, [0.025, 0.025], 0.026, brass, [0, y, 0.273], [Math.PI / 2, 0, 0], 8);
  }

  const head = mesh(new THREE.SphereGeometry(0.255, 16, 12), skin);
  head.position.set(0, 2.17, 0);
  head.scale.set(0.9, 1.06, 0.9);
  body.add(head);
  for (const x of [-0.085, 0.085]) {
    const eye = mesh(new THREE.SphereGeometry(0.025, 8, 6), eyeSurface);
    eye.position.set(x, 2.2, 0.228);
    body.add(eye);
  }
  const nose = mesh(new THREE.ConeGeometry(0.045, 0.13, 8), skin);
  nose.position.set(0, 2.13, 0.258);
  nose.rotation.x = Math.PI / 2;
  body.add(nose);
  for (const x of [-0.065, 0.065]) {
    addBox(
      body,
      [0.13, 0.045, 0.035],
      hair,
      [x, 2.04, 0.244],
      [0, 0, x < 0 ? -0.2 : 0.2],
    );
  }

  const hatBrim = addCylinder(
    body,
    [0.43, 0.43],
    0.055,
    leather,
    [0, 2.42, 0],
    null,
    22,
  );
  const hatCrown = addCylinder(
    body,
    [0.25, 0.3],
    0.34,
    leather,
    [0, 2.61, 0],
    null,
    16,
  );
  addCylinder(body, [0.302, 0.302], 0.06, brass, [0, 2.48, 0], null, 16);

  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.44, 1.8, 0);
  rightArmPivot.position.set(0.44, 1.8, 0);
  body.add(leftArmPivot, rightArmPivot);
  addCylinder(leftArmPivot, [0.1, 0.12], 0.8, coat, [0, -0.38, 0]);
  addCylinder(rightArmPivot, [0.1, 0.12], 0.8, coat, [0, -0.38, 0]);
  leftArmPivot.rotation.z = -0.08;
  rightArmPivot.rotation.z = 0.08;

  const leftLegPivot = new THREE.Group();
  const rightLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.2, 1.02, 0);
  rightLegPivot.position.set(0.2, 1.02, 0);
  body.add(leftLegPivot, rightLegPivot);
  addCylinder(leftLegPivot, [0.12, 0.145], 0.92, trousers, [0, -0.44, 0]);
  addCylinder(rightLegPivot, [0.12, 0.145], 0.92, trousers, [0, -0.44, 0]);
  addBox(leftLegPivot, [0.28, 0.18, 0.43], leather, [0, -0.88, 0.1]);
  addBox(rightLegPivot, [0.28, 0.18, 0.43], leather, [0, -0.88, 0.1]);

  const badge = mesh(new THREE.OctahedronGeometry(0.105, 0), brass);
  badge.position.set(-0.22, 1.72, 0.27);
  badge.rotation.z = Math.PI / 4;
  body.add(badge);
  const holster = addBox(body, [0.22, 0.48, 0.16], leather, [0.31, 0.8, 0.08], [0, 0, -0.08]);
  addCylinder(body, [0.035, 0.035], 0.36, gunmetal, [0.31, 1.03, 0.11], [0.08, 0, 0], 10);

  root.userData.label = "哈兰·贝尔警长";
  root.userData.parts = {
    body,
    head,
    hatBrim,
    hatCrown,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    badge,
    holster,
    torso,
  };
  return root;
}

export function createOutlawCamp() {
  const root = new THREE.Group();
  root.name = "black-pine-outlaw-camp";

  const canvasSurface = material(0x71634d, 0.98);
  const darkCanvas = material(0x4d4437, 1);
  const wood = material(0x493321, 1);
  const iron = material(0x292b2a, 0.5, 0.52);
  const emberSurface = new THREE.MeshStandardMaterial({
    color: 0xe77832,
    emissive: 0xff4b1e,
    emissiveIntensity: 2.8,
    roughness: 0.8,
  });

  for (const [x, z, rotation] of [
    [-2.6, -1.8, 0.28],
    [2.8, -2.4, -0.4],
  ]) {
    const tent = new THREE.Group();
    const leftPanel = addBox(
      tent,
      [1.65, 0.07, 2.55],
      canvasSurface,
      [-0.66, 0.72, 0],
      [0, 0, -0.72],
    );
    const rightPanel = addBox(
      tent,
      [1.65, 0.07, 2.55],
      darkCanvas,
      [0.66, 0.72, 0],
      [0, 0, 0.72],
    );
    leftPanel.castShadow = rightPanel.castShadow = true;
    tent.position.set(x, 0, z);
    tent.rotation.y = rotation;
    root.add(tent);
  }

  for (const rotation of [-0.72, 0.72]) {
    const log = addCylinder(
      root,
      [0.12, 0.15],
      1.55,
      wood,
      [0, 0.15, 0],
      [Math.PI / 2, 0, rotation],
      8,
    );
    log.castShadow = true;
  }
  const ember = mesh(new THREE.IcosahedronGeometry(0.3, 1), emberSurface);
  ember.position.set(0, 0.28, 0);
  root.add(ember);
  const fireLight = new THREE.PointLight(0xff6a32, 2.5, 11, 2);
  fireLight.position.set(0, 1.15, 0);
  root.add(fireLight);

  for (const [x, z, scale] of [
    [-1.3, 1.4, 1],
    [1.25, 1.7, 0.82],
    [2.1, 1.05, 0.65],
  ]) {
    const crate = addBox(
      root,
      [0.72, 0.72, 0.72],
      wood,
      [x, 0.36 * scale, z],
    );
    crate.scale.setScalar(scale);
  }

  const hitch = addBox(root, [4.6, 0.13, 0.13], wood, [0, 1.1, 3.25]);
  for (const x of [-2.15, 2.15]) {
    addBox(root, [0.16, 2.05, 0.16], wood, [x, 1.02, 3.25]);
  }
  hitch.castShadow = true;

  const chest = addBox(root, [1.05, 0.52, 0.62], wood, [0.55, 0.28, -3.55]);
  const chestBand = addBox(root, [1.09, 0.1, 0.66], iron, [0.55, 0.42, -3.55]);
  chest.userData.isMissionLoot = true;

  root.userData.ember = ember;
  root.userData.light = fireLight;
  root.userData.lootChest = chest;
  root.userData.lootBand = chestBand;
  return root;
}

export function createBountyBoard() {
  const root = new THREE.Group();
  root.name = "dustwater-bounty-board";
  const wood = material(0x4b321f, 1);
  const paper = material(0xd1b987, 0.95);
  const ink = material(0x3a2218, 0.9);

  addBox(root, [1.9, 1.32, 0.13], wood, [0, 1.38, 0]);
  for (const x of [-0.78, 0.78]) {
    addBox(root, [0.14, 2.15, 0.14], wood, [x, 1.02, 0]);
  }
  const poster = addBox(root, [0.76, 0.93, 0.025], paper, [0, 1.48, 0.08]);
  addCylinder(root, [0.16, 0.16], 0.022, ink, [0, 1.66, 0.1], [Math.PI / 2, 0, 0], 14);
  addBox(root, [0.46, 0.04, 0.025], ink, [0, 1.24, 0.1]);
  addBox(root, [0.34, 0.035, 0.025], ink, [0, 1.12, 0.1]);
  poster.userData.isBountyPoster = true;
  root.userData.poster = poster;
  return root;
}
