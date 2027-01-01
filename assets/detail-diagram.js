/* Scroll-driven exploded detail.
   Usage: <div data-detail-diagram="detail-01" data-model="../assets/detail-01-model.js"><img ...fallback></div>,
   then detail-style.js, the content files and this file. The model itself is fetched when the reader gets near it. */
(() => {
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const svgEl = (tag, attrs) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  };

  function webgl() {
    try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; }
  }

  const loadScript = src => new Promise((done, fail) => {
    const s = el('script'); s.src = src; s.onload = done; s.onerror = () => fail(new Error(src)); document.head.append(s);
  });

  function start(mount) {
    const id = mount.dataset.detailDiagram, content = { ...window.DETAIL_STYLE, ...window.DETAIL_CONTENT?.[id], id };
    if (!content.steps || !webgl()) return;
    /* Reserve the full height at once, so links further down the page land in the right place. */
    mount.style.setProperty('--dd-steps', content.steps.length); mount.classList.add('is-waiting');
    /* The section drawing moves from under the title to beside the model when there is room. */
    const under = document.querySelector(`[data-detail-section="${id}"]`);
    const settle = () => { if (under) { under.hidden = mount.clientWidth >= 820 && !mount.dataset.failed; window.DETAIL_SECTIONS?.place(); } };
    settle(); addEventListener('resize', settle);
    const observer = new IntersectionObserver(async entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      observer.disconnect();
      try {
        const [T] = await Promise.all([import(THREE_URL), window.DETAIL_MODELS?.[id] || loadScript(mount.dataset.model)]);
        build(mount, window.DETAIL_MODELS[id], content, T); mount.classList.remove('is-waiting');
      }
      catch (error) { console.warn('Detail diagram: showing the still image instead.', error); mount.classList.remove('is-live', 'is-waiting'); mount.querySelector('.dd-pin')?.remove(); mount.dataset.failed = 'true'; settle(); }
    }, { rootMargin: '1400px 0px' });
    observer.observe(mount);
  }

  function build(mount, model, content, T) {
    const steps = content.steps, last = steps.length - 1;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');

    /* ---------- page structure ---------- */
    const pin = el('div', 'dd-pin');
    const canvas = el('canvas', 'dd-canvas'); canvas.setAttribute('aria-hidden', 'true');
    const overlay = svgEl('svg', { class: 'dd-leaders', 'aria-hidden': 'true' });
    const labelLayer = el('div', 'dd-labels');
    const copy = el('div', 'dd-copy');
    const stepNodes = steps.map((s, i) => {
      const n = el('div', 'dd-step');
      n.append(el('span', 'eyebrow', `${String(i).padStart(2, '0')} / ${s.name}`), el('h3', 'dd-title', s.title), el('p', 'dd-text', s.text));
      copy.append(n); return n;
    });
    const nav = el('nav', 'dd-nav'); nav.setAttribute('aria-label', 'Detail steps');
    const navNodes = steps.map((s, i) => {
      const b = el('button', 'dd-nav-item'); b.type = 'button';
      b.append(el('span', 'dd-tick'), el('span', 'dd-nav-name', s.name));
      b.setAttribute('aria-label', s.name);
      b.addEventListener('click', () => goTo(i));
      nav.append(b); return b;
    });
    const card = el('div', 'dd-card'); card.setAttribute('role', 'status'); card.hidden = true;
    const cardName = el('strong', 'dd-card-name'), cardSpec = el('span', 'dd-card-spec');
    const cardClose = el('button', 'dd-card-close', '×'); cardClose.type = 'button'; cardClose.setAttribute('aria-label', 'Clear selection');
    cardClose.addEventListener('click', () => select(null));
    card.append(cardName, cardSpec, cardClose);
    const section = window.DETAIL_SECTIONS?.has(content.id) ? el('figure', 'dd-section') : null;
    pin.append(canvas, overlay, labelLayer, copy, nav, card); if (section) pin.append(section);
    const all = [...document.querySelectorAll('[data-detail-diagram]')];
    if (all.length > 1) {
      const jump = el('nav', 'dd-jump'); jump.setAttribute('aria-label', 'Details on this page');
      all.forEach((m, i) => {
        const a = el('a', '', String(i + 1).padStart(2, '0')); a.href = '#' + (m.closest('section')?.id || m.id);
        a.setAttribute('aria-label', 'Detail ' + (i + 1) + ': ' + (window.DETAIL_CONTENT[m.dataset.detailDiagram]?.name || ''));
        if (m === mount) a.setAttribute('aria-current', 'true'); jump.append(a);
      });
      pin.append(jump);
    }
    mount.append(pin);
    mount.setAttribute('role', 'region'); mount.setAttribute('aria-label', content.title);

    /* ---------- geometry ---------- */
    const raw = atob(model.bin), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const k = model.span / 65535;
    const floats = ([off, len]) => { const q = new Uint16Array(bytes.buffer, off, len), f = new Float32Array(len); for (let i = 0; i < len; i++) f[i] = q[i] * k; return f; };

    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    const scene = new T.Scene(), world = new T.Group(); scene.add(world);
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 600); camera.up.set(0, 0, 1);
    const sky = new T.HemisphereLight(0xffffff, 0xcfc6b8, 1.75), sun = new T.DirectionalLight(0xfff6e8, 1.9);
    scene.add(sky, sun, sun.target);

    /* Line-drawing style: faces are blank paper and every edge is a thin, pale stroke.
       Only the outer contour of whatever is in focus is heavy; it is traced from a mask of those parts alone. */
    const drawn = (new URLSearchParams(location.search).get('style') || mount.dataset.style || content.style) === 'line';
    const size = new T.Vector2(1, 1);
    const strokes = (points, push) => {
      const g = new T.InstancedBufferGeometry(), b = new T.InstancedInterleavedBuffer(points, 6, 1);
      g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('a', new T.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('b', new T.InterleavedBufferAttribute(b, 3, 3));
      g.instanceCount = points.length / 6;
      const m = new T.ShaderMaterial({
        side: T.DoubleSide, uniforms: { size: { value: size }, width: { value: 1 }, push: { value: push }, color: { value: new T.Color() } },
        vertexShader: `attribute vec3 a; attribute vec3 b; uniform vec2 size; uniform float width, push;
          void main(){ vec4 p = projectionMatrix * modelViewMatrix * vec4(a, 1.), q = projectionMatrix * modelViewMatrix * vec4(b, 1.);
            vec2 d = (q.xy - p.xy) * size; float l = length(d); d = l > .0001 ? d / l : vec2(1., 0.);
            vec2 n = vec2(-d.y, d.x); vec4 o = mix(p, q, position.x);
            o.xy += (n * position.y + d * (position.x * 2. - 1.)) * width / size; o.z += push / 300.; gl_Position = o; }`,
        fragmentShader: `uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.);\n#include <colorspace_fragment>\n}`
      });
      const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; return mesh;
    };

    const mask = drawn && new T.WebGLRenderTarget(2, 2, { samples: 4 });
    const contour = drawn && new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      uniforms: { map: { value: mask.texture }, size: { value: size }, radius: { value: 1 }, color: { value: new T.Color() } },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D map; uniform vec2 size; uniform float radius; uniform vec3 color; varying vec2 v;
        void main(){ float lo = 1., hi = 0.;
          for (int i = 0; i < 16; i++) { float a = float(i) * .392699; vec2 o = vec2(cos(a), sin(a)) * radius / size;
            float m = texture2D(map, v + o).r, n = texture2D(map, v + o * .5).r; lo = min(lo, min(m, n)); hi = max(hi, max(m, n)); }
          float e = hi - lo; if (e < .01) discard; gl_FragColor = vec4(color, e);\n#include <colorspace_fragment>\n}`
    }));
    const contourScene = new T.Scene(); if (contour) { contour.frustumCulled = false; contourScene.add(contour); }

    const groupOf = {};
    for (const g in content.groups) content.groups[g].codes.forEach(c => groupOf[c] = g);
    /* `hidden` leaves thin layers and small fixings out of the model; the section drawing still shows them. */
    const hidden = m => (content.hidden || []).some(h => h[0] === m.k && m.n.startsWith(h[1] || ''));
    const nodes = model.nodes.filter(m => !hidden(m)).map(m => {
      const part = content.parts.find(p => p[0] === m.k && m.n.startsWith(p[1])) || [m.k, '', m.n || m.k, '', 'concrete'];
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.BufferAttribute(floats(m.p), 3));
      geometry.setIndex(new T.BufferAttribute(new (m.i[2] === 4 ? Uint32Array : Uint16Array)(bytes.buffer, m.i[0], m.i[1]), 1));
      geometry.computeBoundingSphere(); geometry.computeBoundingBox();
      const glass = part[4] === 'glass';
      const material = new T[drawn ? 'MeshBasicMaterial' : 'MeshLambertMaterial']({ ...(drawn ? {} : { flatShading: true }), side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, transparent: glass, opacity: glass ? .42 : 1, depthWrite: !glass });
      const mesh = new T.Mesh(geometry, material);
      let lines;
      if (drawn) {
        lines = strokes(floats(m.e), -.03);
      } else {
        const lineGeometry = new T.BufferGeometry(); lineGeometry.setAttribute('position', new T.BufferAttribute(floats(m.e), 3));
        lines = new T.LineSegments(lineGeometry, new T.LineBasicMaterial({ transparent: true }));
      }
      const holder = new T.Group(); holder.add(mesh, lines); world.add(holder);
      const node = { code: m.k, raw: m.n, name: part[2], spec: part[3], count: m.c, mesh, lines, fine: content.line.fine.includes(part[4]), flat: drawn && new T.MeshBasicMaterial({ side: T.DoubleSide }), tone: content.line.tone[part[4]] || 0, holder, glass, base: new T.Color(content.materials[part[4]]), dim: 0, hot: 0, quiet: !!content.quiet?.includes(m.k) };
      /* Vectors in the model file point back to the assembled position, so explode with the opposite sign. */
      const g = content.groups[groupOf[m.k]], v = model.toAssembled[m.k] || [0, 0, 0];
      node.group = groupOf[m.k];
      node.travel = g ? g.travel || v.map(x => -x * g.spread) : [0, 0, 0];
      node.fan = g?.fan?.[m.k] || [0, 0, 0];
      mesh.userData.node = node; return node;
    });
    const offsetAt = (node, move) => {
      const a = move[node.group] || 0, f = move[node.group + "Fan"] ?? move.fan ?? 0; // "roofFan" opens one group, "fan" opens all
      return node.travel.map((x, i) => x * a + node.fan[i] * f);
    };
    const inSet = (set, node) => set === '*' || set.includes(node.code);

    /* ---------- camera framing ---------- */
    const AZ = Math.atan2(-.73, -.68), EL = .66; // from the south-west; a step can turn the camera with `turn` and `tilt`, in radians
    const basis = (az, elv) => {
      const d = new T.Vector3(Math.cos(az) * Math.cos(elv), Math.sin(az) * Math.cos(elv), Math.sin(elv));
      const r = new T.Vector3(-Math.sin(az), Math.cos(az), 0), u = new T.Vector3().crossVectors(d, r);
      return { d, r, u };
    };
    steps.forEach(s => { s.az = AZ + (s.turn || 0); s.el = EL + (s.tilt || 0); s.home = basis(s.az, s.el); });
    let W = 1, H = 1, compact = false, frames = [];
    function safeArea() {
      /* The part of the stage the model may fill, in pixels. */
      return compact ? { x0: 20, x1: W - 20, y0: 20, y1: H * .56 }
        : { x0: Math.max(copy.offsetLeft + copy.offsetWidth + 24, W * .3), x1: W - clamp(W * .2, 210, 300), y0: 36, y1: H - 108 };
    }
    function frameFor(step) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; const p = new T.Vector3(), home = step.home;
      for (const n of nodes) {
        if (!inSet(step.frame, n)) continue;
        const o = offsetAt(n, step.move), a = n.mesh.geometry.attributes.position.array, skip = 3 * Math.max(1, Math.floor(a.length / 1800));
        for (let i = 0; i < a.length; i += skip) {
          p.set(a[i] + o[0], a[i + 1] + o[1], a[i + 2] + o[2]);
          const x = p.dot(home.r), y = p.dot(home.u), z = p.dot(home.d); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
      }
      const s = safeArea(), wide = step.labels.length ? 0 : (compact ? 0 : 120);
      const scale = Math.max((x1 - x0) / (s.x1 + wide - s.x0), (y1 - y0) / (s.y1 - s.y0)); // feet per pixel
      const cx = (s.x0 + s.x1 + wide) / 2, cy = (s.y0 + s.y1) / 2;
      const x = (x0 + x1) / 2, y = (y0 + y1) / 2;
      const centre = new T.Vector3().addScaledVector(home.r, x).addScaledVector(home.u, y).addScaledVector(home.d, (z0 + z1) / 2);
      return { x, y, scale, cx, cy, centre };
    }

    /* ---------- labels ---------- */
    const ray = new T.Raycaster(), meshes = nodes.map(n => n.mesh);
    const labels = steps.map(step => step.labels.map((key, i) => {
      const def = content.labels[key], node = nodes.find(n => n.code === def.part[0] && n.raw.startsWith(def.part[1]));
      const button = el('button', 'dd-label'); button.type = 'button';
      button.append(el('span', 'dd-label-no', String(i + 1)), el('span', 'dd-label-name', node.name), el('span', 'dd-label-spec', node.spec));
      button.addEventListener('click', () => select(selected === node ? null : node));
      const line = svgEl('polyline', { fill: 'none' }), dot = svgEl('circle', { r: 3 }), number = svgEl('text', { 'text-anchor': 'middle' });
      number.textContent = i + 1;
      overlay.append(line, dot, number); labelLayer.append(button);
      return { def, node, button, line, dot, number, anchor: null };
    }));
    function placeAnchors(index) {
      /* Choose a point on each part that the camera can really see in this step. */
      const step = steps[index], home = step.home, f = frames[index], keep = nodes.map(n => n.holder.position.clone());
      nodes.forEach(n => { n.holder.position.fromArray(offsetAt(n, step.move)); n.holder.updateMatrixWorld(true); });
      const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), from = new T.Vector3();
      for (const label of labels[index]) {
        const g = label.node.mesh.geometry, ix = g.index.array, pos = g.attributes.position, o = label.node.holder.position, points = [];
        const jump = Math.max(1, Math.floor(ix.length / 3 / 260));
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (let t = 0; t < ix.length / 3; t += jump) {
          a.fromBufferAttribute(pos, ix[t * 3]); b.fromBufferAttribute(pos, ix[t * 3 + 1]); c.fromBufferAttribute(pos, ix[t * 3 + 2]);
          const p = a.clone().add(b).add(c).divideScalar(3), w = p.clone().add(o), x = w.dot(home.r), y = -w.dot(home.u);
          points.push({ p, w, x, y }); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
        const tx = mix(x0, x1, label.def.at[0]), ty = mix(y0, y1, label.def.at[1]);
        points.sort((p, q) => Math.hypot(p.x - tx, p.y - ty) - Math.hypot(q.x - tx, q.y - ty));
        label.anchor = points[0]?.p || null;
        for (const s of points.slice(0, 70)) {
          const px = f.cx + (s.x - f.x) / f.scale, py = f.cy + (s.y + f.y) / f.scale;
          if (px < 8 || px > W - 8 || py < 8 || py > H - 8) continue;
          ray.set(from.copy(s.w).addScaledVector(home.d, 200), home.d.clone().negate());
          const hit = ray.intersectObjects(meshes, false).find(h => !h.object.userData.node.glass || h.object.userData.node === label.node);
          if (hit && hit.object.userData.node === label.node && Math.abs(hit.distance - 200) < .3) { label.anchor = s.p; break; }
        }
      }
      nodes.forEach((n, i) => { n.holder.position.copy(keep[i]); n.holder.updateMatrixWorld(true); });
      labels[index].ready = true;
    }

    /* ---------- state ---------- */
    let selected = null, goal = 0, at = 0, yaw = 0, pitch = 0, yawGoal = 0, pitchGoal = 0, chosen = 0, active = -1, running = false, visible = true, dark = false;
    const paper = new T.Color(), ink = new T.Color(), accent = new T.Color(), tint = new T.Color(), faded = new T.Color();

    function readTheme() {
      const css = getComputedStyle(mount), get = n => css.getPropertyValue(n).trim();
      paper.set(get('--paper') || '#F9F8F6'); ink.set(get('--ink') || '#1A1A1C'); accent.set(get('--accent') || '#C44A2C');
      dark = document.documentElement.classList.contains('dark');
      faded.copy(paper).multiplyScalar(dark ? 1 : .8);
      sky.intensity = dark ? 1.5 : 2.15; sun.intensity = dark ? 1.9 : 2.3;
      wake();
    }
    function select(node) {
      selected = node; card.hidden = !node; pin.classList.toggle('has-selection', !!node);
      if (node) { cardName.textContent = node.name; cardSpec.textContent = [node.spec, node.count > 1 ? `${node.count} pieces` : ''].filter(Boolean).join(' · '); }
      labels.flat().forEach(l => l.button.setAttribute('aria-pressed', String(l.node === node)));
      wake();
    }
    function travel() { return mount.offsetHeight - pin.offsetHeight; }
    function readScroll() {
      const top = parseFloat(getComputedStyle(pin).top) || 0;
      const raw = clamp((top - mount.getBoundingClientRect().top) / Math.max(1, travel())) * last;
      const i = Math.min(last - 1, Math.floor(raw)), t = raw - i;
      goal = reduced.matches ? Math.round(raw) : i + ease(clamp((t - .28) / .44)); // rest on each step, then move
      wake();
    }
    function goTo(i) {
      const top = parseFloat(getComputedStyle(pin).top) || 0;
      window.scrollTo({ top: scrollY + mount.getBoundingClientRect().top - top + travel() * i / last, behavior: reduced.matches ? 'instant' : 'smooth' });
    }
    function resize() {
      W = pin.clientWidth; H = pin.clientHeight; compact = W < 820;
      pin.classList.toggle('is-compact', compact);
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(W, H, false); size.set(W, H); if (mask) mask.setSize(W * renderer.getPixelRatio(), H * renderer.getPixelRatio());
      overlay.setAttribute('viewBox', `0 0 ${W} ${H}`);
      if (section) {
        const top = copy.offsetTop + Math.max(...stepNodes.map(n => n.offsetHeight)) + 24, room = H - 88 - top; // below the longest text, above the steps
        section.hidden = compact || room < 130 || !window.DETAIL_SECTIONS.fit(section, content.id, copy.offsetWidth, room);
      }
      frames = steps.map(frameFor); labels.forEach(l => l.ready = false);
      readScroll();
    }

    /* ---------- drawing ---------- */
    const P = new T.Vector3();
    function draw() {
      const i = Math.min(last - 1, Math.floor(at)), t = at - i, A = steps[i], B = steps[i + 1], fa = frames[i], fb = frames[i + 1];
      const near = Math.round(at);
      if (near !== active) {
        active = near; yawGoal = pitchGoal = 0; pin.classList.toggle('has-labels', steps[near].labels.length > 0);
        if (selected) select(null);
        stepNodes.forEach((n, j) => n.classList.toggle('is-active', j === near));
        navNodes.forEach((n, j) => j === near ? n.setAttribute('aria-current', 'step') : n.removeAttribute('aria-current'));
      }
      const scale = Math.exp(mix(Math.log(fa.scale), Math.log(fb.scale), t));
      const weight = clamp(.055 / scale, .75, 1) * (dark ? .85 : 1); // lighter strokes when the model is small, and at night
      /* parts */
      const pace = reduced.matches ? 1 : .2; chosen = mix(chosen, selected ? 1 : 0, pace);
      for (const n of nodes) {
        const a = offsetAt(n, A.move), b = offsetAt(n, B.move);
        n.holder.position.set(mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t));
        const dim = mix(inSet(A.focus, n) ? 0 : 1, inSet(B.focus, n) ? 0 : 1, t), hot = selected === n;
        const m = n.mesh.material, l = n.lines.material;
        if (drawn) {
          /* emphasis: 1 = in focus, 0 = background. A selected part takes the focus away from everything else. */
          const w = content.line; n.hot = hot ? mix(n.hot, 1, pace) : mix(n.hot, 0, pace);
          const emphasis = mix(1 - dim, n.hot, chosen);
          n.emphasis = emphasis;
          m.color.copy(paper).lerp(ink, n.tone * (dark ? .5 : 1) * emphasis);
          if (n.glass) m.opacity = .55;
          const f = dark && w.night ? { ...w, ...w.night } : w;
          l.uniforms.color.value.copy(ink).lerp(paper, mix(f.restFade, n.fine ? f.fineFade : f.innerFade, emphasis));
          l.uniforms.width.value = Math.max(.5, w.inner * weight);
          continue;
        }
        tint.copy(n.base); if (dark) tint.multiplyScalar(.86);
        m.color.copy(tint).lerp(faded, hot ? 0 : dim * (dark ? .82 : .8));
        if (hot) m.color.copy(accent);
        if (n.glass) m.opacity = hot ? .8 : mix(.42, .16, dim);
        l.color.copy(hot ? accent : ink); l.opacity = hot ? 1 : mix(dark ? .36 : .62, .13, dim);
      }
      /* camera */
      const cx = mix(fa.cx, fb.cx, t), cy = mix(fa.cy, fb.cy, t);
      const v = basis(mix(A.az, B.az, t) + yaw, clamp(mix(A.el, B.el, t) + pitch, .05, 1.5)), centre = fa.centre.clone().lerp(fb.centre, t);
      camera.left = -cx * scale; camera.right = (W - cx) * scale; camera.top = cy * scale; camera.bottom = -(H - cy) * scale;
      camera.position.copy(centre).addScaledVector(v.d, 260); camera.lookAt(centre); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      sun.target.position.copy(centre); sun.position.copy(centre).addScaledVector(v.d, 40).addScaledVector(v.r, -46).addScaledVector(v.u, 52);
      renderer.render(scene, camera);
      if (drawn) drawContour(weight);
      drawLabels(near, 1 - clamp(Math.abs(at - near) / .12));
    }
    function drawContour(weight) {
      for (const n of nodes) {
        n.skin = n.mesh.material; n.mesh.material = n.flat; const e = n.quiet ? n.emphasis * n.hot : n.emphasis; n.flat.color.setRGB(e, e, e);
        /* strokes join the mask too: they fill hairline joints between panels, which are not part of the contour */
        const u = n.lines.material.uniforms; u.color.value.setRGB(e, e, e); u.width.value = 2.6;
        n.lines.visible = n.mesh.visible = e > .02; // nothing else hides the contour, so it always closes
      }
      renderer.setRenderTarget(mask); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
      renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 0);
      for (const n of nodes) { n.mesh.material = n.skin; n.lines.visible = n.mesh.visible = true; }
      const u = contour.material.uniforms; u.radius.value = Math.max(.5, content.line.outline * weight / 2); u.color.value.copy(ink).lerp(paper, content.line.outlineFade).lerp(accent, chosen);
      renderer.autoClear = false; renderer.render(contourScene, camera); renderer.autoClear = true;
    }
    function drawLabels(near, alpha) {
      labels.forEach((set, index) => {
        const show = index === near && alpha > .01;
        if (show && !set.ready) placeAnchors(index);
        set.forEach(l => {
          l.button.style.visibility = show ? 'visible' : 'hidden'; l.button.style.opacity = alpha;
          for (const n of [l.line, l.dot, l.number]) { n.style.display = show ? '' : 'none'; n.style.opacity = alpha; }
        });
        if (!show) return;
        const live = set.filter(l => l.anchor).map(l => {
          P.copy(l.anchor).add(l.node.holder.position).project(camera);
          return { l, x: (P.x + 1) / 2 * W, y: (1 - P.y) / 2 * H };
        }).sort((a, b) => a.y - b.y);
        if (compact) {
          const placed = [];
          live.forEach(({ l, x, y }) => {
            while (placed.some(p => Math.hypot(p[0] - x, p[1] - y) < 20)) { x += 9; y += 5; } // keep the numbers apart
            placed.push([x, y]);
            l.line.style.display = 'none'; l.dot.setAttribute('r', 9); l.dot.setAttribute('cx', x); l.dot.setAttribute('cy', y);
            l.number.setAttribute('x', x); l.number.setAttribute('y', y + 3.5); l.button.style.transform = '';
          });
          const n = copy.children[near]; if (labelLayer.parentNode !== copy) copy.append(labelLayer);
          labelLayer.style.top = `${n.offsetHeight + 14}px`;
          return;
        }
        if (labelLayer.parentNode !== pin) { pin.insertBefore(labelLayer, copy); labelLayer.style.top = ''; }
        /* one column on the right, in the same vertical order as the parts, never overlapping */
        const gap = Math.min(54, (H - 156) / Math.max(1, live.length - 1)), lo = 56, hi = H - 100, colX = W - clamp(W * .2, 210, 300) + 34;
        const ys = live.map(p => clamp(p.y, lo, hi));
        for (let j = 1; j < ys.length; j++) ys[j] = Math.max(ys[j], ys[j - 1] + gap);
        const over = ys.length ? ys[ys.length - 1] - hi : 0;
        if (over > 0) { ys[ys.length - 1] -= over; for (let j = ys.length - 2; j >= 0; j--) ys[j] = Math.min(ys[j], ys[j + 1] - gap); }
        live.forEach(({ l, x, y }, j) => {
          l.button.style.transform = `translate(${colX}px, ${ys[j] - 11}px)`;
          l.line.setAttribute('points', `${x},${y} ${colX - 28},${ys[j]} ${colX - 8},${ys[j]}`);
          l.dot.setAttribute('r', 3); l.dot.setAttribute('cx', x); l.dot.setAttribute('cy', y); l.number.style.display = 'none';
          const hot = selected === l.node; l.line.style.opacity = l.dot.style.opacity = alpha * (selected && !hot ? .25 : 1); l.line.classList.toggle('is-hot', hot); l.dot.classList.toggle('is-hot', hot);
        });
      });
    }
    function tick() {
      const jump = reduced.matches;
      at = jump ? goal : mix(at, goal, .16); yaw = jump ? yawGoal : mix(yaw, yawGoal, .18); pitch = jump ? pitchGoal : mix(pitch, pitchGoal, .18);
      const moving = Math.abs(at - goal) + Math.abs(yaw - yawGoal) + Math.abs(pitch - pitchGoal) + (drawn ? Math.abs(chosen - (selected ? 1 : 0)) * .1 + Math.max(...nodes.map(n => Math.abs(n.hot - (n === selected ? 1 : 0)))) * .1 : 0) > .0006;
      if (!moving) { at = goal; yaw = yawGoal; pitch = pitchGoal; }
      draw();
      if (moving && visible) requestAnimationFrame(tick); else running = false;
    }
    function wake() { if (!running && visible && frames.length) { running = true; requestAnimationFrame(tick); } }

    /* ---------- pointer: drag to turn, click to identify ---------- */
    let drag = null;
    const pick = event => {
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(new T.Vector2((event.clientX - r.left) / r.width * 2 - 1, 1 - (event.clientY - r.top) / r.height * 2), camera);
      return ray.intersectObjects(meshes, false)[0]?.object.userData.node || null;
    };
    canvas.addEventListener('pointerdown', e => { if (e.button === 0) drag = { x: e.clientX, y: e.clientY, yaw: yawGoal, pitch: pitchGoal, moved: false, touch: e.pointerType === 'touch' }; });
    canvas.addEventListener('pointermove', e => {
      if (!drag) { if (e.pointerType === 'mouse') canvas.style.cursor = pick(e) ? 'pointer' : 'grab'; return; }
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      if (!drag.moved) { drag.moved = true; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; }
      yawGoal = clamp(drag.yaw - dx * .006, -1.5, 1.5); if (!drag.touch) pitchGoal = clamp(drag.pitch + dy * .004, -.5, .7);
      wake();
    });
    canvas.addEventListener('pointerup', e => { if (drag && !drag.moved) select(pick(e)); drag = null; canvas.style.cursor = 'grab'; });
    canvas.addEventListener('pointercancel', () => { drag = null; });
    mount.addEventListener('keydown', e => { if (e.key === 'Escape' && selected) select(null); });

    if (section) window.DETAIL_SECTIONS.refit.push(resize);
    /* ---------- go ---------- */
    mount.classList.add('is-live');
    readTheme(); resize(); at = goal; wake();
    new ResizeObserver(resize).observe(pin);
    addEventListener('scroll', readScroll, { passive: true });
    new MutationObserver(readTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; if (visible) wake(); }, { rootMargin: '200px 0px' }).observe(mount);
    document.fonts?.ready.then(resize);
  }

  document.querySelectorAll('[data-detail-diagram]').forEach(start);
})();
