// Character check page for Phase 2B. Bundled with esbuild into app.js.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CHARACTERS } from './characters.js';

const stage = document.getElementById('stage');
const status = document.getElementById('status');
const errorBox = document.getElementById('error');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CREAM = 0xFAF1E0, RED = 0xC40042;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.setClearColor(CREAM);
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 50);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;
controls.maxPolarAngle = Math.PI * 0.52;

// Soft studio light from every side, so skin and cloth read as matte and rounded.
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
scene.add(new THREE.HemisphereLight(0xffffff, 0xd8c8b0, 1.0));
const key = new THREE.DirectionalLight(0xfff4ea, 2.0);
key.position.set(1.5, 3, 2.5);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.radius = 5;
key.shadow.bias = -0.0005;
Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5 });
scene.add(key);
const fill = new THREE.DirectionalLight(0xffffff, 0.7);
fill.position.set(-2, 1.2, 1.5);
scene.add(fill);
const ground = new THREE.Mesh(new THREE.CircleGeometry(4, 48), new THREE.ShadowMaterial({ opacity: 0.16 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const loader = new GLTFLoader();
const cache = new Map();
let current = null, mixer = null, action = null, shadesOn = false;

function resize() {
  const { clientWidth: w, clientHeight: h } = stage;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);

function button(parent, label, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => onClick(b));
  parent.appendChild(b);
  return b;
}
function press(parent, chosen) {
  for (const b of parent.children) b.setAttribute('aria-pressed', String(b === chosen));
}

async function show(def, chosenButton) {
  press(document.getElementById('characters'), chosenButton);
  status.textContent = 'Loading ' + def.label;
  try {
    if (!cache.has(def.file)) {
      // Models ship as base64 inside small script files, because the page
      // host serves scripts but not .glb files.
      const path = def.file;
      const packed = (await import(path)).default;
      const bytes = Uint8Array.from(atob(packed), (c) => c.charCodeAt(0));
      const gltf = await loader.parseAsync(bytes.buffer, '');
      let triangles = 0;
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.frustumCulled = false;
        triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      });
      cache.set(def.file, { gltf, triangles });
    }
  } catch (err) {
    errorBox.hidden = false;
    errorBox.textContent = 'Could not load ' + def.label + '. Reload the page to try again.';
    return;
  }
  const entry = cache.get(def.file);
  if (current) scene.remove(current.gltf.scene);
  current = { ...entry, def };
  scene.add(entry.gltf.scene);
  mixer = new THREE.AnimationMixer(entry.gltf.scene);
  action = null;

  const h = def.height;
  controls.target.set(0, h * 0.5, 0);
  camera.position.set(h * 0.85, h * 0.7, h * 2.7);
  controls.minDistance = h * 1.2;
  controls.maxDistance = h * 7;
  controls.update();

  const clipBox = document.getElementById('clips');
  clipBox.textContent = '';
  const still = button(clipBox, 'Still', (b) => play(null, b));
  let first = null;
  for (const clip of entry.gltf.animations) {
    const label = clip.name.replace(/_/g, ' ');
    const b = button(clipBox, label, (btn) => play(clip, btn));
    if (clip.name === def.startClip) first = [clip, b];
  }
  if (first && !reducedMotion) play(first[0], first[1]); else play(null, still);

  const shades = document.getElementById('shades');
  shades.hidden = !def.shades;
  applyShades();
}

function play(clip, chosenButton) {
  press(document.getElementById('clips'), chosenButton);
  mixer.stopAllAction();
  action = null;
  if (!clip) return;
  action = mixer.clipAction(clip);
  action.reset().play();
}

function applyShades() {
  if (!current) return;
  const def = current.def;
  current.gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const label = o.name + ' ' + (o.parent ? o.parent.name : '');
    if (def.shades && label.includes(def.shades)) o.visible = shadesOn;
    if (def.glasses && label.includes(def.glasses)) o.visible = !shadesOn;
  });
  document.getElementById('shades').setAttribute('aria-pressed', String(shadesOn));
}
document.getElementById('shades').addEventListener('click', () => { shadesOn = !shadesOn; applyShades(); });

let redBackdrop = false;
document.getElementById('backdrop').addEventListener('click', (e) => {
  redBackdrop = !redBackdrop;
  renderer.setClearColor(redBackdrop ? RED : CREAM);
  stage.classList.toggle('on-red', redBackdrop);
  e.currentTarget.setAttribute('aria-pressed', String(redBackdrop));
});

const charBox = document.getElementById('characters');
const buttons = CHARACTERS.map((def) => button(charBox, def.label, (b) => show(def, b)));

const clock = new THREE.Clock();
let frames = 0, since = performance.now(), fps = 0;
function tick() {
  requestAnimationFrame(tick);
  const dt = clock.getDelta();
  if (mixer) mixer.update(dt);
  controls.update();
  renderer.render(scene, camera);
  frames += 1;
  const now = performance.now();
  if (now - since >= 1000) {
    fps = Math.round((frames * 1000) / (now - since));
    frames = 0;
    since = now;
    if (current) status.textContent = `${current.def.label}: ${fps} frames a second here, ${Math.round(current.triangles).toLocaleString('en')} triangles`;
  }
}
resize();
show(CHARACTERS[0], buttons[0]);
tick();
window.__check = { get fps() { return fps; }, get current() { return current && current.def.label; } };
