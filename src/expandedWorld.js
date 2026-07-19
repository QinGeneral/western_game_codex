import * as THREE from "three";

export const EXPANDED_REGION_DATA = [
  {
    id: "heather-ranch",
    name: "石楠牧场",
    description: "河谷北岸仍在抵抗铁路收地的老牧场",
    x: -4,
    z: -103,
    discoveryRadius: 24,
  },
  {
    id: "red-rock-canyon",
    name: "红岩峡谷",
    description: "东部荒原深处的废弃银矿与走私小径",
    x: 82,
    z: -69,
    discoveryRadius: 28,
  },
  {
    id: "grayridge-freight",
    name: "灰岭货运站",
    description: "河谷铁路最西端的货运站与牲畜装卸场",
    x: -96,
    z: -47,
    discoveryRadius: 26,
  },
];

function material(color, roughness = 0.92, metalness = 0.02) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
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
  segments = 10,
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

function addTrail(parent, terrainHeight, points, width = 5.2) {
  const trail = material(0x5a4030, 0.98);
  const rut = material(0x382820, 1);
  for (let index = 0; index < points.length - 1; index += 1) {
    const [startX, startZ] = points[index];
    const [endX, endZ] = points[index + 1];
    const dx = endX - startX;
    const dz = endZ - startZ;
    const length = Math.hypot(dx, dz) + 0.35;
    const x = (startX + endX) / 2;
    const z = (startZ + endZ) / 2;
    const rotation = Math.atan2(dx, dz);
    const segment = addBox(
      parent,
      [width, 0.035, length],
      trail,
      [x, terrainHeight(x, z) + 0.035, z],
      [0, rotation, 0],
      false,
    );
    segment.receiveShadow = true;
    for (const side of [-1, 1]) {
      const offset = new THREE.Vector3(side * width * 0.24, 0, 0);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation);
      addBox(
        parent,
        [0.14, 0.025, length],
        rut,
        [x + offset.x, terrainHeight(x, z) + 0.064, z + offset.z],
        [0, rotation, 0],
        false,
      );
    }
  }
}

function addFence(parent, terrainHeight, start, end, spacing = 2.8) {
  const wood = material(0x49311f, 1);
  const direction = new THREE.Vector3(end[0] - start[0], 0, end[1] - start[1]);
  const length = direction.length();
  const count = Math.max(2, Math.round(length / spacing));
  direction.normalize();
  for (let index = 0; index <= count; index += 1) {
    const amount = index / count;
    const x = THREE.MathUtils.lerp(start[0], end[0], amount);
    const z = THREE.MathUtils.lerp(start[1], end[1], amount);
    addBox(
      parent,
      [0.14, 1.45, 0.14],
      wood,
      [x, terrainHeight(x, z) + 0.72, z],
    );
  }
  const middleX = (start[0] + end[0]) / 2;
  const middleZ = (start[1] + end[1]) / 2;
  const rotation = Math.atan2(direction.x, direction.z);
  for (const y of [0.5, 0.98]) {
    addBox(
      parent,
      [0.1, 0.1, length],
      wood,
      [middleX, terrainHeight(middleX, middleZ) + y, middleZ],
      [0, rotation, 0],
    );
  }
}

function createRegionLabel(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "rgba(18, 13, 9, 0.78)";
  context.fillRect(12, 18, 488, 92);
  context.strokeStyle = "rgba(218, 180, 111, 0.72)";
  context.lineWidth = 3;
  context.strokeRect(12, 18, 488, 92);
  context.fillStyle = "#ead8b5";
  context.font = '600 38px Georgia, "Songti SC", serif';
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 256, 65);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  sprite.scale.set(7.2, 1.8, 1);
  return sprite;
}

function createRanch(terrainHeight, obstacles) {
  const root = new THREE.Group();
  root.name = "heather-ranch-region";
  const timber = material(0x5a3d28, 1);
  const darkTimber = material(0x35271f, 1);
  const roof = material(0x302b27, 0.92);
  const plaster = material(0x806c50, 0.98);
  const hay = material(0xa07c42, 1);
  const iron = material(0x303332, 0.5, 0.58);

  const houseX = -8;
  const houseZ = -103;
  const houseY = terrainHeight(houseX, houseZ);
  addBox(root, [7.4, 3.5, 5.4], plaster, [houseX, houseY + 1.75, houseZ]);
  const houseRoof = addBox(
    root,
    [8.1, 0.24, 6.2],
    roof,
    [houseX, houseY + 3.68, houseZ],
    [0, 0, 0.08],
  );
  houseRoof.scale.y = 1.35;
  addBox(root, [6.4, 0.2, 1.6], timber, [houseX, houseY + 0.72, houseZ + 3.25]);
  for (const x of [-10.9, -5.1]) {
    addBox(root, [0.16, 2.7, 0.16], darkTimber, [x, houseY + 1.35, houseZ + 3.2]);
  }
  obstacles.push({
    x: houseX,
    z: houseZ,
    halfWidth: 3.8,
    halfDepth: 2.9,
    label: "石楠牧场主屋",
  });

  const barnX = 4;
  const barnZ = -109;
  const barnY = terrainHeight(barnX, barnZ);
  addBox(root, [8.6, 4.2, 6.2], timber, [barnX, barnY + 2.1, barnZ]);
  const barnRoof = mesh(new THREE.ConeGeometry(5.25, 2.1, 4), roof);
  barnRoof.position.set(barnX, barnY + 5.05, barnZ);
  barnRoof.rotation.y = Math.PI / 4;
  barnRoof.scale.z = 0.72;
  root.add(barnRoof);
  addBox(root, [3.2, 3.25, 0.18], darkTimber, [barnX, barnY + 1.65, barnZ + 3.18]);
  addBox(root, [0.2, 3.3, 0.22], iron, [barnX, barnY + 1.65, barnZ + 3.3]);
  obstacles.push({
    x: barnX,
    z: barnZ,
    halfWidth: 4.5,
    halfDepth: 3.3,
    label: "石楠牧场谷仓",
  });

  for (const [x, z, rotation] of [
    [-2, -97, 0.2],
    [3, -98, -0.16],
    [8, -100, 0.08],
  ]) {
    const bale = addCylinder(
      root,
      [0.7, 0.7],
      1.25,
      hay,
      [x, terrainHeight(x, z) + 0.7, z],
      [0, 0, Math.PI / 2 + rotation],
      14,
    );
    bale.scale.z = 0.85;
  }

  const windmillX = 14;
  const windmillZ = -99;
  const windmillY = terrainHeight(windmillX, windmillZ);
  for (const side of [-1, 1]) {
    addBox(
      root,
      [0.12, 7.5, 0.12],
      iron,
      [windmillX + side * 1.1, windmillY + 3.65, windmillZ],
      [0, 0, side * -0.16],
    );
  }
  addBox(root, [2.6, 0.16, 0.16], iron, [windmillX, windmillY + 7.2, windmillZ]);
  const hub = addCylinder(
    root,
    [0.19, 0.19],
    0.34,
    iron,
    [windmillX, windmillY + 7.18, windmillZ + 0.18],
    [Math.PI / 2, 0, 0],
    12,
  );
  for (let index = 0; index < 10; index += 1) {
    const angle = (index / 10) * Math.PI * 2;
    const blade = addBox(
      root,
      [0.16, 2.5, 0.05],
      material(0x78634a, 0.88, 0.1),
      [
        windmillX + Math.sin(angle) * 1.2,
        windmillY + 7.18 + Math.cos(angle) * 1.2,
        windmillZ + 0.38,
      ],
      [0, 0, -angle],
    );
    blade.userData.windmillBlade = true;
  }
  hub.userData.windmillHub = true;

  addFence(root, terrainHeight, [-17, -114], [14, -114]);
  addFence(root, terrainHeight, [14, -114], [18, -93]);
  addFence(root, terrainHeight, [-17, -114], [-19, -94]);
  addFence(root, terrainHeight, [-19, -94], [-10, -92]);

  const label = createRegionLabel("石楠牧场");
  label.position.set(-4, terrainHeight(-4, -94) + 4.8, -94);
  root.add(label);
  return root;
}

function createRedRockCanyon(terrainHeight, obstacles) {
  const root = new THREE.Group();
  root.name = "red-rock-canyon-region";
  const rockSurfaces = [
    material(0x7d4936, 1),
    material(0x925a40, 1),
    material(0x6d4032, 1),
  ];
  const timber = material(0x3f2b1f, 1);
  const dark = material(0x11100f, 1);
  const canvas = material(0x766247, 0.98);

  const spires = [
    [68, -62, 5.5, 2.7],
    [75, -76, 9.5, 3.8],
    [88, -81, 12.5, 4.6],
    [96, -68, 7.5, 3.2],
    [82, -57, 6.8, 3.4],
    [103, -88, 10.5, 4.1],
    [61, -84, 8.6, 3.6],
  ];
  spires.forEach(([x, z, height, radius], index) => {
    const baseY = terrainHeight(x, z);
    const spire = addCylinder(
      root,
      [radius * 0.56, radius],
      height,
      rockSurfaces[index % rockSurfaces.length],
      [x, baseY + height / 2, z],
      [0.03 * (index % 2), index * 0.33, 0.04 * ((index % 3) - 1)],
      7,
    );
    spire.scale.x = 0.9 + (index % 2) * 0.3;
    if (index < 4) {
      obstacles.push({
        x,
        z,
        halfWidth: radius * 0.72,
        halfDepth: radius * 0.72,
        label: "红岩石柱",
      });
    }
  });

  const mineX = 88;
  const mineZ = -65;
  const mineY = terrainHeight(mineX, mineZ);
  addBox(root, [5.3, 3.4, 0.35], dark, [mineX, mineY + 1.7, mineZ]);
  for (const x of [mineX - 2.25, mineX + 2.25]) {
    addBox(root, [0.3, 3.8, 0.35], timber, [x, mineY + 1.9, mineZ + 0.22]);
  }
  addBox(root, [5.1, 0.35, 0.4], timber, [mineX, mineY + 3.65, mineZ + 0.22]);
  const mineSign = addBox(root, [2.8, 0.62, 0.16], timber, [mineX, mineY + 4.28, mineZ + 0.22]);
  mineSign.rotation.z = -0.04;
  obstacles.push({
    x: mineX,
    z: mineZ,
    halfWidth: 2.7,
    halfDepth: 0.6,
    label: "废弃银矿",
  });

  const campX = 78;
  const campZ = -67;
  const campY = terrainHeight(campX, campZ);
  for (const side of [-0.6, 0.6]) {
    const tentPanel = addBox(
      root,
      [1.7, 0.07, 2.4],
      canvas,
      [campX + side, campY + 0.78, campZ],
      [0, 0.2, side > 0 ? 0.74 : -0.74],
    );
    tentPanel.castShadow = true;
  }
  addBox(root, [1.1, 0.75, 0.8], timber, [campX + 3, campY + 0.38, campZ + 0.7]);

  const cactus = material(0x40543c, 1);
  for (let index = 0; index < 24; index += 1) {
    const x = 55 + ((index * 17) % 55);
    const z = -53 - ((index * 29) % 45);
    const height = 1.5 + (index % 5) * 0.42;
    addCylinder(
      root,
      [0.14, 0.19],
      height,
      cactus,
      [x, terrainHeight(x, z) + height / 2, z],
      null,
      7,
      false,
    );
    if (index % 2 === 0) {
      addCylinder(
        root,
        [0.08, 0.1],
        height * 0.42,
        cactus,
        [x + 0.3, terrainHeight(x, z) + height * 0.62, z],
        [0, 0, Math.PI / 2],
        7,
        false,
      );
    }
  }

  const label = createRegionLabel("红岩峡谷");
  label.position.set(72, terrainHeight(72, -58) + 5.2, -58);
  root.add(label);
  return root;
}

function createFreightStation(terrainHeight, obstacles) {
  const root = new THREE.Group();
  root.name = "grayridge-freight-region";
  const timber = material(0x493425, 1);
  const siding = material(0x67513b, 0.98);
  const roof = material(0x282a29, 0.68, 0.24);
  const iron = material(0x2c3030, 0.42, 0.66);

  const depotX = -96;
  const depotZ = -43.2;
  const depotY = terrainHeight(depotX, depotZ);
  addBox(root, [11.5, 3.8, 5.8], siding, [depotX, depotY + 1.9, depotZ]);
  addBox(root, [12.4, 0.24, 6.7], roof, [depotX, depotY + 4.02, depotZ]);
  addBox(root, [13.5, 0.3, 2.4], timber, [depotX, depotY + 0.5, depotZ - 3.6]);
  for (const x of [-100.2, -97.4, -94.6, -91.8]) {
    addBox(root, [0.16, 2.4, 0.16], timber, [x, depotY + 1.2, depotZ - 3.7]);
  }
  obstacles.push({
    x: depotX,
    z: depotZ,
    halfWidth: 5.9,
    halfDepth: 3.1,
    label: "灰岭货运站",
  });

  const craneX = -84;
  const craneZ = -45;
  const craneY = terrainHeight(craneX, craneZ);
  addBox(root, [0.42, 7.4, 0.42], iron, [craneX, craneY + 3.7, craneZ]);
  addBox(root, [6.8, 0.36, 0.36], iron, [craneX + 2.8, craneY + 7.2, craneZ]);
  addBox(root, [0.08, 3.6, 0.08], iron, [craneX + 5.7, craneY + 5.45, craneZ]);
  const hook = addCylinder(
    root,
    [0.18, 0.18],
    0.12,
    iron,
    [craneX + 5.7, craneY + 3.62, craneZ],
    [Math.PI / 2, 0, 0],
    10,
  );
  hook.scale.y = 1.4;

  for (const [x, z, scale] of [
    [-88, -42, 1],
    [-85.5, -42.8, 0.8],
    [-102, -48, 1.1],
    [-105, -46, 0.92],
  ]) {
    addBox(
      root,
      [1.25 * scale, 1.1 * scale, 1.15 * scale],
      timber,
      [x, terrainHeight(x, z) + 0.55 * scale, z],
    );
  }

  const signalX = -109;
  const signalZ = -46;
  const signalY = terrainHeight(signalX, signalZ);
  addBox(root, [0.16, 6.2, 0.16], iron, [signalX, signalY + 3.1, signalZ]);
  addBox(root, [2.2, 0.18, 0.16], material(0x8b3a2c, 0.8), [signalX + 0.9, signalY + 5.5, signalZ], [0, 0, 0.34]);
  const lamp = mesh(
    new THREE.SphereGeometry(0.25, 12, 8),
    new THREE.MeshStandardMaterial({
      color: 0x8b2b21,
      emissive: 0x4f0d09,
      emissiveIntensity: 1.6,
      roughness: 0.55,
    }),
  );
  lamp.position.set(signalX, signalY + 5.92, signalZ);
  root.add(lamp);

  addFence(root, terrainHeight, [-112, -38], [-82, -38], 3);
  addFence(root, terrainHeight, [-112, -53], [-82, -53], 3);

  const label = createRegionLabel("灰岭货运站");
  label.position.set(-96, depotY + 7.2, depotZ - 1);
  root.add(label);
  return root;
}

function createOuterVegetation(terrainHeight) {
  const root = new THREE.Group();
  root.name = "expanded-world-vegetation";
  const trunk = material(0x453326, 1);
  const crown = material(0x3f513d, 1);
  const scrub = material(0x6f6947, 1);

  for (let index = 0; index < 46; index += 1) {
    const side = index % 2 === 0 ? -1 : 1;
    const x = side * (32 + ((index * 31) % 82));
    const z = -70 - ((index * 23) % 55);
    if (x > 50) continue;
    const scale = 0.75 + (index % 5) * 0.12;
    const y = terrainHeight(x, z);
    addCylinder(
      root,
      [0.13 * scale, 0.2 * scale],
      2.8 * scale,
      trunk,
      [x, y + 1.4 * scale, z],
      null,
      8,
      false,
    );
    const canopy = mesh(
      new THREE.IcosahedronGeometry(1.05 * scale, 1),
      crown,
      false,
    );
    canopy.position.set(x, y + 3.15 * scale, z);
    canopy.scale.set(1.2, 0.8, 1);
    root.add(canopy);
  }

  const scrubGeometry = new THREE.ConeGeometry(0.1, 0.55, 5);
  const scrubMesh = new THREE.InstancedMesh(scrubGeometry, scrub, 160);
  const dummy = new THREE.Object3D();
  for (let index = 0; index < 160; index += 1) {
    const x = ((index * 67) % 251) - 125;
    const z = ((index * 43) % 205) - 122;
    if (Math.abs(x) < 48 && z > -68) {
      dummy.scale.setScalar(0.001);
    } else {
      const scale = 0.55 + (index % 7) * 0.09;
      dummy.position.set(x, terrainHeight(x, z) + 0.25, z);
      dummy.rotation.y = (index * 1.73) % Math.PI;
      dummy.scale.set(scale, scale, scale);
    }
    dummy.updateMatrix();
    scrubMesh.setMatrixAt(index, dummy.matrix);
  }
  scrubMesh.castShadow = false;
  root.add(scrubMesh);
  return root;
}

export function createExpandedWorld({ terrainHeight }) {
  const root = new THREE.Group();
  root.name = "dustwater-expanded-world";
  const obstacles = [];

  addTrail(
    root,
    terrainHeight,
    [
      [3, -63],
      [4, -72],
      [3, -82],
      [1, -92],
      [-4, -103],
    ],
    5.8,
  );
  addTrail(
    root,
    terrainHeight,
    [
      [34, -43],
      [45, -48],
      [56, -54],
      [66, -60],
      [76, -67],
      [88, -65],
    ],
    5.2,
  );
  addTrail(
    root,
    terrainHeight,
    [
      [-23, -43],
      [-39, -44],
      [-56, -46],
      [-74, -47],
      [-92, -44],
    ],
    5.4,
  );

  root.add(createRanch(terrainHeight, obstacles));
  root.add(createRedRockCanyon(terrainHeight, obstacles));
  root.add(createFreightStation(terrainHeight, obstacles));
  root.add(createOuterVegetation(terrainHeight));

  return {
    root,
    obstacles,
    regions: EXPANDED_REGION_DATA.map((region) => ({ ...region })),
  };
}
