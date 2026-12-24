(() => {
  const minimumQueryLength = 2;
  const maximumResults = 8;
  const collator = new Intl.Collator('id', { sensitivity: 'base' });
  let locationsPromise;
  let loadErrorLogged = false;

  function normalize(value) {
    return value.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  }

  function loadLocations() {
    if (!locationsPromise) {
      locationsPromise = fetch('/indonesia-locations.json', { headers: { Accept: 'application/json' } })
        .then((response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.json();
        })
        .then((data) => {
          if (!Array.isArray(data.locations) || !data.locations.length) {
            throw new Error('Data wilayah tidak valid');
          }
          return data.locations.map((location) => {
            if (
              typeof location.code !== 'string' ||
              typeof location.name !== 'string' ||
              typeof location.province !== 'string' ||
              !['kecamatan', 'kabupaten-kota'].includes(location.level) ||
              (location.level === 'kecamatan' && typeof location.regency !== 'string')
            ) {
              throw new Error('Format data wilayah tidak valid');
            }
            const fields = [location.name, location.regency, location.province].filter(Boolean);
            return {
              ...location,
              searchName: normalize(location.name),
              searchRegency: normalize(location.regency || ''),
              searchText: normalize(fields.join(' ')),
              searchTokens: [...new Set(fields.flatMap((field) => normalize(field).split(' ')))]
            };
          });
        })
        .catch((error) => {
          if (!loadErrorLogged) {
            console.warn('Gagal memuat saran wilayah Indonesia:', error);
            loadErrorLogged = true;
          }
          throw error;
        });
    }
    return locationsPromise;
  }

  function editDistanceWithin(left, right, limit) {
    if (Math.abs(left.length - right.length) > limit) return false;
    let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
    for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
      const current = [leftIndex];
      let minimum = leftIndex;
      for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
        const cost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
        current[rightIndex] = Math.min(
          current[rightIndex - 1] + 1,
          previous[rightIndex] + 1,
          previous[rightIndex - 1] + cost
        );
        minimum = Math.min(minimum, current[rightIndex]);
      }
      if (minimum > limit) return false;
      previous = current;
    }
    return previous[right.length] <= limit;
  }

  function matchScore(location, query, queryTokens) {
    if (location.searchName === query) return 0;
    if (location.searchName.startsWith(query)) return 1;
    if (location.searchName.split(' ').some((word) => word.startsWith(query))) return 2;
    if (location.searchRegency === query) return 3;
    if (location.searchRegency.startsWith(query)) return 4;
    if (location.searchText.includes(query)) return 5;

    if (queryTokens.length > 1 && queryTokens.every((queryToken) => (
      location.searchTokens.some((token) => token.startsWith(queryToken))
    ))) return 6;

    if (query.length >= 4) {
      const distanceLimit = query.length >= 7 ? 2 : 1;
      const tokensMatch = queryTokens.every((queryToken) => (
        location.searchTokens.some((token) => (
          token.length <= queryToken.length + distanceLimit &&
          editDistanceWithin(queryToken, token, distanceLimit)
        ))
      ));
      if (tokensMatch) return 7;
    }
    return Number.POSITIVE_INFINITY;
  }

  document.querySelectorAll('[data-location-autocomplete]').forEach((wrapper) => {
    const input = wrapper.querySelector('input[role="combobox"]');
    const list = wrapper.querySelector('[role="listbox"]');
    const status = wrapper.querySelector('[role="status"]');
    let activeIndex = -1;
    let currentResults = [];
    let suppressSearch = false;
    let searchTimer = 0;

    function closeSuggestions(clearStatus = false) {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      activeIndex = -1;
      if (clearStatus) status.textContent = '';
    }

    function setActiveOption(index) {
      activeIndex = (index + currentResults.length) % currentResults.length;
      const options = [...list.querySelectorAll('[role="option"]')];
      options.forEach((option, optionIndex) => {
        option.setAttribute('aria-selected', String(optionIndex === activeIndex));
      });
      input.setAttribute('aria-activedescendant', options[activeIndex].id);
      options[activeIndex].scrollIntoView({ block: 'nearest' });
    }

    function selectLocation(location) {
      input.value = location.level === 'kecamatan'
        ? `${location.name}, ${location.regency}, ${location.province}`
        : `${location.name}, ${location.province}`;
      input.dataset.locationCode = location.code;
      closeSuggestions();
      suppressSearch = true;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      status.textContent = `Lokasi dipilih: ${input.value}`;
    }

    function renderSuggestions(matches, totalMatches) {
      list.replaceChildren();
      currentResults = matches;
      activeIndex = -1;
      input.removeAttribute('aria-activedescendant');

      matches.forEach((location, index) => {
        const option = document.createElement('li');
        const name = document.createElement('span');
        const context = document.createElement('span');
        option.id = `${input.id}-option-${index}`;
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', 'false');
        option.setAttribute('aria-posinset', String(index + 1));
        option.setAttribute('aria-setsize', String(totalMatches));
        name.className = 'location-suggestion-name';
        name.textContent = location.name;
        context.className = 'location-suggestion-context';
        context.textContent = location.level === 'kecamatan'
          ? `Kecamatan · ${location.regency} · ${location.province}`
          : `Kabupaten/kota · ${location.province}`;
        option.append(name, context);
        option.addEventListener('click', () => selectLocation(location));
        list.append(option);
      });

      if (!matches.length) {
        closeSuggestions();
        status.textContent = 'Tidak ada saran yang cocok. Lokasi tetap dapat diketik manual.';
        return;
      }
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      status.textContent = `Menampilkan ${matches.length} dari ${totalMatches} saran. Gunakan tombol panah untuk memilih.`;
    }

    async function updateSuggestions() {
      const query = normalize(input.value);
      if (query.length < minimumQueryLength) {
        closeSuggestions(true);
        return;
      }

      status.textContent = 'Memuat saran wilayah Indonesia...';
      let locations;
      try {
        locations = await loadLocations();
      } catch {
        status.textContent = 'Saran wilayah tidak tersedia. Lokasi tetap dapat diketik manual.';
        closeSuggestions();
        return;
      }
      if (normalize(input.value) !== query) return;

      const queryTokens = query.split(' ');
      const ranked = locations
        .map((location) => ({ location, score: matchScore(location, query, queryTokens) }))
        .filter((match) => Number.isFinite(match.score))
        .sort((left, right) => left.score - right.score ||
          collator.compare(left.location.name, right.location.name) ||
          collator.compare(left.location.regency || '', right.location.regency || ''));
      renderSuggestions(
        ranked.slice(0, maximumResults).map((match) => match.location),
        ranked.length
      );
    }

    input.addEventListener('focus', () => {
      loadLocations().catch(() => {
        status.textContent = 'Saran wilayah tidak tersedia. Lokasi tetap dapat diketik manual.';
      });
    });
    input.addEventListener('input', () => {
      if (suppressSearch) {
        suppressSearch = false;
        return;
      }
      delete input.dataset.locationCode;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(updateSuggestions, 120);
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' && !list.hidden) {
        event.preventDefault();
        setActiveOption(activeIndex + 1);
      } else if (event.key === 'ArrowUp' && !list.hidden) {
        event.preventDefault();
        setActiveOption(activeIndex < 0 ? currentResults.length - 1 : activeIndex - 1);
      } else if (event.key === 'Enter' && activeIndex >= 0 && !list.hidden) {
        event.preventDefault();
        selectLocation(currentResults[activeIndex]);
      } else if (event.key === 'Escape' && !list.hidden) {
        event.preventDefault();
        closeSuggestions(true);
      } else if (event.key === 'Tab') {
        closeSuggestions();
      }
    });
    document.addEventListener('pointerdown', (event) => {
      if (!wrapper.contains(event.target)) closeSuggestions();
    });
  });
})();
