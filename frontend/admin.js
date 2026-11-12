const API_BASE_URL = '/api';
let authToken = null;

const loginView = document.getElementById('login-view');
const dashboardView = document.getElementById('dashboard-view');
const loginForm = document.getElementById('form-login');
const updateForm = document.getElementById('form-update');
const loginMessage = document.getElementById('login-message');
const updateMessage = document.getElementById('update-message');
let contentConfig = null;
const KILOGRAMS_PER_CRATE = 15;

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
  if (options.body) {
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

    if (field.path.startsWith('contact.whatsappMessages.')) {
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
  const formattedPrice = validPrice ? formatRupiah(pricePerKg) : '—';
  const formattedCratePrice = validPrice
    ? formatRupiah(pricePerKg * KILOGRAMS_PER_CRATE)
    : '—';

  document.querySelectorAll('[data-message-preview]').forEach((preview) => {
    const templateField = [...document.querySelectorAll('[data-content-path]')]
      .find((field) => field.dataset.contentPath === preview.dataset.messagePreview);
    const template = templateField ? templateField.value : '';
    preview.textContent = `Pratinjau WhatsApp: ${template
      .replaceAll('{price}', formattedPrice)
      .replaceAll('{cratePrice}', formattedCratePrice)}`;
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
}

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
    showMessage(updateMessage, 'Harga per kg harus berupa bilangan bulat positif dengan total per peti yang valid.', true);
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

    const result = await requestJson('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        price_per_kg: pricePerKg,
        price_per_crate: pricePerCrate,
        is_stock_ready: document.getElementById('input-stock-status').value === 'true',
        content
      })
    });
    showMessage(updateMessage, result.message || 'Pengaturan berhasil diperbarui.');
  } catch (error) {
    showMessage(updateMessage, error.message, true);
  }
});

document.getElementById('btn-logout').addEventListener('click', () => {
  authToken = null;
  updateForm.reset();
  loginView.classList.remove('hidden');
  dashboardView.classList.add('hidden');
  showMessage(loginMessage, '');
  showMessage(updateMessage, '');
});
