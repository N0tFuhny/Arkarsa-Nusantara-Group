function applySiteContent(content, formattedPrice) {
  const updates = [...document.querySelectorAll('[data-content]')].map((element) => {
    const value = element.dataset.content.split('.').reduce((current, key) => current && current[key], content);
    if (typeof value !== 'string') throw new Error(`Konten website tidak valid: ${element.dataset.content}`);
    return { element, value: value.replaceAll('{price}', formattedPrice) };
  });
  updates.forEach(({ element, value }) => {
    if (element.dataset.contentAttribute) element.setAttribute(element.dataset.contentAttribute, value);
    else element.textContent = value;
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const chapters = [...document.querySelectorAll('[data-story-chapter]')];
  const images = [...document.querySelectorAll('[data-story-image]')];
  const progress = document.getElementById('story-progress-value');
  const visualTitle = document.getElementById('story-visual-title');
  const visualIndex = document.getElementById('story-visual-index');
  let activeIndex = -1;

  const primaryStoryImage = document.querySelector('[data-story-image="sorting"]');
  if (primaryStoryImage && typeof loadSiteImage === 'function') {
    loadSiteImage(primaryStoryImage, 'home-hero').catch((error) => console.warn('Gagal memuat foto beranda:', error));
    const mobileStoryImage = document.querySelector('[data-mobile-story-image="sorting"]');
    if (mobileStoryImage) loadSiteImage(mobileStoryImage, 'home-hero').catch((error) => console.warn('Gagal memuat foto bab produk:', error));
  }

  function activateChapter(chapter) {
    const index = chapters.indexOf(chapter);
    if (index === activeIndex) return;
    activeIndex = index;
    const imageKey = chapter.dataset.storyChapter === 'order' ? 'farm' : chapter.dataset.storyChapter;
    images.forEach((image) => image.classList.toggle('is-active', image.dataset.storyImage === imageKey));
    visualTitle.textContent = chapter.dataset.storyLabel;
    visualIndex.textContent = `${String(index + 1).padStart(2, '0')} / ${String(chapters.length).padStart(2, '0')}`;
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
  window.addEventListener('scroll', () => {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(updateProgress);
  }, { passive: true });
  updateProgress();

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
  let whatsappNumber = '6281278060632';
  const formatRupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);

  function updateBrief() {
    const crates = Math.max(1, Number(quantity.value) || 1);
    const kg = crates * 15;
    const destination = location.value.trim() || 'belum disebutkan';
    const business = category.value;
    document.getElementById('weight-total').textContent = `${kg.toLocaleString('id-ID')} kg`;
    amount.textContent = pricePerKg > 0 ? formatRupiah(kg * pricePerKg) : 'Harga dikonfirmasi tim sales';
    brief.textContent = `Telur ayam negeri Grade A, ${crates.toLocaleString('id-ID')} peti (${kg.toLocaleString('id-ID')} kg), untuk ${business}, tujuan ${destination}. Mohon konfirmasi harga akhir, ketersediaan stok, ongkir, dan jadwal pengiriman.`;
    const parameters = new URLSearchParams({ usaha: business, peti: String(crates), lokasi: location.value.trim() });
    formLink.href = `/produk?${parameters.toString()}#supply-request-form`;
    const message = `${brief.textContent}\nHarga referensi: ${pricePerKg > 0 ? `${formatRupiah(pricePerKg)}/kg, subtotal produk ${formatRupiah(kg * pricePerKg)}` : 'dikonfirmasi tim sales'}. Ongkir dikonfirmasi tim sales.`;
    document.getElementById('order-whatsapp').href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
  }

  slider.addEventListener('input', () => { quantity.value = slider.value; updateBrief(); });
  quantity.addEventListener('input', () => {
    const value = Math.max(1, Number(quantity.value) || 1);
    if (value <= 100) slider.value = String(value);
    updateBrief();
  });
  location.addEventListener('input', updateBrief);
  category.addEventListener('change', updateBrief);

  document.getElementById('copy-order-brief').addEventListener('click', async () => {
    const feedback = document.getElementById('order-feedback');
    try {
      await navigator.clipboard.writeText(brief.textContent);
      feedback.textContent = 'Ringkasan kebutuhan tersalin.';
    } catch {
      feedback.textContent = 'Penyalinan tidak tersedia di browser ini. Pilih teks ringkasan untuk menyalinnya.';
    }
  });

  fetch('/api/settings', { headers: { Accept: 'application/json' } }).then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }).then((result) => {
    const data = result.data;
    if (!result.success || !data || typeof data.is_stock_ready !== 'boolean' || !data.content?.contact) throw new Error('Settings tidak valid');
    pricePerKg = Number(data.price_per_kg) || 0;
    whatsappNumber = data.content.contact.whatsappNumber;
    applySiteContent(data.content, pricePerKg > 0 ? formatRupiah(pricePerKg) : 'Hubungi sales');
    const advantagePrice = document.getElementById('advantage-price');
    if (advantagePrice) advantagePrice.textContent = pricePerKg > 0 ? `${formatRupiah(pricePerKg)} / kg` : 'Hubungi sales';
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
    document.getElementById('price-kg').textContent = pricePerKg > 0 ? formatRupiah(pricePerKg) : 'Hubungi sales';
    document.getElementById('price-crate').textContent = Number(data.price_per_crate) > 0 ? `${formatRupiah(Number(data.price_per_crate))} / peti` : 'Hubungi sales';
    const stock = data.is_stock_ready ? 'Pasokan tersedia, konfirmasi jumlah' : 'Stok Harian Terbatas - Konfirmasi Jadwal Berikutnya';
    document.getElementById('stock-label').textContent = stock;
    document.getElementById('utility-stock').textContent = stock;
    document.getElementById('story-stage-stock').textContent = stock;
    document.getElementById('story-stage-price').textContent = pricePerKg > 0 ? `${formatRupiah(pricePerKg)} / kg` : 'Harga dikonfirmasi tim sales';
    const mobileStock = document.getElementById('mobile-stock-label');
    if (mobileStock) mobileStock.textContent = data.is_stock_ready ? 'Pasokan tersedia, konfirmasi jumlah' : 'Stok terbatas, cek jadwal berikutnya';
    const updated = new Date(data.updated_at);
    document.getElementById('operations-date').textContent = Number.isNaN(updated.getTime()) ? 'Hubungi tim sales' : new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(updated);
    const cta = document.getElementById('order-whatsapp');
    cta.textContent = data.is_stock_ready ? 'Kirim Brief ke WhatsApp Admin' : 'Cek Jadwal Restock via WhatsApp';
    cta.classList.toggle('is-restock', !data.is_stock_ready);
    updateBrief();
  }).catch(() => {
    document.getElementById('stock-label').textContent = 'Tanyakan ketersediaan ke tim sales';
    document.getElementById('operations-date').textContent = 'Hubungi tim sales';
    document.getElementById('story-stage-stock').textContent = 'Tanyakan ketersediaan ke tim sales';
    document.getElementById('story-stage-price').textContent = 'Harga dikonfirmasi tim sales';
    amount.textContent = 'Harga harian dikonfirmasi tim sales';
    updateBrief();
  });
});
