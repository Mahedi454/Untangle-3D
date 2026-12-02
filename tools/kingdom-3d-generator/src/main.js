import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import JSZip from 'jszip';
import { groupToGlb, measure } from './export/glb.js';
import { MODELS, allEntries, buildModel, modelFileName } from './models/registry.js';

const params = new URLSearchParams(location.search);
const capture = params.get('capture') === '1';
if (capture) document.body.classList.add('capture');

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const status = (msg) => {
  $('status').textContent = msg;
};

// ------------------------------------------------------------------ scene
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9d8ee'); // soft sky behind the grass tile

const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
const HOME = { pos: new THREE.Vector3(3.5, 3.0, 3.5), target: new THREE.Vector3(0, 0.78, 0) };

// soft, consistent lighting: sky/ground fill + one key light from the upper left (art bible)
scene.add(new THREE.HemisphereLight('#ffffff', '#6aa04c', 1.15));
const sun = new THREE.DirectionalLight('#fff4dd', 2.1);
sun.position.set(-3.5, 6, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -3;
sun.shadow.camera.right = 3;
sun.shadow.camera.top = 3;
sun.shadow.camera.bottom = -3;
sun.shadow.bias = -0.0005;
scene.add(sun);

// preview-only ground (never exported): a grass tile with a diamond footprint marker
const ground = new THREE.Mesh(
  new THREE.CylinderGeometry(4.6, 4.6, 0.06, 64),
  new THREE.MeshStandardMaterial({ color: '#70C94B', roughness: 1 }),
);
ground.position.y = -0.03;
ground.receiveShadow = true;
scene.add(ground);
const footprint = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 0.002, 2)),
  new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45 }),
);
footprint.position.y = 0.003;
scene.add(footprint);

let activeCamera = camera;
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 2.2;
controls.maxDistance = 14;
controls.maxPolarAngle = Math.PI / 2 - 0.05;

function resetCamera() {
  camera.position.copy(HOME.pos);
  controls.target.copy(HOME.target);
  controls.update();
}

function resize() {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

// ------------------------------------------------------------------ current model
let current = null; // { group, id, level }
let wire = false;

function setWire(on) {
  wire = on;
  current?.group.traverse((o) => {
    if (o.isMesh) o.material.wireframe = on;
  });
}

function disposeCurrent() {
  if (!current) return;
  scene.remove(current.group);
  current.group.traverse((o) => {
    if (o.isMesh) o.geometry.dispose();
  });
  current = null;
}

function showStats(group, label) {
  const m = measure(group);
  $('stats').innerHTML = [
    `<b>${label}</b>`,
    `Meshes: <b>${m.meshes}</b> · Materials: <b>${m.materials}</b>`,
    `Vertices: <b>${m.vertices}</b>`,
    `Triangles: <b>${m.triangles}</b>`,
    `Size (tiles): <b>${m.size.x} × ${m.size.y} × ${m.size.z}</b>`,
  ].join('<br/>');
}

/** Points the camera at the model's measured bounding sphere so every model is fully in frame. */
function frameModel(group) {
  const sphere = new THREE.Box3().setFromObject(group).getBoundingSphere(new THREE.Sphere());
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const dist = (sphere.radius / Math.sin(fov / 2)) * 1.08;
  const dir = new THREE.Vector3(1, 0.82, 1).normalize();
  HOME.target.copy(sphere.center);
  HOME.pos.copy(sphere.center).addScaledVector(dir, dist);
  controls.minDistance = dist * 0.35;
  controls.maxDistance = dist * 3;
  resetCamera();
}

function setModel(group, id, level, label) {
  disposeCurrent();
  current = { group, id, level };
  scene.add(group);
  frameModel(group);
  setWire(wire);
  showStats(group, label);
  const model = MODELS.find((m) => m.id === id);
  $('ref').src = `/${model.reference(level)}`;
}

function showProcedural(id, level) {
  const { group } = buildModel(id, level);
  setModel(group, id, level, `${modelFileName(id, level)} (procedural)`);
}

async function showFromGlb(id, level) {
  const file = modelFileName(id, level);
  const gltf = await new GLTFLoader().loadAsync(`/models/${file}`);
  setModel(gltf.scene, id, level, `${file} (loaded back from GLB)`);
}

// ------------------------------------------------------------------ UI
const buildingSel = $('building');
const levelSel = $('level');
for (const m of MODELS) buildingSel.add(new Option(m.name, m.id));
function fillLevels() {
  const m = MODELS.find((x) => x.id === buildingSel.value);
  levelSel.innerHTML = '';
  for (const l of m.levels) levelSel.add(new Option(`Level ${l}`, String(l)));
}
fillLevels();

function refresh() {
  showProcedural(buildingSel.value, Number(levelSel.value));
}
buildingSel.addEventListener('change', () => {
  fillLevels();
  refresh();
});
levelSel.addEventListener('change', refresh);
$('reset').addEventListener('click', resetCamera);
$('zoomIn').addEventListener('click', () => {
  camera.position.lerp(controls.target, 0.18);
});
$('zoomOut').addEventListener('click', () => {
  camera.position.add(camera.position.clone().sub(controls.target).multiplyScalar(0.2));
});
$('wire').addEventListener('change', (e) => setWire(e.target.checked));
$('auto').addEventListener('change', (e) => {
  controls.autoRotate = e.target.checked;
  controls.autoRotateSpeed = 2.5;
});

function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Saves into assets/kingdom/models via the dev server; falls back to a browser download. */
async function save(name, data, type) {
  try {
    const res = await fetch(`/api/save?name=${encodeURIComponent(name)}`, { method: 'POST', body: data });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error);
    return `saved to assets/kingdom/models/${name} (${json.bytes} bytes)`;
  } catch {
    download(name, data, type);
    return `downloaded ${name}`;
  }
}

$('export').addEventListener('click', async () => {
  if (!current) return;
  const { id, level } = current;
  const name = modelFileName(id, level);
  status('Exporting…');
  const glb = await groupToGlb(buildModel(id, level).group);
  status(await save(name, glb, 'model/gltf-binary'));
});

$('exportAll').addEventListener('click', async () => {
  status('Exporting all models…');
  const zip = new JSZip();
  for (const { id, level, file } of allEntries()) {
    const glb = await groupToGlb(buildModel(id, level).group);
    zip.file(file, glb);
    await save(file, glb, 'model/gltf-binary');
  }
  const data = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  status(await save('kingdom_all_models.zip', data, 'application/zip'));
});

// ------------------------------------------------------------------ start
resize();
resetCamera();
const startModel = params.get('model') ?? MODELS[0].id;
const startLevel = Number(params.get('level') ?? MODELS[0].levels[0]);
buildingSel.value = startModel;
fillLevels();
levelSel.value = String(startLevel);

/**
 * Contact sheet: all ten levels of one building, loaded back from their GLB files and laid out in two rows with an
 * orthographic isometric camera, so the size progression is comparable.  ?sheet=<building>&capture=1
 */
async function startSheet(id) {
  const model = MODELS.find((m) => m.id === id);
  const loader = new GLTFLoader();
  const cols = 5;
  const spacing = model.footprint === 3 ? 4.8 : model.footprint === 2 ? 3.2 : 2.1;
  const right = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2);
  const down = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2);
  sun.castShadow = false;
  scene.remove(ground);
  scene.remove(footprint);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#70C94B', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const box = new THREE.Box3();
  const points = [];
  for (const level of model.levels) {
    const gltf = await loader.loadAsync(`/models/${modelFileName(id, level)}`);
    const g = gltf.scene;
    const i = level - 1;
    const col = i % cols;
    const row = Math.floor(i / cols);
    g.position.copy(right).multiplyScalar((col - (cols - 1) / 2) * spacing).addScaledVector(down, (row - 0.5) * spacing * 1.9);
    scene.add(g);
    const marker = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(model.footprint, 0.002, model.footprint)),
      new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 }),
    );
    marker.position.copy(g.position).setY(0.004);
    scene.add(marker);
    box.expandByObject(g);
    const mb = new THREE.Box3().setFromObject(g);
    const half = model.footprint / 2 + 0.2;
    for (const x of [g.position.x - half, g.position.x + half, mb.min.x, mb.max.x]) {
      for (const z of [g.position.z - half, g.position.z + half, mb.min.z, mb.max.z]) {
        for (const y of [0, mb.max.y]) points.push(new THREE.Vector3(x, y, z));
      }
    }
  }
  const center = box.getCenter(new THREE.Vector3());
  const dir = new THREE.Vector3(1, 0.82, 1).normalize();
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  const aspect = w / h;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
  cam.position.copy(center).addScaledVector(dir, 80);
  cam.lookAt(center);
  cam.updateMatrixWorld(true);
  const inv = cam.matrixWorldInverse;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const pt of points) {
    const p = pt.clone().applyMatrix4(inv);
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  let halfW = ((maxX - minX) / 2) * 1.03;
  let halfH = ((maxY - minY) / 2) * 1.03;
  if (halfW / halfH < aspect) halfW = halfH * aspect;
  else halfH = halfW / aspect;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  cam.left = cx - halfW;
  cam.right = cx + halfW;
  cam.top = cy + halfH;
  cam.bottom = cy - halfH;
  cam.updateProjectionMatrix();
  activeCamera = cam;
  controls.enabled = false;
  status(`${model.name}: levels 1-10 loaded back from GLB`);
}

(async () => {
  if (params.get('sheet')) await startSheet(params.get('sheet'));
  else if (params.get('glb') === '1') await showFromGlb(startModel, startLevel);
  else showProcedural(startModel, startLevel);
  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, activeCamera);
  });
  // tell the screenshot script that at least one full frame has been drawn
  requestAnimationFrame(() => requestAnimationFrame(() => (window.__ready = true)));
})();
