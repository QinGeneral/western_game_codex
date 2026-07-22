import * as THREE from "three";
import "./style.css";
import { createCharacter, createHorse } from "./artModels.js";
import { gameAudio } from "./gameAudio.js";
import {
  createBandit,
  createBountyBoard,
  createOutlawCamp,
  createSheriff,
} from "./missionModels.js";
import {
  createAdaVaughn,
  createBridgeEvidence,
  createLineman,
  createTelegraphSatchel,
} from "./storyModels.js";
import {
  createBuilding,
  createRock,
  createTarget,
  createTree,
  createWaterTower,
} from "./models.js";
import {
  createExpandedWorld,
  EXPANDED_REGION_DATA,
} from "./expandedWorld.js";
import {
  createMargaretMarlowe,
  createMidnightTrain,
  createRailroadGuard,
  createSecondDeedCase,
  createTrainManifest,
} from "./chapterThreeModels.js";
import {
  createDeedDeliveryTable,
  createMarloweDecisionProp,
  createRanchBarricades,
  createRuthHeather,
} from "./chapterFourModels.js";
import { createGunsmithDisplay } from "./gunsmithModels.js";

const canvas = document.querySelector("#game-canvas");
const gameShell = document.querySelector("#game-shell");
const startScreen = document.querySelector("#start-screen");
const pauseScreen = document.querySelector("#pause-screen");
const shopScreen = document.querySelector("#shop-screen");
const shopItems = document.querySelector("#shop-items");
const shopBalance = document.querySelector("#shop-balance");
const shopMessage = document.querySelector("#shop-message");
const shopCloseButton = document.querySelector("#shop-close");
const startButton = document.querySelector("#start-btn");
const continueButton = document.querySelector("#continue-btn");
const resumeButton = document.querySelector("#resume-btn");
const saveButton = document.querySelector("#save-btn");
const loadButton = document.querySelector("#load-btn");
const restartButton = document.querySelector("#restart-btn");
const qualitySelect = document.querySelector("#quality-select");
const qualityStatus = document.querySelector("#quality-status");
const sensitivityInput = document.querySelector("#sensitivity-input");
const sensitivityValue = document.querySelector("#sensitivity-value");
const volumeInput = document.querySelector("#volume-input");
const volumeValue = document.querySelector("#volume-value");
const saveSummary = document.querySelector("#save-summary");
const pauseSaveSummary = document.querySelector("#pause-save-summary");
const hud = document.querySelector("#hud");
const objectiveText = document.querySelector("#objective-text");
const interactionPrompt = document.querySelector("#interaction-prompt");
const interactionText = interactionPrompt.querySelector("span");
const reticle = document.querySelector("#reticle");
const toast = document.querySelector("#toast");
const staminaFill = document.querySelector("#stamina-fill");
const healthFill = document.querySelector("#health-fill");
const deadEyeFill = document.querySelector("#dead-eye-fill");
const deadEyeStatus = document.querySelector("#dead-eye-status");
const ammoCurrent = document.querySelector("#ammo-current");
const ammoReserve = document.querySelector("#ammo-reserve");
const moneyDisplay = document.querySelector("#money-display");
const weaponName = document.querySelector("#weapon-name");
const weaponStatline = document.querySelector("#weapon-statline");
const weaponSlots = document.querySelector("#weapon-slots");
const compassHeading = document.querySelector("#compass-heading");
const damageVignette = document.querySelector("#damage-vignette");
const dialoguePanel = document.querySelector("#dialogue-panel");
const dialogueSpeaker = document.querySelector("#dialogue-speaker");
const dialogueText = document.querySelector("#dialogue-text");
const dialogueProgress = document.querySelector("#dialogue-progress");
const saveIndicator = document.querySelector("#save-indicator");

const SAVE_KEY = "dustwater-crossing-save-v1";
const SAVE_VERSION = 1;
const SETTINGS_KEY = "dustwater-crossing-settings-v1";
const GRAPHICS_PRESETS = Object.freeze({
  performance: Object.freeze({
    label: "流畅",
    pixelRatio: 1,
    shadows: false,
    effectDensity: 0.5,
  }),
  balanced: Object.freeze({
    label: "平衡",
    pixelRatio: 1.35,
    shadows: true,
    effectDensity: 0.75,
  }),
  quality: Object.freeze({
    label: "高质量",
    pixelRatio: 1.75,
    shadows: true,
    effectDensity: 1,
  }),
});
const GRAPHICS_MODES = new Set(["auto", ...Object.keys(GRAPHICS_PRESETS)]);

function initialAutoQuality() {
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = navigator.deviceMemory ?? 8;
  return cores <= 4 || memory <= 4 ? "performance" : "balanced";
}

function readRuntimeSettings() {
  const defaults = {
    graphicsMode: "auto",
    mouseSensitivity: 1,
    masterVolume: 1,
  };
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "null");
    if (!saved || typeof saved !== "object") return defaults;
    const graphicsMode = GRAPHICS_MODES.has(saved.graphicsMode)
      ? saved.graphicsMode
      : defaults.graphicsMode;
    return {
      graphicsMode,
      mouseSensitivity: THREE.MathUtils.clamp(
        Number(saved.mouseSensitivity) || defaults.mouseSensitivity,
        0.5,
        1.8,
      ),
      masterVolume: THREE.MathUtils.clamp(
        Number.isFinite(Number(saved.masterVolume))
          ? Number(saved.masterVolume)
          : defaults.masterVolume,
        0,
        1,
      ),
    };
  } catch {
    return defaults;
  }
}

const runtimeSettings = {
  ...readRuntimeSettings(),
  effectiveQuality: "balanced",
  measuredFps: null,
};
runtimeSettings.effectiveQuality =
  runtimeSettings.graphicsMode === "auto"
    ? initialAutoQuality()
    : runtimeSettings.graphicsMode;
gameAudio.setVolume(runtimeSettings.masterVolume);

const adaptiveGraphics = {
  elapsed: 0,
  frames: 0,
  lowWindows: 0,
  highWindows: 0,
  cooldown: 0,
};

function activeGraphicsPreset() {
  return GRAPHICS_PRESETS[runtimeSettings.effectiveQuality];
}

function saveRuntimeSettings() {
  try {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        graphicsMode: runtimeSettings.graphicsMode,
        mouseSensitivity: runtimeSettings.mouseSensitivity,
        masterVolume: runtimeSettings.masterVolume,
      }),
    );
  } catch {
    // Private browsing or a full storage quota should not block play.
  }
}
const MAX_WEAPON_RESERVE = 180;
const WEAPON_DEFINITIONS = Object.freeze({
  revolver: Object.freeze({
    id: "revolver",
    slot: 1,
    name: "边境左轮",
    shopName: "柯尔特边境左轮",
    category: "随身短枪",
    description: "拔枪快、射速稳。六发弹巢适合近中距离交火。",
    capacity: 6,
    damage: 1,
    range: 80,
    cooldown: 0.28,
    reloadTime: 1.15,
    recoil: 1,
    price: 0,
    ammoPrice: 8,
    ammoPack: 18,
    ammoName: "左轮弹",
    starterReserve: 36,
  }),
  rifle: Object.freeze({
    id: "rifle",
    slot: 2,
    name: "河谷连发步枪",
    shopName: "河谷连发步枪",
    category: "杠杆步枪",
    description: "射程最远、单发伤害高，适合清理远处的铁路守卫。",
    capacity: 10,
    damage: 2,
    range: 115,
    cooldown: 0.46,
    reloadTime: 1.75,
    recoil: 1.22,
    price: 105,
    ammoPrice: 12,
    ammoPack: 20,
    ammoName: "步枪弹",
    starterReserve: 20,
  }),
  shotgun: Object.freeze({
    id: "shotgun",
    slot: 3,
    name: "双管霰弹枪",
    shopName: "双管霰弹枪",
    category: "近战霰弹枪",
    description: "近距离威力惊人，但只有两发，距离越远伤害衰减越快。",
    capacity: 2,
    damage: 3,
    range: 28,
    cooldown: 0.76,
    reloadTime: 1.55,
    recoil: 1.48,
    price: 70,
    ammoPrice: 10,
    ammoPack: 8,
    ammoName: "霰弹",
    starterReserve: 8,
  }),
});
const WEAPON_IDS = Object.keys(WEAPON_DEFINITIONS);

function createDefaultWeaponInventory() {
  return {
    revolver: { owned: true, ammo: 6, reserve: 36 },
    rifle: { owned: false, ammo: 0, reserve: 0 },
    shotgun: { owned: false, ammo: 0, reserve: 0 },
  };
}
const VALID_STAGES = new Set([
  "mount",
  "ride",
  "targets",
  "bounty-board",
  "track",
  "combat",
  "loot",
  "return-bounty",
  "mission-complete",
  "meet-informant",
  "search-telegraph",
  "inspect-bridge",
  "chapter-two-complete",
  "board-midnight-train",
  "search-mail-car",
  "train-ambush",
  "confront-m",
  "chapter-three-complete",
  "chapter-four-ride",
  "ranch-defense",
  "ranch-aftermath",
  "marlowe-choice",
  "chapter-four-complete",
]);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x667078);
scene.fog = new THREE.FogExp2(0x8a8174, 0.0068);

const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 420);
camera.position.set(7, 6, 28);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.shadowMap.enabled = activeGraphicsPreset().shadows;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.03;

const keys = new Set();
const obstacles = [];
const targets = [];
const bandits = [];
const railroadGuards = [];
const ranchRaiders = [];
const transientEffects = [];
const deadEyeMarks = [];
const crosshairRaycaster = new THREE.Raycaster();
const crosshairCenter = new THREE.Vector2(0, 0);
const landmarkData = [
  { name: "镇口", x: 0, z: -12 },
  { name: "靶场", x: 18, z: -26 },
  { name: "旅店", x: -10, z: -22 },
  { name: "马厩", x: 11, z: -18 },
  { name: "霍尔特枪械铺", x: 7, z: -35 },
  { name: "水塔", x: 1, z: -47 },
  { name: "沿河铁路", x: -25, z: -49 },
  { name: "河谷礼拜堂", x: 36, z: -44 },
  { name: "旧桥", x: 3, z: -57 },
  ...EXPANDED_REGION_DATA.map(({ name, x, z }) => ({ name, x, z })),
];

const WORLD_BOUNDS = {
  minX: -130,
  maxX: 130,
  minZ: -132,
  maxZ: 92,
};

const state = {
  mode: "menu",
  elapsed: 0,
  cameraYaw: 0,
  cameraPitch: 0.34,
  aimElevation: 0,
  aiming: false,
  mounted: false,
  stage: "mount",
  score: 0,
  shots: 0,
  hits: 0,
  money: 0,
  ammo: 6,
  reserveAmmo: 36,
  activeWeaponId: "revolver",
  weapons: createDefaultWeaponInventory(),
  weaponCooldown: 0,
  reloadTimer: 0,
  health: 100,
  stamina: 100,
  toastTimer: 0,
  interaction: null,
  speed: 0,
  verticalVelocity: 0,
  jumpOffset: 0,
  onGround: true,
  playerPosition: new THREE.Vector3(0, 0, 18),
  horsePosition: new THREE.Vector3(4, 0, 16),
  heading: Math.PI,
  horseHeading: Math.PI,
  lastShot: null,
  recoil: 0,
  damageFlash: 0,
  deadEye: 100,
  deadEyeActive: false,
  deadEyeVolley: false,
  deadEyeShotTimer: 0,
  bountyProof: false,
  bountyComplete: false,
  storyClue: false,
  bridgeEvidence: false,
  chapterTwoComplete: false,
  chapterThreeStarted: false,
  trainBoarded: false,
  trainManifest: false,
  secondDeedBook: false,
  chapterThreeComplete: false,
  chapterFourStarted: false,
  deedsDelivered: false,
  marloweDecision: null,
  chapterFourComplete: false,
  dialogue: null,
  discoveredRegions: [],
  deaths: 0,
};

let rightMouseHeld = false;
let lastAutoSaveStage = null;
let autoSaveTimer = 0;
let saveIndicatorTimer = 0;
let lastSaveAction = "none";

const startPosition = new THREE.Vector3(0, 0, 18);
const horseStartPosition = new THREE.Vector3(4, 0, 16);
const townGate = new THREE.Vector3(0, 0, -12);
const rangeMarker = new THREE.Vector3(18, 0, -26);
const bountyBoardPosition = new THREE.Vector3(-8, 0, -36.2);
const sheriffPosition = new THREE.Vector3(-7.15, 0, -34.55);
const gunsmithPosition = new THREE.Vector3(6.55, 0, -35);
const outlawCampPosition = new THREE.Vector3(-40, 0, -15);
const campApproachPosition = new THREE.Vector3(-40, 0, 9);
const tavernPosition = new THREE.Vector3(-10, 0, -22);
const informantPosition = new THREE.Vector3(-5.7, 0, -20.2);
const telegraphCluePosition = new THREE.Vector3(-14, 0, -45.4);
const bridgeEvidencePosition = new THREE.Vector3(6.2, 0, -50.35);
const midnightTrainPosition = new THREE.Vector3(-113, 0, -49);
const TRAIN_SCALE = Object.freeze({ x: 1.18, y: 1.12, z: 1.55 });
const TRAIN_FLOOR_TOP_LOCAL_Y = 1.12;

function trainWorldPosition(localX, localZ) {
  return new THREE.Vector3(
    midnightTrainPosition.x + localX * TRAIN_SCALE.x,
    0,
    midnightTrainPosition.z + localZ * TRAIN_SCALE.z,
  );
}

const trainBoardPosition = trainWorldPosition(-0.2, 1.85);
const trainExitPosition = trainWorldPosition(-0.2, 0.83);
const trainCheckpointPosition = trainWorldPosition(0.65, 0);
const trainManifestPosition = trainWorldPosition(-0.35, -0.48);
const marlowePosition = trainWorldPosition(-12.55, -0.05);
const secondDeedPosition = trainWorldPosition(-13.35, 0.48);
const TRAIN_DECK_Y =
  terrainHeight(midnightTrainPosition.x, midnightTrainPosition.z) +
  0.06 +
  TRAIN_FLOOR_TOP_LOCAL_Y * TRAIN_SCALE.y;
const TRAIN_DECK_BOUNDS = {
  minX: midnightTrainPosition.x - 14.3 * TRAIN_SCALE.x,
  maxX: midnightTrainPosition.x + 2.3 * TRAIN_SCALE.x,
  minZ: midnightTrainPosition.z - 0.95 * TRAIN_SCALE.z,
  maxZ: midnightTrainPosition.z + 0.95 * TRAIN_SCALE.z,
};
const TRAIN_INTERIOR_STAGES = new Set([
  "search-mail-car",
  "train-ambush",
  "confront-m",
  "chapter-three-complete",
  "chapter-four-ride",
]);
const ranchBriefingPosition = new THREE.Vector3(-9.4, 0, -98.1);
const ranchCheckpointPosition = new THREE.Vector3(0, 0, -96.2);
const ranchMarlowePosition = new THREE.Vector3(-5.6, 0, -98.25);
const witnessChoicePosition = new THREE.Vector3(-1.8, 0, -96.2);
const custodyChoicePosition = new THREE.Vector3(-8.1, 0, -96.05);
const ranchDefenseCenter = new THREE.Vector3(-4, 0, -96);

function activeWeaponDefinition() {
  return WEAPON_DEFINITIONS[state.activeWeaponId] ?? WEAPON_DEFINITIONS.revolver;
}

function activeWeaponInventory() {
  return state.weapons[state.activeWeaponId] ?? state.weapons.revolver;
}

function persistActiveWeaponAmmo() {
  const inventory = activeWeaponInventory();
  inventory.ammo = state.ammo;
  inventory.reserve = state.reserveAmmo;
}

function loadActiveWeaponAmmo() {
  const definition = activeWeaponDefinition();
  const inventory = activeWeaponInventory();
  state.ammo = THREE.MathUtils.clamp(
    Math.floor(finiteNumber(inventory.ammo, 0)),
    0,
    definition.capacity,
  );
  state.reserveAmmo = THREE.MathUtils.clamp(
    Math.floor(finiteNumber(inventory.reserve, 0)),
    0,
    MAX_WEAPON_RESERVE,
  );
  inventory.ammo = state.ammo;
  inventory.reserve = state.reserveAmmo;
}

function equipWeapon(id, { announce = true } = {}) {
  const next = WEAPON_DEFINITIONS[id];
  const inventory = state.weapons[id];
  if (!next || !inventory?.owned) {
    if (announce) showToast("尚未拥有这把武器 · 前往霍尔特枪械铺购买", 2.5);
    return false;
  }
  if (id === state.activeWeaponId) return true;
  persistActiveWeaponAmmo();
  cancelDeadEye();
  state.activeWeaponId = id;
  state.reloadTimer = 0;
  state.weaponCooldown = 0;
  state.recoil = 0;
  loadActiveWeaponAmmo();
  if (announce) showToast(`已装备 · ${next.name}`, 1.7);
  render();
  return true;
}

function addReserveAmmo(id, amount) {
  const inventory = state.weapons[id];
  if (!inventory) return 0;
  if (id === state.activeWeaponId) persistActiveWeaponAmmo();
  const before = inventory.reserve;
  inventory.reserve = THREE.MathUtils.clamp(
    inventory.reserve + amount,
    0,
    MAX_WEAPON_RESERVE,
  );
  if (id === state.activeWeaponId) loadActiveWeaponAmmo();
  return inventory.reserve - before;
}

function replenishOwnedWeapons() {
  persistActiveWeaponAmmo();
  for (const id of WEAPON_IDS) {
    const definition = WEAPON_DEFINITIONS[id];
    const inventory = state.weapons[id];
    if (!inventory.owned) continue;
    inventory.ammo = definition.capacity;
    inventory.reserve = Math.max(
      inventory.reserve,
      definition.starterReserve,
    );
  }
  loadActiveWeaponAmmo();
}

function shopItemMarkup() {
  const weaponCards = ["rifle", "shotgun"].map((id) => {
    const definition = WEAPON_DEFINITIONS[id];
    const inventory = state.weapons[id];
    const owned = inventory.owned;
    return `
      <article class="shop-item shop-item--weapon">
        <span class="shop-item__type">${definition.category}</span>
        <h3>${definition.shopName}</h3>
        <p>${definition.description}</p>
        <div class="shop-item__stats">
          <span>伤害 ${definition.damage}</span>
          <span>射程 ${definition.range}</span>
          <span>弹仓 ${definition.capacity}</span>
          <span>装填 ${definition.reloadTime.toFixed(2)} 秒</span>
        </div>
        <button class="shop-buy" type="button" data-shop-action="weapon" data-shop-id="${id}" ${owned ? "disabled" : ""}>
          ${owned ? "已经拥有" : `$${definition.price} · 购买并装备`}
        </button>
      </article>
    `;
  });
  const ammoCards = WEAPON_IDS.map((id) => {
    const definition = WEAPON_DEFINITIONS[id];
    const inventory = state.weapons[id];
    const disabled = !inventory.owned || inventory.reserve >= MAX_WEAPON_RESERVE;
    const label = !inventory.owned
      ? "需要先拥有武器"
      : inventory.reserve >= MAX_WEAPON_RESERVE
        ? "弹药已满"
        : `$${definition.ammoPrice} · 购买 ${definition.ammoPack} 发`;
    return `
      <article class="shop-item">
        <span class="shop-item__type">弹药补给</span>
        <h3>${definition.ammoName}</h3>
        <p>${definition.name}专用 · 当前弹仓 ${inventory.ammo}/${definition.capacity} · 备用 ${inventory.reserve}</p>
        <div class="shop-item__stats">
          <span>每盒 ${definition.ammoPack} 发</span>
          <span>最多携带 ${MAX_WEAPON_RESERVE}</span>
        </div>
        <button class="shop-buy" type="button" data-shop-action="ammo" data-shop-id="${id}" ${disabled ? "disabled" : ""}>
          ${label}
        </button>
      </article>
    `;
  });
  return [...weaponCards, ...ammoCards].join("");
}

function renderShop(message = null) {
  persistActiveWeaponAmmo();
  shopBalance.textContent = `$${state.money}`;
  shopItems.innerHTML = shopItemMarkup();
  if (message) shopMessage.textContent = message;
}

function openGunsmith() {
  if (state.mode !== "playing" || state.mounted || state.dialogue) return false;
  state.speed = 0;
  renderShop("挑一件趁手的。弹药概不赊账。");
  setMode("shopping");
  if (document.pointerLockElement) document.exitPointerLock();
  return true;
}

function closeGunsmith() {
  if (state.mode !== "shopping") return false;
  setMode("playing");
  showToast("离开霍尔特枪械铺", 1.4);
  return true;
}

function purchaseShopItem(action, id) {
  if (state.mode !== "shopping") return false;
  const definition = WEAPON_DEFINITIONS[id];
  const inventory = state.weapons[id];
  if (!definition || !inventory) return false;

  if (action === "weapon") {
    if (inventory.owned) {
      renderShop("这把枪已经在你的枪套里了。");
      return false;
    }
    if (state.money < definition.price) {
      renderShop(`还差 $${definition.price - state.money}。霍尔特不做赊账生意。`);
      return false;
    }
    state.money -= definition.price;
    inventory.owned = true;
    inventory.ammo = definition.capacity;
    inventory.reserve = definition.starterReserve;
    equipWeapon(id, { announce: false });
    renderShop(`${definition.shopName}归你了。随枪附送一份基础弹药。`);
    saveProgress();
    return true;
  }

  if (action === "ammo") {
    if (!inventory.owned) {
      renderShop("先买枪，霍尔特才会卖你对应的弹药。");
      return false;
    }
    if (state.money < definition.ammoPrice) {
      renderShop(`购买这盒${definition.ammoName}还差 $${definition.ammoPrice - state.money}。`);
      return false;
    }
    const added = addReserveAmmo(id, definition.ammoPack);
    if (added <= 0) {
      renderShop(`${definition.ammoName}已经带满了。`);
      return false;
    }
    state.money -= definition.ammoPrice;
    renderShop(`装好 ${added} 发${definition.ammoName}。慢慢用，别把命也打光了。`);
    saveProgress();
    return true;
  }
  return false;
}

const STORY_DIALOGUES = {
  bountyBriefing: [
    {
      speaker: "哈兰·贝尔警长",
      text: "黑松岭那伙人昨晚又劫了运粮车。四个人，首领赛拉斯·凯恩，活着回来的人说他戴着一枚黄铜蛇徽章。",
    },
    {
      speaker: "伊莱亚斯·里德",
      text: "一群山匪，不会平白戴上铁路公司的记号。",
    },
    {
      speaker: "哈兰·贝尔警长",
      text: "所以我才找你。顺着西北车辙摸到营地，把凯恩的徽章带回来。镇里有人不希望这件事见光。",
    },
  ],
  bountyTurnIn: [
    {
      speaker: "哈兰·贝尔警长",
      text: "这就是凯恩的徽章……背面那条黄铜蛇，和河谷铁路账房的火漆印一模一样。",
    },
    {
      speaker: "伊莱亚斯·里德",
      text: "凯恩只是拿钱办事。真正的雇主还在尘水镇。",
    },
    {
      speaker: "哈兰·贝尔警长",
      text: "赏金归你。去渡口旅店找艾达·沃恩，她一直在追查铁路公司的失踪地契。",
    },
  ],
  informant: [
    {
      speaker: "艾达·沃恩",
      text: "别盯着我看。继续听琴——这间旅店的墙，比镇上的人更会告密。",
    },
    {
      speaker: "艾达·沃恩",
      text: "黑松岭不是普通匪帮。他们替河谷铁路清理那些不肯卖地的人，那枚黄铜蛇就是付款记号。",
    },
    {
      speaker: "伊莱亚斯·里德",
      text: "首领死了，但给他钱的人还在镇上。",
    },
    {
      speaker: "艾达·沃恩",
      text: "昨夜的密电没有送到，线务员也失踪了。去铁路工棚西边的电线杆，找到他的皮包。",
    },
  ],
  telegram: [
    {
      speaker: "托马斯·奎尔",
      text: "别碰断线……灰制服的人截了密电。他们以为我已经死了。",
    },
    {
      speaker: "伊莱亚斯·里德",
      text: "艾达让我找你的皮包。你还能走吗？",
    },
    {
      speaker: "托马斯·奎尔",
      text: "走不了。密电在夹层里——旧桥，午夜以前。别让他们把这场谋杀写成事故。",
    },
    {
      speaker: "截获的铁路密电",
      text: "“线路七：旧桥清场。军火列车照常通行。”落款代号 M，附注：第二册地契，车上交付。",
    },
  ],
  bridge: [
    {
      speaker: "旧桥下的木箱",
      text: "桥桩旁藏着尚未接上引线的炸药，木箱烙着河谷铁路的货运印。",
    },
    {
      speaker: "伊莱亚斯·里德",
      text: "他们要炸掉自己的桥，再借军队的手把镇民赶出河谷。",
    },
    {
      speaker: "旧桥下的账页",
      text: "账页列着每块土地的收购价。拒绝出售的名字旁，都画着一枚黑色叉号。",
    },
    {
      speaker: "伊莱亚斯·里德",
      text: "真正的雇主就在午夜列车上。代号 M，还有第二册地契——这趟车得搭一程了。",
    },
  ],
  trainBoarding: [
    {
      speaker: "艾达留在货台的便条",
      text: "“17号特别车会在灰岭停靠七分钟。邮件车北侧门锁已松开。别相信戴红袖章的人。”",
    },
    {
      speaker: "伊莱亚斯·里德",
      text: "七分钟，三节车厢，还有一个把整座河谷当成账本的人。",
    },
    {
      speaker: "午夜特别车广播",
      text: "前往黑石堡的旅客立即登车。铁路公司专用车厢，未经许可不得靠近。",
    },
  ],
  trainManifest: [
    {
      speaker: "17号邮件车清单",
      text: "土地档案、军火箱和清场名单被编入同一批货物，收件人是河谷铁路土地收购主管 M. Marlowe。",
    },
    {
      speaker: "伊莱亚斯·里德",
      text: "玛格丽特·莫罗。原来代号 M 从来没有藏得多深，只是没人敢把名字念出来。",
    },
    {
      speaker: "车厢外的脚步声",
      text: "红袖章守卫封住了两侧踏板。有人拉下车门，保险栓撞响了三次。",
    },
    {
      speaker: "公司执法官维吉尔·拉斯克",
      text: "放下清单，里德。莫罗女士愿意给你一个体面的坟墓。",
    },
  ],
  marlowe: [
    {
      speaker: "玛格丽特·莫罗",
      text: "黑松岭、旧桥、失踪的地契——你一路追来的每件事，都只是这条铁路的成本。",
    },
    {
      speaker: "伊莱亚斯·里德",
      text: "被烧掉的牧场和名单上的死人，不是成本。",
    },
    {
      speaker: "玛格丽特·莫罗",
      text: "第二册地契就在箱子里。拿走它，你能救下河谷；但董事会还会派下一列车、下一个我。",
    },
    {
      speaker: "伊莱亚斯·里德",
      text: "那就让他们知道，尘水渡口不是地图上一块等着擦掉的墨迹。",
    },
    {
      speaker: "第二册河谷地契",
      text: "箱内保存着石楠牧场、尘水镇和旧桥两岸的原始契据，以及所有非法收购的签名副本。",
    },
  ],
  ranchBriefing: [
    {
      speaker: "露丝·石楠",
      text: "我祖父签下这块地时，铁路还只是东边的一条铅笔线。你手里的原契，能让他们吞不下整座河谷。",
    },
    {
      speaker: "伊莱亚斯·里德",
      text: "莫罗的账本和两册地契都在这里。只要把副本送到州首府，董事会就不能再把烧过的房子叫成自愿出售。",
    },
    {
      speaker: "艾达·沃恩的紧急电报",
      text: "“公司突击队已离开灰岭。目标石楠牧场，命令是夺回档案，不留证人。”",
    },
    {
      speaker: "露丝·石楠",
      text: "南边围栏有旧射击位，谷仓里还有弹药。今天他们要拿走这块地，得先越过我们。",
    },
  ],
  ranchAftermath: [
    {
      speaker: "露丝·石楠",
      text: "最后一名突击队员倒下了。地契还在，牧场也还在。",
    },
    {
      speaker: "玛格丽特·莫罗",
      text: "董事会会说这些人从未受雇于铁路。只有我的证词能把命令送回签字的那张桌子。",
    },
    {
      speaker: "伊莱亚斯·里德",
      text: "你可以作为证人去州首府，也可以戴着贝尔的手铐回尘水镇。这个选择之后，你再也不能躲在代号后面。",
    },
  ],
  marloweWitness: [
    {
      speaker: "伊莱亚斯·里德",
      text: "你跟艾达去州首府。把董事会的名字、付款和清场命令全部说出来。",
    },
    {
      speaker: "玛格丽特·莫罗",
      text: "我会作证，不是为了赎罪——是因为我终于看清，服从从来不能免除一个人的责任。",
    },
    {
      speaker: "露丝·石楠",
      text: "那就活着把真相送到法庭。河谷会记住你接下来做的事。",
    },
  ],
  marloweCustody: [
    {
      speaker: "伊莱亚斯·里德",
      text: "贝尔会在尘水镇审问你。你烧掉的每一间屋、签过的每一份命令，都要逐条记入案卷。",
    },
    {
      speaker: "玛格丽特·莫罗",
      text: "你保住了河谷，却失去一个直达董事会的证人。希望那副手铐比他们的律师更有用。",
    },
    {
      speaker: "露丝·石楠",
      text: "先让她为这里发生的事负责。至于铁路战争，我们会用自己的名字继续打下去。",
    },
  ],
};

function terrainHeight(x, z) {
  const undulation =
    Math.sin(x * 0.12) * 0.16 +
    Math.cos(z * 0.09) * 0.15 +
    Math.sin((x + z) * 0.19) * 0.07;
  const overlookRidge = THREE.MathUtils.smoothstep(z, 5, 30) * 2.85;
  const riverCut = -1.7 * Math.exp(-((z + 59) ** 2) / 72);
  const chapelRise =
    3.4 * Math.exp(-(((x - 36) ** 2) / 115 + ((z + 44) ** 2) / 88));
  const westBank =
    0.8 * Math.exp(-(((x + 34) ** 2) / 260 + ((z + 34) ** 2) / 330));
  const northernPrairie =
    THREE.MathUtils.smoothstep(-z, 72, 126) *
    (0.9 + Math.sin(x * 0.055) * 0.34);
  const redRockShelf =
    2.6 * Math.exp(-(((x - 82) ** 2) / 1250 + ((z + 72) ** 2) / 980));
  const westernBench =
    1.15 * Math.exp(-(((x + 98) ** 2) / 1800 + ((z + 45) ** 2) / 720));
  return (
    undulation +
    overlookRidge +
    riverCut +
    chapelRise +
    westBank +
    northernPrairie +
    redRockShelf +
    westernBench
  );
}

function configureLighting() {
  const hemisphere = new THREE.HemisphereLight(0xaebdc1, 0x35271f, 1.9);
  scene.add(hemisphere);

  const sun = new THREE.DirectionalLight(0xffc98f, 3.7);
  sun.position.set(-48, 45, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -105;
  sun.shadow.camera.right = 105;
  sun.shadow.camera.top = 105;
  sun.shadow.camera.bottom = -105;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 260;
  sun.shadow.bias = -0.00012;
  scene.add(sun);

  const warmFill = new THREE.DirectionalLight(0x8c5d43, 0.42);
  warmFill.position.set(40, 14, -30);
  scene.add(warmFill);
}

function createSky() {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(260, 24, 14),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x384750) },
        middleColor: { value: new THREE.Color(0x817a70) },
        bottomColor: { value: new THREE.Color(0xc29568) },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPosition;
        uniform vec3 topColor;
        uniform vec3 middleColor;
        uniform vec3 bottomColor;
        void main() {
          float h = normalize(vWorldPosition).y;
          vec3 color = h > 0.1
            ? mix(middleColor, topColor, smoothstep(0.1, 0.72, h))
            : mix(bottomColor, middleColor, smoothstep(-0.16, 0.1, h));
          gl_FragColor = vec4(color, 1.0);
        }
      `,
    }),
  );
  scene.add(sky);

  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 16, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd09a, fog: false }),
  );
  sunDisc.position.set(-105, 42, -135);
  scene.add(sunDisc);

  const cloudMaterial = new THREE.MeshStandardMaterial({
    color: 0x4e5355,
    roughness: 1,
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
  });
  for (let index = 0; index < 24; index += 1) {
    const cloud = new THREE.Mesh(new THREE.IcosahedronGeometry(5 + (index % 4), 1), cloudMaterial);
    const angle = (index / 24) * Math.PI * 2;
    cloud.position.set(Math.cos(angle) * 110, 29 + (index % 5) * 2, Math.sin(angle) * 110);
    cloud.scale.set(3.1, 0.5, 1.25);
    scene.add(cloud);
  }

  const rainMaterial = new THREE.MeshBasicMaterial({
    color: 0x56646b,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const [x, z, scale] of [
    [-44, -105, 1.2],
    [24, -116, 0.9],
    [72, -98, 0.75],
  ]) {
    const rainShaft = new THREE.Mesh(new THREE.PlaneGeometry(18 * scale, 42), rainMaterial);
    rainShaft.position.set(x, 19, z);
    rainShaft.rotation.y = 0.12;
    scene.add(rainShaft);
  }
}

function createGround() {
  const geometry = new THREE.PlaneGeometry(300, 300, 76, 76);
  const positions = geometry.attributes.position;
  const colors = [];
  const dry = new THREE.Color(0x755840);
  const ridge = new THREE.Color(0x69513e);
  const valley = new THREE.Color(0x625844);
  const mud = new THREE.Color(0x544233);
  const prairie = new THREE.Color(0x6f6846);
  const redRock = new THREE.Color(0x81503c);
  const freightDust = new THREE.Color(0x5d5243);
  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const z = -positions.getY(index);
    const y = terrainHeight(x, z);
    positions.setZ(index, y);
    const noise = Math.sin(x * 0.37 + z * 0.19) * 0.5 + 0.5;
    const color = dry.clone();
    if (z > 6) color.lerp(ridge, 0.72);
    if (z < -38) color.lerp(valley, 0.7);
    if (Math.abs(x) < 24 && z < 3 && z > -46) color.lerp(mud, 0.42);
    if (z < -76 && Math.abs(x) < 45) color.lerp(prairie, 0.58);
    if (x > 48 && z < -43) color.lerp(redRock, 0.72);
    if (x < -68 && z < -32 && z > -62) color.lerp(freightDust, 0.62);
    color.offsetHSL(0, 0, (noise - 0.5) * 0.055);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.rotateX(-Math.PI / 2);

  const ground = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 1,
      metalness: 0,
    }),
  );
  ground.receiveShadow = true;
  scene.add(ground);

  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(300, 15),
    new THREE.MeshPhysicalMaterial({
      color: 0x3e5c63,
      roughness: 0.18,
      metalness: 0.08,
      transparent: true,
      opacity: 0.88,
      clearcoat: 0.5,
    }),
  );
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, -0.52, -59);
  river.receiveShadow = true;
  scene.add(river);

  return { ground, river };
}

function addRoad(points, width = 6.2) {
  const material = new THREE.MeshPhysicalMaterial({
    color: 0x4e3a2d,
    roughness: 0.74,
    clearcoat: 0.12,
    clearcoatRoughness: 0.5,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const rutMaterial = new THREE.MeshStandardMaterial({
    color: 0x352a24,
    roughness: 0.9,
  });

  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index];
    const end = points[index + 1];
    const dx = end.x - start.x;
    const dz = end.z - start.z;
    const length = Math.hypot(dx, dz) + 0.5;
    const x = (start.x + end.x) / 2;
    const z = (start.z + end.z) / 2;
    const segment = new THREE.Mesh(new THREE.BoxGeometry(width, 0.035, length), material);
    segment.position.set(x, terrainHeight(x, z) + 0.025, z);
    segment.rotation.y = Math.atan2(dx, dz);
    segment.receiveShadow = true;
    scene.add(segment);

    for (const side of [-1, 1]) {
      const rut = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.025, length),
        rutMaterial,
      );
      const localOffset = new THREE.Vector3(side * width * 0.23, 0, 0);
      localOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), segment.rotation.y);
      rut.position.set(
        x + localOffset.x,
        terrainHeight(x, z) + 0.052,
        z + localOffset.z,
      );
      rut.rotation.y = segment.rotation.y;
      rut.receiveShadow = true;
      scene.add(rut);
    }
  }
}

function addPuddle(x, z, scaleX, scaleZ, rotation = 0) {
  const puddle = new THREE.Mesh(
    new THREE.CircleGeometry(1, 28),
    new THREE.MeshPhysicalMaterial({
      color: 0x52666a,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.66,
      clearcoat: 0.8,
      depthWrite: false,
    }),
  );
  puddle.rotation.x = -Math.PI / 2;
  puddle.rotation.z = rotation;
  puddle.scale.set(scaleX, scaleZ, 1);
  puddle.position.set(x, terrainHeight(x, z) + 0.075, z);
  scene.add(puddle);
}

function addFence(start, end, spacing = 2.3) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const length = direction.length();
  direction.normalize();
  const count = Math.max(2, Math.round(length / spacing));
  const wood = new THREE.MeshStandardMaterial({ color: 0x473323, roughness: 1 });

  for (let index = 0; index <= count; index += 1) {
    const point = start.clone().lerp(end, index / count);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.35, 0.13), wood);
    post.position.set(point.x, terrainHeight(point.x, point.z) + 0.67, point.z);
    post.castShadow = true;
    scene.add(post);
  }

  for (const railY of [0.48, 0.94]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, length), wood);
    const midpoint = start.clone().lerp(end, 0.5);
    rail.position.set(midpoint.x, terrainHeight(midpoint.x, midpoint.z) + railY, midpoint.z);
    rail.rotation.y = Math.atan2(direction.x, direction.z);
    rail.castShadow = true;
    scene.add(rail);
  }
}

function addObstacle(x, z, width, depth, label) {
  obstacles.push({
    x,
    z,
    halfWidth: width / 2,
    halfDepth: depth / 2,
    label,
  });
}

function placeBuilding(config) {
  const {
    x,
    z,
    rotation = 0,
    width = 5,
    depth = 5,
    height = 3.5,
    label = "建筑",
  } = config;
  const building = createBuilding({ ...config, width, depth, height });
  building.position.set(x, terrainHeight(x, z), z);
  building.rotation.y = rotation;
  building.userData.label = label;
  scene.add(building);

  const quarterTurn = Math.abs(Math.sin(rotation)) > 0.7;
  addObstacle(x, z, quarterTurn ? depth : width, quarterTurn ? width : depth, label);
  return building;
}

function createCamp() {
  const camp = new THREE.Group();
  camp.position.set(-8, terrainHeight(-8, 21), 21);

  const logMaterial = new THREE.MeshStandardMaterial({ color: 0x34251b, roughness: 1 });
  for (const rotation of [-0.65, 0.65]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.6, 8), logMaterial);
    log.position.y = 0.14;
    log.rotation.set(Math.PI / 2, 0, rotation);
    log.castShadow = true;
    camp.add(log);
  }

  const ember = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.28, 1),
    new THREE.MeshStandardMaterial({
      color: 0xe56b34,
      emissive: 0xff5126,
      emissiveIntensity: 3,
      roughness: 0.7,
    }),
  );
  ember.position.y = 0.28;
  camp.add(ember);

  const fireLight = new THREE.PointLight(0xff7138, 2.2, 10, 2);
  fireLight.position.y = 1.25;
  camp.add(fireLight);
  camp.userData.ember = ember;
  camp.userData.light = fireLight;
  scene.add(camp);
  return camp;
}

function createWagon(x, z, rotation = 0) {
  const root = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x513623, roughness: 0.97 });
  const iron = new THREE.MeshStandardMaterial({
    color: 0x292b2a,
    roughness: 0.52,
    metalness: 0.5,
  });

  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, 1.18), wood);
  bed.position.y = 1.05;
  bed.castShadow = true;
  root.add(bed);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.62, 0.1), wood);
    rail.position.set(0, 1.42, side * 0.57);
    rail.castShadow = true;
    root.add(rail);
  }

  for (const axleX of [-0.72, 0.72]) {
    for (const side of [-1, 1]) {
      const wheel = new THREE.Mesh(
        new THREE.TorusGeometry(0.47, 0.055, 7, 20),
        iron,
      );
      wheel.position.set(axleX, 0.66, side * 0.69);
      wheel.rotation.y = Math.PI / 2;
      wheel.castShadow = true;
      root.add(wheel);
      for (let index = 0; index < 8; index += 1) {
        const spoke = new THREE.Mesh(
          new THREE.BoxGeometry(0.035, 0.82, 0.025),
          wood,
        );
        spoke.position.copy(wheel.position);
        spoke.rotation.x = (index / 8) * Math.PI;
        root.add(spoke);
      }
    }
  }

  const leftShaft = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.08, 0.08), wood);
  leftShaft.position.set(2.25, 0.92, -0.42);
  root.add(leftShaft);
  const rightShaft = leftShaft.clone();
  rightShaft.position.z = 0.42;
  root.add(rightShaft);

  root.position.set(x, terrainHeight(x, z), z);
  root.rotation.y = rotation;
  scene.add(root);
  return root;
}

function addTownCargo(x, z, rotation = 0) {
  const root = new THREE.Group();
  const crateMaterial = new THREE.MeshStandardMaterial({ color: 0x65452d, roughness: 1 });
  const barrelMaterial = new THREE.MeshStandardMaterial({ color: 0x493324, roughness: 0.96 });
  for (const [dx, dz, scale] of [
    [0, 0, 1],
    [0.62, 0.08, 0.72],
    [0.2, -0.58, 0.82],
  ]) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), crateMaterial);
    crate.position.set(dx, 0.31 * scale, dz);
    crate.scale.setScalar(scale);
    crate.castShadow = true;
    root.add(crate);
  }
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.31, 0.76, 14),
    barrelMaterial,
  );
  barrel.position.set(-0.64, 0.38, -0.08);
  barrel.castShadow = true;
  root.add(barrel);
  for (const y of [-0.2, 0.2]) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.295, 0.018, 5, 16),
      new THREE.MeshStandardMaterial({
        color: 0x292a29,
        roughness: 0.5,
        metalness: 0.45,
      }),
    );
    band.position.set(-0.64, 0.38 + y, -0.08);
    band.rotation.x = Math.PI / 2;
    root.add(band);
  }
  root.position.set(x, terrainHeight(x, z), z);
  root.rotation.y = rotation;
  scene.add(root);
}

function createRailwayAndTrain() {
  const railZ = -49;
  const iron = new THREE.MeshStandardMaterial({
    color: 0x303333,
    roughness: 0.42,
    metalness: 0.68,
  });
  const timber = new THREE.MeshStandardMaterial({ color: 0x3e2e22, roughness: 1 });

  for (let x = -132; x <= 132; x += 2) {
    const y = terrainHeight(x, railZ) + 0.12;
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 2.35), timber);
    sleeper.position.set(x, y, railZ);
    sleeper.receiveShadow = true;
    sleeper.castShadow = false;
    scene.add(sleeper);

    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.1, 0.09), iron);
      rail.position.set(x + 0.98, y + 0.11, railZ + side * 0.68);
      rail.castShadow = false;
      scene.add(rail);
    }
  }

  const train = new THREE.Group();
  const blackIron = new THREE.MeshStandardMaterial({
    color: 0x1d2221,
    roughness: 0.38,
    metalness: 0.62,
  });
  const wornRed = new THREE.MeshStandardMaterial({ color: 0x572f26, roughness: 0.86 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x3d2d22, roughness: 0.96 });

  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.8, 18), blackIron);
  boiler.rotation.z = Math.PI / 2;
  boiler.position.set(0.35, 1.34, 0);
  boiler.castShadow = true;
  train.add(boiler);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.25, 1.75), wornRed);
  cabin.position.set(-1.7, 1.36, 0);
  cabin.castShadow = true;
  train.add(cabin);

  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 1.25, 12), blackIron);
  chimney.position.set(1.05, 2.44, 0);
  train.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.24, 12), blackIron);
  chimneyCap.position.set(1.05, 3.08, 0);
  train.add(chimneyCap);

  const cowCatcher = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.1, 4), blackIron);
  cowCatcher.position.set(2.1, 0.72, 0);
  cowCatcher.rotation.z = -Math.PI / 2;
  cowCatcher.scale.z = 1.2;
  train.add(cowCatcher);

  for (const wheelX of [-1.65, -0.55, 0.65, 1.5]) {
    for (const side of [-1, 1]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.46, 0.16, 16),
        blackIron,
      );
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wheelX, 0.5, side * 0.86);
      wheel.castShadow = true;
      train.add(wheel);
    }
  }

  for (let carIndex = 0; carIndex < 3; carIndex += 1) {
    const car = new THREE.Group();
    const carBody = new THREE.Mesh(new THREE.BoxGeometry(4.25, 1.75, 1.78), darkWood);
    carBody.position.y = 1.35;
    carBody.castShadow = true;
    car.add(carBody);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.18, 2.02), blackIron);
    roof.position.y = 2.3;
    car.add(roof);
    for (const wheelX of [-1.35, 1.35]) {
      for (const side of [-1, 1]) {
        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 0.14, 14),
          blackIron,
        );
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wheelX, 0.42, side * 0.86);
        car.add(wheel);
      }
    }
    car.position.x = -5.2 - carIndex * 4.65;
    train.add(car);
  }

  const smokeMaterial = new THREE.MeshStandardMaterial({
    color: 0x313536,
    transparent: true,
    opacity: 0.55,
    roughness: 1,
    depthWrite: false,
  });
  for (let index = 0; index < 6; index += 1) {
    const puff = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.45 + index * 0.14, 1),
      smokeMaterial,
    );
    puff.position.set(1.05 - index * 0.36, 3.65 + index * 0.5, -index * 0.08);
    puff.scale.set(1.2, 0.72, 1);
    train.add(puff);
  }

  train.position.set(-25, terrainHeight(-25, railZ) + 0.1, railZ);
  scene.add(train);

  const wireMaterial = new THREE.LineBasicMaterial({
    color: 0x242321,
    transparent: true,
    opacity: 0.72,
  });
  const wirePointsA = [];
  const wirePointsB = [];
  for (let x = -128; x <= 128; x += 12) {
    const groundY = terrainHeight(x, railZ + 3);
    const pole = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.12, 4.5, 8),
      timber,
    );
    trunk.position.y = 2.25;
    trunk.castShadow = true;
    pole.add(trunk);
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 0.1), timber);
    crossbar.position.y = 4.25;
    pole.add(crossbar);
    for (const side of [-1, 1]) {
      const insulator = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 5),
        new THREE.MeshStandardMaterial({ color: 0x31454a, roughness: 0.28 }),
      );
      insulator.position.set(side * 0.58, 4.34, 0);
      pole.add(insulator);
    }
    pole.position.set(x, groundY, railZ + 3);
    scene.add(pole);
    wirePointsA.push(new THREE.Vector3(x, groundY + 4.34, railZ + 3));
    wirePointsB.push(new THREE.Vector3(x, groundY + 4.34, railZ + 3.06));
  }
  scene.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(wirePointsA),
      wireMaterial,
    ),
  );
  scene.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(wirePointsB),
      wireMaterial,
    ),
  );
}

function createTown() {
  addRoad(
    [
      new THREE.Vector3(-2, 0, 52),
      new THREE.Vector3(0, 0, 25),
      new THREE.Vector3(-0.5, 0, 2),
      new THREE.Vector3(1, 0, -18),
      new THREE.Vector3(-1, 0, -39),
      new THREE.Vector3(3, 0, -52),
    ],
    6.5,
  );
  addRoad(
    [
      new THREE.Vector3(1, 0, -18),
      new THREE.Vector3(12, 0, -23),
      new THREE.Vector3(19, 0, -27),
    ],
    4.2,
  );

  placeBuilding({
    x: -10,
    z: -21,
    rotation: Math.PI / 2,
    width: 7.5,
    depth: 5.5,
    height: 4.5,
    wallColor: 0x5d402b,
    label: "渡口旅店",
  });
  placeBuilding({
    x: 10.5,
    z: -17,
    rotation: -Math.PI / 2,
    width: 8,
    depth: 6,
    height: 3.4,
    wallColor: 0x514330,
    label: "马厩",
  });
  placeBuilding({
    x: -11.5,
    z: -33,
    rotation: Math.PI / 2,
    width: 5.4,
    depth: 4.7,
    height: 3.7,
    wallColor: 0x6c5136,
    label: "治安官办公室",
  });
  placeBuilding({
    x: 10,
    z: -35,
    rotation: -Math.PI / 2,
    width: 6.8,
    depth: 5.6,
    height: 4,
    wallColor: 0x4b382a,
    label: "霍尔特枪械铺",
  });
  placeBuilding({
    x: -8.5,
    z: -44,
    rotation: Math.PI / 2,
    width: 5.8,
    depth: 4.7,
    height: 3.3,
    wallColor: 0x574331,
    label: "铁匠铺",
  });
  placeBuilding({
    x: -18,
    z: -13,
    rotation: Math.PI / 2,
    width: 5.8,
    depth: 4.6,
    height: 3.35,
    wallColor: 0x4a382b,
    label: "河工宿舍",
  });
  placeBuilding({
    x: 25.5,
    z: -7.5,
    rotation: -Math.PI / 2,
    width: 6.2,
    depth: 4.8,
    height: 3.25,
    wallColor: 0x5c4936,
    label: "货运仓库",
  });
  placeBuilding({
    x: -20,
    z: -42,
    rotation: Math.PI / 2,
    width: 6.4,
    depth: 5,
    height: 3.6,
    wallColor: 0x45362b,
    label: "铁路工棚",
  });
  placeBuilding({
    x: 13.5,
    z: -45,
    rotation: -Math.PI / 2,
    width: 5.5,
    depth: 4.3,
    height: 3.2,
    wallColor: 0x5b4632,
    label: "马车修理铺",
  });
  placeBuilding({
    x: -29,
    z: -31,
    rotation: Math.PI / 2,
    width: 5.3,
    depth: 4.4,
    height: 3,
    wallColor: 0x4b3c31,
    label: "河岸民居",
  });
  placeBuilding({
    x: 31,
    z: -29,
    rotation: -Math.PI / 2,
    width: 5.9,
    depth: 4.8,
    height: 3.4,
    wallColor: 0x67503a,
    label: "牧场事务所",
  });

  const chapel = placeBuilding({
    x: 36,
    z: -44,
    rotation: 0,
    width: 5,
    depth: 8,
    height: 4.2,
    wallColor: 0x77705c,
    roofColor: 0x39332c,
    storefront: false,
    label: "河谷礼拜堂",
  });
  const tower = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 3.1, 1.7),
    new THREE.MeshStandardMaterial({ color: 0x6d6757, roughness: 1 }),
  );
  tower.position.set(0, 5.45, 2.65);
  tower.castShadow = true;
  chapel.add(tower);
  const steeple = new THREE.Mesh(
    new THREE.ConeGeometry(1.25, 2.7, 4),
    new THREE.MeshStandardMaterial({ color: 0x34312b, roughness: 0.9 }),
  );
  steeple.position.set(0, 8.22, 2.65);
  steeple.rotation.y = Math.PI / 4;
  steeple.castShadow = true;
  chapel.add(steeple);

  const waterTower = createWaterTower();
  waterTower.position.set(1, terrainHeight(1, -46), -46);
  scene.add(waterTower);
  addObstacle(1, -46, 3.2, 3.2, "水塔");

  addFence(new THREE.Vector3(13, 0, -20), new THREE.Vector3(13, 0, -9));
  addFence(new THREE.Vector3(14, 0, -9), new THREE.Vector3(25, 0, -9));
  addFence(new THREE.Vector3(13.5, 0, -31), new THREE.Vector3(24.5, 0, -31));
  addFence(new THREE.Vector3(24.5, 0, -31), new THREE.Vector3(24.5, 0, -21));

  for (const [x, z, sx, sz, rotation] of [
    [-0.8, 4, 1.2, 0.5, -0.3],
    [1.1, -7, 1.4, 0.48, 0.16],
    [-1.3, -16, 1.1, 0.4, -0.2],
    [0.6, -25, 1.65, 0.58, 0.08],
    [-0.9, -34, 1.25, 0.42, -0.18],
    [8.5, -23, 0.95, 0.38, 0.5],
    [14.5, -27, 0.8, 0.34, 0.2],
  ]) {
    addPuddle(x, z, sx, sz, rotation);
  }

  createWagon(-5.4, -12, 0.14);
  createWagon(7.8, -39, -0.32);
  addTownCargo(-6.6, -23.8, 0.2);
  addTownCargo(7.6, -18.8, -0.1);
  addTownCargo(-6.3, -42.4, 0.5);
  addTownCargo(16.2, -43.3, -0.3);
  createRailwayAndTrain();

  const bridgeMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 1 });
  for (let index = 0; index < 15; index += 1) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.15, 0.85), bridgeMaterial);
    plank.position.set(3, 0.14, -51 - index * 0.85);
    plank.castShadow = true;
    plank.receiveShadow = true;
    scene.add(plank);
  }
  for (const side of [-1, 1]) {
    for (const z of [-51, -56, -62]) {
      const piling = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.2, 4.2, 8),
        bridgeMaterial,
      );
      piling.position.set(3 + side * 1.9, -1.05, z);
      piling.castShadow = true;
      scene.add(piling);
    }
  }
}

function createScenery() {
  const treePositions = [
    [-29, -40, 1.2],
    [-34, -25, 0.9],
    [31, -38, 1.1],
    [34, -15, 0.85],
    [-27, 4, 0.75],
    [27, 13, 0.8],
    [-38, 27, 0.95],
    [42, 30, 0.9],
    [-24, -55, 1.35],
    [28, -56, 1.25],
    [-48, -54, 1.05],
    [-40, -60, 1.25],
    [-14, -58, 1.4],
    [13, -58, 1.5],
    [39, -55, 1.2],
    [50, -62, 1.08],
    [-42, -42, 0.9],
    [42, -43, 0.95],
    [-24, -17, 0.72],
    [26, -18, 0.76],
  ];
  treePositions.forEach(([x, z, scale]) => {
    const tree = createTree(scale);
    tree.position.set(x, terrainHeight(x, z), z);
    tree.rotation.y = (x * z) % Math.PI;
    scene.add(tree);
  });

  const rockPositions = [
    [-14, 15, 0.8],
    [12, 11, 0.55],
    [-25, 32, 1.35],
    [27, 38, 1.1],
    [-39, -5, 1.6],
    [41, -2, 1.25],
    [-28, -48, 0.9],
  ];
  rockPositions.forEach(([x, z, scale]) => {
    const rock = createRock(scale);
    rock.position.set(x, terrainHeight(x, z) + 0.24 * scale, z);
    rock.rotation.y = x * 0.37;
    scene.add(rock);
    if (scale > 1) addObstacle(x, z, scale * 1.1, scale * 0.8, "岩石");
  });

  const mesaMaterials = [
    new THREE.MeshStandardMaterial({ color: 0x604b3d, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x725343, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x51463f, roughness: 1 }),
  ];
  for (let index = 0; index < 15; index += 1) {
    const angle = (index / 15) * Math.PI * 2;
    const radius = 148 + (index % 3) * 11;
    const mesa = new THREE.Group();
    const baseHeight = 9 + (index % 3) * 4;
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(
        9 + (index % 4),
        15 + (index % 5),
        baseHeight,
        8,
      ),
      mesaMaterials[index % mesaMaterials.length],
    );
    base.position.y = baseHeight / 2;
    base.castShadow = true;
    mesa.add(base);
    const shelf = new THREE.Mesh(
      new THREE.CylinderGeometry(
        6 + (index % 3),
        9 + (index % 4),
        4.5 + (index % 2) * 2,
        8,
      ),
      mesaMaterials[(index + 1) % mesaMaterials.length],
    );
    shelf.position.y = baseHeight + 1.8;
    shelf.castShadow = true;
    mesa.add(shelf);
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(
        4 + (index % 2),
        6 + (index % 3),
        2.2,
        8,
      ),
      mesaMaterials[(index + 2) % mesaMaterials.length],
    );
    crown.position.y = baseHeight + 5;
    crown.castShadow = true;
    mesa.add(crown);
    mesa.position.set(
      Math.cos(angle) * radius,
      -1.1,
      Math.sin(angle) * radius - 8,
    );
    mesa.scale.x = 1.3 + (index % 2) * 0.7;
    scene.add(mesa);
  }

  const grassGeometry = new THREE.ConeGeometry(0.07, 0.42, 3);
  const grassMaterial = new THREE.MeshStandardMaterial({
    color: 0x596044,
    roughness: 1,
    side: THREE.DoubleSide,
  });
  const grass = new THREE.InstancedMesh(grassGeometry, grassMaterial, 180);
  const grassDummy = new THREE.Object3D();
  for (let index = 0; index < 180; index += 1) {
    const x = ((index * 37) % 113) - 56;
    const z = -39 - ((index * 53) % 24);
    grassDummy.position.set(x, terrainHeight(x, z) + 0.2, z);
    grassDummy.rotation.y = (index * 1.618) % Math.PI;
    const scale = 0.6 + ((index * 17) % 9) / 10;
    grassDummy.scale.set(scale, scale, scale);
    grassDummy.updateMatrix();
    grass.setMatrixAt(index, grassDummy.matrix);
  }
  grass.castShadow = false;
  scene.add(grass);

  const dustGeometry = new THREE.BufferGeometry();
  const dustPositions = [];
  for (let index = 0; index < 440; index += 1) {
    dustPositions.push(
      (Math.random() - 0.5) * 270,
      0.3 + Math.random() * 4,
      (Math.random() - 0.5) * 250 - 18,
    );
  }
  dustGeometry.setAttribute("position", new THREE.Float32BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({
      color: 0xd5bd93,
      size: 0.08,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );
  dust.name = "windblown-dust";
  scene.add(dust);
  return dust;
}

function createWaypoint() {
  const root = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({
    color: 0xdab46f,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.055, 8, 40), material);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  root.add(ring);

  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), material);
  diamond.position.y = 2.2;
  root.add(diamond);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.1, 2.1, 8),
    new THREE.MeshBasicMaterial({
      color: 0xdab46f,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    }),
  );
  beam.position.y = 1.08;
  root.add(beam);
  root.userData.ring = ring;
  root.userData.diamond = diamond;
  scene.add(root);
  return root;
}

function createTargets() {
  const positions = [
    [15.5, -35],
    [18.2, -35.8],
    [21, -35],
  ];
  positions.forEach(([x, z], index) => {
    const target = createTarget();
    target.position.set(x, terrainHeight(x, z), z);
    target.userData.id = index + 1;
    target.userData.worldPosition = new THREE.Vector3(x, 1.86, z);
    target.userData.hitMeshes.forEach((part) => {
      part.userData.targetRoot = target;
    });
    targets.push(target);
    scene.add(target);
  });
}

function createBountyMissionWorld() {
  const bountyBoard = createBountyBoard();
  bountyBoard.position.set(
    bountyBoardPosition.x,
    terrainHeight(bountyBoardPosition.x, bountyBoardPosition.z),
    bountyBoardPosition.z,
  );
  bountyBoard.rotation.y = 0;
  scene.add(bountyBoard);

  const sheriff = createSheriff();
  sheriff.position.set(
    sheriffPosition.x,
    terrainHeight(sheriffPosition.x, sheriffPosition.z),
    sheriffPosition.z,
  );
  sheriff.rotation.y = 0;
  sheriff.scale.setScalar(0.9);
  scene.add(sheriff);

  const outlawCamp = createOutlawCamp();
  outlawCamp.position.set(
    outlawCampPosition.x,
    terrainHeight(outlawCampPosition.x, outlawCampPosition.z),
    outlawCampPosition.z,
  );
  scene.add(outlawCamp);

  const enemyConfigs = [
    {
      x: -41.8,
      z: -13.2,
      leader: false,
      name: "科尔·芬奇",
      role: "披肩斥候",
    },
    {
      x: -38.2,
      z: -13.8,
      leader: false,
      name: "梅森·布里格斯",
      role: "弹带枪手",
    },
    {
      x: -41.4,
      z: -17.2,
      leader: false,
      name: "“瘦狗”赫克",
      role: "荒野追踪者",
    },
    {
      x: -38.8,
      z: -17.8,
      leader: true,
      name: "赛拉斯·凯恩",
      role: "黑松岭首领",
    },
  ];
  enemyConfigs.forEach((config, index) => {
    const bandit = createBandit({
      leader: config.leader,
      index,
    });
    bandit.position.set(
      config.x,
      terrainHeight(config.x, config.z),
      config.z,
    );
    bandit.rotation.y = 0;
    bandit.visible = false;
    bandit.userData.id = index + 1;
    bandit.userData.label = config.name;
    bandit.userData.role = config.role;
    bandit.userData.leader = config.leader;
    bandit.userData.maxHp = config.leader ? 2 : 1;
    bandit.userData.hp = bandit.userData.maxHp;
    bandit.userData.active = true;
    bandit.userData.mode = "hidden";
    bandit.userData.home = new THREE.Vector3(config.x, 0, config.z);
    bandit.userData.shootCooldown = 1.4 + index * 0.55;
    bandit.userData.flash = 0;
    bandit.userData.death = 0;
    bandits.push(bandit);
    scene.add(bandit);
  });

  return { bountyBoard, sheriff, outlawCamp };
}

function createStoryWorld() {
  const informant = createAdaVaughn();
  informant.position.set(
    informantPosition.x,
    terrainHeight(informantPosition.x, informantPosition.z),
    informantPosition.z,
  );
  informant.rotation.y = Math.PI / 2;
  informant.scale.setScalar(0.86);
  informant.visible = false;
  scene.add(informant);

  const telegraphClue = createTelegraphSatchel();
  telegraphClue.position.set(
    telegraphCluePosition.x,
    terrainHeight(telegraphCluePosition.x, telegraphCluePosition.z),
    telegraphCluePosition.z,
  );
  telegraphClue.rotation.y = -0.35;
  telegraphClue.scale.setScalar(1.25);
  telegraphClue.visible = false;
  scene.add(telegraphClue);

  const lineman = createLineman();
  const linemanX = telegraphCluePosition.x + 0.95;
  const linemanZ = telegraphCluePosition.z - 0.35;
  lineman.position.set(
    linemanX,
    terrainHeight(linemanX, linemanZ),
    linemanZ,
  );
  lineman.rotation.y = -0.38;
  lineman.scale.setScalar(0.92);
  lineman.visible = false;
  scene.add(lineman);

  const bridgeEvidence = createBridgeEvidence();
  bridgeEvidence.position.set(
    bridgeEvidencePosition.x,
    terrainHeight(bridgeEvidencePosition.x, bridgeEvidencePosition.z),
    bridgeEvidencePosition.z,
  );
  bridgeEvidence.rotation.y = 0.42;
  bridgeEvidence.scale.setScalar(1.28);
  bridgeEvidence.visible = false;
  scene.add(bridgeEvidence);

  return { informant, lineman, telegraphClue, bridgeEvidence };
}

function createChapterThreeWorld() {
  const train = createMidnightTrain();
  train.scale.set(TRAIN_SCALE.x, TRAIN_SCALE.y, TRAIN_SCALE.z);
  train.position.set(
    midnightTrainPosition.x,
    terrainHeight(midnightTrainPosition.x, midnightTrainPosition.z) + 0.06,
    midnightTrainPosition.z,
  );
  train.visible = false;
  scene.add(train);

  const manifest = createTrainManifest();
  manifest.position.set(
    trainManifestPosition.x,
    TRAIN_DECK_Y,
    trainManifestPosition.z,
  );
  manifest.rotation.y = -0.25;
  manifest.scale.setScalar(1.1);
  manifest.visible = false;
  scene.add(manifest);

  const marlowe = createMargaretMarlowe();
  marlowe.position.set(
    marlowePosition.x,
    TRAIN_DECK_Y,
    marlowePosition.z,
  );
  marlowe.rotation.y = -Math.PI / 2;
  marlowe.scale.setScalar(0.9);
  marlowe.visible = false;
  scene.add(marlowe);

  const deedCase = createSecondDeedCase();
  deedCase.position.set(
    secondDeedPosition.x,
    TRAIN_DECK_Y,
    secondDeedPosition.z,
  );
  deedCase.rotation.y = 0.28;
  deedCase.scale.setScalar(1.12);
  deedCase.visible = false;
  scene.add(deedCase);

  const guardConfigs = [
    {
      position: trainWorldPosition(-1.75, 0.22),
      name: "霍勒斯·派克",
      role: "邮件车守卫",
      captain: false,
    },
    {
      position: trainWorldPosition(-6.05, -0.05),
      name: "阿莫斯·克劳",
      role: "装甲车守卫",
      captain: false,
    },
    {
      position: trainWorldPosition(-10.45, 0.14),
      name: "维吉尔·拉斯克",
      role: "公司执法官",
      captain: true,
    },
  ];
  guardConfigs.forEach((config, index) => {
    const guard = createRailroadGuard({
      captain: config.captain,
      index,
    });
    guard.position.set(
      config.position.x,
      TRAIN_DECK_Y,
      config.position.z,
    );
    guard.scale.setScalar(config.captain ? 0.94 : 0.9);
    guard.visible = false;
    guard.userData.id = index + 1;
    guard.userData.label = config.name;
    guard.userData.role = config.role;
    guard.userData.captain = config.captain;
    guard.userData.maxHp = config.captain ? 2 : 1;
    guard.userData.hp = guard.userData.maxHp;
    guard.userData.active = true;
    guard.userData.mode = "hidden";
    guard.userData.home = new THREE.Vector3(
      config.position.x,
      TRAIN_DECK_Y,
      config.position.z,
    );
    guard.userData.onTrain = true;
    guard.userData.shootCooldown = 1.1 + index * 0.6;
    guard.userData.flash = 0;
    guard.userData.death = 0;
    railroadGuards.push(guard);
    scene.add(guard);
  });

  return {
    train,
    manifest,
    marlowe,
    deedCase,
    guards: railroadGuards,
  };
}

function createChapterFourWorld() {
  const ruth = createRuthHeather();
  ruth.position.set(
    ranchBriefingPosition.x,
    terrainHeight(ranchBriefingPosition.x, ranchBriefingPosition.z),
    ranchBriefingPosition.z,
  );
  ruth.rotation.y = 0;
  ruth.scale.setScalar(0.94);
  ruth.visible = false;
  scene.add(ruth);

  const deedTable = createDeedDeliveryTable();
  deedTable.position.set(
    -7.15,
    terrainHeight(-7.15, -98.05),
    -98.05,
  );
  deedTable.rotation.y = -0.08;
  deedTable.visible = false;
  scene.add(deedTable);

  const barricades = createRanchBarricades();
  barricades.position.set(
    ranchDefenseCenter.x,
    terrainHeight(ranchDefenseCenter.x, ranchDefenseCenter.z),
    -92.3,
  );
  barricades.visible = false;
  scene.add(barricades);

  const ranchMarlowe = createMargaretMarlowe();
  ranchMarlowe.position.set(
    ranchMarlowePosition.x,
    terrainHeight(ranchMarlowePosition.x, ranchMarlowePosition.z),
    ranchMarlowePosition.z,
  );
  ranchMarlowe.rotation.y = 0;
  ranchMarlowe.scale.setScalar(0.9);
  ranchMarlowe.visible = false;
  scene.add(ranchMarlowe);

  const witnessChoice = createMarloweDecisionProp("witness");
  witnessChoice.position.set(
    witnessChoicePosition.x,
    terrainHeight(witnessChoicePosition.x, witnessChoicePosition.z),
    witnessChoicePosition.z,
  );
  witnessChoice.rotation.y = -0.16;
  witnessChoice.visible = false;
  scene.add(witnessChoice);

  const custodyChoice = createMarloweDecisionProp("custody");
  custodyChoice.position.set(
    custodyChoicePosition.x,
    terrainHeight(custodyChoicePosition.x, custodyChoicePosition.z),
    custodyChoicePosition.z,
  );
  custodyChoice.rotation.y = 0.12;
  custodyChoice.visible = false;
  scene.add(custodyChoice);

  const raiderConfigs = [
    {
      x: -15,
      z: -89.5,
      name: "克莱夫·多兰",
      role: "铁路突击队员",
      captain: false,
    },
    {
      x: -7.5,
      z: -89.2,
      name: "乔纳·普赖斯",
      role: "铁路破门手",
      captain: false,
    },
    {
      x: 1.2,
      z: -90.2,
      name: "亚伯·诺克斯",
      role: "铁路枪手",
      captain: false,
    },
    {
      x: 10.5,
      z: -92.8,
      name: "默瑟·维尔",
      role: "公司突击队长",
      captain: true,
    },
  ];
  raiderConfigs.forEach((config, index) => {
    const raider = createRailroadGuard({
      captain: config.captain,
      index,
    });
    raider.position.set(
      config.x,
      terrainHeight(config.x, config.z),
      config.z,
    );
    raider.scale.setScalar(config.captain ? 0.96 : 0.91);
    raider.visible = false;
    raider.userData.id = 101 + index;
    raider.userData.label = config.name;
    raider.userData.role = config.role;
    raider.userData.captain = config.captain;
    raider.userData.maxHp = config.captain ? 2 : 1;
    raider.userData.hp = raider.userData.maxHp;
    raider.userData.active = true;
    raider.userData.mode = "hidden";
    raider.userData.home = new THREE.Vector3(
      config.x,
      terrainHeight(config.x, config.z),
      config.z,
    );
    raider.userData.onTrain = false;
    raider.userData.onRanch = true;
    raider.userData.shootCooldown = 1.25 + index * 0.55;
    raider.userData.flash = 0;
    raider.userData.death = 0;
    ranchRaiders.push(raider);
    scene.add(raider);
  });

  return {
    ruth,
    deedTable,
    barricades,
    ranchMarlowe,
    witnessChoice,
    custodyChoice,
    raiders: ranchRaiders,
  };
}

configureLighting();
createSky();
createGround();
createTown();
const gunsmithDisplay = createGunsmithDisplay();
gunsmithDisplay.position.set(
  6.95,
  terrainHeight(6.95, gunsmithPosition.z),
  gunsmithPosition.z,
);
scene.add(gunsmithDisplay);
const expandedWorld = createExpandedWorld({ terrainHeight });
scene.add(expandedWorld.root);
obstacles.push(...expandedWorld.obstacles);
const heatherRanchRegionLabel = expandedWorld.root
  .getObjectByName("heather-ranch-region")
  ?.children.find((child) => child.isSprite);
const camp = createCamp();
const dust = createScenery();
createTargets();
const bountyMissionWorld = createBountyMissionWorld();
const storyWorld = createStoryWorld();
const chapterThreeWorld = createChapterThreeWorld();
const chapterFourWorld = createChapterFourWorld();
const waypoint = createWaypoint();

const player = createCharacter();
player.scale.setScalar(0.72);
scene.add(player);

const horse = createHorse();
horse.scale.setScalar(0.84);
scene.add(horse);

function setRootToTerrain(root, position, yOffset = 0) {
  root.position.set(
    position.x,
    terrainHeight(position.x, position.z) + yOffset,
    position.z,
  );
}

setRootToTerrain(player, state.playerPosition);
setRootToTerrain(horse, state.horsePosition);
player.rotation.y = state.heading;
horse.rotation.y = state.horseHeading;

function normalizeAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function lerpAngle(current, target, amount) {
  return current + normalizeAngle(target - current) * amount;
}

function collides(x, z, radius) {
  if (
    x < WORLD_BOUNDS.minX ||
    x > WORLD_BOUNDS.maxX ||
    z < WORLD_BOUNDS.minZ ||
    z > WORLD_BOUNDS.maxZ
  ) {
    return true;
  }
  return obstacles.some(
    (obstacle) =>
      Math.abs(x - obstacle.x) < obstacle.halfWidth + radius &&
      Math.abs(z - obstacle.z) < obstacle.halfDepth + radius,
  );
}

function attemptMove(position, delta, radius) {
  const nextX = position.x + delta.x;
  const nextZ = position.z + delta.z;
  if (!collides(nextX, position.z, radius)) position.x = nextX;
  if (!collides(position.x, nextZ, radius)) position.z = nextZ;
}

function currentPosition() {
  return state.mounted ? state.horsePosition : state.playerPosition;
}

function isTrainInteriorStage() {
  return (
    state.trainBoarded &&
    TRAIN_INTERIOR_STAGES.has(state.stage) &&
    !state.mounted
  );
}

function isWithinTrainDeck(x, z, margin = 0) {
  return (
    x >= TRAIN_DECK_BOUNDS.minX + margin &&
    x <= TRAIN_DECK_BOUNDS.maxX - margin &&
    z >= TRAIN_DECK_BOUNDS.minZ + margin &&
    z <= TRAIN_DECK_BOUNDS.maxZ - margin
  );
}

function playerGroundHeight(position = currentPosition()) {
  if (
    isTrainInteriorStage() &&
    isWithinTrainDeck(position.x, position.z, -0.5)
  ) {
    return TRAIN_DECK_Y;
  }
  return terrainHeight(position.x, position.z);
}

function setPlayerToSurface() {
  player.position.set(
    state.playerPosition.x,
    playerGroundHeight(state.playerPosition) + state.jumpOffset,
    state.playerPosition.z,
  );
}

function attemptPlayerMove(position, delta, radius) {
  if (!isTrainInteriorStage()) {
    attemptMove(position, delta, radius);
    return;
  }
  const nextX = THREE.MathUtils.clamp(
    position.x + delta.x,
    TRAIN_DECK_BOUNDS.minX + radius,
    TRAIN_DECK_BOUNDS.maxX - radius,
  );
  const nextZ = THREE.MathUtils.clamp(
    position.z + delta.z,
    TRAIN_DECK_BOUNDS.minZ + radius,
    TRAIN_DECK_BOUNDS.maxZ - radius,
  );
  if (
    state.stage === "confront-m" &&
    Math.hypot(nextX - marlowePosition.x, nextZ - marlowePosition.z) < 0.82
  ) {
    return;
  }
  position.x = nextX;
  position.z = nextZ;
}

function updateRegionDiscovery() {
  const position = currentPosition();
  for (const region of expandedWorld.regions) {
    if (state.discoveredRegions.includes(region.id)) continue;
    const distance = Math.hypot(position.x - region.x, position.z - region.z);
    if (distance > region.discoveryRadius) continue;
    state.discoveredRegions.push(region.id);
    showToast(`发现新区域 · ${region.name}`, 3.4);
  }
}

function animateCharacter(speed, elapsed, mounted) {
  const parts = player.userData.parts;
  const weaponId = state.activeWeaponId;
  const intensity = Math.min(speed / 5.5, 1);
  const stride = Math.sin(elapsed * (mounted ? 4 : 9)) * 0.72 * intensity;
  const weaponRaised = state.aiming || state.recoil > 0.04;
  parts.leftLegPivot.rotation.x = mounted ? -0.38 : stride;
  parts.rightLegPivot.rotation.x = mounted ? -0.38 : -stride;
  parts.leftLegPivot.rotation.z = mounted ? 0.38 : 0;
  parts.rightLegPivot.rotation.z = mounted ? -0.38 : 0;
  parts.leftArmPivot.rotation.x = mounted ? -0.32 : -stride * 0.65;
  parts.rightArmPivot.rotation.x = weaponRaised
    ? -1.12 + state.recoil * 0.18
    : mounted
      ? -0.32
      : stride * 0.65;
  parts.rightArmPivot.rotation.z = weaponRaised ? -0.28 : 0;
  parts.body.position.y = Math.abs(Math.sin(elapsed * 9)) * 0.035 * intensity;
  parts.leftTail.rotation.x = -0.03 - Math.min(speed * 0.015, 0.11);
  parts.rightTail.rotation.x = -0.03 - Math.min(speed * 0.015, 0.11);
  if (parts.holsteredRevolver && parts.drawnRevolver) {
    parts.holsteredRevolver.visible =
      weaponId !== "revolver" || !weaponRaised;
    parts.drawnRevolver.visible =
      weaponId === "revolver" && weaponRaised;
  }
  if (parts.drawnRifle && parts.slungRifle) {
    parts.drawnRifle.visible = weaponId === "rifle" && weaponRaised;
    parts.slungRifle.visible = weaponId === "rifle" && !weaponRaised;
  }
  if (parts.drawnShotgun && parts.slungShotgun) {
    parts.drawnShotgun.visible =
      weaponId === "shotgun" && weaponRaised;
    parts.slungShotgun.visible =
      weaponId === "shotgun" && !weaponRaised;
  }
}

function animateHorse(speed, elapsed) {
  const parts = horse.userData.parts;
  const intensity = Math.min(speed / 8, 1);
  const phase = Math.sin(elapsed * (4.5 + speed * 0.8)) * 0.66 * intensity;
  parts.legPivots[0].rotation.x = phase;
  parts.legPivots[1].rotation.x = -phase;
  parts.legPivots[2].rotation.x = -phase;
  parts.legPivots[3].rotation.x = phase;
  parts.tailPivot.rotation.z = Math.sin(elapsed * 2.4) * 0.13;
  parts.head.rotation.x = -0.12 + Math.sin(elapsed * 3.2) * 0.04 * intensity;
  parts.ears[0].rotation.z = -0.12 + Math.sin(elapsed * 1.7) * 0.06;
  parts.ears[1].rotation.z = 0.12 - Math.sin(elapsed * 1.4) * 0.06;
  horse.position.x = state.horsePosition.x;
  horse.position.z = state.horsePosition.z;
  horse.position.y =
    terrainHeight(state.horsePosition.x, state.horsePosition.z) +
    Math.abs(Math.sin(elapsed * 5.5)) * 0.045 * intensity;
}

function updatePlayerMovement(dt) {
  const forwardInput =
    (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) -
    (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
  const sideInput =
    (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
    (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);

  const forward = new THREE.Vector3(
    -Math.sin(state.cameraYaw),
    0,
    -Math.cos(state.cameraYaw),
  );
  const right = new THREE.Vector3(Math.cos(state.cameraYaw), 0, -Math.sin(state.cameraYaw));
  const move = forward.multiplyScalar(forwardInput).add(right.multiplyScalar(sideInput));
  if (move.lengthSq() > 1) move.normalize();

  const wantsSprint = keys.has("ShiftLeft") || keys.has("ShiftRight");
  const isMoving = move.lengthSq() > 0.001;
  const sprinting = wantsSprint && isMoving && state.stamina > 1;
  const walkSpeed = state.mounted ? 7.3 : 3.8;
  const sprintSpeed = state.mounted ? 12.6 : 6.7;
  const targetSpeed = isMoving ? (sprinting ? sprintSpeed : walkSpeed) : 0;
  state.speed = THREE.MathUtils.lerp(state.speed, targetSpeed, Math.min(1, dt * 8));

  if (sprinting) {
    state.stamina = Math.max(0, state.stamina - dt * (state.mounted ? 8 : 14));
  } else {
    state.stamina = Math.min(100, state.stamina + dt * 10);
  }

  if (isMoving) {
    const distance = state.speed * dt;
    const delta = move.multiplyScalar(distance);
    const position = currentPosition();
    attemptPlayerMove(position, delta, state.mounted ? 0.9 : 0.48);
    const targetHeading = Math.atan2(move.x, move.z);
    if (state.mounted) {
      state.horseHeading = lerpAngle(
        state.horseHeading,
        targetHeading,
        Math.min(1, dt * 7),
      );
      state.heading = state.horseHeading;
    } else {
      state.heading = lerpAngle(state.heading, targetHeading, Math.min(1, dt * 10));
    }
  }

  if (!state.mounted && !state.onGround) {
    state.verticalVelocity -= 15 * dt;
    state.jumpOffset += state.verticalVelocity * dt;
    if (state.jumpOffset <= 0) {
      state.jumpOffset = 0;
      state.verticalVelocity = 0;
      state.onGround = true;
    }
  }

  if (state.mounted) {
    state.playerPosition.copy(state.horsePosition);
    player.position.set(
      state.horsePosition.x,
      terrainHeight(state.horsePosition.x, state.horsePosition.z) + 1.82,
      state.horsePosition.z,
    );
    player.rotation.y = state.horseHeading;
    horse.rotation.y = state.horseHeading;
  } else {
    player.position.set(
      state.playerPosition.x,
      playerGroundHeight(state.playerPosition) + state.jumpOffset,
      state.playerPosition.z,
    );
    player.rotation.y = state.heading;
  }

  animateCharacter(state.speed, state.elapsed, state.mounted);
  animateHorse(state.mounted ? state.speed : 0, state.elapsed);
}

function updateCamera(dt, snap = false) {
  const position = currentPosition();
  const targetHeight = state.mounted ? 2.6 : 1.28;
  const anchor = new THREE.Vector3(
    position.x,
    playerGroundHeight(position) + targetHeight,
    position.z,
  );
  const viewForward = new THREE.Vector3(
    -Math.sin(state.cameraYaw),
    0,
    -Math.cos(state.cameraYaw),
  );
  const viewRight = new THREE.Vector3(
    Math.cos(state.cameraYaw),
    0,
    -Math.sin(state.cameraYaw),
  );

  const distance = state.aiming
    ? isTrainInteriorStage()
      ? 4.1
      : 4.3
    : state.mounted
      ? 8.8
      : isTrainInteriorStage()
        ? 6.4
        : 6.5;
  const horizontalDistance = state.aiming
    ? distance
    : Math.cos(state.cameraPitch) * distance;
  const offset = new THREE.Vector3(
    Math.sin(state.cameraYaw) * horizontalDistance,
    state.aiming
      ? state.mounted
        ? 0.72
        : 0.58
      : Math.sin(state.cameraPitch) * distance + 0.6,
    Math.cos(state.cameraYaw) * horizontalDistance,
  );

  if (state.aiming) {
    const shoulder = viewRight.clone().multiplyScalar(0.82);
    offset.add(shoulder);
  }

  const desired = anchor.clone().add(offset);
  desired.y = Math.max(desired.y, terrainHeight(desired.x, desired.z) + 0.55);
  const amount = snap ? 1 : 1 - Math.pow(0.001, dt);
  camera.position.lerp(desired, amount);

  if (state.aiming) {
    const focusDistance = 18;
    const focusX = position.x + viewForward.x * focusDistance;
    const focusZ = position.z + viewForward.z * focusDistance;
    const groundY = playerGroundHeight(position);
    const effectiveElevation = state.aimElevation + state.recoil * 0.022;
    const aimFocus = new THREE.Vector3(
      focusX,
      groundY +
        (state.mounted ? 1.5 : 1.52) +
        Math.tan(effectiveElevation) * focusDistance,
      focusZ,
    );
    camera.lookAt(aimFocus);
  } else {
    camera.lookAt(
      anchor.clone().addScaledVector(viewForward, state.mounted ? 5 : 3.2),
    );
  }
}

function createShotLine(start, end, hit) {
  const direction = end.clone().sub(start).normalize();
  const geometry = new THREE.BufferGeometry().setFromPoints([start, end]);
  const line = new THREE.Line(
    geometry,
    new THREE.LineBasicMaterial({
      color: hit ? 0xffd47a : 0xd7b482,
      transparent: true,
      opacity: 0.9,
    }),
  );
  line.userData.life = 0.22;
  line.userData.maxLife = 0.22;
  line.userData.initialOpacity = 0.9;
  scene.add(line);
  transientEffects.push(line);

  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.15, 0),
    new THREE.MeshBasicMaterial({
      color: 0xffc066,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  muzzleFlash.position.copy(start).addScaledVector(direction, 0.18);
  muzzleFlash.scale.set(0.8, 0.8, 2.8);
  muzzleFlash.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction);
  muzzleFlash.userData.life = 0.09;
  muzzleFlash.userData.maxLife = 0.09;
  muzzleFlash.userData.initialOpacity = 1;
  scene.add(muzzleFlash);
  transientEffects.push(muzzleFlash);

  const effectDensity = activeGraphicsPreset().effectDensity;
  if (effectDensity > 0.5) {
    const flash = new THREE.PointLight(0xffb45c, 8, 8, 2);
    flash.position.copy(start);
    flash.userData.life = 0.075;
    flash.userData.maxLife = 0.075;
    scene.add(flash);
    transientEffects.push(flash);
  }

  const smokeCount = effectDensity >= 0.75 ? 2 : 1;
  for (let index = 0; index < smokeCount; index += 1) {
    const smoke = new THREE.Mesh(
      new THREE.SphereGeometry(0.09 + index * 0.025, 8, 6),
      new THREE.MeshBasicMaterial({
        color: 0xb9aa91,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
      }),
    );
    smoke.position
      .copy(start)
      .addScaledVector(direction, 0.16 + index * 0.1);
    smoke.userData.life = 0.42 + index * 0.08;
    smoke.userData.maxLife = smoke.userData.life;
    smoke.userData.initialOpacity = 0.3;
    smoke.userData.velocity = direction
      .clone()
      .multiplyScalar(0.38 + index * 0.14)
      .add(new THREE.Vector3(0, 0.36 + index * 0.08, 0));
    smoke.userData.growth = 1.25;
    scene.add(smoke);
    transientEffects.push(smoke);
  }

  if (hit) {
    const impact = new THREE.Mesh(
      new THREE.RingGeometry(0.055, 0.24, 18),
      new THREE.MeshBasicMaterial({
        color: 0xffd98a,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    impact.position.copy(end).addScaledVector(direction, -0.025);
    impact.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction);
    impact.userData.life = 0.24;
    impact.userData.maxLife = 0.24;
    impact.userData.initialOpacity = 0.95;
    impact.userData.growth = 2.6;
    scene.add(impact);
    transientEffects.push(impact);

    const sparkPositions = [];
    const sparkRight = new THREE.Vector3().crossVectors(direction, new THREE.Vector3(0, 1, 0));
    if (sparkRight.lengthSq() < 0.001) sparkRight.set(1, 0, 0);
    sparkRight.normalize();
    const sparkUp = new THREE.Vector3().crossVectors(sparkRight, direction).normalize();
    const sparkCount = Math.max(4, Math.round(8 * effectDensity));
    for (let index = 0; index < sparkCount; index += 1) {
      const angle = (index / sparkCount) * Math.PI * 2;
      const length = 0.18 + (index % 3) * 0.08;
      const radial = sparkRight
        .clone()
        .multiplyScalar(Math.cos(angle))
        .addScaledVector(sparkUp, Math.sin(angle));
      sparkPositions.push(
        end.x,
        end.y,
        end.z,
        end.x + radial.x * length - direction.x * 0.06,
        end.y + radial.y * length - direction.y * 0.06,
        end.z + radial.z * length - direction.z * 0.06,
      );
    }
    const sparkGeometry = new THREE.BufferGeometry();
    sparkGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(sparkPositions, 3),
    );
    const sparks = new THREE.LineSegments(
      sparkGeometry,
      new THREE.LineBasicMaterial({
        color: 0xffc45f,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
      }),
    );
    sparks.userData.life = 0.2;
    sparks.userData.maxLife = 0.2;
    sparks.userData.initialOpacity = 1;
    scene.add(sparks);
    transientEffects.push(sparks);
  }
}

function traceCrosshair(maxRange = activeWeaponDefinition().range) {
  scene.updateMatrixWorld(true);
  crosshairRaycaster.setFromCamera(crosshairCenter, camera);
  const activeTargetMeshes = targets
    .filter((target) => target.userData.active)
    .flatMap((target) => target.userData.hitMeshes);
  const activeBanditMeshes = bandits
    .filter((bandit) => bandit.visible && bandit.userData.active)
    .flatMap((bandit) => bandit.userData.hitMeshes);
  const activeRailroadGuardMeshes = railroadGuards
    .filter((guard) => guard.visible && guard.userData.active)
    .flatMap((guard) => guard.userData.hitMeshes);
  const activeRanchRaiderMeshes = ranchRaiders
    .filter((raider) => raider.visible && raider.userData.active)
    .flatMap((raider) => raider.userData.hitMeshes);
  const intersection = crosshairRaycaster
    .intersectObjects(
      [
        ...activeTargetMeshes,
        ...activeBanditMeshes,
        ...activeRailroadGuardMeshes,
        ...activeRanchRaiderMeshes,
      ],
      false,
    )
    .find(
      (hit) =>
        hit.distance <= maxRange &&
        (hit.object.userData.targetRoot?.userData.active ||
          hit.object.userData.banditRoot?.userData.active ||
          hit.object.userData.railroadGuardRoot?.userData.active),
    );
  const point = intersection
    ? intersection.point.clone()
    : crosshairRaycaster.ray.origin
        .clone()
        .add(crosshairRaycaster.ray.direction.clone().multiplyScalar(maxRange));
  return {
    point,
    target: intersection?.object.userData.targetRoot ?? null,
    bandit: intersection?.object.userData.banditRoot ?? null,
    railroadGuard:
      intersection?.object.userData.railroadGuardRoot ?? null,
  };
}

function createShotgunPelletTrails(origin, point) {
  const forward = point.clone().sub(origin);
  const distance = forward.length();
  if (distance <= 0.01) return;
  forward.normalize();
  const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
  const up = new THREE.Vector3().crossVectors(right, forward).normalize();
  for (const [horizontal, vertical] of [
    [-0.22, 0.08],
    [0.18, 0.13],
    [-0.08, -0.18],
    [0.26, -0.1],
  ]) {
    const endpoint = point
      .clone()
      .addScaledVector(right, horizontal * Math.min(1, distance / 18))
      .addScaledVector(up, vertical * Math.min(1, distance / 18));
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([origin, endpoint]),
      new THREE.LineBasicMaterial({
        color: 0xe6a25d,
        transparent: true,
        opacity: 0.34,
      }),
    );
    line.userData.life = 0.09;
    line.userData.maxLife = 0.09;
    line.userData.initialOpacity = 0.34;
    scene.add(line);
    transientEffects.push(line);
  }
}

function weaponDamageAtDistance(definition, distance) {
  if (definition.id !== "shotgun") return definition.damage;
  if (distance <= 12) return 3;
  if (distance <= 21) return 2;
  return 1;
}

function createPlayerShotOrigin(point) {
  const origin = currentPosition().clone();
  origin.y =
    playerGroundHeight(origin) + (state.mounted ? 3.05 : 1.45);
  const muzzleForward = point.clone().sub(origin);
  muzzleForward.y = 0;
  if (muzzleForward.lengthSq() > 0.001) muzzleForward.normalize();
  const muzzleRight = new THREE.Vector3(muzzleForward.z, 0, -muzzleForward.x);
  origin.addScaledVector(muzzleForward, 0.45);
  origin.addScaledVector(muzzleRight, 0.28);
  return origin;
}

function applyPlayerShot(trace, { deadEye = false } = {}) {
  if (state.ammo <= 0) {
    return false;
  }

  const definition = activeWeaponDefinition();
  state.ammo -= 1;
  persistActiveWeaponAmmo();
  state.shots += 1;
  state.recoil = definition.recoil;
  if (!deadEye) state.weaponCooldown = definition.cooldown;
  gameAudio.playGunshot({ weapon: definition.id });

  const origin = createPlayerShotOrigin(trace.point);
  const shotDistance = origin.distanceTo(trace.point);
  const damage = weaponDamageAtDistance(definition, shotDistance);
  if (definition.id === "shotgun") {
    createShotgunPelletTrails(origin, trace.point);
  }

  const target = trace.target;
  const bandit = trace.bandit;
  const railroadGuard = trace.railroadGuard;
  state.lastShot = {
    from: {
      x: Number(origin.x.toFixed(2)),
      y: Number(origin.y.toFixed(2)),
      z: Number(origin.z.toFixed(2)),
    },
    to: {
      x: Number(trace.point.x.toFixed(2)),
      y: Number(trace.point.y.toFixed(2)),
      z: Number(trace.point.z.toFixed(2)),
    },
    targetId: target?.userData.id ?? null,
    enemyId: bandit?.userData.id ?? null,
    railroadGuardId: railroadGuard?.userData.id ?? null,
    usedCrosshairRay: true,
    posture: state.mounted ? "mounted" : "on-foot",
    aimElevationDegrees: Number(
      THREE.MathUtils.radToDeg(state.aimElevation).toFixed(1),
    ),
    weaponId: definition.id,
    weaponName: definition.name,
    damage,
    distance: Number(shotDistance.toFixed(2)),
    maxRange: definition.range,
    pellets: definition.id === "shotgun" ? 5 : 1,
    deadEye,
  };

  if (target) {
    target.userData.hp -= damage;
    target.userData.flash = 0.18;
    target.userData.board.material.emissive.setHex(0xd45c2b);
    target.userData.board.material.emissiveIntensity = 1.8;
    state.hits += 1;
    state.score += 100;
    createShotLine(origin, trace.point, true);

    if (target.userData.hp <= 0) {
      target.userData.active = false;
      target.userData.fall = 0.001;
      showToast(`木靶击倒 · ${state.score} 分`);
    }
  } else if (bandit) {
    bandit.userData.hp -= damage;
    bandit.userData.flash = 0.16;
    bandit.userData.flashMesh.material.emissive.setHex(0xb72f1f);
    bandit.userData.flashMesh.material.emissiveIntensity = 1.7;
    state.hits += 1;
    state.score += bandit.userData.leader ? 150 : 75;
    createShotLine(origin, trace.point, true);
    if (state.stage === "track") {
      state.stage = "combat";
      showToast("营地惊动 · 消灭黑松岭匪徒");
    }
    if (bandit.userData.hp <= 0) {
      bandit.userData.active = false;
      bandit.userData.mode = "down";
      bandit.userData.death = 0.001;
      showToast(
        bandit.userData.leader
          ? "逃犯头目倒下了"
          : `击倒${bandit.userData.label}`,
      );
    }
  } else if (railroadGuard) {
    railroadGuard.userData.hp -= damage;
    railroadGuard.userData.flash = 0.16;
    railroadGuard.userData.flashMesh.material.emissive.setHex(0xb72f1f);
    railroadGuard.userData.flashMesh.material.emissiveIntensity = 1.7;
    state.hits += 1;
    state.score += railroadGuard.userData.captain ? 175 : 90;
    createShotLine(origin, trace.point, true);
    if (railroadGuard.userData.hp <= 0) {
      railroadGuard.userData.active = false;
      railroadGuard.userData.mode = "down";
      railroadGuard.userData.death = 0.001;
      showToast(
        railroadGuard.userData.captain
          ? railroadGuard.userData.onRanch
            ? "公司突击队长倒下了"
            : "公司执法官倒下了"
          : `击倒${railroadGuard.userData.label}`,
      );
      if (
        state.stage === "train-ambush" &&
        railroadGuards.every((guard) => !guard.userData.active)
      ) {
        beginMarloweConfrontation();
      }
      if (
        state.stage === "ranch-defense" &&
        ranchRaiders.every((raider) => !raider.userData.active)
      ) {
        beginRanchAftermath();
      }
    }
  } else {
    createShotLine(origin, trace.point, false);
  }

  if (state.ammo === 0 && state.reserveAmmo > 0) {
    showToast(`${definition.capacity === 6 ? "弹巢" : "弹仓"}已空 · 按 R 装填`);
  }
  return true;
}

function fire() {
  if (
    state.mode !== "playing" ||
    state.reloadTimer > 0 ||
    state.weaponCooldown > 0 ||
    state.dialogue ||
    state.deadEyeVolley
  ) {
    return;
  }
  if (state.deadEyeActive) {
    markDeadEyeTarget();
    return;
  }
  if (state.ammo <= 0) {
    showToast("弹药打空了 · 按 R 装填");
    return;
  }
  applyPlayerShot(traceCrosshair(activeWeaponDefinition().range));
}

function deadEyeEntityFromTrace(trace) {
  if (trace.target) {
    return {
      kind: "target",
      id: trace.target.userData.id,
      label: `木靶 ${trace.target.userData.id}`,
      entity: trace.target,
    };
  }
  if (trace.bandit) {
    return {
      kind: "bandit",
      id: trace.bandit.userData.id,
      label: trace.bandit.userData.label,
      entity: trace.bandit,
    };
  }
  if (trace.railroadGuard) {
    return {
      kind: "railroad-guard",
      id: trace.railroadGuard.userData.id,
      label: trace.railroadGuard.userData.label,
      entity: trace.railroadGuard,
    };
  }
  return null;
}

function resolveDeadEyeEntity(mark) {
  if (mark.kind === "target") {
    return targets.find((target) => target.userData.id === mark.id) ?? null;
  }
  if (mark.kind === "bandit") {
    return bandits.find((bandit) => bandit.userData.id === mark.id) ?? null;
  }
  return (
    railroadGuards.find((guard) => guard.userData.id === mark.id) ??
    ranchRaiders.find((raider) => raider.userData.id === mark.id) ??
    null
  );
}

function deadEyePoint(mark) {
  const entity = resolveDeadEyeEntity(mark);
  if (!entity) return null;
  const point = entity.position.clone();
  point.y +=
    (mark.kind === "target" ? 1.7 : 1.48) +
    (mark.slot ?? 0) * 0.34;
  point.x += (mark.slot ?? 0) * 0.16;
  return point;
}

function createDeadEyeMarker(mark) {
  const markerCanvas = document.createElement("canvas");
  markerCanvas.width = 96;
  markerCanvas.height = 96;
  const context = markerCanvas.getContext("2d");
  context.translate(48, 48);
  context.rotate(Math.PI / 4);
  context.fillStyle = "rgba(112, 18, 8, 0.9)";
  context.fillRect(-29, -5, 58, 10);
  context.fillRect(-5, -29, 10, 58);
  context.strokeStyle = "#f0c66f";
  context.lineWidth = 3;
  context.strokeRect(-29, -5, 58, 10);
  context.strokeRect(-5, -29, 10, 58);
  context.rotate(-Math.PI / 4);
  context.fillStyle = "#fff0bd";
  context.font = "bold 23px Georgia";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(String(mark.index), 0, 1);

  const texture = new THREE.CanvasTexture(markerCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    sizeAttenuation: false,
  });
  const marker = new THREE.Sprite(material);
  marker.scale.setScalar(0.075);
  marker.renderOrder = 30;
  scene.add(marker);
  return marker;
}

function removeDeadEyeMarker(mark) {
  if (!mark.marker) return;
  scene.remove(mark.marker);
  mark.marker.material?.map?.dispose();
  mark.marker.material?.dispose();
  mark.marker = null;
}

function clearDeadEyeMarks() {
  deadEyeMarks.forEach(removeDeadEyeMarker);
  deadEyeMarks.length = 0;
}

function updateDeadEyeMarkerPositions() {
  for (const mark of deadEyeMarks) {
    const point = deadEyePoint(mark);
    if (point && mark.marker) mark.marker.position.copy(point);
  }
}

function activateDeadEye() {
  if (
    state.mode !== "playing" ||
    state.dialogue ||
    state.deadEyeActive ||
    state.deadEyeVolley
  ) {
    return false;
  }
  if (state.deadEye < 8) {
    showToast("死亡之眼尚未恢复");
    return false;
  }
  if (state.ammo <= 0) {
    showToast("弹巢空了 · 无法标记目标");
    return false;
  }
  state.deadEyeActive = true;
  state.aiming = true;
  updateCamera(1, true);
  render();
  return true;
}

function markDeadEyeTarget() {
  if (!state.deadEyeActive) return false;
  if (deadEyeMarks.length >= state.ammo) {
    showToast("当前弹巢已全部分配");
    return false;
  }
  if (state.deadEye < 8) {
    showToast("死亡之眼能量不足");
    return false;
  }

  const trace = traceCrosshair();
  const info = deadEyeEntityFromTrace(trace);
  if (!info) {
    showToast("准心中没有可标记目标");
    return false;
  }
  const marksOnEntity = deadEyeMarks.filter(
    (mark) => mark.kind === info.kind && mark.id === info.id,
  ).length;
  if (marksOnEntity >= info.entity.userData.hp) {
    showToast(`${info.label}已分配足够弹药`);
    return false;
  }

  const mark = {
    kind: info.kind,
    id: info.id,
    label: info.label,
    index: deadEyeMarks.length + 1,
    slot: marksOnEntity,
    marker: null,
  };
  mark.marker = createDeadEyeMarker(mark);
  deadEyeMarks.push(mark);
  state.deadEye = Math.max(0, state.deadEye - 8);
  updateDeadEyeMarkerPositions();
  render();
  return true;
}

function finishDeadEyeVolley() {
  state.deadEyeVolley = false;
  state.deadEyeShotTimer = 0;
  state.aiming = rightMouseHeld;
  clearDeadEyeMarks();
}

function releaseDeadEye(execute = true) {
  if (!state.deadEyeActive) return;
  state.deadEyeActive = false;
  if (execute && deadEyeMarks.length > 0) {
    state.deadEyeVolley = true;
    state.deadEyeShotTimer = 0.06;
    state.aiming = true;
    showToast(`死亡之眼 · 锁定 ${deadEyeMarks.length} 处命中点`, 1.3);
    render();
    return;
  }
  finishDeadEyeVolley();
  render();
}

function cancelDeadEye() {
  state.deadEyeActive = false;
  state.deadEyeVolley = false;
  state.deadEyeShotTimer = 0;
  state.aiming = rightMouseHeld;
  clearDeadEyeMarks();
}

function fireDeadEyeMark(mark) {
  const entity = resolveDeadEyeEntity(mark);
  const point = deadEyePoint(mark);
  if (!entity?.userData.active || !point || state.ammo <= 0) return false;
  const trace = {
    point,
    target: mark.kind === "target" ? entity : null,
    bandit: mark.kind === "bandit" ? entity : null,
    railroadGuard: mark.kind === "railroad-guard" ? entity : null,
  };
  return applyPlayerShot(trace, { deadEye: true });
}

function updateDeadEye(dt) {
  if (state.deadEyeActive) {
    state.deadEye = Math.max(0, state.deadEye - dt * 9);
    updateDeadEyeMarkerPositions();
    if (state.deadEye <= 0) releaseDeadEye(true);
    return;
  }

  if (state.deadEyeVolley) {
    state.deadEyeShotTimer -= dt;
    if (state.deadEyeShotTimer <= 0) {
      const mark = deadEyeMarks.shift();
      if (mark) {
        removeDeadEyeMarker(mark);
        fireDeadEyeMark(mark);
        state.deadEyeShotTimer = 0.14;
      }
      if (!deadEyeMarks.length || state.ammo <= 0) finishDeadEyeVolley();
    }
    return;
  }

  state.deadEye = Math.min(100, state.deadEye + dt * 5.5);
}

function reload() {
  const definition = activeWeaponDefinition();
  if (
    state.mode !== "playing" ||
    state.dialogue ||
    state.deadEyeActive ||
    state.deadEyeVolley ||
    state.reloadTimer > 0 ||
    state.ammo === definition.capacity ||
    state.reserveAmmo === 0
  ) {
    return;
  }
  state.reloadTimer = definition.reloadTime;
  showToast(`正在装填${definition.name}……`);
}

function completeReload() {
  const definition = activeWeaponDefinition();
  const needed = definition.capacity - state.ammo;
  const loaded = Math.min(needed, state.reserveAmmo);
  state.ammo += loaded;
  state.reserveAmmo -= loaded;
  persistActiveWeaponAmmo();
  state.reloadTimer = 0;
  showToast(`${definition.name}装填完成`);
}

function createEnemyShotLine(start, end, hit) {
  const geometry = new THREE.BufferGeometry().setFromPoints([start, end]);
  const line = new THREE.Line(
    geometry,
    new THREE.LineBasicMaterial({
      color: hit ? 0xff6b45 : 0xb57552,
      transparent: true,
      opacity: 0.82,
    }),
  );
  line.userData.life = 0.2;
  line.userData.maxLife = 0.2;
  line.userData.initialOpacity = 0.82;
  scene.add(line);
  transientEffects.push(line);

  const flash = new THREE.PointLight(0xff6338, 5.5, 6, 2);
  flash.position.copy(start);
  flash.userData.life = 0.07;
  flash.userData.maxLife = 0.07;
  scene.add(flash);
  transientEffects.push(flash);
}

function resetBandits(visible = false) {
  bandits.forEach((bandit, index) => {
    bandit.visible = visible;
    bandit.userData.hp = bandit.userData.maxHp;
    bandit.userData.active = true;
    bandit.userData.mode = visible ? "patrol" : "hidden";
    bandit.userData.shootCooldown = 1.35 + index * 0.58;
    bandit.userData.flash = 0;
    bandit.userData.death = 0;
    bandit.position.set(
      bandit.userData.home.x,
      terrainHeight(bandit.userData.home.x, bandit.userData.home.z),
      bandit.userData.home.z,
    );
    bandit.rotation.set(0, 0, 0);
    bandit.userData.parts.body.position.y = 0;
    bandit.userData.flashMesh.material.emissive.setHex(0x000000);
    bandit.userData.flashMesh.material.emissiveIntensity = 1;
  });
}

function resetRailroadGuards(visible = false) {
  railroadGuards.forEach((guard, index) => {
    guard.visible = visible;
    guard.userData.hp = guard.userData.maxHp;
    guard.userData.active = true;
    guard.userData.mode = visible ? "combat" : "hidden";
    guard.userData.shootCooldown = 1.05 + index * 0.62;
    guard.userData.flash = 0;
    guard.userData.death = 0;
    guard.position.set(
      guard.userData.home.x,
      guard.userData.onTrain
        ? TRAIN_DECK_Y
        : terrainHeight(guard.userData.home.x, guard.userData.home.z),
      guard.userData.home.z,
    );
    guard.rotation.set(0, 0, 0);
    guard.userData.parts.body.position.y = 0;
    guard.userData.flashMesh.material.emissive.setHex(0x000000);
    guard.userData.flashMesh.material.emissiveIntensity = 1;
  });
}

function resetRanchRaiders(visible = false) {
  ranchRaiders.forEach((raider, index) => {
    raider.visible = visible;
    raider.userData.hp = raider.userData.maxHp;
    raider.userData.active = true;
    raider.userData.mode = visible ? "combat" : "hidden";
    raider.userData.shootCooldown = 1.3 + index * 0.58;
    raider.userData.flash = 0;
    raider.userData.death = 0;
    raider.position.set(
      raider.userData.home.x,
      terrainHeight(raider.userData.home.x, raider.userData.home.z),
      raider.userData.home.z,
    );
    raider.rotation.set(0, 0, 0);
    raider.userData.parts.body.position.y = 0;
    raider.userData.flashMesh.material.emissive.setHex(0x000000);
    raider.userData.flashMesh.material.emissiveIntensity = 1;
  });
}

function damagePlayer(amount, sourceLabel) {
  if (state.mode !== "playing") return;
  state.health = Math.max(0, state.health - amount);
  state.damageFlash = 1;
  showToast(`${sourceLabel}击中你 · 生命 -${amount}`, 1.15);
  if (state.health > 0) return;

  state.deaths += 1;
  state.health = 100;
  state.stamina = 100;
  cancelDeadEye();
  state.damageFlash = 0;
  state.aiming = false;
  state.mounted = false;
  state.speed = 0;
  state.bountyProof = false;
  if (state.stage === "train-ambush") {
    state.playerPosition.copy(trainCheckpointPosition);
    state.horsePosition.set(
      trainCheckpointPosition.x + 6,
      0,
      trainCheckpointPosition.z + 4,
    );
    setPlayerToSurface();
    setRootToTerrain(horse, state.horsePosition);
    resetRailroadGuards(true);
    updateCamera(1, true);
    showToast("你被击倒了 · 在17号邮件车内重新站稳", 3);
    return;
  }
  if (state.stage === "ranch-defense") {
    state.trainBoarded = false;
    state.playerPosition.copy(ranchCheckpointPosition);
    state.horsePosition.set(
      ranchCheckpointPosition.x + 4.5,
      0,
      ranchCheckpointPosition.z + 2.5,
    );
    setPlayerToSurface();
    setRootToTerrain(horse, state.horsePosition);
    resetRanchRaiders(true);
    updateCamera(1, true);
    showToast("你被击倒了 · 在石楠牧场防线重新集结", 3);
    return;
  }
  state.stage = "track";
  state.playerPosition.copy(campApproachPosition);
  state.horsePosition.set(
    campApproachPosition.x + 3,
    0,
    campApproachPosition.z + 2,
  );
    setPlayerToSurface();
  setRootToTerrain(horse, state.horsePosition);
  resetBandits(true);
  updateCamera(1, true);
  showToast("你被击倒了 · 在黑松岭外重新集结", 3);
}

function updateBandits(dt) {
  const playerPosition = currentPosition();
  const sheriffParts = bountyMissionWorld.sheriff.userData.parts;
  sheriffParts.body.position.y = Math.sin(state.elapsed * 1.2) * 0.012;
  sheriffParts.head.rotation.y = Math.sin(state.elapsed * 0.42) * 0.1;
  sheriffParts.leftArmPivot.rotation.x =
    Math.sin(state.elapsed * 0.65) * 0.025;
  sheriffParts.badge.rotation.y = Math.sin(state.elapsed * 0.9) * 0.12;
  const missionStarted = [
    "track",
    "combat",
    "loot",
    "return-bounty",
    "mission-complete",
  ].includes(state.stage);

  for (const bandit of bandits) {
    if (!missionStarted) {
      bandit.visible = false;
      continue;
    }
    bandit.visible = true;

    if (bandit.userData.flash > 0) {
      bandit.userData.flash -= dt;
      if (bandit.userData.flash <= 0) {
        bandit.userData.flashMesh.material.emissive.setHex(0x000000);
        bandit.userData.flashMesh.material.emissiveIntensity = 1;
      }
    }

    if (!bandit.userData.active) {
      bandit.userData.death += dt;
      bandit.rotation.z = Math.min(Math.PI / 2, bandit.userData.death * 3.4);
      bandit.position.y =
        terrainHeight(bandit.position.x, bandit.position.z) +
        Math.max(0, 0.06 - bandit.userData.death * 0.08);
      continue;
    }

    const toPlayer = new THREE.Vector3(
      playerPosition.x - bandit.position.x,
      0,
      playerPosition.z - bandit.position.z,
    );
    const distance = toPlayer.length();
    if (state.stage === "track" && distance < 22) {
      state.stage = "combat";
      showToast("你被发现了 · 黑松岭匪徒开始还击", 2.4);
    }

    let movementSpeed = 0;
    if (state.stage === "combat") {
      bandit.userData.mode = "combat";
      toPlayer.normalize();
      const strafe = new THREE.Vector3(toPlayer.z, 0, -toPlayer.x)
        .multiplyScalar(Math.sin(state.elapsed * 0.85 + bandit.userData.id) * 0.48);
      const advance = distance > 11 ? 0.8 : distance < 6 ? -0.45 : 0;
      const movement = toPlayer.clone().multiplyScalar(advance).add(strafe);
      movementSpeed = movement.length();
      if (movementSpeed > 0.01) {
        movement.normalize();
        const nextX = bandit.position.x + movement.x * dt * 1.15;
        const nextZ = bandit.position.z + movement.z * dt * 1.15;
        if (
          Math.hypot(
            nextX - outlawCampPosition.x,
            nextZ - outlawCampPosition.z,
          ) < 10
        ) {
          bandit.position.x = nextX;
          bandit.position.z = nextZ;
        }
      }
      bandit.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
      bandit.userData.shootCooldown -= dt;
      if (distance < 27 && bandit.userData.shootCooldown <= 0) {
        bandit.userData.shootCooldown =
          (bandit.userData.leader ? 1.9 : 2.55) + bandit.userData.id * 0.16;
        const origin = bandit.position.clone();
        origin.y = terrainHeight(origin.x, origin.z) + 1.58;
        const endpoint = playerPosition.clone();
        endpoint.y =
          terrainHeight(endpoint.x, endpoint.z) + (state.mounted ? 2.15 : 1.15);
        const accuracyWave = Math.sin(
          state.elapsed * 2.35 + bandit.userData.id * 1.77,
        );
        const hit = accuracyWave > (state.mounted ? -0.05 : -0.28);
        if (!hit) {
          const missRight = new THREE.Vector3(toPlayer.z, 0, -toPlayer.x);
          endpoint.addScaledVector(
            missRight,
            1.4 + (bandit.userData.id % 2) * 0.65,
          );
          endpoint.y += 0.8;
        }
        gameAudio.playGunshot({ enemy: true, distance });
        createEnemyShotLine(origin, endpoint, hit);
        if (hit) {
          damagePlayer(
            bandit.userData.leader ? 13 : 8,
            bandit.userData.label,
          );
        }
      }
    } else if (state.stage === "track") {
      bandit.userData.mode = "patrol";
      const home = bandit.userData.home;
      const patrolAngle = state.elapsed * 0.24 + bandit.userData.id * 1.9;
      const patrolX = home.x + Math.sin(patrolAngle) * 1.15;
      const patrolZ = home.z + Math.cos(patrolAngle) * 0.8;
      const dx = patrolX - bandit.position.x;
      const dz = patrolZ - bandit.position.z;
      movementSpeed = Math.hypot(dx, dz) * 1.1;
      bandit.position.x += dx * Math.min(1, dt * 1.6);
      bandit.position.z += dz * Math.min(1, dt * 1.6);
      bandit.rotation.y = Math.atan2(dx, dz);
    }

    bandit.position.y = terrainHeight(bandit.position.x, bandit.position.z);
    const parts = bandit.userData.parts;
    const stride = Math.sin(state.elapsed * 7 + bandit.userData.id) *
      Math.min(0.48, movementSpeed * 0.38);
    parts.leftLegPivot.rotation.x = stride;
    parts.rightLegPivot.rotation.x = -stride;
    parts.leftArmPivot.rotation.x = bandit.userData.mode === "combat" ? -0.92 : -stride * 0.35;
    parts.rightArmPivot.rotation.x = bandit.userData.mode === "combat" ? -1.08 : stride * 0.35;
  }

  if (
    (state.stage === "combat" || state.stage === "track") &&
    bandits.every((bandit) => !bandit.userData.active)
  ) {
    state.stage = "loot";
    showToast("营地已肃清 · 搜取首领的悬赏信物", 3);
  }

  const fire = bountyMissionWorld.outlawCamp.userData;
  fire.ember.scale.setScalar(0.9 + Math.sin(state.elapsed * 12.4) * 0.12);
  fire.light.intensity = 2.1 + Math.sin(state.elapsed * 8.6) * 0.42;
}

function beginMarloweConfrontation() {
  state.stage = "confront-m";
  state.cameraYaw = 0;
  state.cameraPitch = 0.3;
  state.aimElevation = 0;
  state.aiming = false;
  rightMouseHeld = false;
  updateChapterThreeWorld(0);
  showToast("红袖章守卫已清除 · 沿车厢前往专用车与代号 M 对质", 4);
}

function updateRailroadGuards(dt) {
  const playerPosition = currentPosition();
  const guardsRevealed = [
    "train-ambush",
    "confront-m",
    "chapter-three-complete",
  ].includes(state.stage);

  for (const guard of railroadGuards) {
    guard.visible = guardsRevealed;
    if (!guardsRevealed) continue;

    if (guard.userData.flash > 0) {
      guard.userData.flash -= dt;
      if (guard.userData.flash <= 0) {
        guard.userData.flashMesh.material.emissive.setHex(0x000000);
        guard.userData.flashMesh.material.emissiveIntensity = 1;
      }
    }

    if (!guard.userData.active) {
      guard.userData.death += dt;
      guard.rotation.z = Math.min(
        Math.PI / 2,
        guard.userData.death * 3.5,
      );
      guard.position.y =
        TRAIN_DECK_Y +
        Math.max(0, 0.05 - guard.userData.death * 0.08);
      continue;
    }

    const toPlayer = new THREE.Vector3(
      playerPosition.x - guard.position.x,
      0,
      playerPosition.z - guard.position.z,
    );
    const distance = toPlayer.length();
    let movementSpeed = 0;
    if (state.stage === "train-ambush") {
      guard.userData.mode = "combat";
      toPlayer.normalize();
      const strafe = new THREE.Vector3(toPlayer.z, 0, -toPlayer.x)
        .multiplyScalar(
          Math.sin(state.elapsed * 0.9 + guard.userData.id * 1.6) * 0.42,
        );
      const advance = distance > 10 ? 0.7 : distance < 5.5 ? -0.38 : 0;
      const movement = toPlayer.clone().multiplyScalar(advance).add(strafe);
      movementSpeed = movement.length();
      if (movementSpeed > 0.01) {
        movement.normalize();
        const nextX = THREE.MathUtils.clamp(
          guard.position.x + movement.x * dt * 1.05,
          TRAIN_DECK_BOUNDS.minX + 0.55,
          TRAIN_DECK_BOUNDS.maxX - 0.55,
        );
        const nextZ = THREE.MathUtils.clamp(
          guard.position.z + movement.z * dt * 1.05,
          TRAIN_DECK_BOUNDS.minZ + 0.42,
          TRAIN_DECK_BOUNDS.maxZ - 0.42,
        );
        guard.position.x = nextX;
        guard.position.z = nextZ;
      }
      guard.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
      guard.userData.shootCooldown -= dt;
      if (distance < 28 && guard.userData.shootCooldown <= 0) {
        guard.userData.shootCooldown =
          (guard.userData.captain ? 1.85 : 2.45) +
          guard.userData.id * 0.18;
        const origin = guard.position.clone();
        origin.y = TRAIN_DECK_Y + 1.52;
        const endpoint = playerPosition.clone();
        endpoint.y = playerGroundHeight(endpoint) + 1.15;
        const accuracyWave = Math.sin(
          state.elapsed * 2.28 + guard.userData.id * 1.84,
        );
        const hit = accuracyWave > -0.12;
        if (!hit) {
          const missRight = new THREE.Vector3(toPlayer.z, 0, -toPlayer.x);
          endpoint.addScaledVector(
            missRight,
            1.25 + guard.userData.id * 0.28,
          );
          endpoint.y += 0.65;
        }
        gameAudio.playGunshot({ enemy: true, distance });
        createEnemyShotLine(origin, endpoint, hit);
        if (hit) {
          damagePlayer(
            guard.userData.captain ? 14 : 9,
            guard.userData.label,
          );
        }
      }
    }

    guard.position.y = TRAIN_DECK_Y;
    const parts = guard.userData.parts;
    const stride =
      Math.sin(state.elapsed * 7.2 + guard.userData.id) *
      Math.min(0.45, movementSpeed * 0.4);
    parts.leftLegPivot.rotation.x = stride;
    parts.rightLegPivot.rotation.x = -stride;
    parts.leftArmPivot.rotation.x =
      state.stage === "train-ambush" ? -0.88 : -stride * 0.3;
    parts.rightArmPivot.rotation.x =
      state.stage === "train-ambush" ? -1.04 : stride * 0.3;
  }

  if (
    state.stage === "train-ambush" &&
    railroadGuards.every((guard) => !guard.userData.active)
  ) {
    beginMarloweConfrontation();
  }
}

function beginRanchAftermath() {
  if (state.stage !== "ranch-defense") return;
  state.stage = "ranch-aftermath";
  state.aiming = false;
  rightMouseHeld = false;
  state.cameraYaw = 0;
  state.cameraPitch = 0.32;
  updateChapterFourWorld(0);
  showToast("牧场防线守住了 · 与露丝和莫罗商议下一步", 4);
}

function completeChapterFour(decision) {
  state.marloweDecision = decision;
  state.chapterFourComplete = true;
  state.stage = "chapter-four-complete";
  state.money += 60;
  updateChapterFourWorld(0);
  updateObjective();
  showToast(
    decision === "witness"
      ? "第四章完成 · 莫罗将赴州首府作证 · 获得 $60"
      : "第四章完成 · 莫罗已移交贝尔警长 · 获得 $60",
    5,
  );
}

function updateRanchRaiders(dt) {
  const raidersVisible = [
    "ranch-defense",
    "ranch-aftermath",
    "marlowe-choice",
    "chapter-four-complete",
  ].includes(state.stage);
  const playerPosition = currentPosition();

  for (const raider of ranchRaiders) {
    raider.visible = raidersVisible;
    if (!raidersVisible) continue;

    if (raider.userData.flash > 0) {
      raider.userData.flash -= dt;
      if (raider.userData.flash <= 0) {
        raider.userData.flashMesh.material.emissive.setHex(0x000000);
        raider.userData.flashMesh.material.emissiveIntensity = 1;
      }
    }

    if (!raider.userData.active) {
      raider.userData.death += dt;
      raider.rotation.z = Math.min(
        Math.PI / 2,
        raider.userData.death * 3.5,
      );
      raider.position.y =
        terrainHeight(raider.position.x, raider.position.z) +
        Math.max(0, 0.05 - raider.userData.death * 0.08);
      continue;
    }

    let movementSpeed = 0;
    if (state.stage === "ranch-defense") {
      raider.userData.mode = "combat";
      const toPlayer = new THREE.Vector3(
        playerPosition.x - raider.position.x,
        0,
        playerPosition.z - raider.position.z,
      );
      const distance = toPlayer.length();
      toPlayer.normalize();
      const strafe = new THREE.Vector3(toPlayer.z, 0, -toPlayer.x)
        .multiplyScalar(
          Math.sin(state.elapsed * 0.82 + raider.userData.id) * 0.46,
        );
      const advance = distance > 10.5 ? 0.82 : distance < 6 ? -0.42 : 0;
      const movement = toPlayer.clone().multiplyScalar(advance).add(strafe);
      movementSpeed = movement.length();
      if (movementSpeed > 0.01) {
        movement.normalize();
        const nextX = raider.position.x + movement.x * dt * 1.12;
        const nextZ = raider.position.z + movement.z * dt * 1.12;
        if (
          Math.hypot(
            nextX - ranchDefenseCenter.x,
            nextZ - ranchDefenseCenter.z,
          ) < 22
        ) {
          raider.position.x = nextX;
          raider.position.z = nextZ;
        }
      }
      raider.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
      raider.userData.shootCooldown -= dt;
      if (distance < 29 && raider.userData.shootCooldown <= 0) {
        raider.userData.shootCooldown =
          (raider.userData.captain ? 1.85 : 2.5) +
          (raider.userData.id - 100) * 0.13;
        const origin = raider.position.clone();
        origin.y = terrainHeight(origin.x, origin.z) + 1.55;
        const endpoint = playerPosition.clone();
        endpoint.y =
          terrainHeight(endpoint.x, endpoint.z) +
          (state.mounted ? 2.15 : 1.15);
        const accuracyWave = Math.sin(
          state.elapsed * 2.2 + raider.userData.id * 1.71,
        );
        const hit = accuracyWave > (state.mounted ? -0.02 : -0.22);
        if (!hit) {
          const missRight = new THREE.Vector3(toPlayer.z, 0, -toPlayer.x);
          endpoint.addScaledVector(
            missRight,
            1.35 + (raider.userData.id % 2) * 0.62,
          );
          endpoint.y += 0.72;
        }
        gameAudio.playGunshot({ enemy: true, distance });
        createEnemyShotLine(origin, endpoint, hit);
        if (hit) {
          damagePlayer(
            raider.userData.captain ? 14 : 9,
            raider.userData.label,
          );
        }
      }
    }

    raider.position.y = terrainHeight(raider.position.x, raider.position.z);
    const parts = raider.userData.parts;
    const stride =
      Math.sin(state.elapsed * 7.1 + raider.userData.id) *
      Math.min(0.45, movementSpeed * 0.4);
    parts.leftLegPivot.rotation.x = stride;
    parts.rightLegPivot.rotation.x = -stride;
    parts.leftArmPivot.rotation.x =
      state.stage === "ranch-defense" ? -0.9 : -stride * 0.3;
    parts.rightArmPivot.rotation.x =
      state.stage === "ranch-defense" ? -1.05 : stride * 0.3;
  }

  if (
    state.stage === "ranch-defense" &&
    ranchRaiders.every((raider) => !raider.userData.active)
  ) {
    beginRanchAftermath();
  }
}

function updateChapterFourWorld(dt) {
  const chapterVisible =
    state.chapterFourStarted ||
    [
      "chapter-four-ride",
      "ranch-defense",
      "ranch-aftermath",
      "marlowe-choice",
      "chapter-four-complete",
    ].includes(state.stage);
  const defensesVisible =
    state.deedsDelivered ||
    [
      "ranch-defense",
      "ranch-aftermath",
      "marlowe-choice",
      "chapter-four-complete",
    ].includes(state.stage);
  const marloweVisible = [
    "ranch-aftermath",
    "marlowe-choice",
    "chapter-four-complete",
  ].includes(state.stage);

  chapterFourWorld.ruth.visible = chapterVisible;
  chapterFourWorld.deedTable.visible = chapterVisible;
  chapterFourWorld.barricades.visible = defensesVisible;
  chapterFourWorld.ranchMarlowe.visible = marloweVisible;
  chapterFourWorld.witnessChoice.visible = state.stage === "marlowe-choice";
  chapterFourWorld.custodyChoice.visible = state.stage === "marlowe-choice";
  if (heatherRanchRegionLabel) {
    heatherRanchRegionLabel.visible = !chapterVisible;
  }

  if (chapterVisible) {
    const ruthParts = chapterFourWorld.ruth.userData.parts;
    ruthParts.body.position.y = Math.sin(state.elapsed * 1.3) * 0.012;
    ruthParts.head.rotation.y = Math.sin(state.elapsed * 0.5) * 0.1;
    ruthParts.rifle.rotation.z =
      -0.2 + Math.sin(state.elapsed * 0.62) * 0.018;
    chapterFourWorld.deedTable.userData.light.intensity =
      1.8 + Math.sin(state.elapsed * 2.7) * 0.22;
  }
  if (defensesVisible) {
    const defenseParts = chapterFourWorld.barricades.userData;
    defenseParts.warningLight.intensity =
      2.7 + Math.sin(state.elapsed * 4.2) * 0.45;
    defenseParts.bell.rotation.z =
      Math.PI +
      Math.sin(state.elapsed * 2.6) *
        (state.stage === "ranch-defense" ? 0.12 : 0.02);
  }
  if (marloweVisible) {
    const parts = chapterFourWorld.ranchMarlowe.userData.parts;
    parts.body.position.y = Math.sin(state.elapsed * 1.18) * 0.01;
    parts.head.rotation.y = Math.sin(state.elapsed * 0.45) * 0.08;
  }
  if (state.stage === "marlowe-choice") {
    for (const choice of [
      chapterFourWorld.witnessChoice,
      chapterFourWorld.custodyChoice,
    ]) {
      choice.userData.light.intensity =
        2.3 + Math.sin(state.elapsed * 3.4 + choice.position.x) * 0.32;
      choice.userData.label.position.y =
        1.75 + Math.sin(state.elapsed * 2.2 + choice.position.x) * 0.05;
    }
  }

  if (dt > 0 && state.dialogue) state.speed = Math.max(0, state.speed - dt * 8);
}

function updateChapterThreeWorld(dt) {
  const chapterThreeVisible =
    state.chapterTwoComplete ||
    state.chapterThreeStarted ||
    [
      "board-midnight-train",
      "search-mail-car",
      "train-ambush",
      "confront-m",
      "chapter-three-complete",
    ].includes(state.stage);
  const manifestVisible =
    state.trainBoarded &&
    [
      "search-mail-car",
      "train-ambush",
      "confront-m",
      "chapter-three-complete",
      "chapter-four-ride",
    ].includes(state.stage);
  const marloweVisible = [
    "confront-m",
    "chapter-three-complete",
    "chapter-four-ride",
  ].includes(state.stage);

  chapterThreeWorld.train.visible = chapterThreeVisible;
  chapterThreeWorld.manifest.visible = manifestVisible;
  chapterThreeWorld.marlowe.visible = marloweVisible;
  chapterThreeWorld.deedCase.visible = marloweVisible;

  if (chapterThreeVisible) {
    const trainParts = chapterThreeWorld.train.userData.parts;
    trainParts.wheels.forEach((wheel, index) => {
      wheel.rotation.y += dt * (index % 2 === 0 ? 0.6 : -0.6);
    });
    trainParts.steam.forEach((puff, index) => {
      puff.position.y =
        3.85 +
        index * 0.46 +
        Math.sin(state.elapsed * 0.7 + index * 0.8) * 0.16;
      puff.position.x =
        11 -
        index * 0.34 +
        Math.sin(state.elapsed * 0.42 + index) * 0.09;
      puff.material.opacity =
        0.34 + Math.sin(state.elapsed * 0.58 + index * 0.9) * 0.08;
    });
    chapterThreeWorld.train.position.y =
      terrainHeight(midnightTrainPosition.x, midnightTrainPosition.z) + 0.06;
    trainParts.cabinLight.intensity =
      2.25 + Math.sin(state.elapsed * 3.1) * 0.25;
    trainParts.officeLight.intensity =
      2 + Math.sin(state.elapsed * 2.7 + 1) * 0.22;
  }
  if (manifestVisible) {
    const manifest = chapterThreeWorld.manifest.userData;
    manifest.ledger.rotation.z =
      0.04 + Math.sin(state.elapsed * 1.4) * 0.018;
    manifest.light.intensity =
      1.45 + Math.sin(state.elapsed * 2.8) * 0.2;
  }
  if (marloweVisible) {
    const parts = chapterThreeWorld.marlowe.userData.parts;
    parts.body.position.y = Math.sin(state.elapsed * 1.25) * 0.012;
    parts.head.rotation.y = Math.sin(state.elapsed * 0.48) * 0.09;
    parts.monocle.rotation.z = Math.sin(state.elapsed * 0.65) * 0.025;
    chapterThreeWorld.deedCase.userData.light.intensity =
      1.85 + Math.sin(state.elapsed * 2.4) * 0.25;
  }
}

function acceptBounty() {
  state.stage = "track";
  state.bountyProof = false;
  resetBandits(true);
  showToast("已接悬赏《黑松岭逃犯》· 前往西北营地", 3.2);
}

function lootBountyLeader() {
  state.bountyProof = true;
  state.money += 12;
  addReserveAmmo("revolver", 6);
  state.stage = "return-bounty";
  showToast("取得首领徽章 · 搜得 $12 与 6 发子弹", 3);
}

function currentDialogueLine() {
  if (!state.dialogue) return null;
  return STORY_DIALOGUES[state.dialogue.id]?.[state.dialogue.index] ?? null;
}

function beginDialogue(id) {
  const lines = STORY_DIALOGUES[id];
  if (!lines?.length || state.dialogue) return;
  cancelDeadEye();
  state.dialogue = { id, index: 0 };
  state.aiming = false;
  state.speed = 0;
  keys.clear();
  if (document.pointerLockElement) document.exitPointerLock();
  render();
}

function finishDialogue(id) {
  state.dialogue = null;
  if (id === "bountyBriefing") {
    acceptBounty();
  } else if (id === "bountyTurnIn") {
    turnInBounty();
  } else if (id === "informant") {
    state.stage = "search-telegraph";
    showToast("新线索 · 搜查铁路工棚西侧的电线杆", 3.4);
  } else if (id === "telegram") {
    state.storyClue = true;
    state.stage = "inspect-bridge";
    showToast("取得铁路密电 · 赶往旧桥调查“清场”", 3.4);
  } else if (id === "bridge") {
    state.bridgeEvidence = true;
    state.chapterTwoComplete = true;
    state.chapterThreeStarted = true;
    state.stage = "board-midnight-train";
    showToast("第二章完成 · 第三章《午夜列车》已开启", 5);
  } else if (id === "trainBoarding") {
    boardMidnightTrain();
  } else if (id === "trainManifest") {
    state.trainManifest = true;
    state.stage = "train-ambush";
    resetRailroadGuards(true);
    showToast("清场名单已取得 · 红袖章守卫封锁了列车", 3.8);
  } else if (id === "marlowe") {
    state.secondDeedBook = true;
    state.chapterThreeComplete = true;
    state.chapterFourStarted = true;
    state.stage = "chapter-four-ride";
    state.money += 40;
    showToast("第三章完成 · 第四章《铁路战争》开启 · 将地契送往石楠牧场", 5);
  } else if (id === "ranchBriefing") {
    state.deedsDelivered = true;
    state.stage = "ranch-defense";
    state.health = 100;
    replenishOwnedWeapons();
    state.playerPosition.copy(ranchCheckpointPosition);
    state.horsePosition.set(11, 0, -98.4);
    state.cameraYaw = Math.PI;
    state.heading = 0;
    setRootToTerrain(player, state.playerPosition);
    setRootToTerrain(horse, state.horsePosition);
    resetRanchRaiders(true);
    updateCamera(1, true);
    showToast("铁路突击队逼近 · 守住石楠牧场南侧防线", 4);
  } else if (id === "ranchAftermath") {
    state.stage = "marlowe-choice";
    showToast("决定莫罗的去向 · 靠近两份方案之一按 E", 4);
  } else if (id === "marloweWitness") {
    completeChapterFour("witness");
  } else if (id === "marloweCustody") {
    completeChapterFour("custody");
  }
  updateStoryWorld(0);
  updateChapterThreeWorld(0);
  updateChapterFourWorld(0);
  updateObjective();
  render();
}

function advanceDialogue() {
  if (!state.dialogue) return;
  const lines = STORY_DIALOGUES[state.dialogue.id];
  if (state.dialogue.index < lines.length - 1) {
    state.dialogue.index += 1;
    render();
    return;
  }
  finishDialogue(state.dialogue.id);
}

function turnInBounty() {
  if (!state.bountyProof) return;
  state.money += 75;
  state.bountyProof = false;
  state.bountyComplete = true;
  state.stage = "meet-informant";
  updateStoryWorld(0);
  showToast("悬赏完成 · 获得 $75 · 徽章背面刻着铁路公司的黄铜蛇", 5);
}

function boardMidnightTrain() {
  state.chapterThreeStarted = true;
  state.trainBoarded = true;
  state.mounted = false;
  state.stage = "search-mail-car";
  state.playerPosition.copy(trainCheckpointPosition);
  state.horsePosition.set(
    trainBoardPosition.x + 5.2,
    0,
    trainBoardPosition.z + 3.8,
  );
  state.cameraYaw = 0;
  state.heading = -Math.PI / 2;
  setPlayerToSurface();
  setRootToTerrain(horse, state.horsePosition);
  gameAudio.playTrainWhistle?.();
  updateCamera(1, true);
  showToast("已进入17号邮件车 · 靠近登车门按 E 可下车", 4.5);
}

function leaveMidnightTrain() {
  if (!state.trainBoarded || !TRAIN_INTERIOR_STAGES.has(state.stage)) return;
  if (state.stage === "train-ambush") {
    showToast("红袖章守卫封锁了车门 · 先结束战斗", 2.8);
    return;
  }

  cancelDeadEye();
  state.trainBoarded = false;
  state.mounted = false;
  state.speed = 0;
  state.jumpOffset = 0;
  state.verticalVelocity = 0;
  state.onGround = true;
  state.playerPosition.set(
    trainBoardPosition.x,
    0,
    trainBoardPosition.z + 0.9,
  );
  state.cameraYaw = 0;
  state.heading = Math.PI;
  setRootToTerrain(player, state.playerPosition);
  updateChapterThreeWorld(0);
  updateObjective();
  updateCamera(1, true);
  saveProgress();
  showToast("已下火车 · 靠近踏板按 E 可重新登车", 3.5);
}

function reboardMidnightTrain() {
  if (
    state.trainBoarded ||
    !TRAIN_INTERIOR_STAGES.has(state.stage)
  ) {
    return;
  }

  state.chapterThreeStarted = true;
  state.trainBoarded = true;
  state.mounted = false;
  state.speed = 0;
  state.jumpOffset = 0;
  state.verticalVelocity = 0;
  state.onGround = true;
  state.playerPosition.copy(trainCheckpointPosition);
  state.cameraYaw = 0;
  state.heading = -Math.PI / 2;
  setPlayerToSurface();
  updateChapterThreeWorld(0);
  updateObjective();
  updateCamera(1, true);
  saveProgress();
  showToast("已重新登上17号邮件车 · 当前任务进度已保留", 3.2);
}

function updateStoryWorld(dt) {
  const chapterStarted = state.bountyComplete;
  const telegramRevealed =
    state.storyClue ||
    state.bridgeEvidence ||
    ["search-telegraph", "inspect-bridge"].includes(state.stage);
  const bridgeRevealed =
    state.bridgeEvidence || state.stage === "inspect-bridge";

  storyWorld.informant.visible = chapterStarted;
  storyWorld.lineman.visible = telegramRevealed;
  storyWorld.telegraphClue.visible = telegramRevealed;
  storyWorld.bridgeEvidence.visible = bridgeRevealed;

  if (chapterStarted) {
    const parts = storyWorld.informant.userData.parts;
    parts.body.position.y = Math.sin(state.elapsed * 1.45) * 0.012;
    parts.head.rotation.y = Math.sin(state.elapsed * 0.55) * 0.11;
    parts.hatBrim.rotation.z = Math.sin(state.elapsed * 0.38) * 0.018;
  }
  if (telegramRevealed) {
    const linemanParts = storyWorld.lineman.userData.parts;
    linemanParts.torso.scale.y =
      1 + Math.sin(state.elapsed * 1.75) * 0.012;
    linemanParts.head.rotation.y = Math.sin(state.elapsed * 0.46) * 0.08;
    linemanParts.leftArm.rotation.z =
      Math.sin(state.elapsed * 1.1) * 0.018;
    const clue = storyWorld.telegraphClue;
    clue.userData.telegram.rotation.z =
      0.08 + Math.sin(state.elapsed * 2.1) * 0.025;
    clue.userData.light.intensity = 0.95 + Math.sin(state.elapsed * 2.6) * 0.18;
  }
  if (bridgeRevealed) {
    const evidence = storyWorld.bridgeEvidence.userData;
    evidence.light.intensity = 1.4 + Math.sin(state.elapsed * 3.2) * 0.22;
    evidence.ledger.rotation.z =
      0.04 + Math.sin(state.elapsed * 1.4) * 0.018;
  }

  if (dt > 0 && state.dialogue) state.speed = Math.max(0, state.speed - dt * 8);
}

function updateTargets(dt) {
  for (const target of targets) {
    if (target.userData.flash > 0) {
      target.userData.flash -= dt;
      if (target.userData.flash <= 0) {
        target.userData.board.material.emissive.setHex(0x000000);
        target.userData.board.material.emissiveIntensity = 1;
      }
    }
    if (target.userData.fall > 0) {
      target.userData.fall += dt;
      target.rotation.x = -Math.min(Math.PI / 2, target.userData.fall * 2.8);
    }
  }

  if (
    state.stage === "targets" &&
    targets.every((target) => !target.userData.active)
  ) {
    state.stage = "bounty-board";
    showToast("射击训练完成 · 治安官办公室有新的悬赏", 3.2);
  }
}

function updateEffects(dt) {
  state.recoil = Math.max(0, state.recoil - dt * 6.2);
  state.damageFlash = Math.max(0, state.damageFlash - dt * 2.8);
  for (let index = transientEffects.length - 1; index >= 0; index -= 1) {
    const effect = transientEffects[index];
    effect.userData.life -= dt;
    if (effect.userData.velocity) {
      effect.position.addScaledVector(effect.userData.velocity, dt);
    }
    if (effect.userData.growth) {
      effect.scale.multiplyScalar(1 + effect.userData.growth * dt);
    }
    if (effect.material?.opacity !== undefined) {
      const fade = Math.max(
        0,
        effect.userData.life / (effect.userData.maxLife ?? 0.12),
      );
      effect.material.opacity = (effect.userData.initialOpacity ?? 1) * fade;
    }
    if (effect.userData.life <= 0) {
      scene.remove(effect);
      effect.geometry?.dispose();
      effect.material?.dispose();
      transientEffects.splice(index, 1);
    }
  }
}

function updateObjective() {
  const position = currentPosition();
  if (state.stage === "mount") {
    waypoint.position.set(
      state.horsePosition.x,
      terrainHeight(state.horsePosition.x, state.horsePosition.z),
      state.horsePosition.z,
    );
  } else if (state.stage === "ride") {
    waypoint.position.set(townGate.x, terrainHeight(townGate.x, townGate.z), townGate.z);
    if (position.distanceTo(townGate) < 7.5 || position.z < -7) {
      state.stage = "bounty-board";
      showToast("抵达尘水渡口 · 治安官办公室有一张新悬赏");
    }
  } else if (state.stage === "targets") {
    waypoint.position.set(
      rangeMarker.x,
      terrainHeight(rangeMarker.x, rangeMarker.z),
      rangeMarker.z,
    );
  } else if (
    state.stage === "bounty-board" ||
    state.stage === "return-bounty"
  ) {
    waypoint.position.set(
      bountyBoardPosition.x,
      terrainHeight(bountyBoardPosition.x, bountyBoardPosition.z),
      bountyBoardPosition.z,
    );
  } else if (state.stage === "track") {
    waypoint.position.set(
      campApproachPosition.x,
      terrainHeight(campApproachPosition.x, campApproachPosition.z),
      campApproachPosition.z,
    );
  } else if (state.stage === "combat" || state.stage === "loot") {
    waypoint.position.set(
      outlawCampPosition.x,
      terrainHeight(outlawCampPosition.x, outlawCampPosition.z),
      outlawCampPosition.z,
    );
  } else if (state.stage === "meet-informant") {
    waypoint.position.set(
      informantPosition.x,
      terrainHeight(informantPosition.x, informantPosition.z),
      informantPosition.z,
    );
  } else if (state.stage === "search-telegraph") {
    waypoint.position.set(
      telegraphCluePosition.x,
      terrainHeight(telegraphCluePosition.x, telegraphCluePosition.z),
      telegraphCluePosition.z,
    );
  } else if (state.stage === "inspect-bridge") {
    waypoint.position.set(
      bridgeEvidencePosition.x,
      terrainHeight(bridgeEvidencePosition.x, bridgeEvidencePosition.z),
      bridgeEvidencePosition.z,
    );
  } else if (state.stage === "board-midnight-train") {
    waypoint.position.set(
      trainBoardPosition.x,
      terrainHeight(trainBoardPosition.x, trainBoardPosition.z),
      trainBoardPosition.z,
    );
  } else if (state.stage === "search-mail-car") {
    waypoint.position.set(
      trainManifestPosition.x,
      TRAIN_DECK_Y,
      trainManifestPosition.z,
    );
  } else if (state.stage === "train-ambush") {
    const nearestGuard = railroadGuards
      .filter((guard) => guard.userData.active)
      .sort(
        (a, b) =>
          a.position.distanceTo(position) - b.position.distanceTo(position),
      )[0];
    const targetPosition = nearestGuard?.position ?? trainManifestPosition;
    waypoint.position.set(
      targetPosition.x,
      TRAIN_DECK_Y,
      targetPosition.z,
    );
  } else if (state.stage === "confront-m") {
    waypoint.position.set(
      marlowePosition.x,
      TRAIN_DECK_Y,
      marlowePosition.z,
    );
  } else if (state.stage === "chapter-four-ride") {
    const destination = state.trainBoarded
      ? trainExitPosition
      : ranchBriefingPosition;
    waypoint.position.set(
      destination.x,
      state.trainBoarded
        ? TRAIN_DECK_Y
        : terrainHeight(destination.x, destination.z),
      destination.z,
    );
  } else if (state.stage === "ranch-defense") {
    const nearestRaider = ranchRaiders
      .filter((raider) => raider.userData.active)
      .sort(
        (a, b) =>
          a.position.distanceTo(position) - b.position.distanceTo(position),
      )[0];
    const targetPosition = nearestRaider?.position ?? ranchDefenseCenter;
    waypoint.position.set(
      targetPosition.x,
      terrainHeight(targetPosition.x, targetPosition.z),
      targetPosition.z,
    );
  } else if (state.stage === "ranch-aftermath") {
    waypoint.position.set(
      ranchBriefingPosition.x,
      terrainHeight(ranchBriefingPosition.x, ranchBriefingPosition.z),
      ranchBriefingPosition.z,
    );
  } else if (state.stage === "marlowe-choice") {
    waypoint.position.set(
      ranchMarlowePosition.x,
      terrainHeight(ranchMarlowePosition.x, ranchMarlowePosition.z),
      ranchMarlowePosition.z,
    );
  }

  waypoint.visible = ![
    "mission-complete",
    "chapter-three-complete",
    "chapter-four-complete",
  ].includes(state.stage);
  waypoint.userData.diamond.position.y = 2.2 + Math.sin(state.elapsed * 2.2) * 0.18;
  waypoint.userData.ring.rotation.z += 0.002;

  const horseDistance = state.playerPosition.distanceTo(state.horsePosition);
  state.interaction = null;
  if (state.dialogue) return;
  if (!state.mounted && horseDistance < 2.8) {
    state.interaction = "mount";
  } else if (state.mounted && state.speed < 1.2) {
    state.interaction = "dismount";
  }
  if (!state.mounted) {
    const boardDistance = Math.hypot(
      position.x - bountyBoardPosition.x,
      position.z - bountyBoardPosition.z,
    );
    const campDistance = Math.hypot(
      position.x - outlawCampPosition.x,
      position.z - outlawCampPosition.z,
    );
    const informantDistance = Math.hypot(
      position.x - informantPosition.x,
      position.z - informantPosition.z,
    );
    const telegraphDistance = Math.hypot(
      position.x - telegraphCluePosition.x,
      position.z - telegraphCluePosition.z,
    );
    const bridgeEvidenceDistance = Math.hypot(
      position.x - bridgeEvidencePosition.x,
      position.z - bridgeEvidencePosition.z,
    );
    const trainBoardDistance = Math.hypot(
      position.x - trainBoardPosition.x,
      position.z - trainBoardPosition.z,
    );
    const trainExitDistance = Math.hypot(
      position.x - trainExitPosition.x,
      position.z - trainExitPosition.z,
    );
    const trainManifestDistance = Math.hypot(
      position.x - trainManifestPosition.x,
      position.z - trainManifestPosition.z,
    );
    const marloweDistance = Math.hypot(
      position.x - marlowePosition.x,
      position.z - marlowePosition.z,
    );
    const ranchBriefingDistance = Math.hypot(
      position.x - ranchBriefingPosition.x,
      position.z - ranchBriefingPosition.z,
    );
    const witnessChoiceDistance = Math.hypot(
      position.x - witnessChoicePosition.x,
      position.z - witnessChoicePosition.z,
    );
    const custodyChoiceDistance = Math.hypot(
      position.x - custodyChoicePosition.x,
      position.z - custodyChoicePosition.z,
    );
    const gunsmithDistance = Math.hypot(
      position.x - gunsmithPosition.x,
      position.z - gunsmithPosition.z,
    );
    if (state.stage === "bounty-board" && boardDistance < 3.25) {
      state.interaction = "accept-bounty";
    } else if (state.stage === "loot" && campDistance < 4.8) {
      state.interaction = "loot-bounty";
    } else if (state.stage === "return-bounty" && boardDistance < 3.25) {
      state.interaction = "turn-in-bounty";
    } else if (
      state.stage === "meet-informant" &&
      informantDistance < 3.2
    ) {
      state.interaction = "talk-informant";
    } else if (
      state.stage === "search-telegraph" &&
      telegraphDistance < 3.25
    ) {
      state.interaction = "read-telegram";
    } else if (
      state.stage === "inspect-bridge" &&
      bridgeEvidenceDistance < 3.8
    ) {
      state.interaction = "inspect-bridge";
    } else if (
      state.stage === "board-midnight-train" &&
      trainBoardDistance < 4
    ) {
      state.interaction = "board-train";
    } else if (
      !state.trainBoarded &&
      TRAIN_INTERIOR_STAGES.has(state.stage) &&
      trainBoardDistance < 4
    ) {
      state.interaction = "reboard-train";
    } else if (
      state.stage === "search-mail-car" &&
      trainManifestDistance < 3.4
    ) {
      state.interaction = "inspect-manifest";
    } else if (
      state.stage === "confront-m" &&
      marloweDistance < 3.6
    ) {
      state.interaction = "confront-m";
    } else if (
      state.stage === "chapter-four-ride" &&
      !state.trainBoarded &&
      ranchBriefingDistance < 3.8
    ) {
      state.interaction = "deliver-deeds";
    } else if (
      state.stage === "ranch-aftermath" &&
      ranchBriefingDistance < 4
    ) {
      state.interaction = "ranch-aftermath";
    } else if (
      state.stage === "marlowe-choice" &&
      witnessChoiceDistance < 2.7
    ) {
      state.interaction = "choose-witness";
    } else if (
      state.stage === "marlowe-choice" &&
      custodyChoiceDistance < 2.7
    ) {
      state.interaction = "choose-custody";
    }
    if (
      state.trainBoarded &&
      TRAIN_INTERIOR_STAGES.has(state.stage) &&
      trainExitDistance < 1.15
    ) {
      state.interaction =
        state.stage === "train-ambush"
          ? "train-door-locked"
          : "leave-train";
    }
    if (!state.interaction && gunsmithDistance < 3.6) {
      state.interaction = "open-gunsmith";
    }
  }
}

function toggleMount() {
  if (state.mode !== "playing" || state.dialogue) return;
  if (!state.mounted) {
    const distance = state.playerPosition.distanceTo(state.horsePosition);
    if (distance > 3.1) return;
    state.mounted = true;
    state.jumpOffset = 0;
    state.onGround = true;
    state.playerPosition.copy(state.horsePosition);
    state.heading = state.horseHeading;
    gameAudio.playHorseNeigh();
    if (state.stage === "mount") {
      state.stage = "ride";
      showToast("已上马 · 沿主路前往尘水渡口");
    } else {
      showToast("已上马");
    }
    return;
  }

  const right = new THREE.Vector3(
    Math.cos(state.horseHeading),
    0,
    -Math.sin(state.horseHeading),
  ).multiplyScalar(1.65);
  const dismount = state.horsePosition.clone().add(right);
  if (collides(dismount.x, dismount.z, 0.48)) right.multiplyScalar(-1);
  state.playerPosition.copy(state.horsePosition).add(right);
  state.mounted = false;
  state.speed = 0;
  setRootToTerrain(player, state.playerPosition);
  showToast("已下马");
}

function contextualAction() {
  if (state.dialogue) {
    advanceDialogue();
    return;
  }
  if (state.interaction === "mount" || state.interaction === "dismount") {
    toggleMount();
  } else if (state.interaction === "accept-bounty") {
    beginDialogue("bountyBriefing");
  } else if (state.interaction === "loot-bounty") {
    lootBountyLeader();
  } else if (state.interaction === "turn-in-bounty") {
    beginDialogue("bountyTurnIn");
  } else if (state.interaction === "talk-informant") {
    beginDialogue("informant");
  } else if (state.interaction === "read-telegram") {
    beginDialogue("telegram");
  } else if (state.interaction === "inspect-bridge") {
    beginDialogue("bridge");
  } else if (state.interaction === "board-train") {
    beginDialogue("trainBoarding");
  } else if (state.interaction === "reboard-train") {
    reboardMidnightTrain();
  } else if (state.interaction === "leave-train") {
    leaveMidnightTrain();
  } else if (state.interaction === "train-door-locked") {
    showToast("红袖章守卫封锁了车门 · 先结束战斗", 2.8);
  } else if (state.interaction === "inspect-manifest") {
    beginDialogue("trainManifest");
  } else if (state.interaction === "confront-m") {
    beginDialogue("marlowe");
  } else if (state.interaction === "deliver-deeds") {
    beginDialogue("ranchBriefing");
  } else if (state.interaction === "ranch-aftermath") {
    beginDialogue("ranchAftermath");
  } else if (state.interaction === "choose-witness") {
    beginDialogue("marloweWitness");
  } else if (state.interaction === "choose-custody") {
    beginDialogue("marloweCustody");
  } else if (state.interaction === "open-gunsmith") {
    openGunsmith();
  } else if (!state.mounted && state.onGround) {
    state.onGround = false;
    state.verticalVelocity = 5.8;
  }
}

function update(dt) {
  if (state.mode !== "playing") return;
  const safeDt = Math.min(dt, 1 / 20);
  const worldDt = state.deadEyeActive ? safeDt * 0.26 : safeDt;
  updateDeadEye(safeDt);
  state.elapsed += worldDt;
  updatePlayerMovement(worldDt);
  updateCamera(safeDt);
  const audioPosition = currentPosition();
  gameAudio.update({
    playing: true,
    playerX: audioPosition.x,
    playerZ: audioPosition.z,
    tavernX: tavernPosition.x,
    tavernZ: tavernPosition.z,
    speed: state.speed,
    elapsed: state.elapsed,
  });
  updateTargets(worldDt);
  updateBandits(worldDt);
  updateRailroadGuards(worldDt);
  updateRanchRaiders(worldDt);
  updateStoryWorld(worldDt);
  updateChapterThreeWorld(worldDt);
  updateChapterFourWorld(worldDt);
  gunsmithDisplay.userData.merchant.position.y =
    Math.sin(state.elapsed * 1.4) * 0.012;
  gunsmithDisplay.userData.lantern.intensity =
    2.2 + Math.sin(state.elapsed * 3.1) * 0.24;
  updateRegionDiscovery();
  updateEffects(worldDt);
  updateObjective();
  maybeAutoSave(safeDt);
  state.weaponCooldown = Math.max(0, state.weaponCooldown - worldDt);

  if (state.reloadTimer > 0) {
    state.reloadTimer -= worldDt;
    if (state.reloadTimer <= 0) completeReload();
  }

  if (state.toastTimer > 0) {
    state.toastTimer -= safeDt;
    if (state.toastTimer <= 0) toast.classList.remove("is-visible");
  }

  if (saveIndicatorTimer > 0) {
    saveIndicatorTimer -= safeDt;
    if (saveIndicatorTimer <= 0) {
      saveIndicator.classList.remove("is-visible");
    }
  }

  dust.rotation.y += worldDt * 0.008;
  camp.userData.ember.scale.setScalar(0.9 + Math.sin(state.elapsed * 13) * 0.1);
  camp.userData.light.intensity = 1.9 + Math.sin(state.elapsed * 9) * 0.3;
}

function objectiveLabel() {
  if (state.stage === "mount") return "靠近你的马，按 E 上马";
  if (state.stage === "ride") return "骑马沿主路进入尘水渡口";
  if (state.stage === "targets") {
    const remaining = targets.filter((target) => target.userData.active).length;
    return `前往镇东靶场，击倒木靶（剩余 ${remaining}）`;
  }
  if (state.stage === "bounty-board") {
    return "第一章 · 与贝尔警长交谈，了解《黑松岭逃犯》";
  }
  if (state.stage === "track") return "骑马追踪至黑松岭营地";
  if (state.stage === "combat") {
    const remaining = bandits.filter((bandit) => bandit.userData.active).length;
    return `消灭黑松岭匪徒（剩余 ${remaining}）`;
  }
  if (state.stage === "loot") return "搜取首领身上的悬赏信物";
  if (state.stage === "return-bounty") {
    return "返回治安官办公室，向贝尔警长复命";
  }
  if (state.stage === "meet-informant") {
    return "第二章 · 前往渡口旅店，与线人艾达会面";
  }
  if (state.stage === "search-telegraph") {
    return "第二章 · 搜查铁路工棚西侧的电线杆";
  }
  if (state.stage === "inspect-bridge") {
    return "第二章 · 前往旧桥，调查密电中的“清场”";
  }
  if (state.stage === "chapter-two-complete") {
    return "第二章完成 · 下一步：登上午夜列车寻找代号 M";
  }
  if (state.stage === "board-midnight-train") {
    return "第三章 · 前往灰岭货运站，登上17号午夜特别车";
  }
  if (!state.trainBoarded && state.stage === "search-mail-car") {
    return "第三章 · 返回17号邮件车，继续寻找土地运输清单";
  }
  if (!state.trainBoarded && state.stage === "confront-m") {
    return "第三章 · 返回17号列车，前往专用车厢与代号 M 对质";
  }
  if (state.stage === "search-mail-car") {
    return "第三章 · 搜查敞开的邮件车，寻找土地运输清单";
  }
  if (state.stage === "train-ambush") {
    const remaining = railroadGuards.filter(
      (guard) => guard.userData.active,
    ).length;
    return `第三章 · 击退红袖章铁路守卫（剩余 ${remaining}）`;
  }
  if (state.stage === "confront-m") {
    return "第三章 · 前往专用车厢，与代号 M 对质";
  }
  if (state.stage === "chapter-three-complete") {
    return "第三章完成 · 第二册地契已夺回，铁路战争即将开始";
  }
  if (state.stage === "chapter-four-ride") {
    return state.trainBoarded
      ? "第四章《铁路战争》· 从邮件车门下车，将地契送往石楠牧场"
      : "第四章《铁路战争》· 将第二册地契送往石楠牧场";
  }
  if (state.stage === "ranch-defense") {
    const remaining = ranchRaiders.filter(
      (raider) => raider.userData.active,
    ).length;
    return `第四章 · 守住石楠牧场（铁路突击队剩余 ${remaining}）`;
  }
  if (state.stage === "ranch-aftermath") {
    return "第四章 · 与露丝和莫罗商议战后安排";
  }
  if (state.stage === "marlowe-choice") {
    return "第四章 · 决定莫罗的去向：作证或接受拘押";
  }
  if (state.stage === "chapter-four-complete") {
    return state.marloweDecision === "witness"
      ? "第四章完成 · 莫罗将赴州首府作证"
      : "第四章完成 · 莫罗已移交贝尔警长";
  }
  return "悬赏完成 · 自由探索尘水渡口";
}

function directionLabel() {
  const angle = normalizeAngle(-state.cameraYaw);
  const index = Math.round(angle / (Math.PI / 4));
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return directions[(index + 8) % 8];
}

function chapterMeta() {
  if (state.chapterFourStarted || state.chapterFourComplete) {
    return { number: 4, title: "铁路战争" };
  }
  if (state.chapterThreeStarted || state.chapterTwoComplete) {
    return { number: 3, title: "午夜列车" };
  }
  if (state.bountyComplete) {
    return { number: 2, title: "河谷密电" };
  }
  return { number: 1, title: "黑松岭逃犯" };
}

function createSaveData() {
  persistActiveWeaponAmmo();
  const chapter = chapterMeta();
  return {
    version: SAVE_VERSION,
    savedAt: new Date().toISOString(),
    summary: {
      chapter: chapter.number,
      title: chapter.title,
      objective: objectiveLabel(),
    },
    game: {
      elapsed: state.elapsed,
      cameraYaw: state.cameraYaw,
      cameraPitch: state.cameraPitch,
      aimElevation: state.aimElevation,
      mounted: state.mounted,
      stage: state.stage,
      score: state.score,
      shots: state.shots,
      hits: state.hits,
      money: state.money,
      ammo: state.ammo,
      reserveAmmo: state.reserveAmmo,
      activeWeaponId: state.activeWeaponId,
      weapons: Object.fromEntries(
        WEAPON_IDS.map((id) => [id, { ...state.weapons[id] }]),
      ),
      health: state.health,
      stamina: state.stamina,
      deadEye: state.deadEye,
      heading: state.heading,
      horseHeading: state.horseHeading,
      bountyProof: state.bountyProof,
      bountyComplete: state.bountyComplete,
      storyClue: state.storyClue,
      bridgeEvidence: state.bridgeEvidence,
      chapterTwoComplete: state.chapterTwoComplete,
      chapterThreeStarted: state.chapterThreeStarted,
      trainBoarded: state.trainBoarded,
      trainManifest: state.trainManifest,
      secondDeedBook: state.secondDeedBook,
      chapterThreeComplete: state.chapterThreeComplete,
      chapterFourStarted: state.chapterFourStarted,
      deedsDelivered: state.deedsDelivered,
      marloweDecision: state.marloweDecision,
      chapterFourComplete: state.chapterFourComplete,
      discoveredRegions: [...state.discoveredRegions],
      deaths: state.deaths,
      dialogue: state.dialogue ? { ...state.dialogue } : null,
      playerPosition: state.playerPosition.toArray(),
      horsePosition: state.horsePosition.toArray(),
    },
    targets: targets.map((target) => ({
      id: target.userData.id,
      hp: target.userData.hp,
      active: target.userData.active,
      fall: target.userData.fall,
    })),
    bandits: bandits.map((bandit) => ({
      id: bandit.userData.id,
      hp: bandit.userData.hp,
      active: bandit.userData.active,
      mode: bandit.userData.mode,
      death: bandit.userData.death,
      shootCooldown: bandit.userData.shootCooldown,
      position: bandit.position.toArray(),
    })),
    railroadGuards: railroadGuards.map((guard) => ({
      id: guard.userData.id,
      hp: guard.userData.hp,
      active: guard.userData.active,
      mode: guard.userData.mode,
      death: guard.userData.death,
      shootCooldown: guard.userData.shootCooldown,
      position: guard.position.toArray(),
    })),
    ranchRaiders: ranchRaiders.map((raider) => ({
      id: raider.userData.id,
      hp: raider.userData.hp,
      active: raider.userData.active,
      mode: raider.userData.mode,
      death: raider.userData.death,
      shootCooldown: raider.userData.shootCooldown,
      position: raider.position.toArray(),
    })),
  };
}

function readSaveData() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (
      data?.version !== SAVE_VERSION ||
      !VALID_STAGES.has(data?.game?.stage) ||
      !Array.isArray(data?.game?.playerPosition) ||
      !Array.isArray(data?.game?.horsePosition)
    ) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function formatSaveSummary(data) {
  if (!data) return "尚无可读取的旅途记录";
  const timestamp = new Date(data.savedAt);
  const time = Number.isNaN(timestamp.getTime())
    ? "时间未知"
    : timestamp.toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
  return `第${data.summary?.chapter ?? "?"}章 · ${data.summary?.title ?? "未命名旅途"} · ${time}`;
}

function refreshSaveUi() {
  const save = readSaveData();
  continueButton.hidden = !save;
  saveSummary.hidden = !save;
  saveSummary.textContent = save ? `上次记录：${formatSaveSummary(save)}` : "";
  loadButton.disabled = !save;
  pauseSaveSummary.textContent = formatSaveSummary(save);
}

function showSaveIndicator(message) {
  saveIndicator.textContent = message;
  saveIndicator.classList.add("is-visible");
  saveIndicatorTimer = 2.2;
}

function saveProgress({ manual = false } = {}) {
  if (state.mode === "menu") return false;
  try {
    const data = createSaveData();
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    lastAutoSaveStage = state.stage;
    autoSaveTimer = 0;
    lastSaveAction = manual ? "manual-save" : "auto-save";
    refreshSaveUi();
    showSaveIndicator(manual ? "进度已保存" : "自动保存");
    if (manual) showToast("当前旅途已记录", 1.8);
    return true;
  } catch {
    lastSaveAction = "save-failed";
    if (manual) showToast("无法保存进度 · 浏览器存储不可用", 2.8);
    return false;
  }
}

function finiteNumber(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function restoreWeaponInventory(saved) {
  const defaults = createDefaultWeaponInventory();
  const savedWeapons =
    saved.weapons && typeof saved.weapons === "object"
      ? saved.weapons
      : null;
  state.weapons = Object.fromEntries(
    WEAPON_IDS.map((id) => {
      const definition = WEAPON_DEFINITIONS[id];
      const raw = savedWeapons?.[id];
      const legacyAmmo =
        id === "revolver" ? finiteNumber(saved.ammo, defaults[id].ammo) : 0;
      const legacyReserve =
        id === "revolver"
          ? finiteNumber(saved.reserveAmmo, defaults[id].reserve)
          : 0;
      const owned =
        id === "revolver"
          ? true
          : Boolean(raw?.owned);
      return [
        id,
        {
          owned,
          ammo: THREE.MathUtils.clamp(
            Math.floor(finiteNumber(raw?.ammo, legacyAmmo)),
            0,
            definition.capacity,
          ),
          reserve: THREE.MathUtils.clamp(
            Math.floor(finiteNumber(raw?.reserve, legacyReserve)),
            0,
            MAX_WEAPON_RESERVE,
          ),
        },
      ];
    }),
  );
  state.activeWeaponId =
    WEAPON_DEFINITIONS[saved.activeWeaponId] &&
    state.weapons[saved.activeWeaponId]?.owned
      ? saved.activeWeaponId
      : "revolver";
  loadActiveWeaponAmmo();
}

function restoreVector(target, raw, fallback) {
  const values =
    Array.isArray(raw) && raw.length >= 3
      ? raw.map((value, index) => finiteNumber(value, fallback.getComponent(index)))
      : fallback.toArray();
  target.set(
    THREE.MathUtils.clamp(values[0], WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX),
    0,
    THREE.MathUtils.clamp(values[2], WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ),
  );
}

function restoreCombatEntity(entity, saved, maxHp) {
  if (!saved) return;
  entity.userData.hp = THREE.MathUtils.clamp(
    finiteNumber(saved.hp, maxHp),
    0,
    maxHp,
  );
  entity.userData.active = Boolean(saved.active) && entity.userData.hp > 0;
  entity.userData.mode =
    typeof saved.mode === "string" ? saved.mode : entity.userData.mode;
  entity.userData.death = Math.max(
    0,
    finiteNumber(saved.death, entity.userData.active ? 0 : 0.55),
  );
  entity.userData.shootCooldown = Math.max(
    0,
    finiteNumber(saved.shootCooldown, 1),
  );
  if (Array.isArray(saved.position) && saved.position.length >= 3) {
    entity.position.x = THREE.MathUtils.clamp(
      finiteNumber(saved.position[0], entity.userData.home.x),
      WORLD_BOUNDS.minX,
      WORLD_BOUNDS.maxX,
    );
    entity.position.z = THREE.MathUtils.clamp(
      finiteNumber(saved.position[2], entity.userData.home.z),
      WORLD_BOUNDS.minZ,
      WORLD_BOUNDS.maxZ,
    );
    if (entity.userData.onTrain) {
      entity.position.x = THREE.MathUtils.clamp(
        entity.position.x,
        TRAIN_DECK_BOUNDS.minX + 0.55,
        TRAIN_DECK_BOUNDS.maxX - 0.55,
      );
      entity.position.z = THREE.MathUtils.clamp(
        entity.position.z,
        TRAIN_DECK_BOUNDS.minZ + 0.42,
        TRAIN_DECK_BOUNDS.maxZ - 0.42,
      );
    }
    entity.position.y = entity.userData.onTrain
      ? TRAIN_DECK_Y
      : terrainHeight(entity.position.x, entity.position.z);
  }
  if (!entity.userData.active) {
    entity.rotation.z = Math.min(Math.PI / 2, entity.userData.death * 3.5);
  }
}

function loadProgress(data = readSaveData()) {
  if (!data) {
    refreshSaveUi();
    showToast("没有可读取的旅途记录", 2.2);
    return false;
  }

  const saved = data.game;
  cancelDeadEye();
  state.elapsed = Math.max(0, finiteNumber(saved.elapsed, 0));
  state.cameraYaw = finiteNumber(saved.cameraYaw, 0);
  state.cameraPitch = THREE.MathUtils.clamp(
    finiteNumber(saved.cameraPitch, 0.34),
    0.12,
    0.72,
  );
  state.aimElevation = THREE.MathUtils.clamp(
    finiteNumber(saved.aimElevation, 0),
    -0.3,
    0.42,
  );
  state.aiming = false;
  state.mounted = Boolean(saved.mounted);
  state.stage = VALID_STAGES.has(saved.stage) ? saved.stage : "mount";
  state.score = Math.max(0, Math.floor(finiteNumber(saved.score, 0)));
  state.shots = Math.max(0, Math.floor(finiteNumber(saved.shots, 0)));
  state.hits = Math.max(0, Math.floor(finiteNumber(saved.hits, 0)));
  state.money = Math.max(0, Math.floor(finiteNumber(saved.money, 0)));
  restoreWeaponInventory(saved);
  state.reloadTimer = 0;
  state.weaponCooldown = 0;
  state.health = THREE.MathUtils.clamp(
    finiteNumber(saved.health, 100),
    1,
    100,
  );
  state.stamina = THREE.MathUtils.clamp(
    finiteNumber(saved.stamina, 100),
    0,
    100,
  );
  state.deadEye = THREE.MathUtils.clamp(
    finiteNumber(saved.deadEye, 100),
    0,
    100,
  );
  state.speed = 0;
  state.verticalVelocity = 0;
  state.jumpOffset = 0;
  state.onGround = true;
  state.heading = finiteNumber(saved.heading, Math.PI);
  state.horseHeading = finiteNumber(saved.horseHeading, Math.PI);
  state.lastShot = null;
  state.recoil = 0;
  state.damageFlash = 0;

  [
    "bountyProof",
    "bountyComplete",
    "storyClue",
    "bridgeEvidence",
    "chapterTwoComplete",
    "chapterThreeStarted",
    "trainBoarded",
    "trainManifest",
    "secondDeedBook",
    "chapterThreeComplete",
    "chapterFourStarted",
    "deedsDelivered",
    "chapterFourComplete",
  ].forEach((key) => {
    state[key] = Boolean(saved[key]);
  });
  state.marloweDecision = ["witness", "custody"].includes(
    saved.marloweDecision,
  )
    ? saved.marloweDecision
    : null;
  const migratedToChapterFour =
    state.stage === "chapter-three-complete" &&
    state.chapterThreeComplete &&
    !state.chapterFourStarted;
  if (migratedToChapterFour) {
    state.chapterFourStarted = true;
    state.stage = "chapter-four-ride";
  }
  state.discoveredRegions = Array.isArray(saved.discoveredRegions)
    ? saved.discoveredRegions.filter((id) =>
        expandedWorld.regions.some((region) => region.id === id),
      )
    : [];
  state.deaths = Math.max(0, Math.floor(finiteNumber(saved.deaths, 0)));
  state.dialogue =
    saved.dialogue &&
    STORY_DIALOGUES[saved.dialogue.id] &&
    Number.isInteger(saved.dialogue.index)
      ? {
          id: saved.dialogue.id,
          index: THREE.MathUtils.clamp(
            saved.dialogue.index,
            0,
            STORY_DIALOGUES[saved.dialogue.id].length - 1,
          ),
        }
      : null;

  restoreVector(state.playerPosition, saved.playerPosition, startPosition);
  restoreVector(state.horsePosition, saved.horsePosition, horseStartPosition);
  if (isTrainInteriorStage()) {
    state.playerPosition.x = THREE.MathUtils.clamp(
      state.playerPosition.x,
      TRAIN_DECK_BOUNDS.minX + 0.48,
      TRAIN_DECK_BOUNDS.maxX - 0.48,
    );
    state.playerPosition.z = THREE.MathUtils.clamp(
      state.playerPosition.z,
      TRAIN_DECK_BOUNDS.minZ + 0.48,
      TRAIN_DECK_BOUNDS.maxZ - 0.48,
    );
  }
  setPlayerToSurface();
  setRootToTerrain(horse, state.horsePosition);
  player.rotation.y = state.heading;
  horse.rotation.y = state.horseHeading;

  const targetSaves = new Map(
    (Array.isArray(data.targets) ? data.targets : []).map((item) => [
      item.id,
      item,
    ]),
  );
  for (const target of targets) {
    const targetSave = targetSaves.get(target.userData.id);
    target.userData.hp = THREE.MathUtils.clamp(
      finiteNumber(targetSave?.hp, 1),
      0,
      1,
    );
    target.userData.active =
      targetSave ? Boolean(targetSave.active) && target.userData.hp > 0 : true;
    target.userData.fall = Math.max(
      0,
      finiteNumber(targetSave?.fall, target.userData.active ? 0 : 0.6),
    );
    target.userData.flash = 0;
    target.rotation.set(
      target.userData.active
        ? 0
        : -Math.min(Math.PI / 2, target.userData.fall * 2.8),
      0,
      0,
    );
    target.userData.board.material.emissive.setHex(0x000000);
  }

  resetBandits(false);
  const banditSaves = new Map(
    (Array.isArray(data.bandits) ? data.bandits : []).map((item) => [
      item.id,
      item,
    ]),
  );
  bandits.forEach((bandit) =>
    restoreCombatEntity(
      bandit,
      banditSaves.get(bandit.userData.id),
      bandit.userData.maxHp,
    ),
  );

  resetRailroadGuards(false);
  const guardSaves = new Map(
    (
      Array.isArray(data.railroadGuards) ? data.railroadGuards : []
    ).map((item) => [item.id, item]),
  );
  railroadGuards.forEach((guard) =>
    restoreCombatEntity(
      guard,
      guardSaves.get(guard.userData.id),
      guard.userData.maxHp,
    ),
  );

  resetRanchRaiders(false);
  const raiderSaves = new Map(
    (
      Array.isArray(data.ranchRaiders) ? data.ranchRaiders : []
    ).map((item) => [item.id, item]),
  );
  ranchRaiders.forEach((raider) =>
    restoreCombatEntity(
      raider,
      raiderSaves.get(raider.userData.id),
      raider.userData.maxHp,
    ),
  );

  state.toastTimer = 0;
  toast.classList.remove("is-visible");
  updatePlayerMovement(0);
  updateStoryWorld(0);
  updateChapterThreeWorld(0);
  updateChapterFourWorld(0);
  updateTargets(0);
  updateBandits(0);
  updateRailroadGuards(0);
  updateRanchRaiders(0);
  updateObjective();
  setMode("playing");
  updateCamera(1, true);
  lastAutoSaveStage = state.stage;
  autoSaveTimer = 0;
  lastSaveAction = "load";
  refreshSaveUi();
  showSaveIndicator("进度已读取");
  showToast(
    migratedToChapterFour
      ? "旧进度已衔接 · 第四章《铁路战争》现已开启"
      : `已返回第${data.summary?.chapter ?? chapterMeta().number}章 · ${data.summary?.title ?? chapterMeta().title}`,
    2.8,
  );
  render();
  return true;
}

function maybeAutoSave(dt) {
  autoSaveTimer += dt;
  const stageChanged = state.stage !== lastAutoSaveStage;
  if (
    !state.dialogue &&
    !state.deadEyeActive &&
    !state.deadEyeVolley &&
    (stageChanged || autoSaveTimer >= 25)
  ) {
    saveProgress();
  }
}

const INTERACTION_LABELS = Object.freeze({
  mount: "上马",
  dismount: "下马",
  "accept-bounty": "听取警长简报",
  "loot-bounty": "搜取首领信物",
  "turn-in-bounty": "向警长复命",
  "talk-informant": "与艾达交谈",
  "read-telegram": "救助线务员",
  "inspect-bridge": "调查铁路证据",
  "board-train": "登上午夜列车",
  "reboard-train": "重新登上列车",
  "leave-train": "下火车",
  "train-door-locked": "车门已封锁",
  "inspect-manifest": "检查邮件车清单",
  "confront-m": "与莫罗对质",
  "deliver-deeds": "将地契交给露丝",
  "ranch-aftermath": "商议战后安排",
  "choose-witness": "让莫罗赴州首府作证",
  "choose-custody": "将莫罗移交贝尔警长",
  "open-gunsmith": "进入霍尔特枪械铺",
});
const hudCache = new WeakMap();

function setHudValue(element, key, value, apply) {
  let elementCache = hudCache.get(element);
  if (!elementCache) {
    elementCache = new Map();
    hudCache.set(element, elementCache);
  }
  if (Object.is(elementCache.get(key), value)) return;
  elementCache.set(key, value);
  apply(value);
}

function setHudText(element, value) {
  setHudValue(element, "text", value, (next) => {
    element.textContent = next;
  });
}

function setHudClass(element, className, enabled) {
  setHudValue(element, `class:${className}`, enabled, (next) => {
    element.classList.toggle(className, next);
  });
}

function updateHud() {
  const definition = activeWeaponDefinition();
  setHudText(objectiveText, objectiveLabel());
  setHudValue(staminaFill, "width", state.stamina, (value) => {
    staminaFill.style.width = `${value}%`;
  });
  setHudValue(healthFill, "width", state.health, (value) => {
    healthFill.style.width = `${value}%`;
  });
  setHudValue(deadEyeFill, "width", state.deadEye, (value) => {
    deadEyeFill.style.width = `${value}%`;
  });
  setHudText(ammoCurrent, state.reloadTimer > 0 ? "…" : String(state.ammo));
  setHudText(ammoReserve, String(state.reserveAmmo));
  setHudText(moneyDisplay, `$${state.money}`);
  setHudText(weaponName, `${definition.slot} · ${definition.name}`);
  setHudText(
    weaponStatline,
    `伤害 ${definition.damage} · 射程 ${definition.range} · 装填 ${definition.reloadTime.toFixed(2)}秒`,
  );

  const weaponSlotSignature = `${state.activeWeaponId}:${WEAPON_IDS.map(
    (id) => Number(state.weapons[id].owned),
  ).join("")}`;
  setHudValue(weaponSlots, "signature", weaponSlotSignature, () => {
    weaponSlots.innerHTML = WEAPON_IDS.map((id) => {
      const slotDefinition = WEAPON_DEFINITIONS[id];
      const inventory = state.weapons[id];
      return `<span class="weapon-slot ${id === state.activeWeaponId ? "is-active" : ""} ${inventory.owned ? "" : "is-locked"}"><b>${slotDefinition.slot}</b><span>${inventory.owned ? slotDefinition.name.replace("河谷", "").replace("双管", "") : "未拥有"}</span></span>`;
    }).join("");
  });
  setHudText(compassHeading, directionLabel());
  setHudValue(damageVignette, "opacity", state.damageFlash, (value) => {
    damageVignette.style.opacity = String(value * 0.88);
  });
  setHudText(
    deadEyeStatus,
    state.deadEyeVolley
      ? `死亡之眼 · 处决中（剩余 ${deadEyeMarks.length}）`
      : `死亡之眼 · 已标记 ${deadEyeMarks.length} · 松开 Q 连射`,
  );
  setHudClass(
    deadEyeStatus,
    "is-visible",
    state.deadEyeActive || state.deadEyeVolley,
  );

  const hasInteraction = Boolean(state.interaction);
  setHudClass(interactionPrompt, "is-visible", hasInteraction);
  if (hasInteraction) {
    setHudText(interactionText, INTERACTION_LABELS[state.interaction] ?? "互动");
  }

  const dialogueLine = currentDialogueLine();
  setHudClass(dialoguePanel, "is-visible", Boolean(dialogueLine));
  if (dialogueLine) {
    const lines = STORY_DIALOGUES[state.dialogue.id];
    setHudText(dialogueSpeaker, dialogueLine.speaker);
    setHudText(dialogueText, dialogueLine.text);
    setHudText(
      dialogueProgress,
      `${state.dialogue.index + 1} / ${lines.length}`,
    );
  }

  const reticleVisible = state.mode === "playing" && !state.dialogue;
  setHudClass(reticle, "is-visible", reticleVisible);
  setHudClass(reticle, "is-aiming", state.aiming);
  setHudClass(reticle, "is-firing", state.recoil > 0.12);
  setHudClass(
    reticle,
    "is-shotgun",
    definition.id === "shotgun" && state.aiming,
  );
  setHudValue(reticle, "aria-hidden", !reticleVisible, (hidden) => {
    reticle.setAttribute("aria-hidden", String(hidden));
  });
  setHudClass(gameShell, "is-aiming", state.aiming);
  setHudClass(gameShell, "is-dialogue", Boolean(state.dialogue));
  setHudClass(
    gameShell,
    "is-dead-eye",
    state.deadEyeActive || state.deadEyeVolley,
  );
}

function render() {
  updateHud();
  renderer.render(scene, camera);
}

function showToast(message, duration = 1.9) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  state.toastTimer = duration;
}

function setMode(mode) {
  state.mode = mode;
  gameAudio.setActive(mode === "playing");
  startScreen.classList.toggle("screen--visible", mode === "menu");
  pauseScreen.classList.toggle("screen--visible", mode === "paused");
  pauseScreen.setAttribute("aria-hidden", String(mode !== "paused"));
  shopScreen.classList.toggle("is-visible", mode === "shopping");
  shopScreen.setAttribute("aria-hidden", String(mode !== "shopping"));
  const hudVisible = mode !== "menu" && mode !== "shopping";
  hud.classList.toggle("is-visible", hudVisible);
  hud.setAttribute("aria-hidden", String(!hudVisible));
  if (mode !== "playing") {
    cancelDeadEye();
    rightMouseHeld = false;
    state.aiming = false;
    keys.clear();
  }
  if (mode === "paused") refreshSaveUi();
}

function startGame() {
  void gameAudio.unlock();
  setMode("playing");
  lastAutoSaveStage = state.stage;
  autoSaveTimer = 0;
  showToast("找到你的马");
  updateCamera(1, true);
}

function pauseGame() {
  if (state.mode === "playing") {
    setMode("paused");
    if (document.pointerLockElement) document.exitPointerLock();
  } else if (state.mode === "paused") {
    setMode("playing");
  }
}

function resetGame() {
  cancelDeadEye();
  rightMouseHeld = false;
  state.elapsed = 0;
  state.cameraYaw = 0;
  state.cameraPitch = 0.34;
  state.aimElevation = 0;
  state.aiming = false;
  state.mounted = false;
  state.stage = "mount";
  state.score = 0;
  state.shots = 0;
  state.hits = 0;
  state.money = 0;
  state.weapons = createDefaultWeaponInventory();
  state.activeWeaponId = "revolver";
  loadActiveWeaponAmmo();
  state.reloadTimer = 0;
  state.weaponCooldown = 0;
  state.health = 100;
  state.stamina = 100;
  state.speed = 0;
  state.verticalVelocity = 0;
  state.jumpOffset = 0;
  state.onGround = true;
  state.heading = Math.PI;
  state.horseHeading = Math.PI;
  state.lastShot = null;
  state.recoil = 0;
  state.damageFlash = 0;
  state.deadEye = 100;
  state.deadEyeActive = false;
  state.deadEyeVolley = false;
  state.deadEyeShotTimer = 0;
  state.bountyProof = false;
  state.bountyComplete = false;
  state.storyClue = false;
  state.bridgeEvidence = false;
  state.chapterTwoComplete = false;
  state.chapterThreeStarted = false;
  state.trainBoarded = false;
  state.trainManifest = false;
  state.secondDeedBook = false;
  state.chapterThreeComplete = false;
  state.chapterFourStarted = false;
  state.deedsDelivered = false;
  state.marloweDecision = null;
  state.chapterFourComplete = false;
  state.dialogue = null;
  state.discoveredRegions = [];
  state.deaths = 0;
  state.playerPosition.copy(startPosition);
  state.horsePosition.copy(horseStartPosition);
  setRootToTerrain(player, state.playerPosition);
  setRootToTerrain(horse, state.horsePosition);
  player.rotation.y = state.heading;
  horse.rotation.y = state.horseHeading;

  for (const target of targets) {
    target.userData.hp = 1;
    target.userData.active = true;
    target.userData.fall = 0;
    target.userData.flash = 0;
    target.rotation.set(0, 0, 0);
    target.userData.board.material.emissive.setHex(0x000000);
  }
  resetBandits(false);
  resetRailroadGuards(false);
  resetRanchRaiders(false);
  updateStoryWorld(0);
  updateChapterThreeWorld(0);
  updateChapterFourWorld(0);
  setMode("playing");
  updateCamera(1, true);
  lastAutoSaveStage = state.stage;
  autoSaveTimer = 0;
  lastSaveAction = "new-game";
  showToast("旅途重新开始");
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    gameShell.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.();
  }
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

function updateSettingsUi() {
  const preset = activeGraphicsPreset();
  const fpsLabel = runtimeSettings.measuredFps
    ? ` · ${Math.round(runtimeSettings.measuredFps)} FPS`
    : "";
  qualitySelect.value = runtimeSettings.graphicsMode;
  sensitivityInput.value = String(runtimeSettings.mouseSensitivity);
  volumeInput.value = String(runtimeSettings.masterVolume);
  sensitivityValue.value = `${Math.round(runtimeSettings.mouseSensitivity * 100)}%`;
  volumeValue.value = `${Math.round(runtimeSettings.masterVolume * 100)}%`;
  qualityStatus.textContent =
    runtimeSettings.graphicsMode === "auto"
      ? `自动 · 当前${preset.label}${fpsLabel}`
      : `${preset.label}${fpsLabel}`;
}

function applyGraphicsQuality({ notifyUser = false } = {}) {
  const preset = activeGraphicsPreset();
  renderer.shadowMap.enabled = preset.shadows;
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, preset.pixelRatio),
  );
  resize();
  updateSettingsUi();
  if (notifyUser && state.mode !== "menu") {
    showToast(`画质已调整为${preset.label}`);
  }
}

function selectGraphicsMode(mode) {
  if (!GRAPHICS_MODES.has(mode)) return;
  runtimeSettings.graphicsMode = mode;
  runtimeSettings.effectiveQuality = mode === "auto" ? initialAutoQuality() : mode;
  adaptiveGraphics.elapsed = 0;
  adaptiveGraphics.frames = 0;
  adaptiveGraphics.lowWindows = 0;
  adaptiveGraphics.highWindows = 0;
  adaptiveGraphics.cooldown = 6;
  saveRuntimeSettings();
  applyGraphicsQuality();
}

function updateAdaptiveGraphics(dt) {
  if (state.mode !== "playing" || document.hidden) return;
  adaptiveGraphics.elapsed += dt;
  adaptiveGraphics.frames += 1;
  adaptiveGraphics.cooldown = Math.max(0, adaptiveGraphics.cooldown - dt);
  if (adaptiveGraphics.elapsed < 3) return;

  runtimeSettings.measuredFps =
    adaptiveGraphics.frames / adaptiveGraphics.elapsed;
  adaptiveGraphics.elapsed = 0;
  adaptiveGraphics.frames = 0;
  updateSettingsUi();

  if (
    runtimeSettings.graphicsMode !== "auto" ||
    adaptiveGraphics.cooldown > 0
  ) return;

  if (runtimeSettings.measuredFps < 32) {
    adaptiveGraphics.lowWindows += 1;
    adaptiveGraphics.highWindows = 0;
  } else if (runtimeSettings.measuredFps > 54) {
    adaptiveGraphics.highWindows += 1;
    adaptiveGraphics.lowWindows = 0;
  } else {
    adaptiveGraphics.lowWindows = 0;
    adaptiveGraphics.highWindows = 0;
  }

  if (
    runtimeSettings.effectiveQuality === "balanced" &&
    adaptiveGraphics.lowWindows >= 2
  ) {
    runtimeSettings.effectiveQuality = "performance";
    adaptiveGraphics.lowWindows = 0;
    adaptiveGraphics.cooldown = 12;
    applyGraphicsQuality({ notifyUser: true });
  } else if (
    runtimeSettings.effectiveQuality === "performance" &&
    adaptiveGraphics.highWindows >= 3
  ) {
    runtimeSettings.effectiveQuality = "balanced";
    adaptiveGraphics.highWindows = 0;
    adaptiveGraphics.cooldown = 12;
    applyGraphicsQuality({ notifyUser: true });
  }
}

startButton.addEventListener("click", startGame);
continueButton.addEventListener("click", () => {
  void gameAudio.unlock();
  loadProgress();
});
resumeButton.addEventListener("click", () => {
  void gameAudio.unlock();
  setMode("playing");
});
saveButton.addEventListener("click", () => saveProgress({ manual: true }));
loadButton.addEventListener("click", () => {
  void gameAudio.unlock();
  loadProgress();
});
restartButton.addEventListener("click", resetGame);
qualitySelect.addEventListener("change", () => {
  selectGraphicsMode(qualitySelect.value);
});
sensitivityInput.addEventListener("input", () => {
  runtimeSettings.mouseSensitivity = THREE.MathUtils.clamp(
    Number(sensitivityInput.value),
    0.5,
    1.8,
  );
  saveRuntimeSettings();
  updateSettingsUi();
});
volumeInput.addEventListener("input", () => {
  runtimeSettings.masterVolume = gameAudio.setVolume(volumeInput.value);
  saveRuntimeSettings();
  updateSettingsUi();
});
shopCloseButton.addEventListener("click", closeGunsmith);
shopItems.addEventListener("click", (event) => {
  const button = event.target.closest("[data-shop-action][data-shop-id]");
  if (!button) return;
  purchaseShopItem(button.dataset.shopAction, button.dataset.shopId);
});

canvas.addEventListener("contextmenu", (event) => event.preventDefault());
canvas.addEventListener("mousedown", (event) => {
  if (state.mode !== "playing") return;
  void gameAudio.unlock();
  if (event.button === 2) {
    rightMouseHeld = true;
    state.aiming = true;
    try {
      const pointerLockRequest =
        document.pointerLockElement === canvas ? null : canvas.requestPointerLock?.();
      pointerLockRequest?.catch?.(() => {});
    } catch {
      // Pointer lock can be denied while a hot reload replaces the canvas.
    }
    updateCamera(1, true);
    render();
    event.preventDefault();
  }
  if (event.button === 0) fire();
});
window.addEventListener("mouseup", (event) => {
  if (event.button === 2) {
    rightMouseHeld = false;
    if (!state.deadEyeActive && !state.deadEyeVolley) state.aiming = false;
  }
});
window.addEventListener("mousemove", (event) => {
  if (state.mode !== "playing") return;
  if (document.pointerLockElement === canvas || state.aiming) {
    state.cameraYaw -=
      event.movementX * 0.0024 * runtimeSettings.mouseSensitivity;
    if (state.aiming) {
      state.aimElevation = THREE.MathUtils.clamp(
        state.aimElevation -
          event.movementY * 0.0025 * runtimeSettings.mouseSensitivity,
        -0.3,
        0.42,
      );
    } else {
      state.cameraPitch = THREE.MathUtils.clamp(
        state.cameraPitch +
          event.movementY * 0.0019 * runtimeSettings.mouseSensitivity,
        0.12,
        0.72,
      );
    }
  }
});

window.addEventListener("keydown", (event) => {
  if (
    event.repeat &&
    [
      "KeyE",
      "Space",
      "KeyR",
      "KeyM",
      "KeyQ",
      "Escape",
      "Digit1",
      "Digit2",
      "Digit3",
    ].includes(event.code)
  ) return;

  if (state.mode === "menu" && (event.code === "Enter" || event.code === "Space")) {
    startGame();
    return;
  }

  if (event.code === "KeyM") {
    const muted = gameAudio.toggleMuted();
    if (state.mode !== "menu") {
      showToast(muted ? "音效已静音" : "音效已开启");
    }
    return;
  }

  if (state.mode === "shopping") {
    if (event.code === "Escape") closeGunsmith();
    return;
  }

  if (
    event.code === "Escape" ||
    event.code === "KeyP" ||
    (event.code === "Enter" && state.mode !== "menu")
  ) {
    pauseGame();
    return;
  }
  if (event.code === "KeyB" && state.mode === "paused") {
    resetGame();
    return;
  }
  if (event.code === "KeyF") {
    toggleFullscreen();
    return;
  }
  if (state.mode !== "playing") return;
  void gameAudio.unlock();

  if (state.dialogue) {
    if (event.code === "KeyE" || event.code === "Space") {
      advanceDialogue();
    }
    return;
  }

  if (["Digit1", "Digit2", "Digit3"].includes(event.code)) {
    const id = WEAPON_IDS.find(
      (weaponId) => WEAPON_DEFINITIONS[weaponId].slot === Number(event.code.at(-1)),
    );
    if (id) equipWeapon(id);
    return;
  }

  if (event.code === "KeyQ") {
    activateDeadEye();
    return;
  }
  if (event.code === "KeyE" || event.code === "Space") {
    contextualAction();
  } else if (event.code === "KeyR" || event.code === "KeyB") {
    reload();
  }
  keys.add(event.code);
});
window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
  if (event.code === "KeyQ") releaseDeadEye(true);
});
window.addEventListener("blur", () => {
  keys.clear();
  rightMouseHeld = false;
  cancelDeadEye();
});
window.addEventListener("resize", resize);
document.addEventListener("fullscreenchange", resize);

window.render_game_to_text = () => {
  const position = currentPosition();
  const dialogueLine = currentDialogueLine();
  const currentSave = readSaveData();
  const activeTargets = targets
    .filter((target) => target.userData.active)
    .map((target) => ({
      id: target.userData.id,
      x: Number(target.position.x.toFixed(2)),
      z: Number(target.position.z.toFixed(2)),
      distance: Number(
        Math.hypot(target.position.x - position.x, target.position.z - position.z).toFixed(2),
      ),
    }));
  const activeBandits = bandits
    .filter((bandit) => bandit.visible && bandit.userData.active)
    .map((bandit) => ({
      id: bandit.userData.id,
      label: bandit.userData.label,
      role: bandit.userData.role,
      leader: bandit.userData.leader,
      hp: bandit.userData.hp,
      x: Number(bandit.position.x.toFixed(2)),
      z: Number(bandit.position.z.toFixed(2)),
      distance: Number(
        Math.hypot(
          bandit.position.x - position.x,
          bandit.position.z - position.z,
        ).toFixed(2),
      ),
      mode: bandit.userData.mode,
    }));
  const activeRailroadGuards = railroadGuards
    .filter((guard) => guard.visible && guard.userData.active)
    .map((guard) => ({
      id: guard.userData.id,
      label: guard.userData.label,
      role: guard.userData.role,
      captain: guard.userData.captain,
      hp: guard.userData.hp,
      x: Number(guard.position.x.toFixed(2)),
      z: Number(guard.position.z.toFixed(2)),
      distance: Number(
        Math.hypot(
          guard.position.x - position.x,
          guard.position.z - position.z,
        ).toFixed(2),
      ),
      mode: guard.userData.mode,
    }));
  const activeRanchRaiders = ranchRaiders
    .filter((raider) => raider.visible && raider.userData.active)
    .map((raider) => ({
      id: raider.userData.id,
      label: raider.userData.label,
      role: raider.userData.role,
      captain: raider.userData.captain,
      hp: raider.userData.hp,
      x: Number(raider.position.x.toFixed(2)),
      z: Number(raider.position.z.toFixed(2)),
      distance: Number(
        Math.hypot(
          raider.position.x - position.x,
          raider.position.z - position.z,
        ).toFixed(2),
      ),
      mode: raider.userData.mode,
    }));
  const currentChapter =
    state.chapterFourStarted || state.chapterFourComplete
      ? 4
      : state.chapterThreeStarted || state.chapterTwoComplete
        ? 3
        : state.bountyComplete
          ? 2
          : 1;
  return JSON.stringify({
    coordinateSystem: "ground plane uses x east/west and z south/north; north is negative z",
    mode: state.mode,
    objective: objectiveLabel(),
    stage: state.stage,
    player: {
      name: "伊莱亚斯·里德",
      x: Number(position.x.toFixed(2)),
      y: Number(playerGroundHeight(position).toFixed(2)),
      z: Number(position.z.toFixed(2)),
      headingRadians: Number(state.heading.toFixed(3)),
      speed: Number(state.speed.toFixed(2)),
      mounted: state.mounted,
      health: Math.round(state.health),
      stamina: Math.round(state.stamina),
      money: state.money,
      deaths: state.deaths,
    },
    horse: {
      x: Number(state.horsePosition.x.toFixed(2)),
      z: Number(state.horsePosition.z.toFixed(2)),
      distanceFromPlayer: Number(
        state.horsePosition.distanceTo(state.playerPosition).toFixed(2),
      ),
    },
    camera: {
      heading: directionLabel(),
      yaw: Number(state.cameraYaw.toFixed(3)),
      pitch: Number(state.cameraPitch.toFixed(3)),
      aiming: state.aiming,
      aimElevationDegrees: Number(
        THREE.MathUtils.radToDeg(state.aimElevation).toFixed(1),
      ),
      verticalAimRangeDegrees: [-17.2, 24.1],
      crosshair: {
        visible: state.mode === "playing",
        screenX: 0.5,
        screenY: 0.5,
      },
    },
    weapon: {
      id: state.activeWeaponId,
      name: activeWeaponDefinition().name,
      slot: activeWeaponDefinition().slot,
      ammo: state.ammo,
      reserve: state.reserveAmmo,
      capacity: activeWeaponDefinition().capacity,
      damage: activeWeaponDefinition().damage,
      range: activeWeaponDefinition().range,
      fireCooldown: activeWeaponDefinition().cooldown,
      reloadTime: activeWeaponDefinition().reloadTime,
      reloading: state.reloadTimer > 0,
      cooldownRemaining: Number(state.weaponCooldown.toFixed(3)),
      shots: state.shots,
      hits: state.hits,
      score: state.score,
      lastShot: state.lastShot,
      inventory: WEAPON_IDS.map((id) => ({
        id,
        name: WEAPON_DEFINITIONS[id].name,
        slot: WEAPON_DEFINITIONS[id].slot,
        owned: state.weapons[id].owned,
        ammo: state.weapons[id].ammo,
        reserve: state.weapons[id].reserve,
      })),
    },
    shop: {
      open: state.mode === "shopping",
      name: "霍尔特枪械铺",
      x: gunsmithPosition.x,
      z: gunsmithPosition.z,
      distance: Number(
        Math.hypot(
          position.x - gunsmithPosition.x,
          position.z - gunsmithPosition.z,
        ).toFixed(2),
      ),
      balance: state.money,
      items: [
        ...["rifle", "shotgun"].map((id) => ({
          id,
          kind: "weapon",
          price: WEAPON_DEFINITIONS[id].price,
          owned: state.weapons[id].owned,
        })),
        ...WEAPON_IDS.map((id) => ({
          id: `${id}-ammo`,
          weaponId: id,
          kind: "ammo",
          price: WEAPON_DEFINITIONS[id].ammoPrice,
          quantity: WEAPON_DEFINITIONS[id].ammoPack,
          available: state.weapons[id].owned,
        })),
      ],
    },
    deadEye: {
      energy: Number(state.deadEye.toFixed(1)),
      active: state.deadEyeActive,
      timeScale: state.deadEyeActive ? 0.26 : 1,
      volleyActive: state.deadEyeVolley,
      marks: deadEyeMarks.map((mark) => ({
        index: mark.index,
        kind: mark.kind,
        id: mark.id,
        label: mark.label,
      })),
      controls: "hold Q, left click to mark, release Q to execute",
    },
    save: {
      available: Boolean(currentSave),
      savedAt: currentSave?.savedAt ?? null,
      chapter: currentSave?.summary?.chapter ?? null,
      stage: currentSave?.game?.stage ?? null,
      objective: currentSave?.summary?.objective ?? null,
      lastAction: lastSaveAction,
    },
    performance: {
      graphicsMode: runtimeSettings.graphicsMode,
      effectiveQuality: runtimeSettings.effectiveQuality,
      presetLabel: activeGraphicsPreset().label,
      measuredFps: runtimeSettings.measuredFps
        ? Number(runtimeSettings.measuredFps.toFixed(1))
        : null,
      pixelRatio: renderer.getPixelRatio(),
      shadows: renderer.shadowMap.enabled,
      effectDensity: activeGraphicsPreset().effectDensity,
      mouseSensitivity: runtimeSettings.mouseSensitivity,
      masterVolume: runtimeSettings.masterVolume,
    },
    audio: gameAudio.getState(),
    world: {
      bounds: { ...WORLD_BOUNDS },
      playableSize: {
        width: WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX,
        depth: WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ,
      },
      discoveredRegions: [...state.discoveredRegions],
      expandedRegions: expandedWorld.regions.map((region) => ({
        id: region.id,
        name: region.name,
        description: region.description,
        x: region.x,
        z: region.z,
        distance: Number(
          Math.hypot(position.x - region.x, position.z - region.z).toFixed(2),
        ),
        discovered: state.discoveredRegions.includes(region.id),
      })),
    },
    mission: {
      title: "黑松岭逃犯",
      completed: state.bountyComplete,
      bountyAccepted: [
        "track",
        "combat",
        "loot",
        "return-bounty",
        "mission-complete",
      ].includes(state.stage) || state.bountyComplete,
      bountyProof: state.bountyProof,
      reward: 75,
      activeBandits,
      camp: {
        x: outlawCampPosition.x,
        z: outlawCampPosition.z,
      },
      board: {
        x: bountyBoardPosition.x,
        z: bountyBoardPosition.z,
      },
      sheriff: {
        name: "哈兰·贝尔",
        role: "尘水镇警长",
        x: sheriffPosition.x,
        z: sheriffPosition.z,
        visible: bountyMissionWorld.sheriff.visible,
      },
    },
    story: {
      chapter: currentChapter,
      title:
        currentChapter === 4
          ? "铁路战争"
          : currentChapter === 3
            ? "午夜列车"
            : currentChapter === 2
              ? "河谷密电"
              : "黑松岭逃犯",
      clueRecovered: state.storyClue,
      bridgeEvidenceFound: state.bridgeEvidence,
      chapterTwoCompleted: state.chapterTwoComplete,
      completed:
        currentChapter === 4
          ? state.chapterFourComplete
          : currentChapter === 3
            ? state.chapterThreeComplete
            : currentChapter === 2
              ? state.chapterTwoComplete
              : state.bountyComplete,
      dialogue: dialogueLine
        ? {
            id: state.dialogue.id,
            speaker: dialogueLine.speaker,
            text: dialogueLine.text,
            line: state.dialogue.index + 1,
            total: STORY_DIALOGUES[state.dialogue.id].length,
          }
        : null,
      targets: {
        informant: {
          name: "艾达·沃恩",
          x: informantPosition.x,
          z: informantPosition.z,
          visible: storyWorld.informant.visible,
        },
        telegraphSatchel: {
          x: telegraphCluePosition.x,
          z: telegraphCluePosition.z,
          visible: storyWorld.telegraphClue.visible,
        },
        lineman: {
          name: "托马斯·奎尔",
          role: "河谷铁路线务员",
          x: Number(storyWorld.lineman.position.x.toFixed(2)),
          z: Number(storyWorld.lineman.position.z.toFixed(2)),
          wounded: true,
          visible: storyWorld.lineman.visible,
        },
        bridgeEvidence: {
          x: bridgeEvidencePosition.x,
          z: bridgeEvidencePosition.z,
          visible: storyWorld.bridgeEvidence.visible,
        },
      },
      chapterThree: {
        started: state.chapterThreeStarted,
        title: "午夜列车",
        trainVisible: chapterThreeWorld.train.visible,
        trainBoarded: state.trainBoarded,
        manifestRecovered: state.trainManifest,
        secondDeedBookRecovered: state.secondDeedBook,
        completed: state.chapterThreeComplete,
        activeRailroadGuards,
        train: {
          name: "午夜特别车 · 17号",
          x: midnightTrainPosition.x,
          z: midnightTrainPosition.z,
          scale: { ...TRAIN_SCALE },
          boardingX: trainBoardPosition.x,
          boardingZ: trainBoardPosition.z,
          exitX: trainExitPosition.x,
          exitZ: trainExitPosition.z,
          canDisembark:
            state.trainBoarded &&
            TRAIN_INTERIOR_STAGES.has(state.stage) &&
            state.stage !== "train-ambush",
          interiorDeckY: Number(TRAIN_DECK_Y.toFixed(2)),
          interiorBounds: { ...TRAIN_DECK_BOUNDS },
          interiorSize: {
            length: Number(
              (TRAIN_DECK_BOUNDS.maxX - TRAIN_DECK_BOUNDS.minX).toFixed(2),
            ),
            width: Number(
              (TRAIN_DECK_BOUNDS.maxZ - TRAIN_DECK_BOUNDS.minZ).toFixed(2),
            ),
          },
          playerOnInteriorDeck:
            isTrainInteriorStage() &&
            isWithinTrainDeck(position.x, position.z, -0.05),
        },
        manifest: {
          x: trainManifestPosition.x,
          z: trainManifestPosition.z,
          visible: chapterThreeWorld.manifest.visible,
        },
        marlowe: {
          name: "玛格丽特·莫罗",
          role: "河谷铁路土地收购主管 · 代号 M",
          x: marlowePosition.x,
          z: marlowePosition.z,
          visible: chapterThreeWorld.marlowe.visible,
        },
        deedCase: {
          x: secondDeedPosition.x,
          z: secondDeedPosition.z,
          visible: chapterThreeWorld.deedCase.visible,
        },
      },
      chapterFour: {
        started: state.chapterFourStarted,
        title: "铁路战争",
        deedsDelivered: state.deedsDelivered,
        completed: state.chapterFourComplete,
        marloweDecision: state.marloweDecision,
        activeRanchRaiders,
        ranch: {
          name: "石楠牧场",
          x: ranchDefenseCenter.x,
          z: -103,
          briefingX: ranchBriefingPosition.x,
          briefingZ: ranchBriefingPosition.z,
          defensesVisible: chapterFourWorld.barricades.visible,
        },
        ruth: {
          name: "露丝·石楠",
          role: "石楠牧场主",
          x: ranchBriefingPosition.x,
          z: ranchBriefingPosition.z,
          visible: chapterFourWorld.ruth.visible,
        },
        marlowe: {
          x: ranchMarlowePosition.x,
          z: ranchMarlowePosition.z,
          visible: chapterFourWorld.ranchMarlowe.visible,
        },
        choices: {
          witness: {
            x: witnessChoicePosition.x,
            z: witnessChoicePosition.z,
            visible: chapterFourWorld.witnessChoice.visible,
          },
          custody: {
            x: custodyChoicePosition.x,
            z: custodyChoicePosition.z,
            visible: chapterFourWorld.custodyChoice.visible,
          },
        },
      },
    },
    interaction: state.interaction,
    activeTargets,
    visibleLandmarks: landmarkData,
    controls: {
      move: "WASD or arrow keys",
      sprint: "Shift",
      interact: "E or Space for horse, missions, clues, and dialogue",
      aim: "right mouse",
      shoot: "left mouse",
      deadEye: "hold Q, left click to mark, release Q to execute",
      reload: "R (B test alias)",
      switchWeapon: "1 revolver, 2 rifle, 3 shotgun",
      gunsmith: "approach Holt Gunsmith on foot and press E",
      pause: "Escape, P, or Enter",
      fullscreen: "F",
      mute: "M",
    },
  });
};

if (import.meta.env.DEV) {
  window.__dustwaterMissionTest = {
    placeAtGunsmith(money = 200) {
      if (state.mode !== "playing") setMode("playing");
      state.mounted = false;
      state.dialogue = null;
      state.money = Math.max(0, Math.floor(finiteNumber(money, 200)));
      state.playerPosition.set(
        gunsmithPosition.x - 1.8,
        0,
        gunsmithPosition.z,
      );
      state.horsePosition.set(
        gunsmithPosition.x - 5,
        0,
        gunsmithPosition.z + 4,
      );
      state.cameraYaw = -Math.PI / 2;
      state.heading = Math.PI / 2;
      setRootToTerrain(player, state.playerPosition);
      setRootToTerrain(horse, state.horsePosition);
      updateObjective();
      updateCamera(1, true);
      render();
      return state.interaction === "open-gunsmith";
    },
    openGunsmith,
    closeGunsmith,
    purchaseShopItem,
    equipWeapon,
    setMoney(amount) {
      state.money = Math.max(0, Math.floor(finiteNumber(amount, 0)));
      if (state.mode === "shopping") renderShop();
      render();
      return state.money;
    },
    setWeaponAmmo(id, ammo, reserve) {
      const definition = WEAPON_DEFINITIONS[id];
      const inventory = state.weapons[id];
      if (!definition || !inventory?.owned) return false;
      inventory.ammo = THREE.MathUtils.clamp(
        Math.floor(finiteNumber(ammo, inventory.ammo)),
        0,
        definition.capacity,
      );
      inventory.reserve = THREE.MathUtils.clamp(
        Math.floor(finiteNumber(reserve, inventory.reserve)),
        0,
        MAX_WEAPON_RESERVE,
      );
      if (state.activeWeaponId === id) loadActiveWeaponAmmo();
      render();
      return true;
    },
    grantAllWeapons() {
      for (const id of WEAPON_IDS) {
        const definition = WEAPON_DEFINITIONS[id];
        state.weapons[id] = {
          owned: true,
          ammo: definition.capacity,
          reserve: definition.starterReserve,
        };
      }
      loadActiveWeaponAmmo();
      render();
      return true;
    },
    startCombat() {
      state.stage = "combat";
      state.mounted = false;
      state.health = 100;
      state.playerPosition.set(-40, 0, -7.2);
      state.horsePosition.set(-34, 0, -4);
      setRootToTerrain(player, state.playerPosition);
      setRootToTerrain(horse, state.horsePosition);
      resetBandits(true);
      state.cameraYaw = 0;
      state.cameraPitch = 0.34;
      state.aimElevation = 0;
      updateCamera(1, true);
      render();
    },
    aimAtBandit(id) {
      const bandit = bandits.find((candidate) => candidate.userData.id === id);
      if (!bandit?.userData.active) return false;
      state.aiming = true;
      const aimPoint = bandit.position.clone();
      aimPoint.y = terrainHeight(aimPoint.x, aimPoint.z) + 1.5;
      const toBandit = aimPoint.clone().sub(state.playerPosition);
      state.cameraYaw = Math.atan2(-toBandit.x, -toBandit.z);
      for (let iteration = 0; iteration < 7; iteration += 1) {
        updateCamera(1, true);
        camera.updateMatrixWorld(true);
        const projected = aimPoint.clone().project(camera);
        state.cameraYaw = normalizeAngle(
          state.cameraYaw - projected.x * 0.42,
        );
        state.aimElevation = THREE.MathUtils.clamp(
          state.aimElevation + projected.y * 0.3,
          -0.3,
          0.42,
        );
      }
      updateCamera(1, true);
      render();
      return true;
    },
    placeAtLoot() {
      state.mounted = false;
      state.playerPosition.set(
        outlawCampPosition.x,
        0,
        outlawCampPosition.z + 2.4,
      );
      setRootToTerrain(player, state.playerPosition);
      updateCamera(1, true);
      updateObjective();
      render();
    },
    placeAtBoard() {
      state.mounted = false;
      state.playerPosition.set(
        bountyBoardPosition.x,
        0,
        bountyBoardPosition.z + 2.9,
      );
      state.cameraYaw = 0;
      setRootToTerrain(player, state.playerPosition);
      updateCamera(1, true);
      updateObjective();
      render();
    },
    prepareBountyBriefing() {
      state.mounted = false;
      state.stage = "bounty-board";
      state.bountyProof = false;
      state.bountyComplete = false;
      state.dialogue = null;
      state.toastTimer = 0;
      toast.classList.remove("is-visible");
      state.playerPosition.set(
        bountyBoardPosition.x,
        0,
        bountyBoardPosition.z + 2.9,
      );
      state.horsePosition.set(
        bountyBoardPosition.x + 4,
        0,
        bountyBoardPosition.z + 4,
      );
      state.cameraYaw = 0;
      setRootToTerrain(player, state.playerPosition);
      setRootToTerrain(horse, state.horsePosition);
      updateStoryWorld(0);
      updateCamera(1, true);
      updateObjective();
      render();
    },
    placeNearTavern() {
      state.mounted = false;
      state.playerPosition.set(tavernPosition.x + 4, 0, tavernPosition.z + 1);
      setRootToTerrain(player, state.playerPosition);
      updateCamera(1, true);
      gameAudio.update({
        playing: true,
        playerX: state.playerPosition.x,
        playerZ: state.playerPosition.z,
        tavernX: tavernPosition.x,
        tavernZ: tavernPosition.z,
        speed: 0,
        elapsed: state.elapsed,
      });
      render();
    },
    beginChapterTwo() {
      state.mounted = false;
      state.bountyProof = false;
      state.bountyComplete = true;
      state.money = 87;
      state.storyClue = false;
      state.bridgeEvidence = false;
      state.chapterTwoComplete = false;
      state.chapterThreeStarted = false;
      state.trainBoarded = false;
      state.trainManifest = false;
      state.secondDeedBook = false;
      state.chapterThreeComplete = false;
      state.dialogue = null;
      state.stage = "meet-informant";
      state.playerPosition.set(
        informantPosition.x + 2.35,
        0,
        informantPosition.z,
      );
      state.horsePosition.set(
        bountyBoardPosition.x + 2,
        0,
        bountyBoardPosition.z + 2,
      );
      state.toastTimer = 0;
      toast.classList.remove("is-visible");
      state.cameraYaw = Math.PI / 2;
      setRootToTerrain(player, state.playerPosition);
      setRootToTerrain(horse, state.horsePosition);
      updateStoryWorld(0);
      updateCamera(1, true);
      updateObjective();
      render();
    },
    placeAtTelegraphClue() {
      state.mounted = false;
      state.playerPosition.set(
        telegraphCluePosition.x,
        0,
        telegraphCluePosition.z + 2.5,
      );
      state.cameraYaw = 0;
      setRootToTerrain(player, state.playerPosition);
      updateStoryWorld(0);
      updateCamera(1, true);
      updateObjective();
      render();
    },
    placeAtBridgeEvidence() {
      state.mounted = false;
      state.playerPosition.set(
        bridgeEvidencePosition.x - 2.4,
        0,
        bridgeEvidencePosition.z + 2.6,
      );
      state.cameraYaw = 0;
      setRootToTerrain(player, state.playerPosition);
      updateStoryWorld(0);
      updateCamera(1, true);
      updateObjective();
      render();
    },
    prepareChapterThreeBoarding() {
      state.mounted = false;
      state.bountyComplete = true;
      state.money = 87;
      state.storyClue = true;
      state.bridgeEvidence = true;
      state.chapterTwoComplete = true;
      state.chapterThreeStarted = true;
      state.trainBoarded = false;
      state.trainManifest = false;
      state.secondDeedBook = false;
      state.chapterThreeComplete = false;
      state.dialogue = null;
      state.stage = "board-midnight-train";
      state.playerPosition.set(
        trainBoardPosition.x,
        0,
        trainBoardPosition.z + 1.45,
      );
      state.horsePosition.set(
        trainBoardPosition.x + 6.5,
        0,
        trainBoardPosition.z + 4.4,
      );
      state.toastTimer = 0;
      toast.classList.remove("is-visible");
      state.cameraYaw = 0;
      state.heading = Math.PI;
      resetRailroadGuards(false);
      setRootToTerrain(player, state.playerPosition);
      setRootToTerrain(horse, state.horsePosition);
      updateStoryWorld(0);
      updateChapterThreeWorld(0);
      updateCamera(1, true);
      updateObjective();
      render();
    },
    placeAtTrainManifest() {
      state.mounted = false;
      state.bountyComplete = true;
      state.money = 87;
      state.chapterTwoComplete = true;
      state.chapterThreeStarted = true;
      state.trainBoarded = true;
      state.dialogue = null;
      state.stage = "search-mail-car";
      state.playerPosition.copy(trainCheckpointPosition);
      state.cameraYaw = 0;
      state.heading = -Math.PI / 2;
      setPlayerToSurface();
      updateStoryWorld(0);
      updateChapterThreeWorld(0);
      updateCamera(1, true);
      updateObjective();
      render();
    },
    startTrainAmbush() {
      state.mounted = false;
      state.health = 100;
      state.bountyComplete = true;
      state.money = 87;
      state.chapterTwoComplete = true;
      state.chapterThreeStarted = true;
      state.trainBoarded = true;
      state.trainManifest = true;
      state.dialogue = null;
      state.stage = "train-ambush";
      state.playerPosition.copy(trainCheckpointPosition);
      state.horsePosition.set(
        trainBoardPosition.x + 5.2,
        0,
        trainBoardPosition.z + 3.8,
      );
      state.cameraYaw = 0;
      state.cameraPitch = 0.34;
      state.aimElevation = 0;
      setPlayerToSurface();
      setRootToTerrain(horse, state.horsePosition);
      resetRailroadGuards(true);
      updateChapterThreeWorld(0);
      updateCamera(1, true);
      updateObjective();
      render();
    },
    aimAtRailroadGuard(id) {
      const guard = railroadGuards.find(
        (candidate) => candidate.userData.id === id,
      );
      if (!guard?.userData.active) return false;
      state.aiming = true;
      const aimPoint = guard.position.clone();
      aimPoint.y = TRAIN_DECK_Y + 1.5;
      const toGuard = aimPoint.clone().sub(state.playerPosition);
      state.cameraYaw = Math.atan2(-toGuard.x, -toGuard.z);
      for (let iteration = 0; iteration < 7; iteration += 1) {
        updateCamera(1, true);
        camera.updateMatrixWorld(true);
        const projected = aimPoint.clone().project(camera);
        state.cameraYaw = normalizeAngle(
          state.cameraYaw - projected.x * 0.42,
        );
        state.aimElevation = THREE.MathUtils.clamp(
          state.aimElevation + projected.y * 0.3,
          -0.3,
          0.42,
        );
      }
      updateCamera(1, true);
      render();
      return true;
    },
    prepareMarloweConfrontation() {
      state.mounted = false;
      state.bountyComplete = true;
      state.money = 87;
      state.chapterTwoComplete = true;
      state.chapterThreeStarted = true;
      state.trainBoarded = true;
      state.trainManifest = true;
      state.secondDeedBook = false;
      state.chapterThreeComplete = false;
      state.dialogue = null;
      state.stage = "confront-m";
      railroadGuards.forEach((guard) => {
        guard.userData.active = false;
        guard.userData.mode = "down";
        guard.userData.death = 0.75;
      });
      state.playerPosition.set(
        marlowePosition.x + 1.45,
        0,
        -49,
      );
      state.cameraYaw = 0;
      state.heading = -Math.PI / 2;
      setPlayerToSurface();
      updateRailroadGuards(0);
      updateChapterThreeWorld(0);
      updateCamera(1, true);
      updateObjective();
      render();
    },
    placeAtRanchBriefing() {
      state.mounted = false;
      state.health = 100;
      state.bountyComplete = true;
      state.money = 127;
      state.storyClue = true;
      state.bridgeEvidence = true;
      state.chapterTwoComplete = true;
      state.chapterThreeStarted = true;
      state.trainBoarded = false;
      state.trainManifest = true;
      state.secondDeedBook = true;
      state.chapterThreeComplete = true;
      state.chapterFourStarted = true;
      state.deedsDelivered = false;
      state.marloweDecision = null;
      state.chapterFourComplete = false;
      state.dialogue = null;
      state.stage = "chapter-four-ride";
      state.playerPosition.set(
        ranchBriefingPosition.x,
        0,
        ranchBriefingPosition.z + 2.4,
      );
      state.horsePosition.set(
        ranchBriefingPosition.x + 4.2,
        0,
        ranchBriefingPosition.z + 3.2,
      );
      state.cameraYaw = 0;
      state.heading = Math.PI;
      resetRanchRaiders(false);
      setRootToTerrain(player, state.playerPosition);
      setRootToTerrain(horse, state.horsePosition);
      updateChapterThreeWorld(0);
      updateChapterFourWorld(0);
      updateObjective();
      updateCamera(1, true);
      render();
    },
    startRanchDefense() {
      state.mounted = false;
      state.health = 100;
      replenishOwnedWeapons();
      state.bountyComplete = true;
      state.money = 127;
      state.chapterTwoComplete = true;
      state.chapterThreeStarted = true;
      state.trainBoarded = false;
      state.trainManifest = true;
      state.secondDeedBook = true;
      state.chapterThreeComplete = true;
      state.chapterFourStarted = true;
      state.deedsDelivered = true;
      state.marloweDecision = null;
      state.chapterFourComplete = false;
      state.dialogue = null;
      state.stage = "ranch-defense";
      state.playerPosition.copy(ranchCheckpointPosition);
      state.horsePosition.set(
        ranchCheckpointPosition.x + 5,
        0,
        ranchCheckpointPosition.z + 3,
      );
      state.cameraYaw = Math.PI;
      state.cameraPitch = 0.34;
      state.aimElevation = 0;
      state.heading = 0;
      resetRanchRaiders(true);
      setRootToTerrain(player, state.playerPosition);
      setRootToTerrain(horse, state.horsePosition);
      updateChapterFourWorld(0);
      updateRanchRaiders(0);
      updateObjective();
      updateCamera(1, true);
      render();
    },
    aimAtRanchRaider(id) {
      const raider = ranchRaiders.find(
        (candidate) => candidate.userData.id === id,
      );
      if (!raider?.userData.active) return false;
      state.aiming = true;
      const aimPoint = raider.position.clone();
      aimPoint.y =
        terrainHeight(aimPoint.x, aimPoint.z) + 1.5;
      const toRaider = aimPoint.clone().sub(state.playerPosition);
      state.cameraYaw = Math.atan2(-toRaider.x, -toRaider.z);
      for (let iteration = 0; iteration < 7; iteration += 1) {
        updateCamera(1, true);
        camera.updateMatrixWorld(true);
        const projected = aimPoint.clone().project(camera);
        state.cameraYaw = normalizeAngle(
          state.cameraYaw - projected.x * 0.42,
        );
        state.aimElevation = THREE.MathUtils.clamp(
          state.aimElevation + projected.y * 0.3,
          -0.3,
          0.42,
        );
      }
      updateCamera(1, true);
      render();
      return true;
    },
    prepareRanchAftermath() {
      state.mounted = false;
      state.health = 100;
      state.money = 127;
      state.bountyComplete = true;
      state.chapterTwoComplete = true;
      state.chapterThreeStarted = true;
      state.trainBoarded = false;
      state.trainManifest = true;
      state.secondDeedBook = true;
      state.chapterThreeComplete = true;
      state.chapterFourStarted = true;
      state.deedsDelivered = true;
      state.marloweDecision = null;
      state.chapterFourComplete = false;
      state.dialogue = null;
      state.stage = "ranch-aftermath";
      ranchRaiders.forEach((raider) => {
        raider.userData.hp = 0;
        raider.userData.active = false;
        raider.userData.mode = "down";
        raider.userData.death = 0.72;
      });
      state.playerPosition.set(
        ranchBriefingPosition.x,
        0,
        ranchBriefingPosition.z + 2.2,
      );
      state.cameraYaw = 0;
      state.heading = Math.PI;
      setRootToTerrain(player, state.playerPosition);
      updateRanchRaiders(0);
      updateChapterFourWorld(0);
      updateObjective();
      updateCamera(1, true);
      render();
    },
    prepareMarloweChoice(choice = "witness") {
      state.mounted = false;
      state.health = 100;
      state.money = 127;
      state.bountyComplete = true;
      state.chapterTwoComplete = true;
      state.chapterThreeStarted = true;
      state.trainBoarded = false;
      state.trainManifest = true;
      state.secondDeedBook = true;
      state.chapterThreeComplete = true;
      state.chapterFourStarted = true;
      state.deedsDelivered = true;
      state.marloweDecision = null;
      state.chapterFourComplete = false;
      state.dialogue = null;
      state.stage = "marlowe-choice";
      ranchRaiders.forEach((raider) => {
        raider.userData.hp = 0;
        raider.userData.active = false;
        raider.userData.mode = "down";
        raider.userData.death = 0.72;
      });
      const choicePosition =
        choice === "custody"
          ? custodyChoicePosition
          : witnessChoicePosition;
      state.playerPosition.set(
        choicePosition.x,
        0,
        choicePosition.z + 2.1,
      );
      state.cameraYaw = 0;
      state.heading = Math.PI;
      setRootToTerrain(player, state.playerPosition);
      updateRanchRaiders(0);
      updateChapterFourWorld(0);
      updateObjective();
      updateCamera(1, true);
      render();
    },
    prepareBountyTurnIn() {
      state.mounted = false;
      state.stage = "return-bounty";
      state.bountyProof = true;
      state.bountyComplete = false;
      state.money = 12;
      state.toastTimer = 0;
      toast.classList.remove("is-visible");
      state.playerPosition.set(
        bountyBoardPosition.x,
        0,
        bountyBoardPosition.z + 2.9,
      );
      state.cameraYaw = 0;
      state.horsePosition.set(
        bountyBoardPosition.x + 4,
        0,
        bountyBoardPosition.z + 3,
      );
      setRootToTerrain(player, state.playerPosition);
      setRootToTerrain(horse, state.horsePosition);
      updateStoryWorld(0);
      updateCamera(1, true);
      updateObjective();
      render();
    },
    placeAtExpandedRegion(id) {
      const region = expandedWorld.regions.find(
        (candidate) => candidate.id === id,
      );
      if (!region) return false;
      state.dialogue = null;
      state.mounted = true;
      state.speed = 0;
      const arrivalX =
        region.id === "red-rock-canyon" ? region.x - 12 : region.x;
      state.horsePosition.set(arrivalX, 0, region.z + 14);
      state.playerPosition.copy(state.horsePosition);
      state.cameraYaw = 0;
      state.heading = Math.PI;
      state.horseHeading = Math.PI;
      setRootToTerrain(horse, state.horsePosition);
      updatePlayerMovement(0);
      updateRegionDiscovery();
      updateCamera(1, true);
      render();
      return true;
    },
    defeatPlayer() {
      damagePlayer(100, "黑松岭首领");
      updateObjective();
      render();
    },
  };
}

let manualControl = false;
window.advanceTime = async (ms) => {
  manualControl = true;
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let index = 0; index < steps; index += 1) update(1 / 60);
  render();
};

let previousFrameTime = performance.now();
function animationLoop(now = performance.now()) {
  const frameDt = Math.max(0, (now - previousFrameTime) / 1000);
  const dt = Math.min(frameDt, 0.05);
  previousFrameTime = now;
  if (!manualControl) {
    update(dt);
    updateAdaptiveGraphics(frameDt);
    render();
  }
  requestAnimationFrame(animationLoop);
}

applyGraphicsQuality();
updateCamera(1, true);
refreshSaveUi();
render();
animationLoop();
