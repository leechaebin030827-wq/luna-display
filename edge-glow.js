// Circular web adaptation of aravi365/react-native-edge-glow (MIT).
// Its translucent layers form the inward fade. There is intentionally no
// opaque border stroke: the visible result is only the soft bloom.
const NS = 'http://www.w3.org/2000/svg';
document.querySelectorAll('[data-edge-glow]').forEach((svg, index) => {
  const element = (name, attributes = {}) => {
    const node = document.createElementNS(NS, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
    return node;
  };

  const defs = element('defs');
  const gradient = element('linearGradient', {
    id: `luna-edge-colors-${index}`,
    gradientUnits: 'userSpaceOnUse',
    x1: 0, y1: 0, x2: 1080, y2: 1080,
  });
  const stops = [
    ['0%', '#FF6AC1', 0.24],
    ['25%', '#A16BFE', 0.72],
    ['50%', '#3B82F6', 0.92],
    ['75%', '#06B6D4', 0.42],
    ['100%', '#FF6AC1', 0.24],
  ];
  for (const [offset, color, opacity] of stops) {
    gradient.append(element('stop', {
      offset,
      'stop-color': color,
      'stop-opacity': opacity,
    }));
  }
  defs.append(gradient);
  svg.append(defs);

  const bloom = element('g', { opacity: 0 });
  const count = 22;
  const glowWidth = 104;
  const peakOpacity = 0.31;
  const layerOpacity = 1 - Math.pow(1 - peakOpacity, 1 / count);
  for (let i = 1; i <= count; i += 1) {
    const depth = glowWidth * i / count;
    bloom.append(element('circle', {
      cx: 540,
      cy: 540,
      r: 540 - depth / 2,
      fill: 'none',
      stroke: `url(#luna-edge-colors-${index})`,
      'stroke-width': depth,
      'stroke-opacity': layerOpacity,
    }));
  }
  svg.append(bloom);

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const isContext = svg.dataset.edgeGlow === 'context';
  let started = performance.now();
  svg.addEventListener('luna:activate', () => { started = performance.now(); });
  let visible = true;
  let lastFrame = 0;
  new IntersectionObserver(entries => {
    visible = entries[0]?.isIntersecting ?? true;
  }).observe(svg);

  function render(now) {
    requestAnimationFrame(render);
    if (!visible || document.hidden || now - lastFrame < 30) return;
    lastFrame = now;

    const elapsed = reducedMotion.matches ? (isContext ? 8500 : 6800) : now - started;
    const phase = elapsed % (isContext ? 12000 : 11000);
    const fadeIn = isContext
      ? Math.min(1, Math.max(0, phase / 550))
      : Math.min(1, Math.max(0, (phase - 950) / 550));
    const fadeOut = isContext
      ? Math.min(1, Math.max(0, (6700 - phase) / 500))
      : Math.min(1, Math.max(0, (10800 - phase) / 550));
    const breathing = reducedMotion.matches ? 1 : 0.82 + 0.18 * Math.cos(elapsed * Math.PI * 2 / 2800);
    bloom.setAttribute('opacity', (reducedMotion.matches && isContext ? 0 : fadeIn * fadeOut * breathing).toFixed(3));

    // Sweep the diagonal gradient across the circular layers, as in the
    // referenced component. The modest speed keeps the display calm.
    const angle = reducedMotion.matches ? -0.5 : elapsed * Math.PI * 2 / 13000;
    const dx = Math.cos(angle) * 720;
    const dy = Math.sin(angle) * 720;
    gradient.setAttribute('x1', 540 - dx);
    gradient.setAttribute('y1', 540 - dy);
    gradient.setAttribute('x2', 540 + dx);
    gradient.setAttribute('y2', 540 + dy);
  }
  requestAnimationFrame(render);
});
