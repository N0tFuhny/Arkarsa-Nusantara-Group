const priceFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0
});

const productForm = document.getElementById('supply-request-form');
const formOpenedAt = Date.now();
const productHoneypot = document.getElementById('company-website');
const productCaptchaQuestion = document.getElementById('product-captcha-question');
const productCaptchaInput = document.getElementById('product-captcha-answer');
const productCaptchaRefresh = document.getElementById('product-captcha-refresh');
let productCaptchaAnswer = 0;

function refreshProductCaptcha() {
  const a = Math.floor(Math.random() * 8) + 2;
  const b = Math.floor(Math.random() * 8) + 1;
  productCaptchaAnswer = a + b;
  if (productCaptchaQuestion) productCaptchaQuestion.textContent = `Berapa ${a} + ${b}?`;
  if (productCaptchaInput) productCaptchaInput.value = '';
}
refreshProductCaptcha();
if (productCaptchaRefresh) productCaptchaRefresh.addEventListener('click', refreshProductCaptcha);
const query = new URLSearchParams(window.location.search);
const requestedBusiness = query.get('usaha');
const requestedCrates = query.get('ikat');
const requestedLocation = query.get('lokasi');
const categoryField = document.getElementById('business-category');
const quantityField = document.getElementById('order-quantity');
const unitField = document.getElementById('order-unit');
const locationField = document.getElementById('delivery-location');
if (requestedBusiness && [...categoryField.options].some((option) => option.value === requestedBusiness)) categoryField.value = requestedBusiness;
if (requestedCrates && /^\d+$/.test(requestedCrates) && Number(requestedCrates) > 0) { quantityField.value = requestedCrates; unitField.value = 'ikat'; }
if (requestedLocation) locationField.value = requestedLocation.slice(0, 120);
const requestButton = document.getElementById('request-submit');
const requestMessage = document.getElementById('request-message');
const quantityInput = document.getElementById('order-quantity');
const unitInput = document.getElementById('order-unit');
const productState = {
  whatsappNumber: '',
  pricePerKg: 0,
  pricePerCrate: 0,
  stockReady: false,
  areaServed: 'Jabodetabek',
  requestTemplate: ''
};

function formatDeliverySchedule(value) {
  if (!value) return 'Tidak dicantumkan';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date) + ' WIB';
}

function isValidRequestTemplate(template) {
  const allowedTokens = new Set([
    'name', 'business', 'category', 'whatsapp', 'quantity', 'unit', 'location', 'frequency', 'schedule', 'notes', 'price', 'cratePrice'
  ]);
  const tokens = [...template.matchAll(/\{([^}]+)\}/g)].map(([, token]) => token);
  return ['name', 'business', 'category', 'whatsapp', 'quantity', 'unit', 'location'].every((token) => tokens.includes(token)) &&
    tokens.every((token) => allowedTokens.has(token));
}

function updateRequestPreview() {
  const quantity = Number(quantityInput.value);
  const quantitySummary = document.getElementById('request-quantity-summary');
  if (Number.isSafeInteger(quantity) && quantity > 0) {
    const formattedQty = quantity.toLocaleString('id-ID');
    quantitySummary.textContent = unitInput.value === 'ikat'
      ? `${formattedQty} ikat (${(quantity * 15).toLocaleString('id-ID')} kg)`
      : `${formattedQty} kg`;
  } else {
    quantitySummary.textContent = 'Belum diisi';
  }

  const unitPrice = unitInput.value === 'ikat' ? productState.pricePerCrate : productState.pricePerKg;
  document.getElementById('request-price-summary').textContent = unitPrice > 0
    ? `${priceFormatter.format(unitPrice)} / ${unitInput.value === 'ikat' ? 'ikat (15 kg)' : 'kg'}`
    : 'Dikonfirmasi tim sales';

  const requiredFields = [...productForm.querySelectorAll('[required]')];
  const completed = requiredFields.filter((field) => field.value.trim() && field.checkValidity()).length;
  const progress = document.getElementById('request-completion-progress');
  progress.setAttribute('aria-valuemax', String(requiredFields.length));
  progress.setAttribute('aria-valuenow', String(completed));
  progress.setAttribute('aria-valuetext', `${completed} dari ${requiredFields.length} data wajib terisi`);
  progress.style.setProperty('--completion', `${(completed / requiredFields.length) * 100}%`);
  document.querySelector('.request-form-step').textContent =
    `${String(completed).padStart(2, '0')} / ${String(requiredFields.length).padStart(2, '0')}`;
  document.getElementById('request-completion-label').textContent =
    `${completed} dari ${requiredFields.length} terisi`;
}

productForm.addEventListener('input', updateRequestPreview);
productForm.addEventListener('change', updateRequestPreview);
function clearRequestMessage() {
  requestMessage.textContent = '';
  requestMessage.classList.remove('is-error');
}
productForm.addEventListener('input', clearRequestMessage);
productForm.addEventListener('change', clearRequestMessage);
productForm.addEventListener('invalid', clearRequestMessage, true);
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

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function loadProductSettings() {
  const response = await fetchWithTimeout('/api/settings', { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const result = await response.json();
  const data = result.data;
  if (
    !result.success ||
    !data ||
    !data.content ||
    !data.content.contact ||
    !/^\d{8,15}$/.test(data.content.contact.whatsappNumber) ||
    !data.content.products ||
    typeof data.content.products.requestWhatsappTemplate !== 'string' ||
    !isValidRequestTemplate(data.content.products.requestWhatsappTemplate) ||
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
  productState.requestTemplate = data.content.products.requestWhatsappTemplate;
  document.querySelectorAll('[data-content]').forEach((element) => {
    const value = element.dataset.content.split('.').reduce((item, key) => item && item[key], data.content);
    if (typeof value !== 'string') return;
    if (element.dataset.contentAttribute) element.setAttribute(element.dataset.contentAttribute, value);
    else element.textContent = value;
  });

  const kgPrice = productState.pricePerKg > 0
    ? priceFormatter.format(productState.pricePerKg)
    : 'Konfirmasi sales';
  document.getElementById('product-price-kg').textContent = kgPrice;
  document.getElementById('product-price-crate').textContent = productState.pricePerCrate > 0
    ? `${priceFormatter.format(productState.pricePerCrate)} / ikat (15 kg)`
    : 'Harga ikat (15 kg) dikonfirmasi tim sales';
  document.getElementById('request-price-summary').textContent = productState.pricePerKg > 0
    ? `${kgPrice} / kg`
    : 'Dikonfirmasi tim sales';
  document.getElementById('product-region').textContent = productState.areaServed;
  const productImage = document.getElementById('product-main-image');
  if (productImage && typeof loadSiteImage === 'function') {
    loadSiteImage(productImage, 'product-main').catch((error) => {
      console.warn('Gagal memuat gambar produk:', error);
    });
  }

  const readyStockText = data.content.stock?.readyLabel || 'Pasokan siap dijadwalkan';
  const unavailableStockText = data.content.stock?.unavailableLabel || 'Tanyakan ketersediaan kepada sales';
  document.getElementById('product-utility-status').textContent = productState.stockReady
    ? (data.content.navigation?.utilityStockReady || `Pasokan tersedia. Tanyakan jadwal kirim ke ${productState.areaServed}.`)
    : (data.content.navigation?.utilityStockCheck || `Tanyakan ketersediaan dan jadwal kirim ke ${productState.areaServed}.`);

  const stockLabel = document.getElementById('product-stock-label');
  const stockLine = stockLabel.parentElement;
  stockLabel.textContent = productState.stockReady ? readyStockText : unavailableStockText;
  stockLine.classList.toggle('is-ready', productState.stockReady);
  stockLine.classList.toggle('is-check', !productState.stockReady);
  requestButton.disabled = false;
  requestMessage.textContent = '';
  requestMessage.classList.remove('is-error');
  updateRequestPreview();
}

productForm.addEventListener('submit', (event) => {
  event.preventDefault();
  requestMessage.textContent = '';
  requestMessage.classList.remove('is-error');
  if (productHoneypot && productHoneypot.value.trim()) {
    showRequestError('Permintaan tidak dapat diproses otomatis. Silakan muat ulang halaman dan coba lagi.');
    return;
  }
  if (Date.now() - formOpenedAt < 2500) {
    showRequestError('Mohon tunggu sebentar sebelum mengirim permintaan.');
    return;
  }
  if (productCaptchaInput && Number(productCaptchaInput.value) !== productCaptchaAnswer) {
    showRequestError('Jawaban verifikasi sederhana belum tepat. Silakan isi hasil penjumlahan yang benar.');
    refreshProductCaptcha();
    productCaptchaInput.focus();
    return;
  }
  if (!productForm.reportValidity()) return;
  if (!productState.whatsappNumber) {
    showRequestError('Kontak sales belum tersedia. Muat ulang halaman atau hubungi tim sales melalui beranda.');
    return;
  }

  const formData = new FormData(productForm);
  const buyerWhatsapp = String(formData.get('buyerWhatsapp')).trim();
  const whatsappNormalized = buyerWhatsapp.replace(/[\s\-()]/g, '').replace(/^\+/, '');
  if (!/^\d{8,15}$/.test(whatsappNormalized)) {
    showRequestError('Nomor WhatsApp belum sesuai. Masukkan 8 hingga 15 digit, misalnya 081234567890.');
    return;
  }
  const quantity = Number(formData.get('quantity'));
  const unit = formData.get('unit');
  const unitPrice = unit === 'ikat' ? productState.pricePerCrate : productState.pricePerKg;
  const priceText = unitPrice > 0
    ? `${priceFormatter.format(unitPrice)} / ${unit === 'ikat' ? 'ikat (15 kg)' : 'kg'}`
    : 'Mohon konfirmasi harga terbaru';
  const formattedQty = quantity.toLocaleString('id-ID');
  const unitDisplay = unit === 'ikat'
    ? `ikat (total ${(quantity * 15).toLocaleString('id-ID')} kg)`
    : 'kg';

  const messageValues = {
    name: String(formData.get('buyerName')).trim(),
    business: String(formData.get('businessName')).trim(),
    category: String(formData.get('businessCategory')).trim(),
    whatsapp: buyerWhatsapp,
    quantity: formattedQty,
    unit: unitDisplay,
    location: String(formData.get('deliveryLocation')).trim(),
    frequency: String(formData.get('deliveryFrequency')).trim() || 'Tidak ditentukan',
    schedule: formatDeliverySchedule(String(formData.get('deliverySchedule')).trim()),
    notes: String(formData.get('notes')).trim() || 'Tidak ada',
    price: priceText,
    cratePrice: productState.pricePerCrate > 0
      ? priceFormatter.format(productState.pricePerCrate)
      : 'konfirmasi tim sales'
  };
  const message = productState.requestTemplate.replace(
    /\{(name|business|category|whatsapp|quantity|unit|location|frequency|schedule|notes|price|cratePrice)\}/g,
    (placeholder, key) => messageValues[key]
  );
  if (/\{[^}]+\}/.test(message)) {
    showRequestError('Format template WhatsApp memiliki variabel yang belum dikenali. Silakan hubungi admin situs.');
    return;
  }

  const whatsappUrl = `https://wa.me/${productState.whatsappNumber}?text=${encodeURIComponent(message)}`;
  const whatsappWindow = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  if (whatsappWindow) {
    whatsappWindow.opener = null;
    requestMessage.textContent = 'Draf permintaan sudah dibuka di WhatsApp. Periksa rinciannya, lalu kirim pesan kepada tim sales.';
    return;
  }
  const manualLink = document.createElement('a');
  manualLink.href = whatsappUrl;
  manualLink.target = '_blank';
  manualLink.rel = 'noopener noreferrer';
  manualLink.textContent = 'Buka WhatsApp secara manual';
  requestMessage.replaceChildren(
    document.createTextNode('Browser memblokir jendela otomatis. '),
    manualLink,
    document.createTextNode(' untuk mengirim draf permintaan ke tim sales.')
  );
});

async function loadFallbackProductSettings() {
  const response = await fetchWithTimeout('/site-content.json', { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const result = await response.json();
  const defaults = result.defaults;
  const fallbackNumber = defaults?.contact?.whatsappNumber;
  const fallbackTemplate = defaults?.products?.requestWhatsappTemplate;
  if (!/^\d{8,15}$/.test(fallbackNumber) || typeof fallbackTemplate !== 'string' || !isValidRequestTemplate(fallbackTemplate)) {
    throw new Error('Konfigurasi fallback produk tidak valid');
  }
  productState.whatsappNumber = fallbackNumber;
  productState.requestTemplate = fallbackTemplate;
  productState.areaServed = defaults.seo?.areaServed || 'Jabodetabek';
  requestButton.disabled = false;
  requestMessage.textContent = 'Harga live sedang tidak tersedia. Anda tetap dapat mengirim rincian kebutuhan ke WhatsApp tim sales.';
  requestMessage.classList.remove('is-error');
  updateRequestPreview();
}

loadProductSettings().catch((error) => {
  document.getElementById('product-price-kg').textContent = 'Konfirmasi sales';
  document.getElementById('product-price-crate').textContent = 'Harga ikat (15 kg) dan stok dikonfirmasi tim sales';
  document.getElementById('request-price-summary').textContent = 'Dikonfirmasi tim sales';
  document.getElementById('product-stock-label').textContent = 'Tanyakan ketersediaan kepada sales';
  document.getElementById('product-stock-label').parentElement.classList.add('is-check');
  console.warn('Gagal memuat informasi produk dari API:', error);
  loadFallbackProductSettings().catch((fallbackError) => {
    showRequestError('Harga atau kontak sales belum dapat dimuat. Muat ulang halaman untuk mencoba kembali.');
    console.warn('Gagal memuat fallback produk:', fallbackError);
  });
});