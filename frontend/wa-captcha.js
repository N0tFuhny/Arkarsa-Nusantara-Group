(() => {
  const ICONS = [
    {
      key: 'telur',
      label: 'Telur',
      paths: [
        ['ellipse', { cx: 24, cy: 26, rx: 12, ry: 16, fill: '#e8a024', stroke: '#0c284c', 'stroke-width': 2.5 }],
        ['ellipse', { cx: 20, cy: 20, rx: 2.5, ry: 4.5, fill: '#fff7e6', opacity: 0.7 }]
      ]
    },
    {
      key: 'truk',
      label: 'Truk pengiriman',
      paths: [
        ['rect', { x: 4, y: 16, width: 24, height: 16, rx: 2, fill: '#0c284c' }],
        ['path', { d: 'M28 21h9l6 6v5H28z', fill: '#e8a024', stroke: '#0c284c', 'stroke-width': 2 }],
        ['circle', { cx: 13, cy: 34, r: 4.5, fill: '#172b43', stroke: '#fff', 'stroke-width': 2 }],
        ['circle', { cx: 36, cy: 34, r: 4.5, fill: '#172b43', stroke: '#fff', 'stroke-width': 2 }]
      ]
    },
    {
      key: 'timbangan',
      label: 'Timbangan',
      paths: [
        ['rect', { x: 10, y: 16, width: 28, height: 22, rx: 4, fill: '#0c284c' }],
        ['circle', { cx: 24, cy: 27, r: 7, fill: '#fff' }],
        ['line', { x1: 24, y1: 27, x2: 28, y2: 23, stroke: '#e8a024', 'stroke-width': 2.5, 'stroke-linecap': 'round' }],
        ['rect', { x: 14, y: 10, width: 20, height: 4, rx: 2, fill: '#e8a024' }]
      ]
    },
    {
      key: 'kotak',
      label: 'Kotak kemasan',
      paths: [
        ['polygon', { points: '24,6 42,15 42,33 24,42 6,33 6,15', fill: '#e8a024', stroke: '#0c284c', 'stroke-width': 2 }],
        ['line', { x1: 24, y1: 24, x2: 24, y2: 42, stroke: '#0c284c', 'stroke-width': 2 }],
        ['polyline', { points: '6,15 24,24 42,15', fill: 'none', stroke: '#0c284c', 'stroke-width': 2 }]
      ]
    },
    {
      key: 'rumah',
      label: 'Kandang atau gudang',
      paths: [
        ['polygon', { points: '6,23 24,8 42,23', fill: '#0c284c' }],
        ['rect', { x: 11, y: 22, width: 26, height: 18, fill: '#fff', stroke: '#0c284c', 'stroke-width': 2.5 }],
        ['rect', { x: 20, y: 29, width: 8, height: 11, fill: '#e8a024' }]
      ]
    }
  ];

  let backdrop = null;
  let gridEl = null;
  let promptEl = null;
  let errorEl = null;
  let pendingCallback = null;
  let targetKey = '';
  let expectedIndices = new Set();
  let selectedIndices = new Set();
  let lastTrigger = null;

  function shuffle(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function createSvg(icon) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 48 48');
    svg.setAttribute('aria-hidden', 'true');
    icon.paths.forEach(([tag, attrs]) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
      Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
      svg.append(node);
    });
    return svg;
  }

  function buildChallenge() {
    const target = ICONS[Math.floor(Math.random() * ICONS.length)];
    const distractors = ICONS.filter((icon) => icon.key !== target.key);
    targetKey = target.key;
    selectedIndices = new Set();
    expectedIndices = new Set();
    errorEl.textContent = '';
    promptEl.textContent = `Pilih semua gambar ${target.label}`;

    const tiles = [target, target, target];
    for (let i = 0; i < 6; i += 1) {
      tiles.push(distractors[i % distractors.length]);
    }
    const mixed = shuffle(tiles);
    gridEl.replaceChildren();

    mixed.forEach((icon, index) => {
      if (icon.key === targetKey) expectedIndices.add(index);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'wa-captcha-tile';
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', `Pilihan ${index + 1}: ${icon.label}`);
      button.append(createSvg(icon));
      button.addEventListener('click', () => {
        const active = selectedIndices.has(index);
        if (active) selectedIndices.delete(index);
        else selectedIndices.add(index);
        button.setAttribute('aria-pressed', String(!active));
        errorEl.textContent = '';
      });
      gridEl.append(button);
    });
  }

  function closeModal() {
    if (!backdrop) return;
    backdrop.hidden = true;
    pendingCallback = null;
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
  }

  function verifySelection() {
    const matches =
      selectedIndices.size === expectedIndices.size &&
      [...expectedIndices].every((index) => selectedIndices.has(index));
    if (!matches) {
      errorEl.textContent = 'Pilihan belum tepat. Silakan pilih semua gambar yang sesuai.';
      buildChallenge();
      return;
    }
    const callback = pendingCallback;
    closeModal();
    if (typeof callback === 'function') callback();
  }

  function ensureModal() {
    if (backdrop) return;
    backdrop = document.createElement('div');
    backdrop.className = 'wa-captcha-backdrop';
    backdrop.hidden = true;

    const dialog = document.createElement('div');
    dialog.className = 'wa-captcha-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'wa-captcha-title');

    const header = document.createElement('div');
    header.className = 'wa-captcha-header';
    const kicker = document.createElement('small');
    kicker.textContent = 'Verifikasi sebelum ke WhatsApp';
    promptEl = document.createElement('h2');
    promptEl.id = 'wa-captcha-title';
    header.append(kicker, promptEl);

    const body = document.createElement('div');
    body.className = 'wa-captcha-body';
    gridEl = document.createElement('div');
    gridEl.className = 'wa-captcha-grid';
    errorEl = document.createElement('p');
    errorEl.className = 'wa-captcha-error';
    errorEl.setAttribute('role', 'alert');
    const note = document.createElement('p');
    note.className = 'wa-captcha-note';
    note.textContent = 'Verifikasi singkat untuk mencegah pesan bot ke tim sales.';
    body.append(gridEl, errorEl, note);

    const footer = document.createElement('div');
    footer.className = 'wa-captcha-footer';
    const refreshBtn = document.createElement('button');
    refreshBtn.type = 'button';
    refreshBtn.className = 'wa-captcha-btn wa-captcha-btn-ghost';
    refreshBtn.textContent = 'Ganti';
    refreshBtn.addEventListener('click', buildChallenge);

    const actions = document.createElement('div');
    actions.className = 'wa-captcha-actions';
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'wa-captcha-btn wa-captcha-btn-ghost';
    cancelBtn.textContent = 'Batal';
    cancelBtn.addEventListener('click', closeModal);

    const verifyBtn = document.createElement('button');
    verifyBtn.type = 'button';
    verifyBtn.className = 'wa-captcha-btn wa-captcha-btn-primary';
    verifyBtn.textContent = 'Lanjut WhatsApp';
    verifyBtn.addEventListener('click', verifySelection);

    actions.append(cancelBtn, verifyBtn);
    footer.append(refreshBtn, actions);
    dialog.append(header, body, footer);
    backdrop.append(dialog);
    document.body.append(backdrop);

    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) closeModal();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !backdrop.hidden) closeModal();
    });
  }

  function requestWhatsAppVerification(onVerified, triggerEl) {
    ensureModal();
    pendingCallback = onVerified;
    lastTrigger = triggerEl || document.activeElement;
    buildChallenge();
    backdrop.hidden = false;
    const firstTile = gridEl.querySelector('.wa-captcha-tile');
    if (firstTile) firstTile.focus();
  }

  window.requestWhatsAppVerification = requestWhatsAppVerification;

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="https://wa.me/"]');
    if (!link) return;
    event.preventDefault();
    const targetUrl = link.href;
    requestWhatsAppVerification(() => {
      const opened = window.open(targetUrl, '_blank', 'noopener,noreferrer');
      if (opened) opened.opener = null;
      else window.location.href = targetUrl;
    }, link);
  });
})();
