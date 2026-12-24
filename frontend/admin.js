const API_BASE_URL = '/api';
let authToken = null;

const loginView = document.getElementById('login-view');
const dashboardView = document.getElementById('dashboard-view');
const loginForm = document.getElementById('form-login');
const updateForm = document.getElementById('form-update');
const loginMessage = document.getElementById('login-message');
const updateMessage = document.getElementById('update-message');
let contentConfig = null;
let isDirty = false;
const KILOGRAMS_PER_CRATE = 15;

updateForm.addEventListener('input', () => { isDirty = true; });
updateForm.addEventListener('change', () => { isDirty = true; });
window.addEventListener('beforeunload', (event) => {
  if (!isDirty || !authToken) return;
  event.preventDefault();
  event.returnValue = '';
});

const pricePerKgInput = document.getElementById('input-price-kg');
const pricePerCrateInput = document.getElementById('input-price-crate');

function updateCratePrice() {
  const pricePerKg = Number(pricePerKgInput.value);
  pricePerCrateInput.value =
    Number.isSafeInteger(pricePerKg) && pricePerKg > 0 &&
    Number.isSafeInteger(pricePerKg * KILOGRAMS_PER_CRATE)
      ? String(pricePerKg * KILOGRAMS_PER_CRATE)
      : '';
}

pricePerKgInput.addEventListener('input', () => {
  updateCratePrice();
  updateMessagePreviews();
});

function showMessage(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle('text-red-600', isError);
  element.classList.toggle('text-green-700', !isError && Boolean(message));
}

async function requestJson(path, options = {}) {
  const headers = { ...options.headers };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('Respons server tidak valid.');
  }

  if (!response.ok || !result.success) {
    throw new Error(result.message || `Permintaan gagal (HTTP ${response.status}).`);
  }
  return result;
}

function getPathValue(object, path) {
  return path.split('.').reduce((value, key) => value && value[key], object);
}

function setPathValue(object, path, value) {
  const keys = path.split('.');
  const lastKey = keys.pop();
  const parent = keys.reduce((current, key) => current[key], object);
  parent[lastKey] = value;
}

function mergeContentDefaults(defaults, savedContent) {
  if (typeof defaults === 'string') {
    return typeof savedContent === 'string' ? savedContent : defaults;
  }

  if (Array.isArray(defaults)) {
    return defaults.map((value, index) =>
      mergeContentDefaults(value, Array.isArray(savedContent) ? savedContent[index] : undefined)
    );
  }

  return Object.fromEntries(
    Object.entries(defaults).map(([key, value]) => [
      key,
      mergeContentDefaults(
        value,
        savedContent && typeof savedContent === 'object' ? savedContent[key] : undefined
      )
    ])
  );
}

async function loadContentConfig() {
  if (contentConfig) return contentConfig;

  const response = await fetch('/site-content.json');
  if (!response.ok) {
    throw new Error(`Konfigurasi konten gagal dimuat (HTTP ${response.status}).`);
  }
  contentConfig = await response.json();
  if (!contentConfig.defaults || !Array.isArray(contentConfig.fields)) {
    throw new Error('Struktur konfigurasi konten tidak valid.');
  }
  return contentConfig;
}

function renderContentFields(config, content) {
  const container = document.getElementById('content-fields');
  const navigation = document.getElementById('content-navigation');
  const sectionSelect = document.getElementById('content-section-select');
  container.replaceChildren();
  navigation.replaceChildren();
  sectionSelect.replaceChildren();

  const groupedFields = new Map();
  config.fields.forEach((field) => {
    if (!groupedFields.has(field.section)) groupedFields.set(field.section, []);
    groupedFields.get(field.section).push(field);
  });

  let sectionIndex = 0;
  groupedFields.forEach((fieldsForSection, sectionName) => {
    const sectionId = `content-section-${sectionIndex++}`;
    const panel = document.createElement('section');
    panel.className = 'admin-category-section';
    panel.dataset.contentSection = sectionName;
    panel.setAttribute('aria-labelledby', `${sectionId}-heading`);

    const heading = document.createElement('h2');
    heading.id = `${sectionId}-heading`;
    heading.className = 'admin-category-heading';
    heading.textContent = sectionName;
    const fields = document.createElement('div');
    fields.className = 'category-fields';
    panel.append(heading, fields);
    container.append(panel);

    const navigationButton = document.createElement('button');
    navigationButton.type = 'button';
    navigationButton.className = 'content-nav-button';
    navigationButton.dataset.sectionTarget = sectionName;
    const navigationLabel = document.createElement('span');
    navigationLabel.textContent = sectionName;
    const fieldCount = document.createElement('span');
    fieldCount.className = 'content-nav-count';
    fieldCount.setAttribute('aria-hidden', 'true');
    fieldCount.textContent = String(fieldsForSection.length);
    navigationButton.append(navigationLabel, fieldCount);
    navigationButton.addEventListener('click', () => {
      setActiveContentSection(sectionName, container, navigation, sectionSelect);
    });
    navigation.append(navigationButton);

    const option = document.createElement('option');
    option.value = sectionName;
    option.textContent = `${sectionName} (${fieldsForSection.length})`;
    sectionSelect.append(option);

    fieldsForSection.forEach((field) => {
    const label = document.createElement('label');
    label.className = 'form-field';
    const caption = document.createElement('span');
    caption.className = 'form-field-label';
    caption.textContent = field.label;

    const control = field.multiline
      ? document.createElement('textarea')
      : document.createElement('input');
    if (!field.multiline) {
      control.type = 'text';
    } else {
      control.rows = 3;
    }
    control.dataset.contentPath = field.path;
    control.maxLength = 2000;
    control.value = getPathValue(content, field.path);
    control.className = 'form-control';
    if (field.path === 'contact.whatsappNumber') {
      control.inputMode = 'numeric';
      control.pattern = '[0-9]{8,15}';
      control.title = 'Masukkan 8–15 digit nomor WhatsApp format internasional.';
    }

    label.append(caption, control);
    fields.append(label);

    if (
      field.path.startsWith('contact.whatsappMessages.') ||
      field.path === 'products.requestWhatsappTemplate'
    ) {
      const preview = document.createElement('p');
      preview.className = 'message-preview';
      preview.setAttribute('aria-live', 'polite');
      preview.dataset.messagePreview = field.path;
      fields.append(preview);
      control.addEventListener('input', updateMessagePreviews);
    }
    });
  });

  sectionSelect.onchange = () => {
    setActiveContentSection(sectionSelect.value, container, navigation, sectionSelect);
  };
  const defaultSection = groupedFields.has('Harga & ketersediaan')
    ? 'Harga & ketersediaan'
    : groupedFields.keys().next().value;
  setActiveContentSection(defaultSection, container, navigation, sectionSelect);

  updateMessagePreviews();
}

function setActiveContentSection(sectionName, container, navigation, sectionSelect) {
  container.querySelectorAll('[data-content-section]').forEach((section) => {
    section.hidden = section.dataset.contentSection !== sectionName;
  });
  navigation.querySelectorAll('[data-section-target]').forEach((button) => {
    if (button.dataset.sectionTarget === sectionName) {
      button.setAttribute('aria-current', 'page');
    } else {
      button.removeAttribute('aria-current');
    }
  });
  sectionSelect.value = sectionName;
}

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(value);
}

function updateMessagePreviews() {
  const pricePerKg = Number(pricePerKgInput.value);
  const validPrice = Number.isSafeInteger(pricePerKg) && pricePerKg > 0 &&
    Number.isSafeInteger(pricePerKg * KILOGRAMS_PER_CRATE);
  const formattedPrice = validPrice ? formatRupiah(pricePerKg) : 'Belum diatur';
  const formattedCratePrice = validPrice
    ? formatRupiah(pricePerKg * KILOGRAMS_PER_CRATE)
    : 'Belum diatur';
  const previewValues = {
    price: formattedPrice,
    cratePrice: formattedCratePrice,
    name: 'Nama kontak',
    business: 'Nama usaha',
    category: 'Kategori usaha',
    whatsapp: '0812',
    quantity: '120',
    unit: 'kg',
    location: 'Bekasi',
    frequency: 'Rutin mingguan',
    schedule: 'Minggu depan',
    notes: 'Kebutuhan rutin'
  };

  document.querySelectorAll('[data-message-preview]').forEach((preview) => {
    const templateField = [...document.querySelectorAll('[data-content-path]')]
      .find((field) => field.dataset.contentPath === preview.dataset.messagePreview);
    const template = templateField ? templateField.value : '';
    preview.textContent = `Pratinjau WhatsApp: ${template.replace(
      /\{(price|cratePrice|name|business|category|whatsapp|quantity|unit|location|frequency|schedule|notes)\}/g,
      (placeholder, key) => previewValues[key]
    )}`;
  });
}

async function loadSettings() {
  const [result, config] = await Promise.all([
    requestJson('/settings'),
    loadContentConfig()
  ]);
  const settings = result.data;
  if (
    !settings ||
    !Number.isSafeInteger(Number(settings.price_per_kg)) ||
    !Number.isSafeInteger(Number(settings.price_per_crate)) ||
    typeof settings.is_stock_ready !== 'boolean'
  ) {
    throw new Error('Data pengaturan dari server tidak valid.');
  }

  pricePerKgInput.value = settings.price_per_kg;
  updateCratePrice();
  updateMessagePreviews();
  document.getElementById('input-stock-status').value = String(settings.is_stock_ready);
  renderContentFields(config, mergeContentDefaults(config.defaults, settings.content));
  await loadMediaLibrary();
}

function mediaUrl(key, version = Date.now()) {
  return `/api/media/${encodeURIComponent(key)}?v=${version}`;
}

function renderMediaCard(key, version) {
  const card = document.querySelector(`[data-media-card="${key}"]`);
  if (!card) return;
  const preview = card.querySelector('.media-preview');
  const placeholder = card.querySelector('.media-placeholder');
  const removeButton = card.querySelector('[data-media-remove]');
  if (version) {
    preview.src = mediaUrl(key, new Date(version).getTime());
    preview.hidden = false;
    placeholder.hidden = true;
    removeButton.hidden = false;
  } else {
    preview.removeAttribute('src');
    preview.hidden = true;
    placeholder.hidden = false;
    removeButton.hidden = true;
  }
}

async function loadMediaLibrary() {
  const result = await requestJson('/admin/media');
  const savedMedia = new Map(result.data.map((item) => [item.key, item.updatedAt]));
  document.querySelectorAll('[data-media-card]').forEach((card) => {
    renderMediaCard(card.dataset.mediaCard, savedMedia.get(card.dataset.mediaCard));
  });
}

const MAX_IMAGE_WIDTH = 2400;
const MAX_IMAGE_HEIGHT = 1800;
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

async function prepareImage(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Pilih file JPEG, PNG, atau WebP.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('File awal maksimal 12 MB sebelum diperkecil.');
  }
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_WIDTH / bitmap.width, MAX_IMAGE_HEIGHT / bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) {
    bitmap.close();
    throw new Error('Browser tidak dapat menyiapkan gambar ini.');
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.82, 0.76, 0.7]) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (!blob) throw new Error('Gambar gagal diproses. Coba file lain.');
    if (blob.size <= MAX_IMAGE_BYTES) return blob;
  }
  throw new Error('Hasil gambar masih lebih dari 3 MB. Gunakan foto lain atau kurangi dimensinya.');
}

document.querySelectorAll('[data-media-input]').forEach((input) => {
  input.addEventListener('change', async () => {
    const key = input.dataset.mediaInput;
    const message = document.querySelector(`[data-media-message="${key}"]`);
    const file = input.files && input.files[0];
    if (!file) return;
    input.disabled = true;
    message.textContent = 'Memproses dan mengunggah gambar…';
    try {
      const image = await prepareImage(file);
      const result = await requestJson(`/admin/media/${encodeURIComponent(key)}`, {
        method: 'POST',
        headers: { 'Content-Type': image.type },
        body: image
      });
      renderMediaCard(key, Date.now());
      message.textContent = result.message;
    } catch (error) {
      message.textContent = error.message || 'Gambar gagal diunggah.';
    } finally {
      input.value = '';
      input.disabled = false;
    }
  });
});

document.querySelectorAll('[data-media-remove]').forEach((button) => {
  button.addEventListener('click', async () => {
    const key = button.dataset.mediaRemove;
    const message = document.querySelector(`[data-media-message="${key}"]`);
    button.disabled = true;
    try {
      const result = await requestJson(`/admin/media/${encodeURIComponent(key)}`, { method: 'DELETE' });
      renderMediaCard(key, null);
      message.textContent = result.message;
    } catch (error) {
      message.textContent = error.message || 'Gambar gagal dihapus.';
    } finally {
      button.disabled = false;
    }
  });
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  showMessage(loginMessage, '');

  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  try {
    const result = await requestJson('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    authToken = result.token;
    if (typeof authToken !== 'string' || !authToken) {
      throw new Error('Token login tidak diterima dari server.');
    }

    loginView.classList.add('hidden');
    dashboardView.classList.remove('hidden');
    document.getElementById('login-password').value = '';
    showMessage(updateMessage, '');
    try {
      await loadSettings();
    } catch (error) {
      showMessage(updateMessage, `Login berhasil, tetapi data pengaturan gagal dimuat: ${error.message}`, true);
    }
  } catch (error) {
    showMessage(loginMessage, error.message, true);
  }
});

updateForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  showMessage(updateMessage, '');

  const pricePerKg = Number(document.getElementById('input-price-kg').value);
  if (
    !Number.isSafeInteger(pricePerKg) ||
    pricePerKg <= 0 ||
    !Number.isSafeInteger(pricePerKg * KILOGRAMS_PER_CRATE)
  ) {
    showMessage(updateMessage, 'Harga per kg harus berupa bilangan bulat positif dengan total per ikat yang valid.', true);
    return;
  }
  const pricePerCrate = pricePerKg * KILOGRAMS_PER_CRATE;
  pricePerCrateInput.value = String(pricePerCrate);

  try {
    const config = await loadContentConfig();
    const content = JSON.parse(JSON.stringify(config.defaults));
    document.querySelectorAll('[data-content-path]').forEach((control) => {
      setPathValue(content, control.dataset.contentPath, control.value);
    });
    if (!/^\d{8,15}$/.test(content.contact.whatsappNumber)) {
      showMessage(updateMessage, 'Nomor WhatsApp harus berisi 8–15 digit dengan format internasional.', true);
      return;
    }
    const requestTemplate = content.products.requestWhatsappTemplate;
    const templateTokens = [...requestTemplate.matchAll(/\{([^}]+)\}/g)].map(([, token]) => token);
    const requiredTemplateTokens = ['name', 'business', 'category', 'whatsapp', 'quantity', 'unit', 'location'];
    const missingTemplateTokens = requiredTemplateTokens.filter((token) => !templateTokens.includes(token));
    const unsupportedTemplateTokens = templateTokens.filter((token) =>
      !['name', 'business', 'category', 'whatsapp', 'quantity', 'unit', 'location', 'frequency', 'schedule', 'notes', 'price', 'cratePrice'].includes(token)
    );
    if (missingTemplateTokens.length || unsupportedTemplateTokens.length) {
      showMessage(
        updateMessage,
        'Template formulir produk wajib memuat {name}, {business}, {category}, {whatsapp}, {quantity}, {unit}, dan {location}, serta hanya boleh memakai placeholder yang tercantum di label.',
        true
      );
      return;
    }

    const result = await requestJson('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        price_per_kg: pricePerKg,
        price_per_crate: pricePerCrate,
        is_stock_ready: document.getElementById('input-stock-status').value === 'true',
        content
      })
    });
    isDirty = false;
    showMessage(updateMessage, result.message || 'Pengaturan berhasil diperbarui.');
  } catch (error) {
    showMessage(updateMessage, error.message, true);
  }
});

document.getElementById('btn-logout').addEventListener('click', () => {
  authToken = null;
  isDirty = false;
  updateForm.reset();
  loginView.classList.remove('hidden');
  dashboardView.classList.add('hidden');
  showMessage(loginMessage, '');
  showMessage(updateMessage, '');
});
