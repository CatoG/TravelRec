// ─── Travel Recommendation Engine ───────────────────────────────────────────

// Fetch and cache the data on page load
let travelData = null;

fetch('travel_recommendation_api.json')
  .then(response => {
    if (!response.ok) throw new Error('Could not load travel data.');
    return response.json();
  })
  .then(data => {
    console.log('Travel data loaded:', data);
    travelData = data;
  })
  .catch(err => console.error('Fetch error:', err));


// ─── DOM references ──────────────────────────────────────────────────────────
const searchInput  = document.getElementById('search-input');
const searchBtn    = document.getElementById('search-btn');
const clearBtn     = document.getElementById('clear-btn');
const resultsPanel = document.getElementById('results-panel');


// ─── Live clock state ────────────────────────────────────────────────────────
let clockInterval = null;

// ─── Get current local time for a timezone ───────────────────────────────────
function getLocalTime(timeZone) {
  try {
    return new Date().toLocaleTimeString('en-US', {
      timeZone,
      hour:   'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: true
    });
  } catch {
    return null;
  }
}

// ─── Start a live updating clock banner ──────────────────────────────────────
function startTimeClock(timeZone) {
  if (clockInterval) clearInterval(clockInterval);

  function tick() {
    const banner = document.getElementById('local-time-banner');
    if (!banner) { clearInterval(clockInterval); return; }
    banner.textContent = `Current Local Time (${timeZone}): ${getLocalTime(timeZone)}`;
  }

  tick(); // show immediately, then update every second
  clockInterval = setInterval(tick, 1000);
}


// ─── Build a single result card ──────────────────────────────────────────────
function buildCard(item) {
  const localTime = item.timeZone ? getLocalTime(item.timeZone) : null;
  const timeHtml  = localTime
    ? `<p class="card-time">
         <svg width="15" height="15" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="vertical-align:-2px;margin-right:5px">
           <circle cx="12" cy="12" r="9" stroke="#0f8e92" stroke-width="2"/>
           <path d="M12 7v5l3 3" stroke="#0f8e92" stroke-width="2" stroke-linecap="round"/>
         </svg>
         Local time:&nbsp;<strong>${localTime}</strong>
       </p>`
    : '';

  return `
    <article class="result-card">
      <div class="card-img-wrap">
        <img src="${item.imageUrl}" alt="${item.name}" loading="lazy" />
      </div>
      <div class="card-body">
        <h3 class="card-title">${item.name}</h3>
        ${timeHtml}
        <p class="card-desc">${item.description}</p>
        <a href="#" class="card-visit" onclick="return false;">Visit &rarr;</a>
      </div>
    </article>`;
}


// ─── Render a list of results ─────────────────────────────────────────────────
function renderResults(items, keyword) {
  if (!items || items.length === 0) {
    if (clockInterval) { clearInterval(clockInterval); clockInterval = null; }
    resultsPanel.innerHTML = `
      <p class="no-results">No destinations found for &ldquo;${keyword}&rdquo;. Try beach, temple, or a country name.</p>`;
    resultsPanel.classList.add('visible');
    document.body.style.overflow = 'hidden';
    return;
  }

  // Use the timezone of the first result for the banner clock
  const bannerZone = items[0].timeZone || null;

  const cardsHtml = items.map(buildCard).join('');
  resultsPanel.innerHTML = `
    ${ bannerZone ? '<div id="local-time-banner" class="local-time-banner"></div>' : '' }
    <h2 class="results-heading">
      Results for &ldquo;${keyword}&rdquo;
      <span class="results-count">${items.length} found</span>
    </h2>
    <div class="results-grid">${cardsHtml}</div>`;
  resultsPanel.classList.add('visible');
  document.body.style.overflow = 'hidden';

  if (bannerZone) startTimeClock(bannerZone);
}


// ─── Search handler ───────────────────────────────────────────────────────────
function handleSearch() {
  if (!travelData) {
    resultsPanel.innerHTML = '<p class="no-results">Data is still loading — please try again in a moment.</p>';
    resultsPanel.classList.add('visible');
    document.body.style.overflow = 'hidden';
    return;
  }

  const raw     = searchInput.value.trim();
  const keyword = raw.toLowerCase();

  if (!keyword) {
    resultsPanel.innerHTML = '<p class="no-results">Please enter a destination or keyword to search.</p>';
    resultsPanel.classList.add('visible');
    document.body.style.overflow = 'hidden';
    return;
  }

  let results = [];

  // ── Beach keywords ──
  if (keyword === 'beach' || keyword === 'beaches') {
    results = travelData.beaches;

  // ── Temple keywords ──
  } else if (keyword === 'temple' || keyword === 'temples') {
    results = travelData.temples;

  // ── Country / city keywords ──
  } else if (keyword === 'country' || keyword === 'countries') {
    // Return all cities from all countries
    results = travelData.countries.flatMap(c => c.cities);

  } else {
    // Try to match a specific country name or city name
    const matchedCountry = travelData.countries.find(
      c => c.name.toLowerCase().includes(keyword)
    );

    if (matchedCountry) {
      results = matchedCountry.cities;
    } else {
      // Try matching individual city names
      const cityMatches = travelData.countries
        .flatMap(c => c.cities)
        .filter(city => city.name.toLowerCase().includes(keyword));

      // Try matching temples
      const templeMatches = travelData.temples
        .filter(t => t.name.toLowerCase().includes(keyword));

      // Try matching beaches
      const beachMatches = travelData.beaches
        .filter(b => b.name.toLowerCase().includes(keyword));

      results = [...cityMatches, ...templeMatches, ...beachMatches];
    }
  }

  renderResults(results, raw || keyword);
}


// ─── Clear handler ────────────────────────────────────────────────────────────
function handleClear() {
  if (clockInterval) { clearInterval(clockInterval); clockInterval = null; }
  searchInput.value = '';
  resultsPanel.innerHTML = '';
  resultsPanel.classList.remove('visible');
  document.body.style.overflow = '';
}


// ─── Keep results panel flush below the navbar ───────────────────────────────
function positionResultsPanel() {
  const navbar = document.querySelector('.navbar');
  if (navbar && resultsPanel) {
    const h = navbar.getBoundingClientRect().height;
    document.documentElement.style.setProperty('--nav-h', h + 'px');
  }
}

positionResultsPanel();
window.addEventListener('resize', positionResultsPanel);


// ─── Event Listeners ─────────────────────────────────────────────────────────
if (searchBtn)  searchBtn.addEventListener('click', handleSearch);
if (clearBtn)   clearBtn.addEventListener('click', handleClear);
if (searchInput) {
  searchInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch();
    }
  });
}

// Prevent form submit from reloading the page
const searchForm = document.getElementById('search-form');
if (searchForm) {
  searchForm.addEventListener('submit', function (e) {
    e.preventDefault();
    handleSearch();
  });
}
