const planets = [
  {
    id: "luna",
    name: "Ternura",
    phrase: "Tu forma de cuidar hasta los detalles más pequeños hace que cualquier lugar se sienta como hogar.",
    color: "#e991ae",
    light: "#ffd2df",
    radius: 7,
    orbit: 83,
    speed: .45,
    angle: .7
  },
  {
    id: "venus",
    name: "Complicidad",
    phrase: "Contigo hasta el silencio tiene algo bonito. Me encanta que el mundo se sienta más ligero cuando estamos juntos.",
    color: "#da9c82",
    light: "#f6d3ab",
    radius: 11,
    orbit: 132,
    speed: -.28,
    angle: 2.45,
    ring: true
  },
  {
    id: "marte",
    name: "Aventura",
    phrase: "Por todos los caminos que todavía nos quedan por descubrir, y por hacer especial cada paso a tu lado.",
    color: "#a76570",
    light: "#eda2a4",
    radius: 8,
    orbit: 181,
    speed: .2,
    angle: 3.95
  },
  {
    id: "neptuno",
    name: "Infinito",
    phrase: "Si pudiera pedirle algo al universo, sería encontrarte una y otra vez, en esta galaxia y en todas las demás.",
    color: "#799dbb",
    light: "#bfdcf2",
    radius: 14,
    orbit: 235,
    speed: -.14,
    angle: 5.45
  }
];

export function startFallback() {
  const canvas = document.querySelector("#space");
  const context = canvas.getContext("2d");
  const universe = document.querySelector("#universe");
  const card = document.querySelector("#planet-card");
  const cursor = document.querySelector("#drag-cursor");
  const stars = Array.from({ length: 850 }, () => ({
    x: Math.random(),
    y: Math.random(),
    size: .3 + Math.random() * 1.1,
    alpha: .2 + Math.random() * .8,
    phase: Math.random() * Math.PI * 2
  }));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let rotationX = -.2;
  let rotationY = .25;
  let targetX = rotationX;
  let targetY = rotationY;
  let drag = null;
  let lastTime = 0;
  let audioContext;
  let oscillators = [];
  const screenPlanets = [];

  function resize() {
    const bounds = universe.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bounds.width * ratio);
    canvas.height = Math.round(bounds.height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function openPlanet(planet) {
    document.querySelector("#card-title").textContent = planet.name;
    document.querySelector("#card-message").textContent = planet.phrase;
    document.querySelector("#card-kicker").textContent = `un planeta de nuestro universo · ${planet.id}`;
    card.hidden = false;
  }

  function project(x, y, z, width, height) {
    const cosY = Math.cos(rotationY);
    const sinY = Math.sin(rotationY);
    const rotatedX = x * cosY - z * sinY;
    const rotatedZ = x * sinY + z * cosY;
    const cosX = Math.cos(rotationX);
    const sinX = Math.sin(rotationX);
    const rotatedY = y * cosX - rotatedZ * sinX;
    const finalZ = y * sinX + rotatedZ * cosX;
    const perspective = 660 / (660 + finalZ);
    const scale = Math.min(width, height) / 660;
    return {
      x: width / 2 + rotatedX * scale * perspective,
      y: height / 2 - rotatedY * scale * perspective,
      scale: perspective * scale
    };
  }

  function drawOrbit(radius, width, height) {
    context.beginPath();
    for (let i = 0; i <= 150; i++) {
      const angle = i / 150 * Math.PI * 2;
      const point = project(Math.cos(angle) * radius, 0, Math.sin(angle) * radius, width, height);
      if (i === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    }
    context.closePath();
    context.strokeStyle = "rgba(217,176,207,.17)";
    context.lineWidth = 1;
    context.stroke();
  }

  function draw(time) {
    requestAnimationFrame(draw);
    const bounds = universe.getBoundingClientRect();
    const width = bounds.width;
    const height = bounds.height;
    const delta = Math.min((time - lastTime) / 1000, .05);
    lastTime = time;
    if (!reducedMotion) {
      planets.forEach((planet) => { planet.angle += planet.speed * delta; });
      targetY += drag ? 0 : .0008;
    }
    rotationX += (targetX - rotationX) * .06;
    rotationY += (targetY - rotationY) * .06;
    context.clearRect(0, 0, width, height);
    screenPlanets.length = 0;

    stars.forEach((star, index) => {
      const twinkle = .6 + Math.sin(time * .001 + star.phase) * .35;
      context.globalAlpha = star.alpha * twinkle;
      context.fillStyle = index % 9 === 0 ? "#f5cee0" : "#e8e6ff";
      context.beginPath();
      context.arc(star.x * width, star.y * height, star.size, 0, Math.PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;

    planets.forEach((planet) => drawOrbit(planet.orbit, width, height));

    const center = project(0, 0, 0, width, height);
    const sunRadius = Math.min(width, height) * .054;
    const sunGlow = context.createRadialGradient(center.x, center.y, 1, center.x, center.y, sunRadius * 3.3);
    sunGlow.addColorStop(0, "rgba(255,231,202,.94)");
    sunGlow.addColorStop(.15, "rgba(241,151,190,.43)");
    sunGlow.addColorStop(1, "rgba(158,93,157,0)");
    context.fillStyle = sunGlow;
    context.beginPath();
    context.arc(center.x, center.y, sunRadius * 3.3, 0, Math.PI * 2);
    context.fill();
    const sunSurface = context.createRadialGradient(center.x - sunRadius * .32, center.y - sunRadius * .38, 1, center.x, center.y, sunRadius);
    sunSurface.addColorStop(0, "#fff8e4");
    sunSurface.addColorStop(.48, "#ffcee0");
    sunSurface.addColorStop(1, "#d881ad");
    context.fillStyle = sunSurface;
    context.beginPath();
    context.arc(center.x, center.y, sunRadius, 0, Math.PI * 2);
    context.fill();

    const visiblePlanets = planets.map((planet) => {
      const point = project(Math.cos(planet.angle) * planet.orbit, 0, Math.sin(planet.angle) * planet.orbit, width, height);
      return { planet, point, depth: Math.sin(planet.angle + rotationY) };
    }).sort((a, b) => a.depth - b.depth);

    visiblePlanets.forEach(({ planet, point }) => {
      const radius = planet.radius * point.scale;
      const halo = context.createRadialGradient(point.x, point.y, radius * .5, point.x, point.y, radius * 3);
      halo.addColorStop(0, `${planet.color}80`);
      halo.addColorStop(1, `${planet.color}00`);
      context.fillStyle = halo;
      context.beginPath();
      context.arc(point.x, point.y, radius * 3, 0, Math.PI * 2);
      context.fill();
      const surface = context.createRadialGradient(point.x - radius * .34, point.y - radius * .4, radius * .04, point.x + radius * .15, point.y + radius * .08, radius * 1.3);
      surface.addColorStop(0, planet.light);
      surface.addColorStop(.48, planet.color);
      surface.addColorStop(1, "#211b30");
      context.fillStyle = surface;
      if (planet.ring) {
        context.save();
        context.translate(point.x, point.y);
        context.rotate(-.27);
        context.beginPath();
        context.ellipse(0, 0, radius * 1.85, radius * .52, 0, 0, Math.PI * 2);
        context.strokeStyle = "rgba(246,210,183,.68)";
        context.lineWidth = Math.max(1, radius * .25);
        context.stroke();
        context.restore();
      }
      context.beginPath();
      context.arc(point.x, point.y, radius, 0, Math.PI * 2);
      context.fill();
      screenPlanets.push({ ...planet, x: point.x, y: point.y, radius });
    });
  }

  canvas.addEventListener("pointerdown", (event) => {
    drag = { x: event.clientX, y: event.clientY, moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    const bounds = universe.getBoundingClientRect();
    cursor.style.left = `${event.clientX - bounds.left}px`;
    cursor.style.top = `${event.clientY - bounds.top}px`;
    if (!drag) {
      const boundsCanvas = canvas.getBoundingClientRect();
      const x = event.clientX - boundsCanvas.left;
      const y = event.clientY - boundsCanvas.top;
      const hovering = screenPlanets.some((planet) => Math.hypot(x - planet.x, y - planet.y) < planet.radius + 9);
      universe.classList.toggle("is-hovering", hovering);
      return;
    }
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 2) drag.moved = true;
    targetY += dx * .006;
    targetX = Math.max(-.7, Math.min(.7, targetX + dy * .004));
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener("pointerup", (event) => {
    if (drag && !drag.moved) {
      const bounds = canvas.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      const selected = [...screenPlanets].reverse().find((planet) =>
        Math.hypot(x - planet.x, y - planet.y) < planet.radius + 12
      );
      if (selected) openPlanet(selected);
    }
    drag = null;
  });
  canvas.addEventListener("pointerleave", () => {
    if (!drag) universe.classList.remove("is-hovering");
  });
  canvas.addEventListener("pointercancel", () => { drag = null; });

  document.querySelector("#card-close").addEventListener("click", () => { card.hidden = true; });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") card.hidden = true;
  });
  document.querySelector("#discover-button").addEventListener("click", () => {
    universe.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
  });
  document.querySelector("#surprise-button").addEventListener("click", () => {
    openPlanet(planets[Math.floor(Math.random() * planets.length)]);
  });

  const soundButton = document.querySelector("#sound-toggle");
  const soundLabel = document.querySelector(".sound-label");
  soundButton.addEventListener("click", async () => {
    if (oscillators.length) {
      oscillators.forEach((oscillator) => oscillator.stop());
      oscillators = [];
      soundButton.setAttribute("aria-label", "Activar sonido");
      soundLabel.textContent = "sonido: off";
      return;
    }
    audioContext ??= new AudioContext();
    if (audioContext.state === "suspended") await audioContext.resume();
    const master = audioContext.createGain();
    master.gain.value = .025;
    master.connect(audioContext.destination);
    [130.81, 196, 261.63, 329.63].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      oscillator.type = index === 0 ? "sine" : "triangle";
      oscillator.frequency.value = frequency;
      volume.gain.value = index === 0 ? .24 : .09;
      oscillator.connect(volume);
      volume.connect(master);
      oscillator.start();
      oscillators.push(oscillator);
    });
    soundButton.setAttribute("aria-label", "Desactivar sonido");
    soundLabel.textContent = "sonido: on";
  });

  new ResizeObserver(resize).observe(universe);
  resize();
  requestAnimationFrame(draw);
}
