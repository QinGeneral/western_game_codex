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

function addBox(
  parent,
  size,
  surface,
  position,
  rotation = null,
  shadows = true,
) {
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

function createTrainLabel(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "rgba(18, 14, 12, 0.88)";
  context.fillRect(4, 4, 760, 120);
  context.strokeStyle = "#c99d54";
  context.lineWidth = 5;
  context.strokeRect(8, 8, 752, 112);
  context.font = '600 42px "Songti SC", serif';
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#ead7aa";
  context.fillText(text, 384, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  sprite.scale.set(5.8, 0.96, 1);
  return sprite;
}

function addTrainWheel(parent, x, z, surface, wheels, radius = 0.43) {
  const wheel = mesh(
    new THREE.CylinderGeometry(radius, radius, 0.16, 16),
    surface,
  );
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(x, 0.52, z);
  parent.add(wheel);
  wheels.push(wheel);
  return wheel;
}

function createCar({
  x,
  bodySurface,
  floorSurface = bodySurface,
  roofSurface,
  iron,
  brass,
  windowSurface,
  openNorth = false,
  secure = false,
  wheels,
}) {
  const car = new THREE.Group();
  car.position.x = x;

  addBox(car, [5.35, 0.28, 2.22], iron, [0, 0.82, 0]);
  const floor = addBox(
    car,
    [5.1, 0.2, 1.98],
    floorSurface,
    [0, 1.02, 0],
  );
  addBox(car, [5.55, 0.2, 0.78], roofSurface, [0, 2.65, -0.73]);
  addBox(car, [5.55, 0.12, 0.2], roofSurface, [0, 2.61, 1.03]);

  // Hollow, cutaway carriage shell. The central openings at both ends form a
  // continuous playable aisle through the mail, armored, and office cars.
  for (const endX of [-2.46, 2.46]) {
    addBox(car, [0.18, 1.55, 0.58], iron, [endX, 1.78, -0.72]);
    addBox(car, [0.18, 1.55, 0.58], iron, [endX, 1.78, 0.72]);
    addBox(car, [0.18, 0.28, 0.9], iron, [endX, 2.46, 0]);
  }

  // South wall keeps the silhouette and lit windows. The camera-facing north
  // wall is a waist-high cutaway so the interior and actors remain visible.
  addBox(car, [5.05, 0.68, 0.16], bodySurface, [0, 1.35, -1.02]);
  addBox(car, [5.05, 0.34, 0.16], bodySurface, [0, 2.46, -1.02]);
  addBox(car, [5.05, 0.34, 0.14], bodySurface, [0, 1.2, 1.02]);
  addBox(car, [5.05, 0.22, 0.14], iron, [0, 2.52, 1.02]);
  for (const postX of [-2.38, -1.18, 0, 1.18, 2.38]) {
    addBox(car, [0.12, 1.34, 0.14], iron, [postX, 1.84, 1.02]);
  }

  if (openNorth) {
    for (const stepY of [0.24, 0.48, 0.72]) {
      addBox(car, [1.45, 0.11, 0.62], iron, [0, stepY, 1.31]);
    }
    for (const stepX of [-0.7, 0.7]) {
      addCylinder(
        car,
        [0.035, 0.035],
        1.5,
        brass,
        [stepX, 1.2, 1.29],
        null,
        8,
      );
    }
  }

  if (!secure) {
    for (const windowX of [-1.65, 0, 1.65]) {
      const window = addBox(
        car,
        [0.72, 0.55, 0.025],
        windowSurface,
        [windowX, 1.88, -1.115],
        null,
        false,
      );
      window.userData.glowWindow = true;
    }
  } else {
    for (const slitX of [-1.6, 0, 1.6]) {
      addBox(
        car,
        [0.5, 0.14, 0.06],
        iron,
        [slitX, 1.92, -1.12],
      );
    }
    for (const bandX of [-1.95, -0.65, 0.65, 1.95]) {
      addBox(car, [0.12, 1.62, 2.14], iron, [bandX, 1.7, 0]);
    }
  }

  for (const wheelX of [-1.6, 1.6]) {
    addTrainWheel(car, wheelX, -1.08, iron, wheels);
    addTrainWheel(car, wheelX, 1.08, iron, wheels);
  }
  car.userData.floor = floor;
  return car;
}

export function createMidnightTrain() {
  const root = new THREE.Group();
  root.name = "midnight-special-train";

  const iron = material(0x171c1c, 0.34, 0.7);
  const blackPaint = material(0x202725, 0.58, 0.36);
  const redPaint = material(0x502922, 0.82, 0.16);
  const mailPaint = material(0x3d3329, 0.94);
  const officePaint = material(0x263630, 0.84);
  const brass = material(0xc69b52, 0.34, 0.72);
  const wood = material(0x38281f, 0.98);
  const interiorWood = material(0x765236, 0.88);
  const windowSurface = new THREE.MeshStandardMaterial({
    color: 0xe3b46b,
    emissive: 0xd87b30,
    emissiveIntensity: 1.8,
    roughness: 0.42,
  });
  const wheels = [];

  const engine = new THREE.Group();
  engine.position.x = 10.2;
  const boiler = addCylinder(
    engine,
    [0.72, 0.72],
    3.6,
    blackPaint,
    [0.15, 1.55, 0],
    [0, 0, Math.PI / 2],
    20,
  );
  addBox(engine, [1.7, 2.45, 2.05], redPaint, [-2.15, 1.55, 0]);
  addBox(engine, [1.9, 0.18, 2.25], iron, [-2.15, 2.82, 0]);
  addCylinder(engine, [0.2, 0.34], 1.45, iron, [0.85, 2.62, 0], null, 14);
  addCylinder(engine, [0.36, 0.25], 0.22, iron, [0.85, 3.35, 0], null, 14);
  addCylinder(engine, [0.19, 0.19], 0.72, brass, [-0.7, 2.45, 0], null, 12);
  const headlight = mesh(new THREE.SphereGeometry(0.3, 14, 10), windowSurface);
  headlight.position.set(2.02, 1.72, 0);
  headlight.scale.x = 0.5;
  engine.add(headlight);
  const headlightGlow = new THREE.PointLight(0xffbd66, 3.8, 18, 2);
  headlightGlow.position.set(2.25, 1.78, 0);
  engine.add(headlightGlow);
  for (const wheelX of [-2.2, -0.9, 0.45, 1.65]) {
    addTrainWheel(engine, wheelX, -1.02, iron, wheels, 0.5);
    addTrainWheel(engine, wheelX, 1.02, iron, wheels, 0.5);
  }
  root.add(engine);

  const tender = new THREE.Group();
  tender.position.x = 5.3;
  addBox(tender, [4.3, 1.75, 2.05], redPaint, [0, 1.5, 0]);
  addBox(tender, [3.75, 0.58, 1.72], wood, [0, 2.46, 0]);
  for (const coalX of [-1.25, -0.62, 0, 0.62, 1.25]) {
    const coal = mesh(new THREE.IcosahedronGeometry(0.34, 0), iron);
    coal.position.set(coalX, 2.86 + (Math.abs(coalX) % 0.5), 0);
    tender.add(coal);
  }
  for (const wheelX of [-1.35, 1.35]) {
    addTrainWheel(tender, wheelX, -1.05, iron, wheels);
    addTrainWheel(tender, wheelX, 1.05, iron, wheels);
  }
  root.add(tender);

  const mailCar = createCar({
    x: -0.2,
    bodySurface: mailPaint,
    floorSurface: interiorWood,
    roofSurface: iron,
    iron,
    brass,
    windowSurface,
    openNorth: true,
    wheels,
  });
  root.add(mailCar);

  const armoredCar = createCar({
    x: -6.05,
    bodySurface: blackPaint,
    floorSurface: interiorWood,
    roofSurface: iron,
    iron,
    brass,
    windowSurface,
    secure: true,
    wheels,
  });
  root.add(armoredCar);

  const officeCar = createCar({
    x: -11.9,
    bodySurface: officePaint,
    floorSurface: interiorWood,
    roofSurface: iron,
    iron,
    brass,
    windowSurface,
    openNorth: true,
    wheels,
  });
  root.add(officeCar);

  for (const connectorX of [7.75, 2.52, -3.1, -8.98]) {
    addBox(root, [0.52, 0.16, 0.18], iron, [connectorX, 0.92, 0]);
  }
  for (const connectorX of [-3.1, -8.98]) {
    addBox(root, [0.68, 0.16, 1.08], wood, [connectorX, 1.02, 0]);
    for (const side of [-1, 1]) {
      addCylinder(
        root,
        [0.025, 0.025],
        1.05,
        brass,
        [connectorX, 1.56, side * 0.52],
        null,
        7,
        false,
      );
    }
  }

  // Readable interior dressing keeps each carriage distinct while preserving
  // a clear center aisle for the third-person combat encounter.
  addBox(mailCar, [1.2, 0.62, 0.58], wood, [-1.45, 1.42, -0.62]);
  addBox(mailCar, [0.78, 0.48, 0.52], mailPaint, [1.65, 1.34, -0.64]);
  addBox(mailCar, [0.92, 0.12, 0.46], brass, [0.2, 1.2, -0.7]);

  for (const crateX of [-1.5, 0.15, 1.45]) {
    addBox(
      armoredCar,
      [0.82, 0.72, 0.54],
      crateX === 0.15 ? iron : wood,
      [crateX, 1.48, -0.64],
    );
    addBox(
      armoredCar,
      [0.72, 0.05, 0.56],
      brass,
      [crateX, 1.85, -0.64],
    );
  }

  addBox(officeCar, [1.35, 0.12, 0.72], wood, [-1.1, 1.56, -0.48]);
  addBox(officeCar, [0.12, 0.82, 0.12], wood, [-1.58, 1.2, -0.78]);
  addBox(officeCar, [0.12, 0.82, 0.12], wood, [-0.62, 1.2, -0.78]);
  addBox(officeCar, [0.78, 0.44, 0.48], officePaint, [1.52, 1.32, -0.66]);

  const steamSurface = new THREE.MeshStandardMaterial({
    color: 0x92918b,
    transparent: true,
    opacity: 0.48,
    roughness: 1,
    depthWrite: false,
  });
  const steam = [];
  for (let index = 0; index < 7; index += 1) {
    const puff = mesh(
      new THREE.IcosahedronGeometry(0.42 + index * 0.13, 1),
      steamSurface.clone(),
      false,
    );
    puff.position.set(11 - index * 0.34, 3.85 + index * 0.46, -index * 0.07);
    puff.scale.set(1.2, 0.78, 1);
    root.add(puff);
    steam.push(puff);
  }

  const label = createTrainLabel("午夜特别车 · 17号");
  label.position.set(-6.1, 3.35, 0);
  label.scale.set(3.2, 0.52, 1);
  for (const [text, carX] of [
    ["17号邮件车", -0.2],
    ["铁路装甲车", -6.05],
    ["公司专用车", -11.9],
  ]) {
    const plaque = createTrainLabel(text);
    plaque.position.set(carX, 2.56, 1.18);
    plaque.scale.set(1.55, 0.26, 1);
    root.add(plaque);
  }

  const cabinLight = new THREE.PointLight(0xffa84e, 2.5, 11, 2);
  cabinLight.position.set(-0.2, 2.2, 1.9);
  root.add(cabinLight);
  const officeLight = new THREE.PointLight(0xffb75d, 2.2, 10, 2);
  officeLight.position.set(-11.9, 2.2, 1.9);
  root.add(officeLight);
  const interiorLights = [];
  for (const carX of [-0.2, -6.05, -11.9]) {
    const light = new THREE.PointLight(0xffbd72, 3.4, 7.5, 2);
    light.position.set(carX, 2.18, 0.32);
    root.add(light);
    interiorLights.push(light);
    const lantern = mesh(
      new THREE.SphereGeometry(0.11, 10, 7),
      windowSurface,
      false,
    );
    lantern.position.set(carX, 2.38, 0.38);
    root.add(lantern);
  }

  root.userData.parts = {
    boiler,
    headlight,
    wheels,
    steam,
    label,
    cabinLight,
    officeLight,
    interiorLights,
    mailCar,
    armoredCar,
    officeCar,
  };
  return root;
}

export function createRailroadGuard({ captain = false, index = 0 } = {}) {
  const root = new THREE.Group();
  root.name = captain ? "company-marshal" : `railroad-guard-${index}`;

  const coat = material(captain ? 0x283238 : 0x3b4547, 0.92);
  const shirt = material(0xb4a17f, 0.9);
  const trousers = material(0x303335, 0.98);
  const leather = material(0x251c17, 0.98);
  const skin = material(0x93654b, 0.9);
  const hair = material(0x38291f, 0.98);
  const brass = material(0xc59a50, 0.4, 0.64);
  const gunmetal = material(0x24282a, 0.36, 0.72);
  const armband = material(captain ? 0x8f3129 : 0x6c2925, 0.9);
  const eyeSurface = material(0x151211, 0.84);

  const body = new THREE.Group();
  root.add(body);
  const torso = addBox(
    body,
    [captain ? 0.78 : 0.68, 0.94, 0.4],
    coat,
    [0, 1.46, 0],
  );
  addBox(body, [0.3, 0.6, 0.04], shirt, [0, 1.52, 0.225]);
  addBox(body, [0.76, 0.1, 0.43], leather, [0, 1.0, 0]);

  const head = mesh(new THREE.SphereGeometry(0.25, 14, 10), skin);
  head.position.set(0, 2.14, 0);
  head.scale.set(0.9, 1.05, 0.9);
  body.add(head);
  for (const x of [-0.082, 0.082]) {
    const eye = mesh(new THREE.SphereGeometry(0.024, 8, 6), eyeSurface);
    eye.position.set(x, 2.18, 0.225);
    body.add(eye);
  }
  if (captain) {
    for (const x of [-0.065, 0.065]) {
      addBox(
        body,
        [0.13, 0.045, 0.035],
        hair,
        [x, 2.04, 0.24],
        [0, 0, x < 0 ? -0.2 : 0.2],
      );
    }
  }

  const cap = addCylinder(
    body,
    [0.26, 0.3],
    0.19,
    coat,
    [0, 2.4, 0],
    null,
    14,
  );
  addBox(body, [0.48, 0.045, 0.22], coat, [0, 2.34, 0.2], [0.08, 0, 0]);
  const capBadge = mesh(new THREE.OctahedronGeometry(0.055, 0), brass);
  capBadge.position.set(0, 2.43, 0.27);
  capBadge.rotation.z = Math.PI / 4;
  body.add(capBadge);

  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.42, 1.78, 0);
  rightArmPivot.position.set(0.42, 1.78, 0);
  body.add(leftArmPivot, rightArmPivot);
  const leftArm = addCylinder(leftArmPivot, [0.1, 0.12], 0.78, coat, [0, -0.36, 0]);
  const rightArm = addCylinder(rightArmPivot, [0.1, 0.12], 0.78, coat, [0, -0.36, 0]);
  addCylinder(
    leftArmPivot,
    [0.125, 0.125],
    0.18,
    armband,
    [0, -0.2, 0],
    null,
    12,
  );
  leftArmPivot.rotation.x = -0.88;
  rightArmPivot.rotation.x = -1.04;

  const revolver = new THREE.Group();
  addCylinder(
    revolver,
    [0.042, 0.042],
    0.45,
    gunmetal,
    [0, 0, 0.21],
    [Math.PI / 2, 0, 0],
    10,
  );
  addCylinder(
    revolver,
    [0.09, 0.09],
    0.14,
    gunmetal,
    [0, 0, 0],
    [Math.PI / 2, 0, 0],
    12,
  );
  addBox(revolver, [0.09, 0.24, 0.1], leather, [0, -0.16, -0.02], [0.14, 0, 0]);
  revolver.position.set(0, -0.82, 0.16);
  rightArmPivot.add(revolver);

  const leftLegPivot = new THREE.Group();
  const rightLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.2, 1.0, 0);
  rightLegPivot.position.set(0.2, 1.0, 0);
  body.add(leftLegPivot, rightLegPivot);
  const leftLeg = addCylinder(leftLegPivot, [0.11, 0.14], 0.9, trousers, [0, -0.43, 0]);
  const rightLeg = addCylinder(rightLegPivot, [0.11, 0.14], 0.9, trousers, [0, -0.43, 0]);
  addBox(leftLegPivot, [0.27, 0.18, 0.42], leather, [0, -0.86, 0.1]);
  addBox(rightLegPivot, [0.27, 0.18, 0.42], leather, [0, -0.86, 0.1]);

  if (captain) {
    addBox(body, [0.33, 0.74, 0.08], coat, [-0.22, 0.74, -0.21], [0.08, 0, 0.04]);
    addBox(body, [0.33, 0.74, 0.08], coat, [0.22, 0.74, -0.21], [0.08, 0, -0.04]);
    const badge = mesh(new THREE.OctahedronGeometry(0.09, 0), brass);
    badge.position.set(-0.22, 1.68, 0.24);
    badge.rotation.z = Math.PI / 4;
    body.add(badge);
  } else if (index === 0) {
    addBox(body, [0.1, 1.18, 0.065], leather, [0, 1.5, 0.24], [0, 0, 0.56]);
  } else {
    addBox(body, [0.68, 0.13, 0.46], armband, [0, 1.82, 0]);
  }

  const hitMeshes = [
    torso,
    head,
    cap,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
  ];
  hitMeshes.forEach((part) => {
    part.userData.railroadGuardRoot = root;
  });
  root.userData.hitMeshes = hitMeshes;
  root.userData.flashMesh = torso;
  root.userData.parts = {
    body,
    head,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    revolver,
  };
  return root;
}

export function createMargaretMarlowe() {
  const root = new THREE.Group();
  root.name = "margaret-marlowe";

  const skirtSurface = material(0x222a29, 0.94);
  const coatSurface = material(0x313c39, 0.86);
  const blouseSurface = material(0xd4c4a4, 0.82);
  const scarfSurface = material(0x702c2a, 0.9);
  const leather = material(0x221a17, 0.98);
  const skin = material(0xa4775c, 0.88);
  const hair = material(0x6e675e, 0.96);
  const brass = material(0xc3a05d, 0.36, 0.65);
  const eyeSurface = material(0x171311, 0.82);

  const body = new THREE.Group();
  root.add(body);
  const skirt = mesh(new THREE.CylinderGeometry(0.54, 0.34, 1.15, 16), skirtSurface);
  skirt.position.set(0, 0.62, 0);
  body.add(skirt);
  const torso = addBox(body, [0.68, 0.85, 0.36], coatSurface, [0, 1.48, 0]);
  addBox(body, [0.28, 0.6, 0.045], blouseSurface, [0, 1.53, 0.205]);
  addBox(body, [0.36, 0.16, 0.055], scarfSurface, [0, 1.83, 0.22], [0.1, 0, 0]);
  const scarfPin = mesh(new THREE.OctahedronGeometry(0.055, 0), brass);
  scarfPin.position.set(0, 1.82, 0.26);
  scarfPin.rotation.z = Math.PI / 4;
  body.add(scarfPin);
  addBox(body, [0.7, 0.08, 0.39], leather, [0, 1.07, 0]);

  const head = mesh(new THREE.SphereGeometry(0.245, 16, 12), skin);
  head.position.set(0, 2.12, 0);
  head.scale.set(0.88, 1.04, 0.9);
  body.add(head);
  const hairBack = mesh(new THREE.SphereGeometry(0.26, 14, 10), hair);
  hairBack.position.set(0, 2.15, -0.08);
  hairBack.scale.set(0.96, 1.12, 0.74);
  body.add(hairBack);
  for (const x of [-0.082, 0.082]) {
    const eye = mesh(new THREE.SphereGeometry(0.023, 8, 6), eyeSurface);
    eye.position.set(x, 2.16, 0.225);
    body.add(eye);
  }
  addBox(body, [0.11, 0.02, 0.024], scarfSurface, [0, 2.01, 0.24]);

  const monocle = mesh(
    new THREE.TorusGeometry(0.057, 0.008, 6, 18),
    brass,
  );
  monocle.position.set(0.083, 2.16, 0.248);
  body.add(monocle);
  addCylinder(
    body,
    [0.008, 0.008],
    0.42,
    brass,
    [0.13, 1.94, 0.245],
    [0, 0, -0.18],
    6,
  );

  const leftArm = addCylinder(
    body,
    [0.09, 0.11],
    0.78,
    coatSurface,
    [-0.42, 1.46, 0],
    [0.05, 0, -0.16],
  );
  const rightArm = addCylinder(
    body,
    [0.09, 0.11],
    0.78,
    coatSurface,
    [0.42, 1.46, 0],
    [-0.05, 0, 0.16],
  );
  addBox(body, [0.28, 0.16, 0.4], leather, [-0.24, 0.14, 0.08]);
  addBox(body, [0.28, 0.16, 0.4], leather, [0.24, 0.14, 0.08]);

  const documentCase = addBox(
    body,
    [0.62, 0.46, 0.16],
    leather,
    [0.48, 0.98, -0.1],
    [0, 0, -0.08],
  );
  addBox(body, [0.09, 0.09, 0.03], brass, [0.48, 1.01, -0.005]);

  root.userData.label = "玛格丽特·莫罗";
  root.userData.parts = {
    body,
    head,
    torso,
    skirt,
    leftArm,
    rightArm,
    monocle,
    documentCase,
  };
  return root;
}

export function createTrainManifest() {
  const root = new THREE.Group();
  root.name = "railroad-train-manifest";
  const leather = material(0x332219, 0.98);
  const paper = material(0xd7c18f, 0.9);
  const ink = material(0x34241b, 0.88);
  const brass = material(0xc3964f, 0.42, 0.62);
  const sealSurface = material(0x7f2f28, 0.85);

  addBox(root, [1.0, 0.62, 0.72], leather, [0, 0.32, 0]);
  addBox(root, [1.04, 0.1, 0.76], brass, [0, 0.42, 0]);
  const ledger = addBox(
    root,
    [0.76, 0.05, 0.56],
    paper,
    [0.12, 0.73, 0.02],
    [-0.08, -0.32, 0.04],
  );
  for (let line = 0; line < 5; line += 1) {
    addBox(
      root,
      [0.5 - line * 0.025, 0.012, 0.018],
      ink,
      [0.12, 0.755 + line * 0.004, -0.16 + line * 0.075],
      [-0.08, -0.32, 0.04],
    );
  }
  const seal = addCylinder(
    root,
    [0.1, 0.1],
    0.035,
    sealSurface,
    [-0.18, 0.81, 0.15],
    [Math.PI / 2, 0, 0],
    16,
  );
  const light = new THREE.PointLight(0xdca95e, 1.6, 5.5, 2);
  light.position.set(0, 1.25, 0);
  root.add(light);

  root.userData.ledger = ledger;
  root.userData.seal = seal;
  root.userData.light = light;
  return root;
}

export function createSecondDeedCase() {
  const root = new THREE.Group();
  root.name = "second-land-deed-case";
  const leather = material(0x2d1f19, 0.98);
  const brass = material(0xc69a50, 0.36, 0.68);
  const paper = material(0xd6be86, 0.92);
  const ribbon = material(0x6f2d2a, 0.9);

  addBox(root, [1.15, 0.58, 0.74], leather, [0, 0.31, 0]);
  addBox(root, [1.19, 0.12, 0.78], brass, [0, 0.42, 0]);
  addBox(root, [0.16, 0.18, 0.08], brass, [0, 0.44, 0.4]);
  for (let document = 0; document < 4; document += 1) {
    addBox(
      root,
      [0.76, 0.035, 0.48],
      paper,
      [-0.1 + document * 0.05, 0.68 + document * 0.04, -0.02],
      [-0.08, 0.1 + document * 0.04, 0.02],
    );
  }
  addBox(root, [0.12, 0.07, 0.58], ribbon, [0.02, 0.83, -0.02], [-0.08, 0.1, 0.02]);
  const light = new THREE.PointLight(0xe3b666, 2.1, 6, 2);
  light.position.set(0, 1.25, 0);
  root.add(light);
  root.userData.light = light;
  return root;
}
