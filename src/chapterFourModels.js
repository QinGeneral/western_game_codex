import * as THREE from "three";

function material(color, roughness = 0.9, metalness = 0.02, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...options,
  });
}

function mesh(geometry, surface, shadows = true) {
  const object = new THREE.Mesh(geometry, surface);
  object.castShadow = shadows;
  object.receiveShadow = shadows;
  return object;
}

function addBox(parent, size, surface, position, rotation = null, shadows = true) {
  const object = mesh(new THREE.BoxGeometry(...size), surface, shadows);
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
  shadows = true,
) {
  const object = mesh(
    new THREE.CylinderGeometry(radii[0], radii[1], height, segments),
    surface,
    shadows,
  );
  object.position.set(...position);
  if (rotation) object.rotation.set(...rotation);
  parent.add(object);
  return object;
}

function createLabel(text, accent = "#caa55f") {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "rgba(18, 13, 9, 0.88)";
  context.fillRect(8, 8, 624, 112);
  context.strokeStyle = accent;
  context.lineWidth = 4;
  context.strokeRect(12, 12, 616, 104);
  context.fillStyle = "#f0dfbd";
  context.font = '600 38px Georgia, "Songti SC", serif';
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 320, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  sprite.scale.set(4.8, 0.96, 1);
  return sprite;
}

export function createRuthHeather() {
  const root = new THREE.Group();
  root.name = "ruth-heather";

  const coat = material(0x4d4937, 0.96);
  const shirt = material(0xc2ad83, 0.9);
  const skirt = material(0x302d29, 0.98);
  const leather = material(0x382319, 0.98);
  const skin = material(0xa8795c, 0.88);
  const silverHair = material(0x8c877c, 0.96);
  const brass = material(0xb78c4d, 0.4, 0.58);
  const gunmetal = material(0x242829, 0.36, 0.7);

  const body = new THREE.Group();
  root.add(body);
  const skirtMesh = mesh(
    new THREE.CylinderGeometry(0.5, 0.32, 1.08, 14),
    skirt,
  );
  skirtMesh.position.set(0, 0.58, 0);
  body.add(skirtMesh);
  const torso = addBox(body, [0.7, 0.9, 0.4], coat, [0, 1.45, 0]);
  addBox(body, [0.3, 0.62, 0.045], shirt, [0, 1.5, 0.225]);
  addBox(body, [0.72, 0.1, 0.43], leather, [0, 1.02, 0]);
  const buckle = addBox(body, [0.16, 0.12, 0.045], brass, [0, 1.03, 0.235]);
  buckle.rotation.z = 0.06;

  const head = mesh(new THREE.SphereGeometry(0.245, 16, 12), skin);
  head.position.set(0, 2.12, 0);
  head.scale.set(0.9, 1.04, 0.9);
  body.add(head);
  const hair = mesh(new THREE.SphereGeometry(0.255, 14, 10), silverHair);
  hair.position.set(0, 2.17, -0.075);
  hair.scale.set(0.96, 1.05, 0.75);
  body.add(hair);
  const braid = addCylinder(
    body,
    [0.055, 0.075],
    0.58,
    silverHair,
    [-0.2, 1.86, -0.12],
    [0.08, 0, -0.18],
    9,
  );
  for (const x of [-0.08, 0.08]) {
    const eye = mesh(new THREE.SphereGeometry(0.022, 8, 6), gunmetal);
    eye.position.set(x, 2.16, 0.225);
    body.add(eye);
  }

  const leftArm = addCylinder(
    body,
    [0.09, 0.115],
    0.78,
    coat,
    [-0.42, 1.48, 0],
    [0.05, 0, -0.14],
  );
  const rightArm = addCylinder(
    body,
    [0.09, 0.115],
    0.78,
    coat,
    [0.42, 1.48, 0],
    [-0.72, 0, 0.18],
  );

  const rifle = new THREE.Group();
  addBox(rifle, [0.11, 1.75, 0.1], leather, [0, 0, 0]);
  addCylinder(
    rifle,
    [0.035, 0.035],
    1.5,
    gunmetal,
    [0, 1.25, 0],
    null,
    9,
  );
  rifle.position.set(0.58, 1.05, 0.05);
  rifle.rotation.z = -0.2;
  body.add(rifle);

  root.userData.label = "露丝·石楠";
  root.userData.parts = {
    body,
    torso,
    head,
    hair,
    braid,
    leftArm,
    rightArm,
    rifle,
  };
  return root;
}

export function createDeedDeliveryTable() {
  const root = new THREE.Group();
  root.name = "heather-ranch-deed-table";
  const wood = material(0x4d3221, 0.98);
  const paper = material(0xdec894, 0.86);
  const leather = material(0x332118, 0.98);
  const ink = material(0x2c211b, 0.92);
  const wax = material(0x8a3028, 0.82);

  addBox(root, [1.9, 0.15, 1.05], wood, [0, 0.96, 0]);
  for (const x of [-0.76, 0.76]) {
    for (const z of [-0.38, 0.38]) {
      addBox(root, [0.12, 0.95, 0.12], wood, [x, 0.47, z]);
    }
  }
  const ledger = addBox(
    root,
    [0.92, 0.05, 0.62],
    paper,
    [-0.22, 1.06, 0.02],
    [-0.04, -0.22, 0.04],
  );
  addBox(root, [0.7, 0.08, 0.5], leather, [0.43, 1.04, -0.05], [0, 0.18, 0]);
  for (let line = 0; line < 5; line += 1) {
    addBox(
      root,
      [0.54, 0.008, 0.015],
      ink,
      [-0.27, 1.095 + line * 0.002, -0.19 + line * 0.08],
      [-0.04, -0.22, 0.04],
      false,
    );
  }
  const seal = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.025, 12), wax);
  seal.position.set(0.06, 1.1, 0.16);
  root.add(seal);
  const light = new THREE.PointLight(0xffb65c, 1.8, 5.5, 2);
  light.position.set(0.75, 2.0, 0.35);
  root.add(light);
  root.userData.ledger = ledger;
  root.userData.light = light;
  return root;
}

export function createRanchBarricades() {
  const root = new THREE.Group();
  root.name = "heather-ranch-barricades";
  const wood = material(0x493020, 1);
  const hay = material(0x9b753c, 1);
  const iron = material(0x333536, 0.44, 0.58);

  for (const [x, z, rotation] of [
    [-8.5, 0.8, -0.12],
    [0, 0, 0.08],
    [8.3, 0.9, -0.08],
  ]) {
    const barrier = new THREE.Group();
    barrier.position.set(x, 0, z);
    barrier.rotation.y = rotation;
    addBox(barrier, [5.2, 0.18, 0.22], wood, [0, 0.65, 0]);
    addBox(barrier, [5.2, 0.16, 0.22], wood, [0, 1.12, 0]);
    for (const postX of [-2.25, 0, 2.25]) {
      addBox(barrier, [0.16, 1.45, 0.16], wood, [postX, 0.72, 0]);
    }
    for (const baleX of [-1.6, 1.6]) {
      addCylinder(
        barrier,
        [0.5, 0.5],
        0.9,
        hay,
        [baleX, 0.5, 0.45],
        [0, 0, Math.PI / 2],
        12,
      );
    }
    root.add(barrier);
  }

  const bellPost = addBox(root, [0.18, 3.8, 0.18], wood, [-10.7, 1.9, -1.6]);
  bellPost.rotation.z = -0.03;
  addBox(root, [2.1, 0.16, 0.16], wood, [-9.75, 3.72, -1.6]);
  const bell = mesh(new THREE.ConeGeometry(0.25, 0.42, 12), iron);
  bell.position.set(-8.92, 3.35, -1.6);
  bell.rotation.z = Math.PI;
  root.add(bell);
  const warningLight = new THREE.PointLight(0xff7a38, 2.8, 11, 2);
  warningLight.position.set(-8.9, 3.42, -1.3);
  root.add(warningLight);
  root.userData.warningLight = warningLight;
  root.userData.bell = bell;
  return root;
}

export function createMarloweDecisionProp(kind) {
  const root = new THREE.Group();
  const witness = kind === "witness";
  root.name = witness ? "marlowe-witness-choice" : "marlowe-custody-choice";
  const wood = material(witness ? 0x34483f : 0x4d3028, 0.95);
  const paper = material(0xe0cc9e, 0.86);
  const iron = material(0x303435, 0.38, 0.7);
  const brass = material(0xc39a56, 0.38, 0.66);
  const wax = material(0x8b3028, 0.82);

  addBox(root, [1.45, 0.78, 0.92], wood, [0, 0.39, 0]);
  if (witness) {
    const packet = addBox(
      root,
      [0.88, 0.06, 0.62],
      paper,
      [0, 0.84, 0],
      [-0.06, -0.18, 0.02],
    );
    addBox(root, [0.68, 0.018, 0.025], iron, [-0.04, 0.89, -0.12], [-0.06, -0.18, 0.02], false);
    const seal = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.025, 12), wax);
    seal.position.set(0.18, 0.9, 0.12);
    root.add(seal);
    root.userData.focus = packet;
  } else {
    const cuffs = [];
    for (const x of [-0.24, 0.24]) {
      const cuff = mesh(new THREE.TorusGeometry(0.18, 0.035, 8, 18), iron);
      cuff.position.set(x, 0.89, 0);
      cuff.rotation.x = Math.PI / 2;
      root.add(cuff);
      cuffs.push(cuff);
    }
    addBox(root, [0.5, 0.04, 0.05], brass, [0, 0.89, 0], null, false);
    root.userData.focus = cuffs[0];
  }
  const label = createLabel(
    witness ? "让莫罗作证" : "移交贝尔警长",
    witness ? "#c6b56d" : "#b76555",
  );
  label.position.set(0, 1.75, 0);
  label.scale.set(3.8, 0.76, 1);
  root.add(label);
  const light = new THREE.PointLight(
    witness ? 0xffc86d : 0xff7652,
    2.4,
    6,
    2,
  );
  light.position.set(0, 1.45, 0.35);
  root.add(light);
  root.userData.label = label;
  root.userData.light = light;
  return root;
}
