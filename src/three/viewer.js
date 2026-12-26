import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { scenes, bases, hint } from './scenes.js';

const matrix = new THREE.Matrix4(), rotation = new THREE.Quaternion();

// Colours live in tokens.css. Painting one pixel turns any CSS colour into sRGB numbers three.js understands.
const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
const seen = {};
function token(name) {
  if (seen[name]) return seen[name];
  pen.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name);
  pen.fillRect(0, 0, 1, 1);
  const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
  return (seen[name] = new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace));
}
// [roughness, metalness]
const finish = { metal: [0.32, 0.9], fin: [0.38, 0.85], findark: [0.45, 0.6], copper: [0.3, 0.9], gold: [0.28, 0.9], silicon: [0.16, 0.75], chip: [0.5, 0.1], shell: [0.48, 0.35], dark: [0.42, 0.15], substrate: [0.45, 0.05], board: [0.5, 0.1] };
const material = (m, extra) => new THREE.MeshStandardMaterial({ color: token(`--m-${m}`), roughness: finish[m]?.[0] ?? 0.6, metalness: finish[m]?.[1] ?? 0.05, ...extra });

function canvasTexture(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(c.getContext('2d', { willReadFrequently: true })); // drawn in normal memory, not graphics memory
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.onUpdate = () => { c.width = c.height = 0; t.onUpdate = null; }; // the graphics card has its own copy now
  return t;
}
// Copper traces, contact holes and printed marks for bare circuit board, one tile for each TILE mm.
const TILE = 90;
function boardTexture() {
  const t = canvasTexture(1024, 1024, (g) => {
    let seed = 11; const r = (n) => ((seed = (seed * 16807) % 2147483647) / 2147483647) * n;
    g.fillStyle = `#${token('--m-board').getHexString()}`; g.fillRect(0, 0, 1024, 1024);
    g.strokeStyle = 'rgb(150 210 190 / 0.13)'; g.lineWidth = 2.5;
    for (let i = 0; i < 46; i++) {
      const x = r(1024), y = r(1024), run = 60 + r(240), bend = (r(1) < 0.5 ? -1 : 1) * (30 + r(90)), n = 2 + Math.floor(r(6)), flip = r(1) < 0.5;
      for (let k = 0; k < n; k++) { const o = k * 7, p = [[x, y + o], [x + run, y + o], [x + run + Math.abs(bend), y + o + bend], [x + run * 2, y + o + bend]]; g.beginPath(); p.forEach(([a, b]) => (flip ? g.lineTo(b, a) : g.lineTo(a, b))); g.stroke(); }
    }
    g.fillStyle = 'rgb(214 190 130 / 0.5)'; for (let i = 0; i < 260; i++) { g.beginPath(); g.arc(r(1024), r(1024), 2.6, 0, 7); g.fill(); }
    g.strokeStyle = 'rgb(235 240 238 / 0.32)'; g.lineWidth = 2; for (let i = 0; i < 34; i++) g.strokeRect(r(1000), r(1000), 14 + r(26), 10 + r(16));
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function instanced(geometry, mat, items, place) {
  const mesh = new THREE.InstancedMesh(geometry, mat, items.length);
  items.forEach((it, i) => mesh.setMatrixAt(i, place(it)));
  mesh.computeBoundingSphere();
  return mesh;
}
const make = {
  // One mesh for each distinct size, so every box can have softly rounded edges that are not stretched.
  box(s) {
    const sizes = new Map(), big = s.m === 'board' && s.i[0][3] * s.i[0][5] > 900, mat = big ? material('board', { color: 0xffffff, map: boardTexture() }) : material(s.m);
    for (const it of s.i) { const k = it.slice(3).map((v) => v.toFixed(3)).join(); sizes.has(k) ? sizes.get(k).push(it) : sizes.set(k, [it]); }
    return [...sizes.values()].map((items) => {
      const [, , , w, h, d] = items[0], thin = Math.min(w, h, d);
      const g = thin < 0.75 || items.length > 40 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(thin * 0.16, 0.9));
      if (big) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / TILE, p.getZ(i) / TILE); }
      return instanced(g, mat, items, ([x, y, z]) => matrix.makeTranslation(x, y, z));
    });
  },
  cyl: (s) => [instanced(new THREE.CylinderGeometry(1, 1, 1, s.i.length > 60 ? 14 : 32), material(s.m), s.i, ([x, y, z, r, h]) => matrix.compose(new THREE.Vector3(x, y, z), rotation.identity(), new THREE.Vector3(r, h, r)))],
  pipe(s) {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(s.p.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.2), 64, s.r, 14);
    if (s.flat) { const y = s.p[0][1]; g.translate(0, -y, 0).scale(1, s.flat, 1).translate(0, y, 0); }
    return [new THREE.Mesh(g, material(s.m))];
  },
  poly(s, redraw) {
    const turn = s.axis === 'x', shape = new THREE.Shape(s.p.map(([x, z]) => new THREE.Vector2(x, turn ? z : -z)));
    for (const [x, z, a, b] of s.holes ?? []) {
      const y = turn ? z : -z, path = new THREE.Path();
      if (b) path.setFromPoints([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([i, j]) => new THREE.Vector2(x + (i * a) / 2, y + (j * b) / 2))); else path.absarc(x, y, a, 0, Math.PI * 2, true);
      shape.holes.push(path);
    }
    const edge = s.tex ? 0 : Math.min(0.5, s.h * 0.2), g = new THREE.ExtrudeGeometry(shape, { depth: s.h - 2 * edge, bevelEnabled: edge > 0, bevelSize: edge, bevelOffset: -edge, bevelThickness: edge, bevelSegments: 2, curveSegments: 48 }).translate(0, 0, edge);
    // Drawn as (z, y) and pushed along x, or as (x, z) and pushed upwards.
    if (turn) g.applyMatrix4(matrix.set(0, 0, 1, s.y, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); else g.rotateX(-Math.PI / 2).translate(0, s.y, 0);
    const side = material(s.m, { side: turn ? THREE.DoubleSide : THREE.FrontSide });
    if (!s.tex) return [new THREE.Mesh(g, side)];
    const top = new THREE.MeshStandardMaterial({ roughness: 0.5 }), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / s.size[0], 1 - p.getZ(i) / s.size[1]);
    top.map = new THREE.TextureLoader().load(s.tex, redraw); top.map.colorSpace = THREE.SRGBColorSpace; top.map.anisotropy = 8;
    return [new THREE.Mesh(g, [top, side])];
  },
  label(s) {
    const size = 96, font = `600 ${size}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-display')}`;
    let ratio = 1;
    const map = canvasTexture(512, 80, (g) => { g.scale(0.5, 0.5); g.font = font; ratio = Math.min(1000, g.measureText(s.text).width + 8) / 128; g.fillStyle = `#${token(`--m-${s.m}`).getHexString()}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.text, 512, 84, 1000); });
    const k = Math.min(s.w / ratio, s.d), mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mesh = instanced(new THREE.PlaneGeometry(k * 8, k * 1.25).rotateX(-Math.PI / 2), mat, s.i, ([x, y, z]) => matrix.makeTranslation(x, y, z));
    mesh.userData.flat = true;
    return [mesh];
  },
  fan(s) {
    // Each blade is a curved sheet: swept back towards the rim and tilted so its leading edge is higher.
    const N = 9, U = 10, V = 6, pos = [], index = [], hub = s.r * 0.31, tip = s.r * 0.93;
    for (let b = 0; b < N; b++) for (let u = 0; u <= U; u++) for (let v = 0; v <= V; v++) {
      const f = u / U, c = v / V - 0.5, r = hub * 0.9 + (tip - hub * 0.9) * f, a = (b / N) * Math.PI * 2 - f * f * 0.55 + c * (0.62 - 0.08 * f);
      pos.push(Math.cos(a) * r, (c * (0.95 - 0.3 * f) + (0.25 - c * c) * 0.35 - 0.06) * s.h, Math.sin(a) * r);
      if (u < U && v < V) { const o = b * (U + 1) * (V + 1) + u * (V + 1) + v; index.push(o, o + 1, o + V + 1, o + 1, o + V + 2, o + V + 1); }
    }
    const blades = new THREE.BufferGeometry(); blades.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); blades.setIndex(index); blades.computeVertexNormals();
    const dome = new THREE.LatheGeometry([[0, 0.5], [0.8, 0.5], [0.95, 0.42], [1, 0.25], [1, -0.5], [0, -0.5]].map(([r, y]) => new THREE.Vector2(r * hub, y * s.h)), 48);
    const ring = new THREE.LatheGeometry([[tip, -0.36], [tip + 1, -0.36], [tip + 1, 0.36], [tip, 0.36], [tip, -0.36]].map(([r, y]) => new THREE.Vector2(r, y * s.h)), 72);
    const cap = new THREE.RingGeometry(hub * 0.62, hub * 0.7, 48).rotateX(-Math.PI / 2).translate(0, s.h * 0.505, 0);
    return [new THREE.Mesh(blades, material(s.m, { side: THREE.DoubleSide })), new THREE.Mesh(dome, material(s.m, { side: THREE.DoubleSide })), new THREE.Mesh(ring, material(s.m, { side: THREE.DoubleSide })), new THREE.Mesh(cap, material('metal'))]
      .map((o) => { if (s.down) o.geometry.rotateX(Math.PI); o.geometry.translate(s.x, s.y, s.z); return o; });
  },
};
export function build(part, redraw) {
  const group = new THREE.Group();
  group.userData.part = part;
  part.s.forEach((s) => group.add(...make[s.k](s, redraw)));
  group.children.forEach((o) => { o.castShadow = !o.userData.flat; o.receiveShadow = !o.userData.flat; });
  group.userData.low = new THREE.Box3().setFromObject(group).min.y;
  return group;
}

export async function mount(root) {
  const $ = (s) => root.querySelector(s), stage = $('.v-stage'), panel = $('.v-panel'), slider = $('.v-explode'), list = $('.v-parts');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
  catch { root.dataset.state = 'failed'; return; }
  const all = scenes(JSON.parse(root.dataset.model)), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1.6, 0.1, 6000);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.prepend(renderer.domElement);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; // turning the model does not move its shadow
  renderer.shadowMap.type = THREE.VSMShadowMap;
  const studio = new THREE.PMREMGenerator(renderer); scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.75; studio.dispose();
  await new Promise((r) => setTimeout(r)); // let the page respond between the two slow steps
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.castShadow = true; key.shadow.mapSize.set(512, 512); key.shadow.radius = 2.5; key.shadow.blurSamples = 16; scene.add(key, key.target);
  const under = new THREE.DirectionalLight(0xffffff, 0.8); under.position.set(0.4, -1, -0.4); scene.add(under);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.2 })); floor.receiveShadow = true; scene.add(floor);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false; controls.enableZoom = false; controls.enableDamping = false;
  renderer.domElement.style.touchAction = 'pan-y'; // OrbitControls sets none, which would stop a phone from scrolling past the model
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let current, groups = [], chosen = null, raf = 0, glide = 0;
  const redraw = () => { if (root.dataset.state === 'ready') raf ||= requestAnimationFrame(() => { raf = 0; renderer.render(scene, camera); }); };

  function pull(t) {
    slider.value = t;
    for (const g of groups) {
      const { move, spread } = g.userData.part;
      g.position.set(move[0] * t, move[1] * t, move[2] * t);
      if (spread) g.scale.y = 1 + spread * t * 0.35;
    }
    floor.position.y = Math.min(...groups.map((g) => g.position.y + g.userData.low)) - 0.5;
    renderer.shadowMap.needsUpdate = true; redraw();
  }
  function frame(t = Number(slider.value), dir) {
    const at = Number(slider.value), bounds = new THREE.Box3();
    pull(t); scene.updateMatrixWorld(true);
    groups.forEach((g) => bounds.expandByObject(g));
    pull(at);
    const sphere = bounds.getBoundingSphere(new THREE.Sphere()), tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const d = dir ?? camera.position.clone().sub(controls.target).normalize();
    // Distance at which every corner of the bounding box is inside the view.
    const right = new THREE.Vector3(0, 1, 0).cross(d).normalize(), up = d.clone().cross(right);
    let fit = 0;
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Vector3(i & 1 ? bounds.max.x : bounds.min.x, i & 2 ? bounds.max.y : bounds.min.y, i & 4 ? bounds.max.z : bounds.min.z).sub(sphere.center);
      fit = Math.max(fit, c.dot(d) + Math.max(Math.abs(c.dot(right)) / camera.aspect, Math.abs(c.dot(up))) / tan);
    }
    const s = sphere.radius, cam = key.shadow.camera;
    key.target.position.copy(sphere.center); key.position.copy(sphere.center).add(new THREE.Vector3(-0.8, 1.5, -0.35).multiplyScalar(s * 2));
    cam.left = cam.bottom = -s * 2; cam.right = cam.top = s * 2; cam.near = s * 0.5; cam.far = s * 7; cam.updateProjectionMatrix(); key.shadow.normalBias = s / 900; key.shadow.bias = -0.0004;
    floor.scale.setScalar(s * 3.4); floor.position.x = sphere.center.x; floor.position.z = sphere.center.z;
    controls.target.copy(sphere.center);
    camera.position.copy(sphere.center).addScaledVector(d, fit * 1.02);
    camera.near = sphere.radius / 50; camera.far = sphere.radius * 40; camera.updateProjectionMatrix();
    controls.update(); redraw();
  }
  const start = () => (current.id === 'system' ? new THREE.Vector3(0.62, 0.34, 0.9) : new THREE.Vector3(-0.42, 0.78, 0.86)).normalize();

  function choose(part) {
    chosen = part;
    for (const g of groups) {
      const dim = part && g.userData.part !== part;
      g.traverse((o) => { if (o.isMesh) o.castShadow = !dim && !o.userData.flat; for (const m of [o.material].flat()) { if (!m) continue;
        m.userData.a ??= [m.transparent, m.opacity];
        m.transparent = dim || m.userData.a[0]; m.opacity = dim ? m.userData.a[1] * 0.1 : m.userData.a[1]; m.depthWrite = !dim && m.type !== 'MeshBasicMaterial'; m.needsUpdate = true; } });
    }
    list.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === part?.id)));
    const inside = part?.to && part.to !== current.id && all.find((s) => s.id === part.to);
    panel.querySelector('h3').textContent = part?.name ?? current.title;
    panel.querySelector('.v-text').textContent = part?.text ?? current.note;
    panel.querySelector('.v-basis').textContent = part ? bases[part.basis] : hint;
    const go = panel.querySelector('.v-inside');
    go.hidden = !inside; if (inside) { go.textContent = `Go inside: ${inside.title[0].toLowerCase()}${inside.title.slice(1)}`; go.onclick = () => open(inside.id, true); }
    panel.querySelector('.v-clear').hidden = !part;
    renderer.shadowMap.needsUpdate = true; redraw();
  }
  const clear = () => groups.forEach((g) => { scene.remove(g); g.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { m?.map?.dispose(); m?.dispose(); }); }); });
  function open(id, focus) {
    cancelAnimationFrame(glide); clear();
    current = all.find((s) => s.id === id) ?? all[0];
    groups = current.parts.map((p) => build(p, redraw)); scene.add(...groups);
    root.querySelectorAll('.v-scenes button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === current.id)));
    list.replaceChildren(...current.parts.map((p) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = p.name; b.dataset.id = p.id; b.onclick = () => choose(chosen === p ? null : p); li.append(b); return li; }));
    choose(null); pull(0); frame(0.6, start());
    if (focus) panel.querySelector('h3').focus();
    const t0 = performance.now(), to = 0.6;
    if (calm.matches || root.dataset.state !== 'ready') return pull(to);
    const step = (now) => { const t = Math.min(1, (now - t0) / 900); pull(to * (1 - (1 - t) ** 3)); if (t < 1) glide = requestAnimationFrame(step); };
    glide = requestAnimationFrame(step);
  }

  // A press that does not turn into a drag picks the part under it.
  const ray = new THREE.Raycaster(); let down;
  const hit = (e) => { const r = renderer.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const list = ray.intersectObjects(groups).map((h) => h.object.parent.userData.part); return (chosen && list.find((p) => p === chosen)) || list[0]; };
  const dom = renderer.domElement;
  dom.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; cancelAnimationFrame(glide); });
  dom.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) choose(hit(e) ?? null); down = null; });
  let look = 0;
  dom.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') return; cancelAnimationFrame(look); look = requestAnimationFrame(() => { const p = hit(e); dom.style.cursor = p ? 'pointer' : 'grab'; $('.v-name').textContent = p?.name ?? ''; }); });
  const zoom = (k) => { const v = camera.position.clone().sub(controls.target); camera.position.copy(controls.target).add(v.multiplyScalar(k)); redraw(); };
  dom.addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoom(e.deltaY > 0 ? 1.08 : 0.92); } }, { passive: false });
  controls.addEventListener('change', redraw);
  slider.addEventListener('input', () => { cancelAnimationFrame(glide); pull(Number(slider.value)); });
  const turn = (a) => { camera.position.sub(controls.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), a).add(controls.target); controls.update(); redraw(); };
  const actions = { in: () => zoom(0.8), out: () => zoom(1.25), turn: () => turn(Math.PI / 6), flip: () => { camera.position.y = 2 * controls.target.y - camera.position.y; controls.update(); redraw(); }, reset: () => { choose(null); pull(0.6); frame(0.6, start()); } };
  root.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => actions[b.dataset.act]()));
  root.querySelectorAll('.v-scenes button').forEach((b) => b.addEventListener('click', () => open(b.dataset.id)));
  panel.querySelector('.v-clear').addEventListener('click', () => choose(null));

  const sized = new ResizeObserver(() => { const { clientWidth: w, clientHeight: h } = stage; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (current) frame(0.6); });
  sized.observe(stage);
  const { clientWidth: w, clientHeight: h } = stage; renderer.setSize(w, h, false); camera.aspect = w / h;
  open('board');
  await renderer.compileAsync(scene, camera); // prepares shaders in parallel, without freezing the page
  root.dataset.state = 'ready'; redraw();
  root.viewer = { open, pull, frame, renderer, scene, camera, stop() { sized.disconnect(); cancelAnimationFrame(look); cancelAnimationFrame(glide); cancelAnimationFrame(raf); clear(); scene.environment.dispose(); controls.dispose(); renderer.dispose(); renderer.forceContextLoss(); } };
}
