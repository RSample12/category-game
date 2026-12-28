/** Runs in the page: sets up 3D models and draws them with soft shadows on a clear background. */
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
/** Puts one model in the scene: `s` is its longest side, and x, y, z is the middle of its base. */
const place = async (scene, { m, x = 0, y = 0, z = 0, s = 1, r = 0, tilt = 0 }) => {
  const { scene: model } = await loader.loadAsync(`/models/${m}.glb`);
  const box = new T.Box3().setFromObject(model);
  const size = box.getSize(new T.Vector3());
  const mid = box.getCenter(new T.Vector3());
  model.position.set(-mid.x, -box.min.y, -mid.z);
  const holder = new T.Group();
  holder.add(model);
  holder.scale.setScalar(s / Math.max(size.x, size.y, size.z));
  holder.rotation.set(0, (r * Math.PI) / 180, (tilt * Math.PI) / 180);
  holder.position.set(x, y, z);
  holder.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.material = o.material.clone();
    o.material.metalness = 0;
    o.material.roughness = 0.75;
  });
  scene.add(holder);
};
const solid = (scene, { shape, at = [0, 0, 0], size, color, glow, turn = [0, 0, 0], scale = [1, 1, 1], see = 1 }) => {
  const geo = shape === 'box' ? new T.BoxGeometry(...size) : shape === 'ball' ? new T.SphereGeometry(size[0], 48, 32) : new T.CylinderGeometry(...size, 64);
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ color, roughness: 0.8, ...(see < 1 && { transparent: true, opacity: see, depthWrite: false, side: T.DoubleSide }), ...(glow && { emissive: color, emissiveIntensity: glow }) }));
  mesh.position.set(...at);
  mesh.rotation.set(...turn);
  mesh.scale.set(...scale);
  mesh.castShadow = !glow && see === 1;
  mesh.receiveShadow = see === 1;
  scene.add(mesh);
};

window.shoot = async ({ w, h, models = [], solids = [], cam, look = [0, 0, 0], fov = 28, sun = [5, 9, 6], sunColor = '#fff4e0', sunPower = 3, sky = '#ffffff', earth = '#b9a8d8', fill = 1.6, lamps = [], floor = true, dark = 0.25 }) => {
  const scene = new T.Scene();
  await Promise.all(models.map((m) => place(scene, m)));
  solids.forEach((s) => solid(scene, s));
  scene.add(new T.HemisphereLight(sky, earth, fill));
  const light = new T.DirectionalLight(sunColor, sunPower);
  light.position.set(...sun);
  light.castShadow = true;
  light.shadow.mapSize.set(4096, 4096);
  light.shadow.radius = 6;
  light.shadow.normalBias = 0.03;
  Object.assign(light.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 40 });
  scene.add(light);
  for (const { at, color, power } of lamps) {
    const lamp = new T.PointLight(color, power, 0, 1.6);
    lamp.position.set(...at);
    scene.add(lamp);
  }
  if (floor) {
    const ground = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity: dark }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
  }
  const camera = new T.PerspectiveCamera(fov, w / h, 0.1, 200);
  camera.position.set(...cam);
  camera.lookAt(...look);
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(2);
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/png');
  renderer.dispose();
  return url;
};
window.ready = true;
