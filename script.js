import * as THREE from "three";

const canvas = document.querySelector("#space");
const universe = document.querySelector("#universe");
const card = document.querySelector("#planet-card");
const toast = document.querySelector("#toast");
const cardTitle = document.querySelector("#card-title");
const cardMessage = document.querySelector("#card-message");
const cardKicker = document.querySelector("#card-kicker");
const soundButton = document.querySelector("#sound-toggle");
const soundLabel = document.querySelector(".sound-label");
const cursor = document.querySelector("#drag-cursor");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(universe.clientWidth, universe.clientHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 100);
camera.position.set(0, 0, 11.8);

const system = new THREE.Group();
scene.add(system);
scene.add(new THREE.AmbientLight(0xa9a1c8, 1.1));

const sunLight = new THREE.PointLight(0xffc2d6, 150, 22, 2);
sunLight.position.set(0, 0, 0);
scene.add(sunLight);

function makePlanetTexture(base, light, seed) {
  const size = 512;
  const textureCanvas = document.createElement("canvas");
  textureCanvas.width = size;
  textureCanvas.height = size;
  const context = textureCanvas.getContext("2d");
  const gradient = context.createLinearGradient(30, 30, size - 10, size - 20);
  gradient.addColorStop(0, light);
  gradient.addColorStop(.48, base);
  gradient.addColorStop(1, "#171521");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  let value = seed;
  const random = () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
  for (let i = 0; i < 105; i++) {
    const y = random() * size;
    const bandHeight = 2 + random() * 15;
    context.fillStyle = `rgba(255, 230, 245, ${.025 + random() * .09})`;
    context.fillRect(0, y, size, bandHeight);
  }
  for (let i = 0; i < 90; i++) {
    const x = random() * size;
    const y = random() * size;
    const radius = 1 + random() * 9;
    context.beginPath();
    context.fillStyle = `rgba(255, 244, 250, ${.025 + random() * .08})`;
    context.ellipse(x, y, radius * 1.5, radius, random() * Math.PI, 0, Math.PI * 2);
    context.fill();
  }
  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const sun = new THREE.Mesh(
  new THREE.SphereGeometry(.68, 48, 48),
  new THREE.MeshBasicMaterial({ color: 0xffc4d6 })
);
system.add(sun);

const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: makeGlowTexture("#fff3df", "#e77faf"),
  color: 0xffb6ce,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false
}));
sunGlow.scale.set(3.7, 3.7, 1);
system.add(sunGlow);

function makeGlowTexture(inner, outer) {
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 128;
  const ctx = glowCanvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(.14, outer);
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(glowCanvas);
}

const planetData = [
  {
    id: "luna", name: "Ternura", phrase: "Tu forma de cuidar hasta los detalles más pequeños hace que cualquier lugar se sienta como hogar.", color: "#e991ae", lit: "#ffd2df", radius: .21, orbit: 1.48, speed: .45, angle: .7, seed: 17, label: ".label-luna"
  },
  {
    id: "venus", name: "Complicidad", phrase: "Contigo hasta el silencio tiene algo bonito. Me encanta que el mundo se sienta más ligero cuando estamos juntos.", color: "#da9c82", lit: "#f6d3ab", radius: .34, orbit: 2.28, speed: -.28, angle: 2.45, seed: 31, label: ".label-venus", ring: true
  },
  {
    id: "marte", name: "Aventura", phrase: "Por todos los caminos que todavía nos quedan por descubrir, y por hacer especial cada paso a tu lado.", color: "#a76570", lit: "#eda2a4", radius: .25, orbit: 3.13, speed: .2, angle: 3.95, seed: 53, label: ".label-marte"
  },
  {
    id: "neptuno", name: "Infinito", phrase: "Si pudiera pedirle algo al universo, sería encontrarte una y otra vez, en esta galaxia y en todas las demás.", color: "#799dbb", lit: "#bfdcf2", radius: .42, orbit: 4.06, speed: -.14, angle: 5.45, seed: 89, label: ".label-neptuno"
  }
];

const planets = [];
const orbitGroup = new THREE.Group();
system.add(orbitGroup);

function makeOrbit(radius) {
  const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, Math.PI * 2, false, 0);
  const points = curve.getPoints(180).map((point) => new THREE.Vector3(point.x, 0, point.y));
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const orbit = new THREE.LineLoop(geometry, new THREE.LineBasicMaterial({
    color: 0xd9b0cf,
    transparent: true,
    opacity: .13
  }));
  orbitGroup.add(orbit);
}

planetData.forEach((data) => {
  makeOrbit(data.orbit);
  const pivot = new THREE.Group();
  pivot.rotation.y = data.angle;
  system.add(pivot);

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(data.radius, 40, 40),
    new THREE.MeshStandardMaterial({
      map: makePlanetTexture(data.color, data.lit, data.seed),
      roughness: .8,
      metalness: .02
    })
  );
  mesh.position.set(data.orbit, 0, 0);
  mesh.userData.planetId = data.id;
  pivot.add(mesh);

  const atmosphere = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeGlowTexture(data.lit, data.color),
    color: new THREE.Color(data.lit),
    transparent: true,
    opacity: .35,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  atmosphere.scale.set(data.radius * 4.4, data.radius * 4.4, 1);
  mesh.add(atmosphere);

  if (data.ring) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(data.radius * 1.38, data.radius * 1.85, 80),
      new THREE.MeshBasicMaterial({
        color: 0xf3c5a8,
        transparent: true,
        opacity: .58,
        side: THREE.DoubleSide
      })
    );
    ring.rotation.x = Math.PI / 2.4;
    mesh.add(ring);
  }

  planets.push({ ...data, pivot, mesh });
});

const starCount = 1800;
const positions = new Float32Array(starCount * 3);
const starColors = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const radius = 5.5 + Math.random() * 18;
  const theta = Math.random() * Math.PI * 2;
  const vertical = (Math.random() - .5) * 12;
  positions[i * 3] = Math.cos(theta) * radius;
  positions[i * 3 + 1] = vertical;
  positions[i * 3 + 2] = Math.sin(theta) * radius;
  const tint = new THREE.Color().setHSL(.62 + Math.random() * .22, .3 + Math.random() * .35, .55 + Math.random() * .4);
  starColors[i * 3] = tint.r;
  starColors[i * 3 + 1] = tint.g;
  starColors[i * 3 + 2] = tint.b;
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
starGeometry.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({
  size: .035,
  vertexColors: true,
  transparent: true,
  opacity: .8,
  sizeAttenuation: true
}));
scene.add(stars);

const dustGeometry = new THREE.BufferGeometry();
const dustPositions = [];
for (let i = 0; i < 700; i++) {
  const angle = Math.random() * Math.PI * 2;
  const distance = 1.1 + Math.random() * 3.7;
  dustPositions.push(Math.cos(angle) * distance, (Math.random() - .5) * .55, Math.sin(angle) * distance);
}
dustGeometry.setAttribute("position", new THREE.Float32BufferAttribute(dustPositions, 3));
const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
  color: 0xf2bfd7,
  size: .022,
  transparent: true,
  opacity: .56,
  sizeAttenuation: true
}));
system.add(dust);

const raycaster = new THREE.Raycaster();
raycaster.params.Points.threshold = .08;
const pointer = new THREE.Vector2();
const clock = new THREE.Clock();
let isDragging = false;
let hasDragged = false;
let previousPointer = { x: 0, y: 0 };
let targetRotationX = -.2;
let targetRotationY = .25;
let toastTimeout;

function resize() {
  const width = universe.clientWidth;
  const height = universe.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.position.z = width < 560 ? 13.2 : width < 900 ? 12.3 : 11.8;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(universe);
resize();

function setPointer(event) {
  const bounds = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
}

function openPlanet(planet) {
  cardTitle.textContent = planet.name;
  cardMessage.textContent = planet.phrase;
  cardKicker.textContent = `un planeta de nuestro universo · ${planet.id}`;
  card.hidden = false;
}

function closeCard() {
  card.hidden = true;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("is-visible"), 2700);
}

canvas.addEventListener("pointerdown", (event) => {
  isDragging = true;
  hasDragged = false;
  previousPointer = { x: event.clientX, y: event.clientY };
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  const bounds = universe.getBoundingClientRect();
  cursor.style.left = `${event.clientX - bounds.left}px`;
  cursor.style.top = `${event.clientY - bounds.top}px`;
  if (!isDragging) {
    setPointer(event);
    raycaster.setFromCamera(pointer, camera);
    const intersects = raycaster.intersectObjects(planets.map((planet) => planet.mesh), false);
    universe.classList.toggle("is-hovering", intersects.length > 0);
    return;
  }
  const deltaX = event.clientX - previousPointer.x;
  const deltaY = event.clientY - previousPointer.y;
  if (Math.abs(deltaX) + Math.abs(deltaY) > 2) hasDragged = true;
  targetRotationY += deltaX * .006;
  targetRotationX += deltaY * .004;
  targetRotationX = THREE.MathUtils.clamp(targetRotationX, -.7, .7);
  previousPointer = { x: event.clientX, y: event.clientY };
});

canvas.addEventListener("pointerup", (event) => {
  isDragging = false;
  if (!hasDragged) {
    setPointer(event);
    raycaster.setFromCamera(pointer, camera);
    const intersects = raycaster.intersectObjects(planets.map((planet) => planet.mesh), false);
    if (intersects.length) {
      const planet = planetData.find((item) => item.id === intersects[0].object.userData.planetId);
      if (planet) openPlanet(planet);
    }
  }
});

canvas.addEventListener("pointerleave", () => {
  if (!isDragging) universe.classList.remove("is-hovering");
});
canvas.addEventListener("pointercancel", () => { isDragging = false; });

document.querySelector("#card-close").addEventListener("click", closeCard);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeCard();
});
document.querySelector("#discover-button").addEventListener("click", () => {
  showToast("Elige un planeta y descubre lo que guarda para ti ♡");
  universe.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
});
document.querySelector("#surprise-button").addEventListener("click", () => {
  openPlanet(planetData[Math.floor(Math.random() * planetData.length)]);
});

let audioContext;
let oscillators = [];
let soundEnabled = false;
soundButton.addEventListener("click", async () => {
  if (!soundEnabled) {
    audioContext ??= new AudioContext();
    if (audioContext.state === "suspended") await audioContext.resume();
    const master = audioContext.createGain();
    master.gain.value = .025;
    master.connect(audioContext.destination);
    [130.81, 196, 261.63, 329.63].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const noteGain = audioContext.createGain();
      oscillator.type = index === 0 ? "sine" : "triangle";
      oscillator.frequency.value = frequency;
      noteGain.gain.value = index === 0 ? .24 : .09;
      oscillator.connect(noteGain);
      noteGain.connect(master);
      oscillator.start();
      oscillators.push(oscillator);
    });
    soundEnabled = true;
    soundButton.setAttribute("aria-label", "Desactivar sonido");
    soundLabel.textContent = "sonido: on";
  } else {
    oscillators.forEach((oscillator) => oscillator.stop());
    oscillators = [];
    soundEnabled = false;
    soundButton.setAttribute("aria-label", "Activar sonido");
    soundLabel.textContent = "sonido: off";
  }
});

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  const elapsed = clock.elapsedTime;
  if (!reducedMotion) {
    planets.forEach((planet) => {
      planet.pivot.rotation.y += planet.speed * delta;
      planet.mesh.rotation.y += delta * .2;
    });
    sun.rotation.y += delta * .08;
    dust.rotation.y += delta * .035;
    stars.rotation.y = Math.sin(elapsed * .035) * .018;
  }
  system.rotation.x += (targetRotationX - system.rotation.x) * .055;
  system.rotation.y += (targetRotationY - system.rotation.y) * .055;
  sunGlow.material.opacity = .78 + Math.sin(elapsed * 1.4) * .12;
  renderer.render(scene, camera);
}
animate();
