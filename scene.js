// Valdoria — île flottante en 3D (Three.js), fond animé de l'accueil
import * as THREE from "three";

const toile = document.getElementById("scene3d");
if (toile) demarrer(toile);

function demarrer(toile) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    document.body.classList.add("sans-3d");
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b0a24, 0.0105);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 600);

  // ---------- lumières ----------
  scene.add(new THREE.HemisphereLight(0xaabdff, 0x3a2456, 1.5));
  const soleil = new THREE.DirectionalLight(0xffe2a8, 2.6);
  soleil.position.set(-30, 45, 25);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048);
  Object.assign(soleil.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140 });
  soleil.shadow.bias = -0.0006;
  scene.add(soleil);
  const contre = new THREE.DirectionalLight(0x8b6cff, 1.4);
  contre.position.set(30, 10, -30);
  scene.add(contre);

  // ---------- aléatoire reproductible ----------
  let graine = 1709;
  const alea = () => { graine |= 0; graine = (graine + 0x6d2b79f5) | 0; let t = Math.imul(graine ^ (graine >>> 15), 1 | graine); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ---------- constructeur de blocs (un seul maillage instancié par groupe) ----------
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const couleur = new THREE.Color();
  function Bloc() { this.l = []; }
  Bloc.prototype.ajoute = function (x, y, z, hex, varie = 0.06) { this.l.push([x, y, z, hex, varie]); };
  Bloc.prototype.maillage = function (materiau, ombres = true) {
    const m = new THREE.InstancedMesh(cube, materiau, this.l.length);
    const mat = new THREE.Matrix4();
    this.l.forEach(([x, y, z, hex, v], i) => {
      mat.makeTranslation(x, y, z);
      m.setMatrixAt(i, mat);
      couleur.set(hex).offsetHSL(0, 0, (alea() - 0.5) * v);
      m.setColorAt(i, couleur);
    });
    m.castShadow = ombres; m.receiveShadow = ombres;
    return m;
  };
  const matBlocs = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.05, flatShading: true });
  const matLumiere = new THREE.MeshBasicMaterial({ color: 0xffc95a });

  const C = { herbe: 0x5fae4a, herbe2: 0x4c9a3d, terre: 0x7a5236, pierre: 0x6e6f86, pierre2: 0x585a73, or: 0xf5c451,
    violet: 0x8b5cf6, mur: 0xe9e0c9, mur2: 0xd3c8ab, toit: 0x3557d6, toit2: 0x2a44b0, tronc: 0x6b4428, feuille: 0x3f8f3a, feuille2: 0x2f7a33,
    chemin: 0xb9ab8a, eau: 0x4fb3ff };

  // ---------- une île ----------
  function ile(b, R, profondeur, cx = 0, cy = 0, cz = 0) {
    for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) {
      const d = Math.hypot(x, z) + (alea() - 0.5) * 1.1;
      if (d > R) continue;
      const k = 1 - d / R;
      const bas = Math.max(1, Math.floor(Math.pow(k, 0.75) * profondeur + alea() * 2));
      for (let y = 0; y >= -bas; y--) {
        let c;
        if (y === 0) c = alea() < 0.5 ? C.herbe : C.herbe2;
        else if (y > -3) c = C.terre;
        else c = alea() < 0.04 ? (alea() < 0.5 ? C.or : C.violet) : (alea() < 0.5 ? C.pierre : C.pierre2);
        b.ajoute(cx + x, cy + y, cz + z, c);
      }
    }
  }
  function arbre(b, x, y, z, h = 3) {
    for (let i = 1; i <= h; i++) b.ajoute(x, y + i, z, C.tronc);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let dy = 0; dy < 2; dy++) {
      if (Math.abs(dx) + Math.abs(dz) === 2 && dy === 1) continue;
      b.ajoute(x + dx, y + h + dy, z + dz, alea() < 0.5 ? C.feuille : C.feuille2);
    }
    b.ajoute(x, y + h + 2, z, C.feuille);
  }
  function tour(b, l, x0, z0, s, h, toit) {
    for (let y = 1; y <= h; y++) for (let x = 0; x < s; x++) for (let z = 0; z < s; z++) {
      const bord = x === 0 || z === 0 || x === s - 1 || z === s - 1;
      if (!bord) continue;
      const fenetre = y % 3 === 0 && (x === (s >> 1) || z === (s >> 1)) && y < h;
      if (fenetre) l.ajoute(x0 + x, y, z0 + z, 0xffc95a, 0);
      else b.ajoute(x0 + x, y, z0 + z, y === 1 ? C.mur2 : C.mur);
    }
    // toit pointu
    let n = s + 1, y = h + 1, o = -0.5;
    while (n > 0) {
      for (let x = 0; x < n; x++) for (let z = 0; z < n; z++) {
        if (n > 2 && x > 0 && z > 0 && x < n - 1 && z < n - 1) continue;
        b.ajoute(x0 + o + x, y, z0 + o + z, toit ? C.toit : C.toit2);
      }
      n -= 2; o += 1; y++;
    }
    b.ajoute(x0 + (s - 1) / 2, y, z0 + (s - 1) / 2, C.or, 0);
    b.ajoute(x0 + (s - 1) / 2, y + 1, z0 + (s - 1) / 2, C.or, 0);
    return y + 1;
  }

  // ---------- île principale + château ----------
  const principale = new THREE.Group();
  const bp = new Bloc(), lp = new Bloc();
  ile(bp, 13, 13);
  // chemin vers le château
  for (let z = 6; z <= 12; z++) for (let x = -1; x <= 1; x++) bp.ajoute(x, 0.02, z, C.chemin, 0.04);
  // remparts
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) {
    if (Math.abs(x) !== 6 && Math.abs(z) !== 6) continue;
    if (z === 6 && Math.abs(x) <= 1) { bp.ajoute(x, 4, z, C.mur); continue; } // porte
    for (let y = 1; y <= 3; y++) bp.ajoute(x, y, z, C.mur);
    if ((x + z) % 2 === 0) bp.ajoute(x, 4, z, C.mur2);
  }
  // tours d'angle
  [[-7, -7], [5, -7], [-7, 5], [5, 5]].forEach(([x, z]) => tour(bp, lp, x, z, 3, 8, true));
  // donjon
  const haut = tour(bp, lp, -2, -2, 5, 13, false);
  // bannière dorée
  for (let y = 0; y < 2; y++) bp.ajoute(0.5, haut + y, 0, C.or, 0);
  // arbres
  let n = 0;
  while (n < 14) {
    const a = alea() * Math.PI * 2, d = 8 + alea() * 3.5;
    const x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
    if (Math.abs(x) <= 1 && z > 5) continue;
    arbre(bp, x, 0, z, 2 + Math.floor(alea() * 3)); n++;
  }
  principale.add(bp.maillage(matBlocs), lp.maillage(matLumiere, false));
  // lumière chaude du château
  const lueur = new THREE.PointLight(0xffb84d, 40, 30, 1.6);
  lueur.position.set(0, 9, 4);
  principale.add(lueur);
  scene.add(principale);

  // ---------- îlots satellites ----------
  const ilots = [];
  [[-30, -4, -10, 3], [28, 4, -14, 4], [-22, 8, 18, 3], [24, -7, 16, 2], [4, 12, -30, 3], [-6, -12, 26, 2]].forEach(([x, y, z, R], i) => {
    const b = new Bloc();
    ile(b, R, R * 2 + 1);
    if (R > 2) arbre(b, 0, 0, 0, 3);
    else b.ajoute(0, 1, 0, C.or, 0);
    const g = new THREE.Group();
    g.add(b.maillage(matBlocs));
    g.position.set(x, y, z);
    g.userData = { y, phase: i * 1.7, vitesse: 0.4 + alea() * 0.4 };
    scene.add(g); ilots.push(g);
  });

  // ---------- nuages ----------
  const matNuage = new THREE.MeshStandardMaterial({ color: 0xe7e9ff, roughness: 1, transparent: true, opacity: 0.6, flatShading: true });
  const nuages = [];
  for (let i = 0; i < 9; i++) {
    const b = new Bloc();
    const L = 4 + Math.floor(alea() * 6);
    for (let x = 0; x < L; x++) for (let z = 0; z < 3; z++) if (alea() > 0.2) b.ajoute(x, 0, z, 0xffffff, 0.04);
    for (let x = 1; x < L - 1; x++) if (alea() > 0.4) b.ajoute(x, 1, 1, 0xffffff, 0.04);
    const m = b.maillage(matNuage, false);
    const a = alea() * Math.PI * 2, d = 28 + alea() * 18;
    m.scale.set(1.3, 0.8, 1.3);
    m.position.set(Math.cos(a) * d, -12 + alea() * 26, Math.sin(a) * d);
    m.userData = { a, d, v: 0.01 + alea() * 0.02 };
    scene.add(m); nuages.push(m);
  }

  // ---------- étoiles ----------
  const pos = [];
  for (let i = 0; i < 1600; i++) {
    const v = new THREE.Vector3(alea() - 0.5, alea() - 0.3, alea() - 0.5).normalize().multiplyScalar(180 + alea() * 120);
    pos.push(v.x, v.y, v.z);
  }
  const gEt = new THREE.BufferGeometry();
  gEt.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const etoiles = new THREE.Points(gEt, new THREE.PointsMaterial({ color: 0xffffff, size: 1.1, sizeAttenuation: true, transparent: true, opacity: 0.85, fog: false }));
  scene.add(etoiles);

  // ---------- poussière d'or ----------
  const NB = 260, poussiere = new Float32Array(NB * 3), vit = [];
  for (let i = 0; i < NB; i++) {
    const a = alea() * Math.PI * 2, d = 4 + alea() * 22;
    poussiere.set([Math.cos(a) * d, -14 + alea() * 34, Math.sin(a) * d], i * 3);
    vit.push(0.6 + alea() * 1.4);
  }
  const gP = new THREE.BufferGeometry();
  gP.setAttribute("position", new THREE.BufferAttribute(poussiere, 3));
  const tex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,230,160,1)"); g.addColorStop(0.3, "rgba(245,196,81,.6)"); g.addColorStop(1, "rgba(245,196,81,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const particules = new THREE.Points(gP, new THREE.PointsMaterial({ size: 0.9, map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(particules);

  // ---------- caméra, souris, taille ----------
  const souris = { x: 0, y: 0, cx: 0, cy: 0 };
  addEventListener("pointermove", (e) => { souris.x = e.clientX / innerWidth - 0.5; souris.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  let recul = 1;
  function taille() {
    const w = toile.clientWidth, h = toile.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // sur grand écran, l'île se place à droite du texte
    if (w > 900) camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
    else camera.setViewOffset(w, h, 0, h * 0.2, w, h); // mobile : l'île en haut, le texte dessous
    recul = w / h < 1 ? 1.75 : 1;
    scene.fog.density = recul > 1 ? 0.0065 : 0.0105;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(taille).observe(toile);
  taille();

  // ---------- animation ----------
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const horloge = new THREE.Clock();
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(toile);
  const cible = new THREE.Vector3(0, -2, 0);
  let t = 0;

  function boucle() {
    requestAnimationFrame(boucle);
    if (!visible || document.hidden) { horloge.getDelta(); return; }
    const dt = Math.min(horloge.getDelta(), 0.05);
    t += reduit ? 0 : dt;
    souris.cx += (souris.x - souris.cx) * 0.04;
    souris.cy += (souris.y - souris.cy) * 0.04;

    // entrée : la caméra descend vers l'île au chargement
    const entree = Math.min(t / 3.2, 1), ease = 1 - Math.pow(1 - entree, 3);
    const angle = t * 0.07 + 0.6 + souris.cx * 0.5;
    const dist = (82 - ease * 20) * recul;
    const hauteur = 32 - ease * 18 - souris.cy * 8;
    camera.position.set(Math.sin(angle) * dist, hauteur, Math.cos(angle) * dist);
    camera.lookAt(cible);

    principale.position.y = Math.sin(t * 0.6) * 0.6;
    ilots.forEach((g) => {
      g.position.y = g.userData.y + Math.sin(t * g.userData.vitesse + g.userData.phase) * 1.2;
      g.rotation.y += dt * 0.05;
    });
    nuages.forEach((m) => {
      m.userData.a += dt * m.userData.v;
      m.position.x = Math.cos(m.userData.a) * m.userData.d;
      m.position.z = Math.sin(m.userData.a) * m.userData.d;
    });
    const p = gP.attributes.position.array;
    for (let i = 0; i < NB; i++) {
      p[i * 3 + 1] += dt * vit[i];
      if (p[i * 3 + 1] > 22) p[i * 3 + 1] = -14;
    }
    gP.attributes.position.needsUpdate = true;
    etoiles.rotation.y = t * 0.004;
    renderer.render(scene, camera);
  }
  boucle();
  document.body.classList.add("scene-prete");
}
