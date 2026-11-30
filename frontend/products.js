const priceFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0
});

const productForm = document.getElementById('supply-request-form');
const query = new URLSearchParams(window.location.search);
const requestedBusiness = query.get('usaha');
const requestedCrates = query.get('peti');
const requestedLocation = query.get('lokasi');
const categoryField = document.getElementById('business-category');
const quantityField = document.getElementById('order-quantity');
const unitField = document.getElementById('order-unit');
const locationField = document.getElementById('delivery-location');
if (requestedBusiness && [...categoryField.options].some((option) => option.value === requestedBusiness)) categoryField.value = requestedBusiness;
if (requestedCrates && /^\d+$/.test(requestedCrates) && Number(requestedCrates) > 0) { quantityField.value = requestedCrates; unitField.value = 'peti'; }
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

function isValidRequestTemplate(template) {
  const allowedTokens = new Set([
    'name', 'business', 'category', 'whatsapp', 'quantity', 'unit', 'location', 'frequency', 'schedule', 'notes', 'price'
  ]);
  const tokens = [...template.matchAll(/\{([^}]+)\}/g)].map(([, token]) => token);
  return ['name', 'business', 'category', 'whatsapp', 'quantity', 'unit', 'location'].every((token) => tokens.includes(token)) &&
    tokens.every((token) => allowedTokens.has(token));
}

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
  progress.setAttribute('aria-valuemax', String(requiredFields.length));
  progress.setAttribute('aria-valuenow', String(completed));
  progress.setAttribute('aria-valuetext', `${completed} dari ${requiredFields.length} informasi wajib terisi`);
  progress.style.setProperty('--completion', `${(completed / requiredFields.length) * 100}%`);
  document.querySelector('.request-form-step').textContent =
    `${String(completed).padStart(2, '0')} / ${String(requiredFields.length).padStart(2, '0')}`;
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
  loadSiteImage(productImage, 'product-main').catch((error) => {
    console.warn('Gagal memuat gambar produk:', error);
  });
  document.getElementById('product-utility-status').textContent = productState.stockReady
    ? `Pasokan tersedia untuk dijadwalkan di ${productState.areaServed}`
    : `Tanyakan ketersediaan untuk wilayah ${productState.areaServed}`;

  const stockLabel = document.getElementById('product-stock-label');
  const stockLine = stockLabel.parentElement;
  stockLabel.textContent = productState.stockReady
    ? 'Tersedia untuk dijadwalkan'
    : 'Tanyakan ketersediaan ke tim sales';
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
  const buyerWhatsapp = String(formData.get('buyerWhatsapp')).trim();
  const whatsappDigits = buyerWhatsapp.replace(/\D/g, '');
  if (!/^[0-9]{8,20}$/.test(buyerWhatsapp) || !/^\d{8,15}$/.test(whatsappDigits)) {
    showRequestError('Nomor WhatsApp belum valid. Gunakan 8-15 digit angka, diawali 0 atau 62.');
    return;
  }
  const quantity = Number(formData.get('quantity'));
  const unit = formData.get('unit');
  const unitPrice = unit === 'peti' ? productState.pricePerCrate : productState.pricePerKg;
  const priceText = unitPrice > 0
    ? `${priceFormatter.format(unitPrice)} / ${unit === 'peti' ? 'peti 15 kg' : 'kg'}`
    : 'Mohon informasikan harga terbaru';
  const messageValues = {
    name: String(formData.get('buyerName')).trim(),
    business: String(formData.get('businessName')).trim(),
    category: String(formData.get('businessCategory')).trim(),
    whatsapp: buyerWhatsapp,
    quantity: quantity.toLocaleString('id-ID'),
    unit: unit === 'peti' ? 'peti 15 kg' : 'kg',
    location: String(formData.get('deliveryLocation')).trim(),
    frequency: String(formData.get('deliveryFrequency')).trim() || 'Tidak ditentukan',
    schedule: String(formData.get('deliverySchedule')).trim() || 'Tidak dicantumkan',
    notes: String(formData.get('notes')).trim() || 'Tidak ada',
    price: priceText
  };
  const message = productState.requestTemplate.replace(
    /\{(name|business|category|whatsapp|quantity|unit|location|frequency|schedule|notes|price)\}/g,
    (placeholder, key) => messageValues[key]
  );
  if (/\{[^}]+\}/.test(message)) {
    showRequestError('Template WhatsApp memiliki placeholder yang belum didukung. Hubungi admin situs.');
    return;
  }

  const whatsappUrl = `https://wa.me/${productState.whatsappNumber}?text=${encodeURIComponent(message)}`;
  const whatsappWindow = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  if (whatsappWindow) whatsappWindow.opener = null;
  requestMessage.textContent = 'Ringkasan permintaan dibuka di WhatsApp. Tinjau lalu kirim pesan untuk menghubungi sales.';
});

loadProductSettings().catch((error) => {
  document.getElementById('product-price-kg').textContent = 'Tanyakan ke tim sales';
  document.getElementById('product-price-crate').textContent = 'Harga dan stok akan dikonfirmasi oleh tim sales';
  document.getElementById('request-price-summary').textContent = 'Mohon konfirmasi harga terbaru';
  document.getElementById('product-stock-label').textContent = 'Tanyakan ketersediaan ke tim sales';
  document.getElementById('product-stock-label').parentElement.classList.add('is-check');
  showRequestError('Data kontak sales belum termuat, sehingga formulir belum dapat membuka WhatsApp. Coba muat ulang halaman.');
  console.warn('Gagal memuat informasi produk dari API:', error);
});
