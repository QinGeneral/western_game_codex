import * as THREE from "three";
import { createRifleModel, createShotgunModel } from "./weaponModels.js";

function material(color, roughness = 0.9, metalness = 0.02) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function mesh(geometry, surface) {
  const object = new THREE.Mesh(geometry, surface);
  object.castShadow = true;
  object.receiveShadow = true;
  return object;
}

function createLabel(text, subtitle) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 192;
  const context = canvas.getContext("2d");
  context.fillStyle = "rgba(24, 15, 9, .94)";
  context.fillRect(8, 8, 752, 176);
  context.strokeStyle = "#bc8b49";
  context.lineWidth = 6;
  context.strokeRect(14, 14, 740, 164);
  context.fillStyle = "#ead6aa";
  context.font = '700 54px Georgia, "Songti SC", serif';
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 384, 78);
  context.fillStyle = "#b99057";
  context.font = '600 22px Georgia, "Songti SC", serif';
  context.fillText(subtitle, 384, 137);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  sprite.scale.set(5.7, 1.42, 1);
  return sprite;
}

function createMerchant() {
  const root = new THREE.Group();
  const coat = material(0x363a33, 0.96);
  const apron = material(0x6f5940, 0.94);
  const skin = material(0x946748, 0.9);
  const hair = material(0x5b554d, 0.98);
  const dark = material(0x201a16, 0.98);

  const legs = mesh(new THREE.BoxGeometry(0.48, 0.9, 0.32), dark);
  legs.position.y = 0.48;
  root.add(legs);
  const torso = mesh(new THREE.BoxGeometry(0.72, 0.95, 0.38), coat);
  torso.position.y = 1.34;
  root.add(torso);
  const apronBody = mesh(new THREE.BoxGeometry(0.54, 0.76, 0.035), apron);
  apronBody.position.set(0, 1.28, 0.21);
  root.add(apronBody);
  const head = mesh(new THREE.SphereGeometry(0.24, 16, 12), skin);
  head.position.set(0, 2.05, 0);
  root.add(head);
  const hairCap = mesh(
    new THREE.SphereGeometry(0.245, 14, 10, 0, Math.PI * 2, 0, 1.5),
    hair,
  );
  hairCap.position.set(0, 2.12, -0.025);
  root.add(hairCap);
  const mustache = mesh(new THREE.BoxGeometry(0.24, 0.045, 0.04), hair);
  mustache.position.set(0, 1.99, 0.225);
  root.add(mustache);
  for (const x of [-0.43, 0.43]) {
    const arm = mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.72, 10), coat);
    arm.position.set(x, 1.35, 0);
    arm.rotation.z = x < 0 ? -0.16 : 0.16;
    root.add(arm);
  }
  return root;
}

export function createGunsmithDisplay() {
  const root = new THREE.Group();
  root.name = "holt-gunsmith-display";
  const timber = material(0x3f2b1d, 0.98);
  const crateWood = material(0x68482c, 0.98);
  const brass = material(0xa57b3f, 0.42, 0.58);

  const sign = createLabel("霍尔特枪械铺", "HOLT GUNS · AMMO · REPAIRS");
  sign.position.set(0, 4.1, -0.22);
  root.add(sign);

  const rack = new THREE.Group();
  const rackBack = mesh(new THREE.BoxGeometry(0.18, 2.2, 3.1), timber);
  rackBack.position.set(0, 1.45, 0);
  rack.add(rackBack);
  for (const y of [0.55, 1.45, 2.35]) {
    const rail = mesh(new THREE.BoxGeometry(0.28, 0.12, 3.2), crateWood);
    rail.position.set(-0.06, y, 0);
    rack.add(rail);
  }
  const rifle = createRifleModel(0.78);
  rifle.position.set(-0.22, 2, -0.1);
  rifle.rotation.set(0, Math.PI / 2, 0.06);
  rack.add(rifle);
  const shotgun = createShotgunModel(0.83);
  shotgun.position.set(-0.22, 1.02, 0.12);
  shotgun.rotation.set(0, Math.PI / 2, -0.04);
  rack.add(shotgun);
  rack.position.set(0.18, 0, 0);
  root.add(rack);

  const merchant = createMerchant();
  merchant.position.set(-0.7, 0, 0);
  merchant.rotation.y = -Math.PI / 2;
  root.add(merchant);

  for (const [z, labelColor] of [
    [-1.28, 0x8f5e2f],
    [1.28, 0x72502e],
  ]) {
    const crate = mesh(new THREE.BoxGeometry(0.86, 0.64, 0.74), crateWood);
    crate.position.set(-0.02, 0.32, z);
    root.add(crate);
    const rounds = mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.28, 8),
      brass,
    );
    rounds.position.set(0.08, 0.78, z);
    rounds.rotation.z = Math.PI / 2;
    root.add(rounds);
    crate.material = material(labelColor, 0.96);
  }

  const lantern = new THREE.PointLight(0xffb85e, 2.2, 8, 2);
  lantern.position.set(-0.4, 2.8, -1.35);
  root.add(lantern);
  root.userData = { merchant, rack, lantern };
  return root;
}
