# Arkarsa Nusantara Group — Frontend Content Reference

**Purpose**: Single source of truth for all frontend copy, structure, and content logic. Use this document before proposing any UI/content changes.

---

## 1. Project Overview

| Aspect | Detail |
|--------|--------|
| **Business** | Distributor B2B telur ayam negeri (Grade A) dari peternakan sendiri |
| **Target Mitra** | Bakery & toko kue · Grosir & agen telur · Usaha distribusi/retail |
| **Wilayah** | Jabodetabek (Jakarta, Bogor, Depok, Tangerang, Bekasi) |
| **Base** | Bekasi, Jawa Barat |
| **Contact Sales** | WhatsApp: `+62 812 7806 0632` (format internasional: `6281278060632`) |
| **Brand** | `ARKARSA NUSANTARA` + `GROUP` · Descriptor: `SUPPLY & DISTRIBUTION` |
| **Tagline** | `PASOKAN TELUR UNTUK USAHA` |

---

## 2. Page Structure & Routes

| Route | File | Purpose |
|-------|------|---------|
| `/` | `index.html` | Landing page — hero, story chapters, order simulator, capabilities, contact |
| `/tentang-kami` | `about.html` | Company profile, ordering flow, principles, contact CTA |
| `/produk` | `products.html` | Product detail (Grade A), specs, request form → WhatsApp |
| `/admin` | `admin.html` | Internal portal: login → dashboard (pricing, stock, media, content editor) |

**Navigation (all pages)**:
- Beranda → `/`
- Produk → `/produk`
- Untuk Bisnis → `/#sectors` (anchor on home)
- Tentang Kami → `/tentang-kami`
- Hubungi Sales (button) → `/#contact` (home) or WhatsApp deep link

---

## 3. Content Architecture

### 3.1 Single Source: `site-content.json`

All user-facing text lives in `frontend/site-content.json`:

```
site-content.json
├── defaults          # All copy values (nested by section)
└── fields            # Admin editor schema (127 fields) — path, section, label, multiline
```

**Key principle**: HTML uses `data-content="path.to.value"` attributes. JS (`story-workspace.js`, `products.js`, `admin.js`) reads `site-content.json` → merges with API settings → populates DOM.

### 3.2 Dynamic Data from `/api/settings`

| Field | Source | Used In |
|-------|--------|---------|
| `price_per_kg` | API | Home price strip, product page, order simulator, WhatsApp templates |
| `price_per_crate` | API (auto = price_per_kg × 15) | Same as above |
| `is_stock_ready` | Boolean | Stock badges, CTA text (ready vs restock) |
| `updated_at` | ISO timestamp | "Pembaruan pasokan" date |
| `content.*` | Merged from `site-content.json` + admin edits | All `data-content` bindings |

---

## 4. Page-by-Page Content Map

### 4.1 Home (`index.html`)

#### Hero / Story Opening (`#home`)
- **Badge**: `hero.badge` → "PASOKAN TELUR UNTUK USAHA · JABODETABEK"
- **Title**: `hero.titleStart` + `hero.titleHighlight` → "Pasokan telur ayam negeri\n dari peternakan sendiri untuk usaha Anda."
- **Description**: `hero.descriptionStart` + `hero.bakeryAudience` + `hero.descriptionMiddle` + `hero.groceryAudience` + `hero.descriptionEnd`
- **Trust Features** (3): `hero.trustFeatures[0..2]` → "Peternakan sendiri", "Sortir setiap hari", "Timbangan presisi" (+ hardcoded "Ikat standar 15 kg")
- **Primary CTA**: `#order-workspace` → "Simulasikan kebutuhan"
- **Secondary CTA**: `/produk` → "Lihat detail produk"

#### Live Data Strip (aria-label: `hero.operationsLabel`)
- Harga/kg → `hero.priceLabel` + `#price-kg` (from API)
- Harga ikat 15 kg → `hero.crateUnit` + `#price-crate` (from API)
- Status pasokan → `#stock-label` (from API: ready / need confirmation)
- Pembaruan pasokan → `hero.operationsUpdateLabel` + `#operations-date` (from API)

#### Story Workspace (`#story-workspace`) — 4 Chapters (IntersectionObserver scroll sync)

| Chapter | ID | Label | Key Copy |
|---------|-----|-------|----------|
| 1 | `farm` | Kandang | `chapter-kicker`: "PETERNAKAN SENDIRI" · `h2`: "Pasokan berawal dari peternakan Arkarsa." |
| 2 | `grade-guide` | Sortir harian | `gradeGuide.eyebrow` "MENGENAL PRODUK" · `gradeGuide.title` "Telur ayam negeri Grade A" · disclosure "Apa arti Grade A?" |
| 3 | `delivery` | Timbang dan kemas | `delivery.eyebrow` "DISTRIBUSI & PENGIRIMAN" · `delivery.title` "Ikat 15 kg untuk kebutuhan usaha." · facts: 15 kg/ikat, Jabodetabek |
| 4 | `sectors` | Konfirmasi dan pengiriman | `solutions.eyebrow` "SIAPA YANG KAMI LAYANI" · tabs: **Bakery & toko kue** / **Grosir & agen** |

#### Order Workspace (`#order-workspace`) — Simulator
- Business type select (4 options)
- Ikat slider (1–100) + number input
- Location autocomplete (Jabodetabek kecamatan/kota)
- Live weight calc (ikat × 15 kg)
- Estimasi subtotal (price × kg, from API)
- **Output**: Brief text + "Salin teks brief" + "Kirim Brief ke WhatsApp Admin" (pre-filled WA link)

#### Capabilities (`#capabilities`) — `advantages.*`
- 4 items: Produk (diperiksa), Penanganan (laporan rusak), Pengiriman (biaya by jumlah+alamat), Harga (tanya terbaru)

#### About Teaser (`#about`) — `about.*`
- Links to `/tentang-kami`

#### Contact (`#contact`) — `contactSection.*`
- WhatsApp CTA (template `contact.whatsappMessages.quote`)
- Link to `#order-workspace`

#### Insights (collapsible)
- 3 articles: Penyimpanan, Serah Terima, Perencanaan

#### Footer
- Brand, region, tagline, copyright

---

### 4.2 About Page (`about.html`)

| Section | Key Content |
|---------|-------------|
| Cover | `aboutPage.eyebrow` "TENTANG ARKARSA NUSANTARA GROUP" · `aboutPage.title` + `titleHighlight` "Distributor telur untuk **usaha B2B di Jabodetabek.**" · Index: Fokus/ Mitra/ Wilayah |
| Ringkasan Perusahaan | `aboutPage.storyTitle` + 2 paragraphs |
| Cara Memesan (3 langkah) | 1) Sampaikan kebutuhan 2) Periksa penawaran 3) Tentukan pengiriman |
| Sebelum Pesanan Disepakati (3 prinsip) | 1) Harga dan stok 2) Alamat tujuan 3) Jadwal penerimaan |
| Hubungi Tim Sales | CTA → `/#contact` |

---

### 4.3 Products Page (`products.html`)

| Section | Key Content |
|---------|-------------|
| Hero | `products.eyebrow` "PRODUK" · `products.title` "Telur Ayam Negeri" + `products.grade` "Grade A" · Lead paragraph |
| Overview (aside) | Live stock badge, price/kg, price/ikat, Grade A, Satuan (kg/ikat 15 kg), Wilayah Jabodetabek |
| Tentang Produk | `products.detailsDescription` (Grade A = kategori Arkarsa, bukan sertifikasi) · 3 specs: Pemeriksaan, Satuan, Jadwal |
| Formulir Permintaan (`#permintaan`) | 6 required fields: Kategori usaha, Nama kontak, Nama usaha, WhatsApp, Jumlah+Satuan, Lokasi + 3 optional (Frekuensi, Jadwal, Catatan) → Submit → WhatsApp deep link with `products.requestWhatsappTemplate` |

---

### 4.4 Admin Portal (`admin.html`)

**Login** → **Dashboard** (protected by Bearer token)

Dashboard Sections:
1. **Harga & Ketersediaan** — price/kg (input), price/ikat (auto ×15), stock status toggle
2. **Gambar Situs** — 3 media cards: Produk Grade A, Beranda, Profil (upload → optimize ≤2400×1800, ≤3MB WebP)
3. **Isi Halaman** — Sidebar navigation by `fields.section` (127 editable fields from `site-content.json`) → inline editors + WhatsApp template previews
4. **Simpan & Publikasikan** → PUT `/admin/settings` with merged content + pricing + stock

---

## 5. WhatsApp Message Templates (from `contact.whatsappMessages.*`)

| Template | Trigger | Key Placeholders |
|----------|---------|------------------|
| `header` | Nav button | `{price}` |
| `hero` | Home hero CTA | `{price}`, `{cratePrice}` |
| `quote` | Home contact CTA, order workspace | `{price}`, `{cratePrice}` |
| `mobile` | Mobile bar | `{price}` |
| `products.requestWhatsappTemplate` | Products form submit | `{name}`, `{business}`, `{category}`, `{whatsapp}`, `{quantity}`, `{unit}`, `{location}`, `{frequency}`, `{schedule}`, `{notes}`, `{price}`, `{cratePrice}` |

**All templates auto-replace `{price}` and `{cratePrice}` with formatted API prices.**

---

## 6. Key User Flows

### 6.1 Mitra Inquiry Flow
1. User lands on home → sees live price/stock
2. Clicks "Simulasikan kebutuhan" or "Lihat detail produk"
3. Fills form (business type, qty, location, contact)
4. Clicks "Kirim Brief ke WhatsApp Admin" / "Kirim permintaan via WhatsApp"
5. WhatsApp opens with pre-filled message → user sends to sales
6. Sales replies with confirmed price, stock, delivery schedule
7. Order agreed → delivery scheduled

### 6.2 Admin Content Update Flow
1. Login `/admin` with credentials
2. Edit pricing, stock, upload photos, edit any text field
3. "Simpan & publikasikan" → PUT `/admin/settings`
4. Public pages fetch `/api/settings` → update dynamically via `data-content` bindings

---

## 7. Technical Constraints for Changes

| Constraint | Detail |
|------------|--------|
| **No em dashes (—)** | Per `antislop` R-02 — use comma, period, colon, parentheses |
| **Mobile-first** | Breakpoints: 375 / 768 / 1024 / 1440 — test all |
| **Touch targets** | ≥ 44×44 px (R-03) |
| **Contrast** | WCAG AA 4.5:1 normal, 3:1 large (R-25) |
| **Keyboard nav** | All interactive elements reachable, visible focus (R-32) |
| **No dead controls** | Every button/link must have real behavior (R-26) |
| **States** | Empty, loading, error for all data-driven UI (R-27) |
| **Real content only** | No fake stats, testimonials, claims (R-17, R-18, R-36, R-38) |
| **Content-driven structure** | Sections exist because content needs them, not template (C-3) |
| **Design tokens** | Colors, spacing, typography from design-system/arkarsa-nusantara-group/MASTER.md |
| **Brand palette** | Deep Navy (#0C284C), Yolk Amber, Warm Off-White — preserve |
| **Assets** | Real photos from `/Artifacts/` — no placeholder illustrations |
| **Indonesian B2B copy** | All copy in Indonesian, specific to egg distribution business |

---

## 8. Files to Know Before Editing

| File | Role |
|------|------|
| `frontend/site-content.json` | **Master content source** — edit defaults + fields for admin |
| `frontend/index.html` | Home page structure + `data-content` bindings |
| `frontend/about.html` | About page |
| `frontend/products.html` | Product page + request form |
| `frontend/admin.html` | Admin portal UI |
| `frontend/story-workspace.js` | Home story chapters, scroll sync, order simulator, API hydration |
| `frontend/products.js` | Product page form, WhatsApp generation, API hydration |
| `frontend/admin.js` | Admin login, dashboard, content editor, media upload |
| `frontend/landing.js` | Home page mobile nav, utilities |
| `backend/server.js` | API endpoints (`/api/settings`, `/admin/*`) |
| `design-system/arkarsa-nusantara-group/MASTER.md` | Design tokens, components, brand rules |

---

## 9. Common Change Scenarios & Where to Edit

| Want to change... | Edit |
|-------------------|------|
| Any visible text on public pages | `site-content.json` → `defaults.<section>.<key>` |
| Add/remove admin-editable field | `site-content.json` → `fields[]` (add object with path, section, label, multiline) |
| Hero headline | `defaults.hero.titleStart` / `titleHighlight` |
| Product description | `defaults.products.detailsDescription` / `specOneDescription` etc. |
| WhatsApp message format | `defaults.contact.whatsappMessages.<template>` or `defaults.products.requestWhatsappTemplate` |
| Price/stock logic | `backend/server.js` (API) + `story-workspace.js` / `products.js` (client hydration) |
| Add new page | Create HTML + add route in server.js + add nav in all pages + add section in site-content.json |
| Change brand colors | `design-system/arkarsa-nusantara-group/MASTER.md` + CSS variables in `styles.css` |
| Modify order simulator | `index.html` (form) + `story-workspace.js` (updateBrief, WhatsApp link) |
| Change form validation | `products.js` (submit handler) + `admin.js` (template validation) |

---

## 10. Validation Checklist (Antislop Delivery Gate)

Before delivering any UI change, verify:

- [ ] No em dashes anywhere in new copy
- [ ] Mobile layout perfect at 375/768/1024/1440 (no horizontal overflow)
- [ ] All buttons/links have real behavior (href or onClick)
- [ ] Empty/loading/error states for dynamic data
- [ ] Contrast ≥ 4.5:1 (normal), ≥ 3:1 (large)
- [ ] Keyboard navigation works (Tab, Enter, Escape, visible focus)
- [ ] No fabricated stats, testimonials, or claims
- [ ] `prefers-reduced-motion: reduce` respected
- [ ] Real photos from `/Artifacts/` only
- [ ] Indonesian B2B copy, specific to egg distribution
- [ ] Build runs, console clean, click-through all interactive elements

---

## 11. Quick Reference: Content Paths (Most Edited)

```
hero.badge, hero.titleStart, hero.titleHighlight
hero.descriptionStart, hero.bakeryAudience, hero.descriptionMiddle, hero.groceryAudience, hero.descriptionEnd
hero.priceLabel, hero.crateUnit, hero.priceDisclaimer
gradeGuide.title, gradeGuide.description, gradeGuide.dialogDescription
advantages.title, advantages.lead, advantages.items[0..3].*
solutions.title, solutions.lead, solutions.cards[0..1].*
delivery.title, delivery.description, delivery.minimumValue, delivery.freeShippingValue, delivery.noteDescription
about.title, about.description, about.pointOne, about.pointTwo
contactSection.title, contactSection.description
products.title, products.grade, products.lead, products.detailsDescription, products.specOneTitle/Description...
products.requestTitle, products.requestDescription, products.requestPrivacy
aboutPage.title, aboutPage.titleHighlight, aboutPage.coverDescription
aboutPage.storyTitle, aboutPage.storyParagraphOne, aboutPage.storyParagraphTwo
aboutPage.stepOneTitle/Description, stepTwoTitle/Description, stepThreeTitle/Description
aboutPage.principleOneTitle/Description, principleTwoTitle/Description, principleThreeTitle/Description
footer.brand, footer.descriptor, footer.region, footer.tagline, footer.text
contact.whatsappMessages.header, hero, quote, mobile
products.requestWhatsappTemplate
```

---

*Generated from codebase inspection. Keep this file updated when content structure changes.*