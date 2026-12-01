let currency = 'usd';
let searchQuery = '';
let allCoins = [];
let allNews = [];

const CURRENCY_SYMBOLS = { usd: '$', eur: '€', idr: 'Rp ' };

function initUI() {
  document.getElementById('current-date').textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'short', day: 'numeric', year: 'numeric'
  });
  document.getElementById('year-now').textContent = new Date().getFullYear();

  const themeBtn = document.getElementById('theme-toggle');
  if (localStorage.getItem('cp_theme') === 'light') {
    document.body.classList.add('light');
    themeBtn.textContent = '🌙 Dark';
  }
  themeBtn.addEventListener('click', () => {
    document.body.classList.toggle('light');
    const isLight = document.body.classList.contains('light');
    localStorage.setItem('cp_theme', isLight ? 'light' : 'dark');
    themeBtn.textContent = isLight ? '🌙 Dark' : '☀️ Light';
  });
}

function formatMoney(num) {
  if (num == null) return '-';
  const sym = CURRENCY_SYMBOLS[currency] || '$';
  if (num >= 1e9) return `${sym}${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6) return `${sym}${(num / 1e6).toFixed(2)}M`;
  if (num < 1) return `${sym}${num.toFixed(4)}`;
  return `${sym}${num.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

async function fetchMarket() {
  const statusEl = document.getElementById('market-status');
  statusEl.textContent = 'Updating...';
  try {
    const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=${currency}&order=market_cap_desc&per_page=15&page=1&sparkline=false`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('CoinGecko rate limit');
    allCoins = await res.json();
    statusEl.textContent = `Updated ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    renderMarket();
  } catch (err) {
    statusEl.textContent = 'Rate limit / Offline';
    console.warn('Market fetch error:', err);
  }
}

function renderMarket() {
  const tbody = document.getElementById('market-tbody');
  const q = searchQuery.toLowerCase();
  const filtered = allCoins.filter((c) =>
    !q || c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q)
  );

  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="loading-cell">No coins found.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map((c) => {
    const chg = c.price_change_percentage_24h ?? 0;
    const chgClass = chg >= 0 ? 'chg-up' : 'chg-down';
    const sign = chg >= 0 ? '+' : '';
    return `
      <tr>
        <td>${c.market_cap_rank}</td>
        <td>
          <div class="coin-cell">
            <img src="${c.image}" alt="${c.name}" loading="lazy" />
            <span>${c.name}</span>
            <span class="coin-sym">${c.symbol}</span>
          </div>
        </td>
        <td><strong>${formatMoney(c.current_price)}</strong></td>
        <td class="${chgClass}">${sign}${chg.toFixed(2)}%</td>
        <td>${formatMoney(c.total_volume)}</td>
        <td>${formatMoney(c.market_cap)}</td>
      </tr>
    `;
  }).join('');
}

async function loadNews() {
  try {
    const res = await fetch('data/news.json');
    if (res.ok) {
      const data = await res.json();
      allNews = data.articles || [];
      renderNews();
    }
  } catch (err) {
    console.warn('News load error:', err);
  }
}

function renderNews() {
  const grid = document.getElementById('news-grid');
  const q = searchQuery.toLowerCase();
  const filtered = allNews.filter((a) => !q || a.title.toLowerCase().includes(q) || a.excerpt.toLowerCase().includes(q));
  document.getElementById('news-count').textContent = `${filtered.length} articles`;

  if (!filtered.length) {
    grid.innerHTML = '<div class="loading-box">No crypto news articles found.</div>';
    return;
  }

  grid.innerHTML = filtered.map((art) => `
    <a href="${art.link}" target="_blank" rel="noopener" class="news-card">
      <img src="${art.image}" alt="${art.title}" loading="lazy" />
      <div class="news-body">
        <span class="news-cat">${art.source} • ${art.category}</span>
        <h3 class="news-title">${art.title}</h3>
        <p class="news-excerpt">${art.excerpt}</p>
      </div>
    </a>
  `).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  initUI();
  fetchMarket();
  loadNews();

  document.getElementById('currency-select').addEventListener('change', (e) => {
    currency = e.target.value;
    fetchMarket();
  });

  document.getElementById('search-input').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderMarket();
    renderNews();
  });

  document.getElementById('refresh-btn').addEventListener('click', fetchMarket);
  setInterval(fetchMarket, 60000);
});
