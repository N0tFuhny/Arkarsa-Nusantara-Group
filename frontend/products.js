const priceFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0
});

const productForm = document.getElementById('supply-request-form');
const requestButton = document.getElementById('request-submit');
const requestMessage = document.getElementById('request-message');
const quantityInput = document.getElementById('order-quantity');
const unitInput = document.getElementById('order-unit');
const productState = {
  whatsappNumber: '',
  pricePerKg: 0,
  pricePerCrate: 0,
  stockReady: false,
  areaServed: 'Jabodetabek'
};

function updateRequestPreview() {
  const quantity = Number(quantityInput.value);
  const quantitySummary = document.getElementById('request-quantity-summary');
  quantitySummary.textContent = Number.isSafeInteger(quantity) && quantity > 0
    ? `${quantity.toLocaleString('id-ID')} ${unitInput.value === 'peti' ? 'peti (15 kg)' : 'kg'}`
    : 'Belum diisi';
  const unitPrice = unitInput.value === 'peti' ? productState.pricePerCrate : productState.pricePerKg;
  document.getElementById('request-price-summary').textContent = unitPrice > 0
    ? `${priceFormatter.format(unitPrice)} / ${unitInput.value === 'peti' ? 'peti 15 kg' : 'kg'}`
    : 'Mohon konfirmasi harga terbaru';

  const requiredFields = [...productForm.querySelectorAll('[required]')];
  const completed = requiredFields.filter((field) => field.value.trim() && field.checkValidity()).length;
  const progress = document.getElementById('request-completion-progress');
  progress.setAttribute('aria-valuenow', String(completed));
  progress.setAttribute('aria-valuetext', `${completed} dari ${requiredFields.length} informasi wajib terisi`);
  progress.style.setProperty('--completion', `${(completed / requiredFields.length) * 100}%`);
  document.getElementById('request-completion-label').textContent =
    `${completed} dari ${requiredFields.length} terisi`;
}

productForm.addEventListener('input', updateRequestPreview);
productForm.addEventListener('change', updateRequestPreview);
updateRequestPreview();

const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.getElementById('primary-navigation');
menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  navigation.classList.toggle('is-open', !isOpen);
  menuToggle.querySelector('.sr-only').textContent = isOpen ? 'Buka menu' : 'Tutup menu';
});
navigation.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  menuToggle.setAttribute('aria-expanded', 'false');
  navigation.classList.remove('is-open');
  menuToggle.querySelector('.sr-only').textContent = 'Buka menu';
}));

function showRequestError(message) {
  requestMessage.textContent = message;
  requestMessage.classList.add('is-error');
}

async function loadProductSettings() {
  const response = await fetch('/api/settings', { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const result = await response.json();
  const data = result.data;
  if (
    !result.success ||
    !data ||
    !data.content ||
    !data.content.contact ||
    !/^\d{8,15}$/.test(data.content.contact.whatsappNumber) ||
    !Number.isSafeInteger(Number(data.price_per_kg)) ||
    !Number.isSafeInteger(Number(data.price_per_crate)) ||
    typeof data.is_stock_ready !== 'boolean'
  ) {
    throw new Error('Respons settings tidak valid');
  }

  productState.whatsappNumber = data.content.contact.whatsappNumber;
  productState.pricePerKg = Number(data.price_per_kg);
  productState.pricePerCrate = Number(data.price_per_crate);
  productState.stockReady = data.is_stock_ready;
  productState.areaServed = data.content.seo?.areaServed || 'Jabodetabek';
  document.querySelectorAll('[data-content]').forEach((element) => {
    const value = element.dataset.content.split('.').reduce((item, key) => item && item[key], data.content);
    if (typeof value !== 'string') return;
    if (element.dataset.contentAttribute) element.setAttribute(element.dataset.contentAttribute, value);
    else element.textContent = value;
  });

  const kgPrice = productState.pricePerKg > 0
    ? priceFormatter.format(productState.pricePerKg)
    : 'Hubungi sales';
  document.getElementById('product-price-kg').textContent = kgPrice;
  document.getElementById('product-price-crate').textContent = productState.pricePerCrate > 0
    ? `${priceFormatter.format(productState.pricePerCrate)} / peti 15 kg`
    : 'Harga peti 15 kg dikonfirmasi sales';
  document.getElementById('request-price-summary').textContent = productState.pricePerKg > 0
    ? `${kgPrice} / kg`
    : 'Mohon konfirmasi harga terbaru';
  document.getElementById('product-region').textContent = productState.areaServed;
  const productImage = document.getElementById('product-main-image');
  const uploadedProductImage = new Image();
  uploadedProductImage.onload = () => { productImage.src = uploadedProductImage.src; };
  uploadedProductImage.src = `/api/media/product-main?v=${Date.now()}`;
  document.getElementById('product-utility-status').textContent = productState.stockReady
    ? `Pasokan telur tersedia untuk dijadwalkan di ${productState.areaServed}`
    : `Ketersediaan pasokan dikonfirmasi sales untuk ${productState.areaServed}`;

  const stockLabel = document.getElementById('product-stock-label');
  const stockLine = stockLabel.parentElement;
  stockLabel.textContent = productState.stockReady
    ? 'Pasokan siap dijadwalkan'
    : 'Ketersediaan dikonfirmasi sales';
  stockLine.classList.toggle('is-ready', productState.stockReady);
  stockLine.classList.toggle('is-check', !productState.stockReady);
  requestButton.disabled = false;
  requestMessage.textContent = '';
  requestMessage.classList.remove('is-error');
  updateRequestPreview();
}

productForm.addEventListener('submit', (event) => {
  event.preventDefault();
  requestMessage.classList.remove('is-error');
  if (!productForm.reportValidity()) return;
  if (!productState.whatsappNumber) {
    showRequestError('Data kontak sales belum tersedia. Muat ulang halaman atau hubungi sales melalui beranda.');
    return;
  }

  const formData = new FormData(productForm);
  const quantity = Number(formData.get('quantity'));
  const unit = formData.get('unit');
  const unitPrice = unit === 'peti' ? productState.pricePerCrate : productState.pricePerKg;
  const priceText = unitPrice > 0
    ? `${priceFormatter.format(unitPrice)} / ${unit === 'peti' ? 'peti 15 kg' : 'kg'}`
    : 'Mohon informasikan harga terbaru';
  const optionalLines = [
    ['Rencana jadwal', formData.get('deliverySchedule')],
    ['Catatan', formData.get('notes')]
  ].filter(([, value]) => String(value || '').trim());

  const message = [
    'Halo Tim Arkarsa Nusantara Group, saya ingin meminta penawaran pasokan.',
    '',
    'Produk: Telur Ayam Negeri Grade A',
    `Harga referensi: ${priceText}`,
    `Nama kontak: ${String(formData.get('buyerName')).trim()}`,
    `Nama usaha: ${String(formData.get('businessName')).trim()}`,
    `Jumlah kebutuhan: ${quantity.toLocaleString('id-ID')} ${unit === 'peti' ? 'peti (15 kg/peti)' : 'kg'}`,
    `Lokasi pengiriman: ${String(formData.get('deliveryLocation')).trim()}`,
    ...optionalLines.map(([label, value]) => `${label}: ${String(value).trim()}`),
    '',
    'Mohon konfirmasi harga akhir, ketersediaan stok, minimum pemesanan, biaya, dan jadwal pengiriman. Terima kasih.'
  ].join('\n');

  const whatsappUrl = `https://wa.me/${productState.whatsappNumber}?text=${encodeURIComponent(message)}`;
  const whatsappWindow = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  if (whatsappWindow) whatsappWindow.opener = null;
  requestMessage.textContent = 'Ringkasan permintaan dibuka di WhatsApp. Tinjau lalu kirim pesan untuk menghubungi sales.';
});

loadProductSettings().catch((error) => {
  document.getElementById('product-price-kg').textContent = 'Konfirmasi ke sales';
  document.getElementById('product-price-crate').textContent = 'Harga dan stok akan dikonfirmasi oleh tim sales';
  document.getElementById('request-price-summary').textContent = 'Mohon konfirmasi harga terbaru';
  document.getElementById('product-stock-label').textContent = 'Konfirmasi ketersediaan ke sales';
  document.getElementById('product-stock-label').parentElement.classList.add('is-check');
  showRequestError('Data kontak sales belum termuat, sehingga formulir belum dapat membuka WhatsApp. Coba muat ulang halaman.');
  console.warn('Gagal memuat informasi produk dari API:', error);
});
