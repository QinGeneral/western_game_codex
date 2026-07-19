import * as THREE from "three";

const material = (color, roughness = 0.86, metalness = 0.04) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const GUNMETAL = material(0x202426, 0.34, 0.74);
const DARK_METAL = material(0x121617, 0.42, 0.68);
const WALNUT = material(0x54341f, 0.9, 0.03);
const BRASS = material(0xa57a3d, 0.45, 0.58);

function mesh(geometry, surface) {
  const object = new THREE.Mesh(geometry, surface);
  object.castShadow = true;
  object.receiveShadow = true;
  return object;
}

function createStock() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.54, -0.15);
  shape.lineTo(-0.12, -0.1);
  shape.lineTo(0.02, -0.05);
  shape.lineTo(0.02, 0.08);
  shape.lineTo(-0.2, 0.13);
  shape.lineTo(-0.56, 0.2);
  shape.closePath();
  const stock = mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelSize: 0.025,
      bevelThickness: 0.025,
      bevelSegments: 2,
    }),
    WALNUT,
  );
  stock.rotation.x = -Math.PI / 2;
  stock.position.set(-0.35, 0, 0.065);
  return stock;
}

export function createRifleModel(scale = 1) {
  const root = new THREE.Group();
  root.name = "river-valley-rifle";
  root.add(createStock());

  const receiver = mesh(
    new THREE.BoxGeometry(0.42, 0.18, 0.15),
    GUNMETAL,
  );
  receiver.position.x = 0.04;
  root.add(receiver);

  const barrel = mesh(
    new THREE.CylinderGeometry(0.038, 0.038, 1.34, 10),
    DARK_METAL,
  );
  barrel.rotation.z = Math.PI / 2;
  barrel.position.x = 0.88;
  root.add(barrel);

  const foreEnd = mesh(
    new THREE.CylinderGeometry(0.072, 0.09, 0.62, 10),
    WALNUT,
  );
  foreEnd.rotation.z = Math.PI / 2;
  foreEnd.position.x = 0.48;
  root.add(foreEnd);

  const lever = mesh(
    new THREE.TorusGeometry(0.13, 0.018, 6, 18, Math.PI * 1.5),
    BRASS,
  );
  lever.position.set(-0.04, -0.14, 0);
  lever.rotation.y = Math.PI / 2;
  root.add(lever);

  const sight = mesh(new THREE.BoxGeometry(0.025, 0.09, 0.035), GUNMETAL);
  sight.position.set(1.43, 0.08, 0);
  root.add(sight);
  root.scale.setScalar(scale);
  return root;
}

export function createShotgunModel(scale = 1) {
  const root = new THREE.Group();
  root.name = "coach-double-barrel-shotgun";
  root.add(createStock());

  const breech = mesh(
    new THREE.BoxGeometry(0.36, 0.2, 0.18),
    GUNMETAL,
  );
  breech.position.x = 0.02;
  root.add(breech);

  for (const z of [-0.052, 0.052]) {
    const barrel = mesh(
      new THREE.CylinderGeometry(0.043, 0.048, 1.08, 10),
      DARK_METAL,
    );
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(0.73, 0.015, z);
    root.add(barrel);
  }

  const foreEnd = mesh(
    new THREE.BoxGeometry(0.55, 0.12, 0.2),
    WALNUT,
  );
  foreEnd.position.set(0.39, -0.09, 0);
  root.add(foreEnd);

  const triggerGuard = mesh(
    new THREE.TorusGeometry(0.09, 0.014, 6, 16, Math.PI * 1.45),
    BRASS,
  );
  triggerGuard.position.set(-0.08, -0.13, 0);
  triggerGuard.rotation.y = Math.PI / 2;
  root.add(triggerGuard);
  root.scale.setScalar(scale);
  return root;
}
