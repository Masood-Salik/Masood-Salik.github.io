import * as THREE from "./vendor/three.module.min.js";
import { createCharacter } from "./character.js";

const canvas = document.querySelector("[data-webgl-canvas]");
const shell = document.querySelector("[data-webgl-shell]");
const loading = document.querySelector("[data-loading]");
const fallback = document.querySelector("[data-webgl-fallback]");
const sceneCurrent = document.querySelector("[data-scene-current]");
const sections = [...document.querySelectorAll("[data-scene]")];
const navLinks = [...document.querySelectorAll("[data-nav-scene]")];
const projectLinks = [...document.querySelectorAll("[data-project-index]")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
} catch (error) {
  canvas.hidden = true;
  loading.hidden = true;
  fallback.hidden = false;
  throw error;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
camera.position.set(0.2, 4.15, 12.3);

const cream = new THREE.Color(0xeef3f9);
const navy = new THREE.Color(0x061a40);
const projectsCream = new THREE.Color(0xdde8f6);
const currentBackground = cream.clone();
scene.background = currentBackground;
scene.fog = new THREE.Fog(cream, 14, 28);

const world = new THREE.Group();
scene.add(world);

const hemi = new THREE.HemisphereLight(0xfff7e9, 0x7d684d, 2.4);
scene.add(hemi);

const keyLight = new THREE.DirectionalLight(0xffd6ad, 5.2);
keyLight.position.set(-4, 9, 8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.left = -10;
keyLight.shadow.camera.right = 10;
keyLight.shadow.camera.top = 10;
keyLight.shadow.camera.bottom = -4;
scene.add(keyLight);

const rimLight = new THREE.PointLight(0x42e5ee, 12, 18, 2);
rimLight.position.set(5, 5, -3);
scene.add(rimLight);

const warmLight = new THREE.PointLight(0xff7a18, 8, 15, 2);
warmLight.position.set(1, 3, 5);
scene.add(warmLight);

// Palette and character proportions adapted from the newer, cuter reference build in
// Archive/Character_References/scene.js (masood-lab-cute-interactive-preview.png).
const materials = {
  skin: new THREE.MeshStandardMaterial({ color: 0xb97954, roughness: 0.78 }),
  skinLight: new THREE.MeshStandardMaterial({ color: 0xbc896b, roughness: 0.75 }),
  hair: new THREE.MeshStandardMaterial({ color: 0x17130f, roughness: 0.94 }),
  beard: new THREE.MeshStandardMaterial({ color: 0x141313, roughness: 1 }),
  lip: new THREE.MeshStandardMaterial({ color: 0x8e4e45, roughness: 0.94 }),
  navy: new THREE.MeshStandardMaterial({ color: 0x293b56, roughness: 0.67 }),
  navyDark: new THREE.MeshStandardMaterial({ color: 0x3c5272, roughness: 0.65 }),
  shirt: new THREE.MeshStandardMaterial({ color: 0xf1eee5, roughness: 0.84 }),
  shoe: new THREE.MeshStandardMaterial({ color: 0x16191d, roughness: 0.34, metalness: 0.08 }),
  silver: new THREE.MeshStandardMaterial({
    color: 0xb7a58b,
    metalness: 0.74,
    roughness: 0.27,
  }),
  lens: new THREE.MeshPhysicalMaterial({
    color: 0xc7e7eb,
    transparent: true,
    opacity: 0.18,
    roughness: 0.08,
    transmission: 0.2,
    side: THREE.DoubleSide,
  }),
  eyeWhite: new THREE.MeshStandardMaterial({ color: 0xf5f1e8, roughness: 0.55 }),
  pupil: new THREE.MeshStandardMaterial({ color: 0x35261f, roughness: 0.5 }),
  catchlight: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
  blush: new THREE.MeshStandardMaterial({
    color: 0xe89087,
    roughness: 0.72,
    transparent: true,
    opacity: 0.72,
  }),
  desk: new THREE.MeshStandardMaterial({ color: 0xd7c8aa, roughness: 0.76 }),
  deskEdge: new THREE.MeshStandardMaterial({ color: 0x8e7654, roughness: 0.68 }),
  deskMetal: new THREE.MeshStandardMaterial({ color: 0x68757b, roughness: 0.4, metalness: 0.55 }),
  monitor: new THREE.MeshStandardMaterial({ color: 0x252f35, roughness: 0.44, metalness: 0.22 }),
  screen: new THREE.MeshStandardMaterial({
    color: 0x0a1a27,
    emissive: 0x0c4250,
    emissiveIntensity: 1.4,
    roughness: 0.36,
  }),
  board: new THREE.MeshStandardMaterial({ color: 0x1d765c, roughness: 0.62 }),
  chip: new THREE.MeshStandardMaterial({ color: 0x151c20, roughness: 0.44 }),
  copper: new THREE.MeshStandardMaterial({
    color: 0xe39649,
    metalness: 0.62,
    roughness: 0.35,
  }),
  cyan: new THREE.MeshStandardMaterial({
    color: 0x63d4d1,
    emissive: 0x1eb5ca,
    emissiveIntensity: 3,
    roughness: 0.28,
  }),
  orange: new THREE.MeshStandardMaterial({
    color: 0xffb44a,
    emissive: 0xa63200,
    emissiveIntensity: 0.7,
    roughness: 0.56,
  }),
  cable: new THREE.MeshStandardMaterial({ color: 0x33424a, roughness: 0.58 }),
  red: new THREE.MeshStandardMaterial({ color: 0xe86b5c, roughness: 0.5 }),
  green: new THREE.MeshStandardMaterial({
    color: 0x75d69b,
    emissive: 0x75d69b,
    emissiveIntensity: 1.4,
  }),
};

const setShadow = (object, cast = true, receive = true) => {
  object.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = cast;
    child.receiveShadow = receive;
  });
  return object;
};

const mesh = (geometry, material, position = [0, 0, 0]) => {
  const result = new THREE.Mesh(geometry, material);
  result.position.set(...position);
  result.castShadow = true;
  result.receiveShadow = true;
  return result;
};

const capsule = (radius, length, material) =>
  mesh(new THREE.CapsuleGeometry(radius, length, 8, 18), material);

// Core-only rounded-box approximation (matches the newer reference build's helper) —
// avoids a second, fragile CDN add-on import for a real rounded-corner geometry.
const roundedBox = (width, height, depth, material, position = [0, 0, 0]) =>
  mesh(new THREE.BoxGeometry(width, height, depth, 3, 3, 3), material, position);

// Bench, screens, meter, circuit board, cables, and wall backdrop adopted from
// Archive/Character_References/scene.js ("Embedded Systems Lab"). Kept at this scene's
// existing scale (~1.75x the reference's) so it still matches the character's height and
// the day-scene camera framing.
function createCanvasScreen({ width, height, position, rotation = [0, 0, 0], draw, frameMaterial, stand = false }) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.rotation.set(...rotation);

  const frame = mesh(new THREE.BoxGeometry(width, height, 0.2), frameMaterial ?? materials.monitor);
  group.add(frame);

  // A visible stand grounds the screen on the desk instead of it reading as floating
  // in front of the wall.
  if (stand) {
    const standColumn = mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.62, 12), materials.monitor, [0, -height / 2 - 0.31, -0.02]);
    group.add(standColumn);
    const foot = mesh(new THREE.BoxGeometry(0.68, 0.08, 0.42), materials.monitor, [0, -height / 2 - 0.62, 0.08]);
    group.add(foot);
  }

  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = 640;
  screenCanvas.height = 360;
  const context = screenCanvas.getContext("2d");
  const texture = new THREE.CanvasTexture(screenCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const displayMaterial = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  const display = mesh(
    new THREE.PlaneGeometry(width - 0.14, height - 0.14),
    displayMaterial,
    [0, 0, 0.101],
  );
  display.castShadow = false;
  display.receiveShadow = false;
  group.add(display);

  const redraw = (timeMs) => {
    draw(context, screenCanvas.width, screenCanvas.height, timeMs);
    texture.needsUpdate = true;
  };
  redraw(0);

  return { group, redraw };
}

function drawScreenGrid(context, width, height) {
  context.strokeStyle = "rgba(99, 212, 209, 0.10)";
  context.lineWidth = 1;
  for (let x = 20; x < width; x += 32) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, height);
    context.stroke();
  }
  for (let y = 20; y < height; y += 32) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }
}

function createCodeScreen(position, rotation) {
  const colors = ["#63d4d1", "#ffb44a", "#75d69b", "#dde8e7", "#e86b5c"];
  return createCanvasScreen({
    width: 2.25,
    height: 1.28,
    position,
    rotation,
    stand: true,
    draw(context, width, height, timeMs) {
      context.fillStyle = "#071116";
      context.fillRect(0, 0, width, height);
      context.fillStyle = "#12242c";
      context.fillRect(0, 0, 96, height);

      context.fillStyle = "#63d4d1";
      context.font = "600 18px ui-monospace, SFMono-Regular, Consolas, monospace";
      context.fillText("LAB / CTRL", 24, 36);

      for (let index = 0; index < 4; index += 1) {
        context.fillStyle = index === 1 ? "#ffb44a" : "#47616d";
        context.fillRect(24, 78 + index * 54, 42, 8);
        context.fillRect(24, 94 + index * 54, 25, 5);
      }

      context.font = "15px ui-monospace, SFMono-Regular, Consolas, monospace";
      const cursorRow = Math.floor(timeMs / 700) % 9;
      for (let row = 0; row < 12; row += 1) {
        const y = 42 + row * 24;
        const indent = 124 + ((row * 29) % 74);
        const lineWidth = 115 + ((row * 53) % 250);
        context.fillStyle = colors[row % colors.length];
        context.globalAlpha = row === cursorRow ? 1 : 0.74;
        context.fillRect(indent, y, lineWidth, 5);
        if (row % 3 === 0) {
          context.fillStyle = "#637680";
          context.fillRect(indent + lineWidth + 12, y, 54, 5);
        }
      }
      context.globalAlpha = 1;
    },
  });
}

function createScopeScreen(position, rotation) {
  return createCanvasScreen({
    width: 1.74,
    height: 1.03,
    position,
    rotation,
    stand: true,
    draw(context, width, height, timeMs) {
      context.fillStyle = "#061217";
      context.fillRect(0, 0, width, height);
      drawScreenGrid(context, width, height);

      context.fillStyle = "#8aa0a8";
      context.font = "15px ui-monospace, SFMono-Regular, Consolas, monospace";
      context.fillText("CH1  PWM", 22, 30);
      context.fillText("25.00 kHz", width - 145, 30);
      context.fillStyle = "#ffb44a";
      context.fillText("DUTY 60%", width - 125, height - 18);

      const highY = height * 0.33;
      const lowY = height * 0.68;
      const period = 116;
      const highWidth = period * 0.6;
      const phase = (timeMs * 0.04) % period;

      context.strokeStyle = "#63d4d1";
      context.shadowColor = "#63d4d1";
      context.shadowBlur = 7;
      context.lineWidth = 4;
      context.lineJoin = "round";
      context.beginPath();
      let x = -period - phase;
      context.moveTo(x, lowY);
      while (x < width + period) {
        context.lineTo(x, lowY);
        context.lineTo(x, highY);
        context.lineTo(x + highWidth, highY);
        context.lineTo(x + highWidth, lowY);
        context.lineTo(x + period, lowY);
        x += period;
      }
      context.stroke();
      context.shadowBlur = 0;

      context.fillStyle = "#75d69b";
      context.font = "13px ui-monospace, SFMono-Regular, Consolas, monospace";
      context.fillText("3.3 V", 20, highY - 12);
      context.fillText("0 V", 20, lowY + 22);
    },
  });
}

function createDigitalMeter(position, rotation = [0, 0, 0]) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.rotation.set(...rotation);

  const body = mesh(new THREE.BoxGeometry(0.96, 1.44, 0.35), materials.orange);
  group.add(body);

  const meterCanvas = document.createElement("canvas");
  meterCanvas.width = 300;
  meterCanvas.height = 160;
  const context = meterCanvas.getContext("2d");
  const texture = new THREE.CanvasTexture(meterCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const displayMaterial = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  const display = mesh(new THREE.PlaneGeometry(0.72, 0.37), displayMaterial, [0, 0.32, 0.186]);
  display.castShadow = false;
  group.add(display);

  const redraw = (timeMs) => {
    context.fillStyle = "#bcd3ad";
    context.fillRect(0, 0, meterCanvas.width, meterCanvas.height);
    context.fillStyle = "#23362d";
    context.font = "700 58px ui-monospace, SFMono-Regular, Consolas, monospace";
    const value = 3.28 + Math.sin(timeMs * 0.0013) * 0.03;
    context.fillText(value.toFixed(2), 30, 90);
    context.font = "700 22px ui-monospace, SFMono-Regular, Consolas, monospace";
    context.fillText("V DC", 206, 132);
    texture.needsUpdate = true;
  };
  redraw(0);

  const dial = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 24), materials.monitor, [0, -0.3, 0.21]);
  dial.rotation.x = Math.PI / 2;
  group.add(dial);

  for (const [x, ledMaterial] of [
    [-0.23, materials.cable],
    [0.23, materials.red],
  ]) {
    const port = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 16), ledMaterial, [x, -0.56, 0.21]);
    port.rotation.x = Math.PI / 2;
    group.add(port);
  }

  return { group, redraw };
}

function createCable(start, end, cableMaterial) {
  const midpoint = start.clone().lerp(end, 0.5);
  midpoint.y -= 0.52;
  const curve = new THREE.QuadraticBezierCurve3(start, midpoint, end);
  return mesh(new THREE.TubeGeometry(curve, 32, 0.032, 8, false), cableMaterial);
}

function createWorkbench() {
  const group = new THREE.Group();
  group.name = "ElectronicsWorkbench";

  // Dedicated (non-shared) emissive materials for anything that blinks, so animating
  // them doesn't also pulse the static orange/cyan trim used elsewhere on the desk.
  const leds = [];
  const makeLed = (baseColor, emissiveColor, speed, phase) => {
    const material = new THREE.MeshStandardMaterial({
      color: baseColor,
      emissive: emissiveColor,
      emissiveIntensity: 1,
      roughness: 0.3,
    });
    leds.push({ material, speed, phase });
    return material;
  };

  const originX = 1.9;

  const top = mesh(new THREE.BoxGeometry(5.6, 0.28, 1.65), materials.desk, [originX, 2.62, -1.35]);
  group.add(top);

  const backRail = mesh(new THREE.BoxGeometry(5.6, 0.24, 0.2), materials.deskEdge, [originX, 2.98, -2.13]);
  group.add(backRail);

  for (const x of [-0.65, 4.45]) {
    for (const z of [-1.86, -0.82]) {
      const leg = mesh(new THREE.CylinderGeometry(0.12, 0.15, 2.65, 12), materials.deskMetal, [x, 1.28, z]);
      group.add(leg);
    }
  }

  const shelf = mesh(new THREE.BoxGeometry(5.25, 0.16, 0.72), materials.deskEdge, [originX, 1.16, -1.72]);
  group.add(shelf);

  // Compact desktop controls for the left workstation.
  const keyboardX = originX - 1.75;
  const keyboardZ = -0.72;
  const keyboard = mesh(
    new THREE.BoxGeometry(1.2, 0.055, 0.38),
    materials.monitor,
    [keyboardX, 2.79, keyboardZ]
  );
  group.add(keyboard);

  const keyGeometry = new THREE.BoxGeometry(0.15, 0.025, 0.072);
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 5; column += 1) {
      const key = mesh(
        keyGeometry,
        materials.deskMetal,
        [
          keyboardX + (column - 2) * 0.19,
          2.83,
          keyboardZ - 0.1 + row * 0.1,
        ]
      );
      group.add(key);
    }
  }

  const spacebar = mesh(
    new THREE.BoxGeometry(0.46, 0.025, 0.06),
    materials.deskMetal,
    [keyboardX, 2.83, keyboardZ + 0.145]
  );
  group.add(spacebar);

  const mouseX = originX - 0.95;
  const mouseZ = -0.66;
  const mouse = mesh(
    new THREE.SphereGeometry(0.13, 20, 14),
    materials.monitor,
    [mouseX, 2.81, mouseZ]
  );
  mouse.scale.set(0.78, 0.34, 1.12);
  group.add(mouse);

  const mouseWheel = mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.05, 12),
    materials.deskMetal,
    [mouseX, 2.858, mouseZ - 0.045]
  );
  mouseWheel.rotation.z = Math.PI / 2;
  group.add(mouseWheel);
  // Small, purposeful bench details replace the oversized PCB: a parts tray with loose
  // resistors and capacitors, a compact soldering station, iron, and solder spool.
  const partsTray = mesh(
    new THREE.BoxGeometry(0.76, 0.055, 0.42),
    materials.deskEdge,
    [originX - 0.65, 2.79, -1.05],
  );
  group.add(partsTray);

  for (let index = 0; index < 5; index += 1) {
    const resistor = mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.16, 10),
      index % 2 ? materials.orange : materials.cyan,
      [originX - 0.9 + index * 0.12, 2.845, -1.12 + (index % 2) * 0.13],
    );
    resistor.rotation.z = Math.PI / 2;
    group.add(resistor);
  }

  for (let index = 0; index < 3; index += 1) {
    group.add(
      mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.1, 12),
        index === 1 ? materials.orange : materials.cyan,
        [originX - 0.48 + index * 0.1, 2.87, -1.0],
      ),
    );
  }

  const solderStation = mesh(
    new THREE.BoxGeometry(0.42, 0.28, 0.34),
    materials.monitor,
    [originX + 0.2, 2.9, -1.08],
  );
  group.add(solderStation);

  const stationKnob = mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.04, 18),
    materials.deskMetal,
    [originX + 0.12, 2.89, -0.895],
  );
  stationKnob.rotation.x = Math.PI / 2;
  group.add(stationKnob);
  group.add(
    mesh(
      new THREE.SphereGeometry(0.035, 12, 8),
      makeLed(0x75d69b, 0x75d69b, 1.25, 0.5),
      [originX + 0.31, 2.96, -0.895],
    ),
  );

  const ironGrip = capsule(0.045, 0.32, materials.orange);
  ironGrip.position.set(originX + 0.66, 2.84, -0.99);
  ironGrip.rotation.z = Math.PI / 2;
  group.add(ironGrip);
  const ironTip = mesh(
    new THREE.CylinderGeometry(0.016, 0.028, 0.22, 12),
    materials.silver,
    [originX + 0.97, 2.84, -0.99],
  );
  ironTip.rotation.z = Math.PI / 2;
  group.add(ironTip);

  const solderSpool = mesh(
    new THREE.TorusGeometry(0.11, 0.025, 8, 24),
    materials.silver,
    [originX + 0.78, 2.82, -1.31],
  );
  solderSpool.rotation.x = Math.PI / 2;
  group.add(solderSpool);

  const codeScreen = createCodeScreen([originX - 1.55, 4.05, -1.85], [0, 0.16, 0]);
  const scopeScreen = createScopeScreen([originX + 1.95, 4.02, -1.85], [0, -0.16, 0]);
  group.add(codeScreen.group, scopeScreen.group);

  const meter = createDigitalMeter([originX + 2.58, 3.26, -1.15], [0.02, -0.2, 0]);
  meter.group.scale.setScalar(0.72);
  group.add(meter.group);

  const plantPot = mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.36, 16), materials.shirt, [originX + 2, 1.42, -1.7]);
  group.add(plantPot);
  for (let leaf = 0; leaf < 5; leaf += 1) {
    const leafMesh = mesh(
      new THREE.SphereGeometry(0.18, 12, 8),
      materials.board,
      [originX + 2 + Math.sin(leaf) * 0.2, 1.76 + (leaf % 2) * 0.16, -1.7],
    );
    leafMesh.scale.set(0.55, 1.25, 0.42);
    leafMesh.rotation.z = leaf * 0.55;
    group.add(leafMesh);
  }

  group.userData.leds = leds;
  group.userData.animatedScreens = [codeScreen, scopeScreen, meter];

  setShadow(group);
  return group;
}

function createScanner() {
  const group = new THREE.Group();
  group.name = "SystemsScanner";
  group.scale.setScalar(0.001);

  const ringMaterial = new THREE.MeshStandardMaterial({
    color: 0x42e5ee,
    emissive: 0x1fb6d4,
    emissiveIntensity: 5,
    transparent: true,
    opacity: 0.9,
    roughness: 0.28,
  });

  for (let ring = 0; ring < 5; ring += 1) {
    const ringMesh = mesh(new THREE.TorusGeometry(1.25 + ring * 0.14, 0.055, 10, 48), ringMaterial, [1.65, 0.18 - ring * 0.04, 0]);
    ringMesh.rotation.x = Math.PI / 2;
    group.add(ringMesh);
  }

  const beamMaterial = new THREE.MeshBasicMaterial({
    color: 0x42e5ee,
    transparent: true,
    opacity: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam = mesh(new THREE.CylinderGeometry(1.45, 0.9, 6.4, 32, 1, true), beamMaterial, [1.65, 3.1, 0]);
  group.add(beam);

  const scanLine = mesh(new THREE.TorusGeometry(1.2, 0.025, 8, 48), ringMaterial, [1.65, 1, 0]);
  scanLine.rotation.x = Math.PI / 2;
  group.add(scanLine);

  return { group, rings: group.children.filter((child) => child.geometry?.type === "TorusGeometry"), scanLine };
}

function makeLabelTexture(title, subtitle, accent) {
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 512;
  labelCanvas.height = 256;
  const context = labelCanvas.getContext("2d");
  context.fillStyle = "#101a2d";
  context.fillRect(0, 0, 512, 256);
  context.strokeStyle = accent;
  context.lineWidth = 8;
  context.strokeRect(12, 12, 488, 232);
  context.fillStyle = accent;
  context.font = "700 34px monospace";
  context.fillText(title, 36, 84);
  context.fillStyle = "#eaf8f8";
  context.font = "24px sans-serif";
  context.fillText(subtitle, 36, 142);
  context.fillStyle = "#7891ad";
  context.font = "18px monospace";
  context.fillText("SELECTED SYSTEM / MS", 36, 204);
  const texture = new THREE.CanvasTexture(labelCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createProjectModules() {
  const group = new THREE.Group();
  group.name = "ProjectModules";
  group.scale.setScalar(0.001);
  const data = [
    ["TIA / 25 Gbps", "TSMC 65 nm", "#42e5ee"],
    ["BIOMED / IoT", "Sensors + alerts", "#ffc936"],
    ["FPGA / ZYNQ", "Bring-up + test", "#f0dd65"],
  ];

  const modules = data.map(([title, subtitle, accent], index) => {
    const moduleGroup = new THREE.Group();
    const moduleMaterial = new THREE.MeshStandardMaterial({
      color: index === 1 ? 0x7a5c0c : 0x0d2b59,
      metalness: 0.18,
      roughness: 0.52,
    });
    const body = mesh(new THREE.BoxGeometry(2.0, 1.05, 0.28), moduleMaterial);
    moduleGroup.add(body);
    const labelMaterial = new THREE.MeshBasicMaterial({
      map: makeLabelTexture(title, subtitle, accent),
    });
    moduleGroup.add(mesh(new THREE.PlaneGeometry(1.82, 0.88), labelMaterial, [0, 0, 0.15]));
    moduleGroup.position.set(0.2 + index * 2.15, 3.3 + (index % 2) * 1.35, -0.6 - index * 0.3);
    moduleGroup.userData.basePosition = moduleGroup.position.clone();
    group.add(moduleGroup);
    return moduleGroup;
  });

  return { group, modules };
}

const character = createCharacter();
const baseHeadScale = character.head.scale.clone();

const workbench = createWorkbench();
const scanner = createScanner();
const projectModules = createProjectModules();
world.add(character.root, workbench, scanner.group, projectModules.group);

const floor = mesh(new THREE.PlaneGeometry(64, 64), new THREE.MeshStandardMaterial({ color: 0xcbd8e8, roughness: 0.94 }), [0, -0.08, -2]);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
world.add(floor);

const grid = new THREE.GridHelper(56, 56, 0x7d92ad, 0xb5c4d8);
grid.position.set(0, -0.025, -2);
grid.material.transparent = true;
grid.material.opacity = 0.28;
world.add(grid);

const pointer = new THREE.Vector2();
const pointerTarget = new THREE.Vector2();
let dragYaw = 0;
let dragPitch = 0;
let dragging = false;
let pointerDownX = 0;
let pointerDownY = 0;
let previousPointerX = 0;
let previousPointerY = 0;
let waveStartedAt = -100;
let targetScene = 0;
let sceneBlend = 0;
let activeProject = -1;
let animationRunning = false;
let sceneInView = true;
const clock = new THREE.Clock();

const damp = (current, target, smoothing = 0.08) => current + (target - current) * smoothing;
const clamp = THREE.MathUtils.clamp;
const smoothstep = (min, max, value) => {
  const x = clamp((value - min) / (max - min), 0, 1);
  return x * x * (3 - 2 * x);
};

function updateCharacter(time) {
  const stateOne = smoothstep(0.2, 1, sceneBlend);
  const stateTwo = smoothstep(1.15, 2, sceneBlend);
  const scale = THREE.MathUtils.lerp(1.79, 1.92, stateOne);
  character.root.scale.setScalar(scale);
  character.root.position.x = THREE.MathUtils.lerp(THREE.MathUtils.lerp(2.72, 1.65, stateOne), 2.25, stateTwo);
  character.root.position.y = -0.08;
  character.root.rotation.y = THREE.MathUtils.lerp(-0.1, 0.08, stateOne) + stateTwo * 0.16;

  const age = time - waveStartedAt;
  const wave = age >= 0 && age < 2.5 ? Math.sin(Math.PI * age / 2.5) ** 0.65 : 0;
  character.wavingArm.arm.rotation.z = 0.12 + wave * 2.06;
  character.wavingArm.elbow.rotation.z = wave * (0.77 + (reducedMotion ? 0 : Math.sin(age * 13) * 0.34));

  character.head.rotation.y = damp(character.head.rotation.y, pointer.x * 0.22, 0.12);
  character.head.rotation.x = damp(character.head.rotation.x, -pointer.y * 0.12, 0.12);
  const scannerClearance = 1 - Math.min(1, Math.abs(sceneBlend - 1));
  const headScale = 1 - scannerClearance * 0.09;
  character.head.scale.copy(baseHeadScale).multiplyScalar(headScale);
  character.head.position.y = 2.58 - scannerClearance * 0.035
    + (reducedMotion ? 0 : Math.sin(time * 2) * 0.01);

  const blinkPhase = reducedMotion ? 0 : time % 4.7;
  const blink = blinkPhase > 4.54 ? Math.max(0.08, Math.abs(Math.sin((blinkPhase - 4.54) * 20))) : 1;
  character.eyes.forEach((eye) => { eye.scale.y = 0.033 * blink; });
  character.pupils.forEach((pupil, index) => {
    const side = index === 0 ? -1 : 1;
    pupil.position.x = side * 0.176 + pointer.x * 0.016;
    pupil.scale.y = 0.030 * blink;
  });
}

// Drives the workbench's small live elements: blinking circuit LEDs, a sweeping meter
// readout and a scrolling PWM square-wave trace. Kept static under
// prefers-reduced-motion, matching the rest of the scene's motion policy.
let lastScreenUpdate = -Infinity;

function updateWorkbenchDynamics(time) {
  if (reducedMotion) return;
  const timeMs = time * 1000;

  (workbench.userData.leds || []).forEach(({ material, speed, phase }) => {
    material.emissiveIntensity = 1.4 + Math.sin(time * speed + phase) * 1.1;
  });

  // Canvas textures do not need to redraw at monitor refresh rate.
  if (timeMs - lastScreenUpdate > 100) {
    (workbench.userData.animatedScreens || []).forEach((screen) => screen.redraw(timeMs));
    lastScreenUpdate = timeMs;
  }
}

function updateEnvironment(time) {
  const stateOne = smoothstep(0.16, 1, sceneBlend);
  const stateTwo = smoothstep(1.15, 2, sceneBlend);
  const scannerFocus = 1 - Math.min(1, Math.abs(sceneBlend - 1));

  workbench.position.x = -stateOne * 12;
  workbench.rotation.y = stateOne * -0.24;
  workbench.scale.setScalar(1 - stateOne * 0.18);
  updateWorkbenchDynamics(time);

  const scannerScale = Math.max(0.001, scannerFocus);
  scanner.group.scale.setScalar(scannerScale);
  scanner.scanLine.position.y = 0.85 + ((time * 1.25) % 4.9);
  scanner.rings.forEach((ring, index) => {
    ring.rotation.z = reducedMotion ? 0 : time * (index % 2 ? 0.18 : -0.14);
  });

  projectModules.group.scale.setScalar(Math.max(0.001, stateTwo));
  projectModules.group.position.x = 0.4;
  projectModules.modules.forEach((module, index) => {
    const base = module.userData.basePosition;
    const hover = activeProject === index ? 0.35 : 0;
    module.position.y = base.y + (reducedMotion ? 0 : Math.sin(time * 1.3 + index * 1.8) * 0.16) + hover;
    module.rotation.y = -0.3 + (reducedMotion ? 0 : Math.sin(time * 0.7 + index) * 0.08);
    module.scale.setScalar(damp(module.scale.x, activeProject === index ? 1.12 : 1, 0.12));
  });

  currentBackground.lerpColors(cream, navy, stateOne);
  currentBackground.lerp(projectsCream, stateTwo);
  scene.background.copy(currentBackground);
  scene.fog.color.copy(currentBackground);

  floor.material.color.lerpColors(new THREE.Color(0xcbd8e8), new THREE.Color(0x06204d), stateOne);
  floor.material.color.lerp(new THREE.Color(0xbfd0e6), stateTwo);
  grid.material.color.set(stateOne > 0.45 && stateTwo < 0.45 ? 0x42e5ee : 0x7d92ad);
  grid.material.opacity = THREE.MathUtils.lerp(0.28, 0.55, scannerFocus);

  rimLight.intensity = THREE.MathUtils.lerp(12, 32, scannerFocus);
  warmLight.intensity = THREE.MathUtils.lerp(8, 3, scannerFocus);
  keyLight.intensity = THREE.MathUtils.lerp(5.2, 2.8, scannerFocus);
  hemi.intensity = THREE.MathUtils.lerp(2.4, 1.2, scannerFocus);
}

const orbitTarget = new THREE.Vector3();
const orbitSpherical = new THREE.Spherical();
const orbitOffset = new THREE.Vector3();

// Drag orbits the camera rather than spinning the character. The character, floor,
// grid and directional light stay in a fixed relationship, so cast shadows no longer
// slide across the ground as the view is rotated.
function updateCamera() {
  const mobile = window.innerWidth <= 900;
  // Slide the picture away from the text. Small screens show it smaller, below the
  // introduction and then above the lists. Narrow windows slide it sideways.
  const width = window.innerWidth;
  const height = window.innerHeight;
  const blend = clamp(sceneBlend, 0, 1);
  const narrow = clamp((1.6 - width / height) / 0.46, 0, 1);
  const shiftX = mobile ? 0 : THREE.MathUtils.lerp(0.02 + narrow * 0.1, narrow * -0.06, blend);
  const shiftY = mobile ? THREE.MathUtils.lerp(0.24, -0.1, blend) : 0;
  camera.zoom = mobile ? 0.49 : 1;
  camera.setViewOffset(width, height, -shiftX * width, -shiftY * height, width, height);
  orbitTarget.set(mobile ? 1.1 : 1.35, 3.0, -0.35);

  const radius = mobile ? 16.6 : 13.75;
  const baseAzimuth = mobile ? 0.042 : -0.084;
  const baseElevation = mobile ? 0.04 : 0.084;

  orbitSpherical.radius = radius;
  orbitSpherical.theta = baseAzimuth - dragYaw + pointer.x * 0.032;
  orbitSpherical.phi = clamp(
    Math.PI / 2 - baseElevation - dragPitch - pointer.y * 0.016,
    0.42,
    Math.PI / 2 + 0.12,
  );

  orbitOffset.setFromSpherical(orbitSpherical).add(orbitTarget);
  camera.position.x = damp(camera.position.x, orbitOffset.x, 0.08);
  camera.position.y = damp(camera.position.y, orbitOffset.y, 0.08);
  camera.position.z = damp(camera.position.z, orbitOffset.z, 0.08);
  camera.lookAt(orbitTarget);
}

function renderFrame(time = 0) {
  if (!reducedMotion) {
    pointer.x = damp(pointer.x, pointerTarget.x, 0.1);
    pointer.y = damp(pointer.y, pointerTarget.y, 0.1);
    sceneBlend = damp(sceneBlend, targetScene, 0.045);
  } else {
    pointer.copy(pointerTarget);
    sceneBlend = targetScene;
  }

  updateCharacter(time);
  updateEnvironment(time);
  updateCamera();
  renderer.render(scene, camera);
}

function animate() {
  renderFrame(clock.getElapsedTime());
}

function startAnimation() {
  if (animationRunning || !sceneInView || document.hidden) return;
  animationRunning = true;
  if (reducedMotion) {
    renderFrame(0);
  } else {
    renderer.setAnimationLoop(animate);
  }
}

function stopAnimation() {
  if (!animationRunning) return;
  animationRunning = false;
  renderer.setAnimationLoop(null);
}

function resize() {
  const width = shell.clientWidth;
  const height = shell.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(height, 1);
  camera.updateProjectionMatrix();
  renderFrame(clock.getElapsedTime());
}

const resizeObserver = new ResizeObserver(resize);
resizeObserver.observe(shell);

const updatePointer = (event) => {
  const bounds = canvas.getBoundingClientRect();
  pointerTarget.x = clamp(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -1, 1);
  pointerTarget.y = clamp(-(((event.clientY - bounds.top) / bounds.height) * 2 - 1), -1, 1);
  if (reducedMotion) renderFrame(0);
};

canvas.addEventListener("pointerdown", (event) => {
  dragging = true;
  pointerDownX = event.clientX;
  pointerDownY = event.clientY;
  previousPointerX = event.clientX;
  previousPointerY = event.clientY;
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  updatePointer(event);
  if (!dragging) return;
  const deltaX = event.clientX - previousPointerX;
  const deltaY = event.clientY - previousPointerY;
  dragYaw += deltaX * 0.006;
  dragPitch = clamp(dragPitch + deltaY * 0.003, -0.4, 0.4);
  previousPointerX = event.clientX;
  previousPointerY = event.clientY;
});

canvas.addEventListener("pointerup", (event) => {
  const distance = Math.hypot(event.clientX - pointerDownX, event.clientY - pointerDownY);
  dragging = false;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  if (distance < 7) {
    waveStartedAt = clock.getElapsedTime();
    if (reducedMotion) renderFrame(0);
  }
});

canvas.addEventListener("pointercancel", () => {
  dragging = false;
});

const sceneObserver = new IntersectionObserver(
  (entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;

    targetScene = Number(visible.target.dataset.scene);
    sceneCurrent.textContent = String(targetScene + 1).padStart(2, "0");
    navLinks.forEach((link) => {
      const current = Number(link.dataset.navScene) === targetScene;
      if (current) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });

    const lightHeader = targetScene === 1;
    document.querySelector(".site-header").style.color = lightHeader ? "#ffffff" : "#13203a";
    document.querySelector(".site-header nav").style.background = lightHeader
      ? "rgba(6, 26, 64, .78)"
      : "rgba(238, 243, 249, .84)";
    document.querySelector(".header-contact").style.color = "#13203a";

    if (reducedMotion) renderFrame(0);
  },
  { threshold: [0.28, 0.5, 0.72] },
);
sections.forEach((section) => sceneObserver.observe(section));

const visibleSceneSections = new Set();
const sceneVisibilityObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) visibleSceneSections.add(entry.target);
      else visibleSceneSections.delete(entry.target);
    });
    sceneInView = visibleSceneSections.size > 0;
    if (sceneInView) startAnimation();
    else stopAnimation();
  },
  { rootMargin: "20% 0px" },
);
sections.forEach((section) => sceneVisibilityObserver.observe(section));

projectLinks.forEach((link) => {
  const index = Number(link.dataset.projectIndex);
  link.addEventListener("pointerenter", () => {
    activeProject = index;
  });
  link.addEventListener("pointerleave", () => {
    activeProject = -1;
  });
  link.addEventListener("focus", () => {
    activeProject = index;
  });
  link.addEventListener("blur", () => {
    activeProject = -1;
  });
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopAnimation();
  else startAnimation();
});

resize();
renderFrame(0);
requestAnimationFrame(() => {
  loading.classList.add("is-complete");
  window.setTimeout(() => {
    loading.hidden = true;
  }, 520);
});
startAnimation();
