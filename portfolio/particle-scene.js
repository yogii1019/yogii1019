(() => {
  'use strict';

  const canvas = document.getElementById('particle-scene');
  const artwork = canvas.closest('.hero-art');
  const hero = canvas.closest('.hero');
  const context = canvas.getContext('2d');
  if (!context) return;

  const circle = Math.PI * 2;
  const rings = 248;
  const crossSections = 60;
  const ribs = Array.from({ length: crossSections }, (_, index) => {
    const angle = index * circle / crossSections;
    return {
      sin: Math.sin(angle),
      cos: Math.cos(angle),
      texture: Math.cos(angle * 3),
    };
  });
  const dust = Array.from({ length: 172 }, (_, index) => ({
    angle: index * 2.399963,
    distance: 0.88 + 0.56 * ((index * 0.618034) % 1),
    speed: 0.036 + 0.047 * ((index * 0.371) % 1),
  }));
  const palette = Array.from({ length: 128 }, (_, index) => {
    const position = index / 127;
    const mix = position < 0.53 ? position / 0.53 : (position - 0.53) / 0.47;
    const from = position < 0.53 ? [145, 98, 255] : [93, 173, 255];
    const to = position < 0.53 ? [93, 173, 255] : [131, 255, 215];
    return from.map((channel, axis) => Math.round(channel + (to[axis] - channel) * mix));
  });

  function mark(pixels, index, alpha, rgb) {
    if (alpha < 3) return;

    const previous = pixels[index + 3];
    alpha = Math.min(alpha, 245);
    if (alpha >= previous * 0.45) {
      pixels[index] = rgb[0];
      pixels[index + 1] = rgb[1];
      pixels[index + 2] = rgb[2];
    }
    pixels[index + 3] = previous + alpha * (1 - previous / 255);
  }

  function plot(surface, x, y, alpha, rgb) {
    const left = Math.floor(x);
    const top = Math.floor(y);
    if (left < 0 || left >= surface.width - 1 || top < 0 || top >= surface.height - 1) return;

    const dx = x - left;
    const dy = y - top;
    const leftWeight = Math.sqrt(1 - dx);
    const rightWeight = Math.sqrt(dx);
    const topWeight = Math.sqrt(1 - dy);
    const bottomWeight = Math.sqrt(dy);
    const first = (top * surface.width + left) * 4;
    const nextRow = first + surface.width * 4;
    mark(surface.data, first, alpha * leftWeight * topWeight, rgb);
    mark(surface.data, first + 4, alpha * rightWeight * topWeight, rgb);
    mark(surface.data, nextRow, alpha * leftWeight * bottomWeight, rgb);
    mark(surface.data, nextRow + 4, alpha * rightWeight * bottomWeight, rgb);
  }

  function render(surface, pointer, seconds, scroll) {
    surface.data.fill(0);
    const unit = Math.min(surface.width, surface.height);
    const scale = unit * (0.444 - scroll * 0.105);
    const centerX = surface.width * (0.53 + pointer.x * 0.018);
    const centerY = surface.height * (0.51 - pointer.y * 0.028 - scroll * 0.12);
    const cursorX = surface.width * (pointer.x + 1) * 0.5;
    const cursorY = surface.height * (1 - pointer.y) * 0.5;
    const pointerRadius = unit * 0.34;
    const pointerRadiusSquared = pointerRadius * pointerRadius;
    const wave = seconds * 0.48;

    const roll = 0.16 + 0.29 * Math.sin(wave * 0.39) + scroll * 0.63;
    const yaw = -0.45 + 0.27 * Math.sin(wave * 0.48) + pointer.x * 0.43;
    const pitch = 0.26 + 0.28 * Math.cos(wave * 0.58) - pointer.y * 0.39 + scroll * 0.41;
    const cosRoll = Math.cos(roll);
    const sinRoll = Math.sin(roll);
    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    const cosPitch = Math.cos(pitch);
    const sinPitch = Math.sin(pitch);
    const scrollFade = 1 - scroll * 0.59;
    const ringStep = surface.width < 525 ? 2 : 1;

    for (let ring = 0; ring < rings; ring += ringStep) {
      const angle = ring * circle / rings;
      const phase = 3 * angle - wave;
      const centerRadius = 0.69 + 0.235 * Math.cos(phase) + 0.043 * Math.sin(7 * angle + wave);
      const baseThickness = 0.164 + 0.040 * Math.sin(5 * angle + wave * 0.7);
      const winding = 2 * angle + 0.10 * Math.sin(phase);
      const ribPhase = 0.41 * Math.sin(3 * angle + wave) + (ring % 2) * 0.053;
      const cosWinding = Math.cos(winding);
      const sinWinding = Math.sin(winding);
      const cosRibPhase = Math.cos(ribPhase);
      const sinRibPhase = Math.sin(ribPhase);
      const centerDepth = 0.34 * Math.sin(phase);
      const band = 0.8 + 0.2 * Math.sin(phase * 4 + wave);

      for (const rib of ribs) {
        // Rotate the projected geometry independently of the moving cross-section.
        const cosRib = rib.cos * cosRibPhase - rib.sin * sinRibPhase;
        const sinRib = rib.sin * cosRibPhase + rib.cos * sinRibPhase;
        const thickness = baseThickness + 0.017 * rib.texture;
        const edge = centerRadius + thickness * cosRib;
        const x = edge * cosWinding;
        const y = edge * sinWinding;
        const z = centerDepth + thickness * sinRib;

        const rolledX = x * cosRoll - y * sinRoll;
        const rolledY = x * sinRoll + y * cosRoll;
        const yawedX = rolledX * cosYaw - z * sinYaw;
        const yawedZ = rolledX * sinYaw + z * cosYaw;
        const pitchedY = rolledY * cosPitch - yawedZ * sinPitch;
        const pitchedZ = rolledY * sinPitch + yawedZ * cosPitch;
        const depth = 2.83 / (3.05 - pitchedZ);
        let screenX = centerX + yawedX * scale * depth;
        let screenY = centerY - pitchedY * scale * depth;

        const dx = screenX - cursorX;
        const dy = screenY - cursorY;
        const pull = 1 - (dx * dx + dy * dy) / pointerRadiusSquared;
        const influence = pull > 0 ? pull * pull * pointer.presence : 0;
        screenX += dx * influence * 0.7;
        screenY += dy * influence * 0.7;
        const shade = clamp((pitchedZ + 0.5) / 1.03, 0, 1);
        const color = palette[Math.round(clamp(0.52 + pitchedY * 0.64 + yawedX * 0.20, 0, 1) * 127)];
        const opacity = (138 + 234 * shade + 94 * influence) * band * scrollFade;

        plot(surface, screenX, screenY, opacity, color);
      }
    }

    for (const speck of dust) {
      const angle = speck.angle + seconds * speck.speed + scroll * 0.44;
      const radius = speck.distance * scale;
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);
      const shimmer = 42 + 93 * (0.5 + 0.5 * Math.sin(angle * 10 + wave * 3));
      plot(surface, x, y, shimmer * scrollFade, palette[Math.round((0.5 + 0.5 * Math.sin(angle)) * 127)]);
    }

    context.putImageData(surface, 0, 0);
  }

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const pointer = { x: 0, y: 0, presence: 0 };
  const target = { x: 0, y: 0, presence: 0 };
  let field;
  let scroll = 0;
  let targetScroll = 0;
  let time = 1.3;
  let lastFrame = 0;
  let frame = 0;
  let visible = true;

  function draw() {
    render(field, pointer, time, scroll);
  }

  function resize() {
    const width = artwork.clientWidth;
    const height = artwork.clientHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 1.25, 820 / width, 740 / height);
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    field = context.createImageData(canvas.width, canvas.height);
    draw();
  }

  function canAnimate() {
    return field && visible && !document.hidden && document.documentElement.dataset.motion !== 'paused';
  }

  function update(timestamp) {
    frame = 0;
    if (!canAnimate()) return;

    const elapsed = timestamp - lastFrame;
    if (lastFrame && elapsed < 14) {
      frame = requestAnimationFrame(update);
      return;
    }
    const delta = lastFrame ? Math.min(elapsed / 1000, 0.064) : 0;
    lastFrame = timestamp;
    time += delta;
    const response = 1 - Math.exp(-delta * 8);
    pointer.x += (target.x - pointer.x) * response;
    pointer.y += (target.y - pointer.y) * response;
    pointer.presence += (target.presence - pointer.presence) * response;
    scroll += (targetScroll - scroll) * response;

    if (pointer.presence > 0.001 || target.presence > 0) {
      artwork.style.setProperty('--light-x', (54 + pointer.x * 18) + '%');
      artwork.style.setProperty('--light-y', (38 - pointer.y * 18) + '%');
    }
    draw();
    frame = requestAnimationFrame(update);
  }

  function schedule() {
    if (canAnimate()) {
      if (!frame) frame = requestAnimationFrame(update);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
    }
  }

  function onScroll() {
    const bounds = hero.getBoundingClientRect();
    targetScroll = clamp(-bounds.top / bounds.height, 0, 1);
  }

  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || !canAnimate()) return;
    const bounds = canvas.getBoundingClientRect();
    target.x = clamp((event.clientX - bounds.left) / bounds.width * 2 - 1, -1.15, 1.15);
    target.y = clamp(1 - (event.clientY - bounds.top) / bounds.height * 2, -1.15, 1.15);
    target.presence = 1;
  }, { passive: true });

  hero.addEventListener('pointerleave', () => {
    target.x = 0;
    target.y = 0;
    target.presence = 0;
  });

  if ('ResizeObserver' in window) {
    new ResizeObserver(resize).observe(artwork);
  } else {
    window.addEventListener('resize', resize, { passive: true });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }).observe(artwork);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('portfolio-motion-change', schedule);

  resize();
  artwork.classList.add('is-live');
  onScroll();
  schedule();
})();
