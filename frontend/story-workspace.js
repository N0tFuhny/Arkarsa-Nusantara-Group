function applySiteContent(content, formattedPrice) {
  document.querySelectorAll('[data-content]').forEach((element) => {
    const value = element.dataset.content.split('.').reduce((current, key) => current && current[key], content);
    if (typeof value !== 'string') {
      console.warn(`Konten website dilewati karena tidak valid: ${element.dataset.content}`);
      return;
    }
    const nextValue = value.replaceAll('{price}', formattedPrice);
    if (element.dataset.contentAttribute) element.setAttribute(element.dataset.contentAttribute, nextValue);
    else element.textContent = nextValue;
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const chapters = [...document.querySelectorAll('[data-story-chapter]')];
  const images = [...document.querySelectorAll('[data-story-image]')];
  const progress = document.getElementById('story-progress-value');
  const visualTitle = document.getElementById('story-visual-title');
  const visualIndex = document.getElementById('story-visual-index');
  const visualFrame = document.querySelector('.story-visual-frame');
  const mobileVisuals = new Map([...document.querySelectorAll('[data-mobile-story-container]')]
    .map((figure) => [figure.dataset.mobileStoryContainer, figure]));
  const compactViewport = window.matchMedia('(max-width: 1023px)');
  const compactContent = window.matchMedia('(max-width: 760px)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeIndex = -1;

  function activateChapter(chapter) {
    const index = chapters.indexOf(chapter);
    if (index === activeIndex) return;
    activeIndex = index;
    const imageKey = chapter.dataset.storyChapter;
    images.forEach((image) => {
      image.classList.toggle('is-active', !compactViewport.matches && image.dataset.storyImage === imageKey);
    });
    visualTitle.textContent = chapter.dataset.storyLabel;
    visualIndex.textContent = `${String(index + 1).padStart(2, '0')} / ${String(chapters.length).padStart(2, '0')}`;
    if (reduceMotion.matches) progress.style.transform = `scaleY(${(index + 1) / chapters.length})`;
  }

  function syncStoryImagePlacement() {
    const activeChapter = chapters[activeIndex] || chapters[0];
    images.forEach((image) => {
      const target = compactViewport.matches ? mobileVisuals.get(image.dataset.storyImage) : visualFrame;
      if (!target) throw new Error(`Wadah foto cerita tidak ditemukan: ${image.dataset.storyImage}`);
      target.append(image);
      image.classList.toggle('story-visual', !compactViewport.matches);
      if (compactViewport.matches) image.classList.remove('is-active');
    });
    activeIndex = -1;
    if (activeChapter) activateChapter(activeChapter);
  }

  syncStoryImagePlacement();
  compactViewport.addEventListener('change', syncStoryImagePlacement);
  function syncMobileDisclosures() {
    const open = !compactContent.matches;
    document.querySelectorAll('[data-mobile-disclosure]').forEach((details) => { details.open = open; });
  }
  syncMobileDisclosures();
  compactContent.addEventListener('change', syncMobileDisclosures);

  const primaryStoryImage = document.querySelector('[data-story-image="sorting"]');
  if (primaryStoryImage && typeof loadSiteImage === 'function') {
    loadSiteImage(primaryStoryImage, 'home-hero').catch((error) => console.warn('Gagal memuat foto beranda:', error));
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) activateChapter(visible.target);
    }, { rootMargin: '-38% 0px -42% 0px', threshold: [0, 0.2, 0.45, 0.7] });
    chapters.forEach((chapter) => observer.observe(chapter));
  }

  let scheduled = false;
  function updateProgress() {
    scheduled = false;
    const section = document.querySelector('.story-workspace');
    const bounds = section.getBoundingClientRect();
    const scrollable = Math.max(1, bounds.height - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, -bounds.top / scrollable));
    progress.style.transform = `scaleY(${ratio})`;
  }
  function scheduleProgress() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(updateProgress);
  }
  function syncProgressMotion() {
    window.removeEventListener('scroll', scheduleProgress);
    if (reduceMotion.matches) {
      progress.style.transform = `scaleY(${Math.max(0, activeIndex + 1) / chapters.length})`;
      return;
    }
    window.addEventListener('scroll', scheduleProgress, { passive: true });
    updateProgress();
  }
  reduceMotion.addEventListener('change', syncProgressMotion);
  syncProgressMotion();

  const tabs = [...document.querySelectorAll('[data-business-tab]')];
  function selectTab(selected, moveFocus = false) {
    tabs.forEach((tab) => {
      const active = tab === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.querySelector(`[data-business-panel="${tab.dataset.businessTab}"]`).hidden = !active;
    });
    if (moveFocus) selected.focus();
  }
  tabs.forEach((tab) => tab.addEventListener('click', () => selectTab(tab)));
  document.querySelector('[role="tablist"]')?.addEventListener('keydown', (event) => {
    const index = tabs.indexOf(document.activeElement);
    if (index < 0) return;
    let next = index;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index + tabs.length - 1) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    selectTab(tabs[next], true);
  });

  const slider = document.getElementById('crate-count');
  const quantity = document.getElementById('crate-count-number');
  const location = document.getElementById('order-location');
  const category = document.getElementById('order-business');
  const brief = document.getElementById('order-brief-text');
  const formLink = document.getElementById('order-product-form');
  const amount = document.getElementById('order-estimate');
  let pricePerKg = 0;
  let pricePerCrate = 0;
  let whatsappNumber = '';
  const simulatorOpenedAt = Date.now();
  const simulatorHoneypot = document.getElementById('order-website');
  const orderCaptchaQuestion = document.getElementById('order-captcha-question');
  const orderCaptchaInput = document.getElementById('order-captcha-answer');
  const orderCaptchaRefresh = document.getElementById('order-captcha-refresh');
  let orderCaptchaAnswer = 0;

  function refreshOrderCaptcha() {
    const a = Math.floor(Math.random() * 8) + 2;
    const b = Math.floor(Math.random() * 8) + 1;
    orderCaptchaAnswer = a + b;
    if (orderCaptchaQuestion) orderCaptchaQuestion.textContent = `Berapa ${a} + ${b}?`;
    if (orderCaptchaInput) orderCaptchaInput.value = '';
  }
  refreshOrderCaptcha();
  if (orderCaptchaRefresh) orderCaptchaRefresh.addEventListener('click', refreshOrderCaptcha);
  const formatRupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);

  function updateBrief() {
    const crates = Math.max(1, Number(quantity.value) || 1);
    const kg = crates * 15;
    const destination = location.value.trim() || 'belum ditentukan';
    const business = category.value || 'belum dipilih';
    const formattedCrates = crates.toLocaleString('id-ID');
    const formattedKg = kg.toLocaleString('id-ID');

    document.getElementById('weight-total').textContent = `${formattedKg} kg`;
    amount.textContent = pricePerKg > 0 ? formatRupiah(kg * pricePerKg) : 'Harga dikonfirmasi tim sales';

    const parameters = new URLSearchParams({ usaha: business, ikat: String(crates), lokasi: location.value.trim() });
    formLink.href = `/produk?${parameters.toString()}#supply-request-form`;

    const referencePrices = [];
    if (pricePerKg > 0) referencePrices.push(`${formatRupiah(pricePerKg)}/kg`);
    if (pricePerCrate > 0) referencePrices.push(`${formatRupiah(pricePerCrate)}/ikat (15 kg)`);
    const priceSummary = referencePrices.length ? referencePrices.join(' atau ') : 'dikonfirmasi tim sales';
    const estimatedOrder = pricePerKg > 0
      ? `${formatRupiah(kg * pricePerKg)}, belum termasuk ongkir`
      : 'menunggu konfirmasi harga dari tim sales';
    const message = [
      'Halo Tim Arkarsa Nusantara Group, saya ingin meminta informasi pasokan telur Grade A.',
      `Jenis usaha: ${business}`,
      `Jumlah pesanan: ${formattedCrates} ikat (${formattedKg} kg)`,
      `Kecamatan/kota tujuan: ${destination}`,
      `Harga acuan: ${priceSummary}`,
      `Estimasi nilai produk: ${estimatedOrder}`,
      'Mohon konfirmasi harga akhir, ketersediaan stok, ongkir, dan jadwal pengiriman. Terima kasih.'
    ].join('\n');

    brief.textContent = message;
    const whatsappCta = document.getElementById('order-whatsapp');
    if (whatsappNumber) {
      whatsappCta.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    }
  }

  document.getElementById('order-whatsapp').addEventListener('click', (event) => {
    const feedback = document.getElementById('order-feedback');
    if (simulatorHoneypot && simulatorHoneypot.value.trim()) {
      event.preventDefault();
      feedback.textContent = 'Permintaan tidak dapat diproses otomatis. Silakan muat ulang halaman dan coba lagi.';
      return;
    }
    if (Date.now() - simulatorOpenedAt < 2000) {
      event.preventDefault();
      feedback.textContent = 'Mohon periksa ringkasan pesanan sebentar sebelum mengirim ke WhatsApp.';
      return;
    }
    if (!whatsappNumber) {
      event.preventDefault();
      feedback.textContent = 'Nomor WhatsApp sales sedang dimuat. Silakan coba beberapa saat lagi.';
      return;
    }
    if (orderCaptchaInput && Number(orderCaptchaInput.value) !== orderCaptchaAnswer) {
      event.preventDefault();
      feedback.textContent = 'Jawaban verifikasi sederhana belum tepat. Silakan isi hasil penjumlahan yang benar.';
      refreshOrderCaptcha();
      orderCaptchaInput.focus();
    }
  });

  slider.addEventListener('input', () => { quantity.value = slider.value; updateBrief(); });
  quantity.addEventListener('input', () => {
    const value = Math.max(1, Math.trunc(Number(quantity.value) || 1));
    if (value <= 100) slider.value = String(value);
    updateBrief();
  });
  quantity.addEventListener('change', () => {
    const clamped = Math.min(100000, Math.max(1, Math.trunc(Number(quantity.value) || 1)));
    quantity.value = String(clamped);
    slider.value = String(Math.min(100, clamped));
    updateBrief();
  });
  location.addEventListener('input', updateBrief);
  category.addEventListener('change', updateBrief);

  document.getElementById('copy-order-brief').addEventListener('click', async () => {
    const feedback = document.getElementById('order-feedback');
    try {
      await navigator.clipboard.writeText(brief.textContent);
      feedback.textContent = 'Ringkasan kebutuhan berhasil disalin ke papan klip.';
    } catch {
      feedback.textContent = 'Penyalinan otomatis tidak didukung browser ini. Silakan blok dan salin teks ringkasan secara manual.';
    }
  });

  const settingsController = new AbortController();
  const settingsTimeout = setTimeout(() => settingsController.abort(), 6000);
  fetch('/api/settings', { headers: { Accept: 'application/json' }, signal: settingsController.signal }).then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }).finally(() => clearTimeout(settingsTimeout)).then((result) => {
    const data = result.data;
    if (!result.success || !data || typeof data.is_stock_ready !== 'boolean' || !data.content?.contact) throw new Error('Settings tidak valid');
    pricePerKg = Number(data.price_per_kg) || 0;
    pricePerCrate = Number(data.price_per_crate) || 0;
    whatsappNumber = data.content.contact.whatsappNumber;
    applySiteContent(data.content, pricePerKg > 0 ? formatRupiah(pricePerKg) : 'Konfirmasi sales');

    const advantagePrice = document.getElementById('advantage-price');
    if (advantagePrice) advantagePrice.textContent = pricePerKg > 0 ? `${formatRupiah(pricePerKg)} / kg` : 'Konfirmasi sales';

    const gradeTitle = document.getElementById('grade-guide-title');
    const gradeTitleParts = gradeTitle.textContent.match(/^(.*?)(Grade A)$/);
    if (gradeTitleParts) {
      const gradeLabel = document.createElement('span');
      gradeLabel.className = 'grade-title-label';
      gradeLabel.textContent = gradeTitleParts[2];
      gradeTitle.replaceChildren(document.createTextNode(gradeTitleParts[1]), gradeLabel);
    }

    document.querySelectorAll('.wa-link[data-wa-message]').forEach((link) => {
      const template = data.content.contact.whatsappMessages?.[link.dataset.waMessage];
      if (typeof template !== 'string') return;
      const message = template.replaceAll('{price}', pricePerKg > 0 ? formatRupiah(pricePerKg) : 'konfirmasi sales')
        .replaceAll('{cratePrice}', Number(data.price_per_crate) > 0 ? formatRupiah(Number(data.price_per_crate)) : 'konfirmasi sales');
      link.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    });

    document.getElementById('price-kg').textContent = pricePerKg > 0 ? formatRupiah(pricePerKg) : 'Konfirmasi sales';
    document.getElementById('price-crate').textContent = Number(data.price_per_crate) > 0 ? `${formatRupiah(Number(data.price_per_crate))} / ikat (15 kg)` : 'Konfirmasi sales';

    const readyStockText = data.content.stock?.readyLabel || 'Pasokan siap dijadwalkan';
    const unavailableStockText = data.content.stock?.unavailableLabel || 'Tanyakan ketersediaan kepada sales';
    const stock = data.is_stock_ready ? readyStockText : unavailableStockText;

    document.getElementById('stock-label').textContent = stock;
    document.getElementById('utility-stock').textContent = data.is_stock_ready
      ? (data.content.navigation?.utilityStockReady || stock)
      : (data.content.navigation?.utilityStockCheck || stock);
    document.getElementById('story-stage-stock').textContent = stock;
    document.getElementById('story-stage-price').textContent = pricePerKg > 0 ? `${formatRupiah(pricePerKg)} / kg` : 'Harga dikonfirmasi tim sales';

    const mobileStock = document.getElementById('mobile-stock-label');
    if (mobileStock) mobileStock.textContent = data.is_stock_ready ? 'Pasokan siap dijadwalkan' : 'Tanyakan ketersediaan kepada sales';

    const updated = new Date(data.updated_at);
    document.getElementById('operations-date').textContent = Number.isNaN(updated.getTime()) ? 'Konfirmasi tim sales' : new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(updated);

    const cta = document.getElementById('order-whatsapp');
    cta.textContent = data.is_stock_ready ? 'Tanyakan pasokan via WhatsApp' : 'Cek ketersediaan via WhatsApp';
    cta.classList.toggle('is-restock', !data.is_stock_ready);
    updateBrief();
  }).catch((error) => {
    console.warn('Pengaturan pasokan tidak dapat dimuat; menampilkan konfirmasi sales.', error);
    document.getElementById('price-kg').textContent = 'Konfirmasi sales';
    document.getElementById('price-crate').textContent = 'Konfirmasi sales';
    document.getElementById('stock-label').textContent = 'Tanyakan ketersediaan kepada tim sales';
    document.getElementById('utility-stock').textContent = 'Tanyakan ketersediaan kepada tim sales';
    document.getElementById('operations-date').textContent = 'Konfirmasi tim sales';
    document.getElementById('story-stage-stock').textContent = 'Tanyakan ketersediaan kepada tim sales';
    document.getElementById('story-stage-price').textContent = 'Harga harian dikonfirmasi tim sales';
    document.getElementById('mobile-stock-label').textContent = 'Tanyakan ketersediaan kepada tim sales';
    amount.textContent = 'Harga harian dikonfirmasi tim sales';
    fetch('/site-content.json', { headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg) => {
        const fallbackNumber = cfg?.defaults?.contact?.whatsappNumber;
        if (typeof fallbackNumber === 'string' && /^\d{8,15}$/.test(fallbackNumber)) {
          whatsappNumber = fallbackNumber;
        }
        updateBrief();
      })
      .catch(() => updateBrief());
  });
});