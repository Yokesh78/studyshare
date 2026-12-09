/**
 * StudyShare - Live Academic Search Module
 * Complies with the 4-Question Gate:
 * High-frequency keyboard actions (100+/day) use zero lag and near-instant updates.
 */

export function initSearch() {
  const searchInput = document.getElementById('nav-search-input');
  const dropdown = document.getElementById('search-dropdown-results');
  if (!searchInput || !dropdown) return;

  let debounceTimer = null;

  searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    const query = e.target.value.trim();

    if (query.length < 2) {
      dropdown.classList.remove('is-open');
      dropdown.innerHTML = '';
      return;
    }

    debounceTimer = setTimeout(() => {
      fetchSearchResults(query);
    }, 180);
  });

  async function fetchSearchResults(query) {
    try {
      const response = await fetch(`/search/api?q=${encodeURIComponent(query)}`);
      if (!response.ok) return;

      const results = await response.json();
      renderDropdownResults(results, query);
    } catch (err) {
      console.error('Search API request error:', err);
    }
  }

  function renderDropdownResults(results, query) {
    if (!results || results.length === 0) {
      dropdown.innerHTML = `
        <div style="padding: 1rem; text-align: center; color: var(--color-graphite); font-size: 0.85rem;">
          No materials found matching "<strong>${escapeHtml(query)}</strong>"
        </div>
      `;
      dropdown.classList.add('is-open');
      return;
    }

    const itemsHtml = results.slice(0, 6).map(item => `
      <a href="/materials/material/${item.id}" class="search-dropdown-item">
        <div style="flex: 1 1 auto; overflow: hidden; margin-right: 0.75rem;">
          <div style="font-weight: 600; font-size: 0.9rem; color: var(--color-ink); text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">
            ${escapeHtml(item.title)}
          </div>
          <div style="font-size: 0.775rem; color: var(--color-graphite);">
            ${escapeHtml(item.department_name)} • ${escapeHtml(item.subject_name)}
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 0.4rem; flex-shrink: 0;">
          <span class="badge badge-${item.file_type}">${item.file_type.toUpperCase()}</span>
          <span style="font-size: 0.775rem; color: var(--color-graphite);">⭐ ${item.average_rating}</span>
        </div>
      </a>
    `).join('');

    dropdown.innerHTML = itemsHtml;
    dropdown.classList.add('is-open');
  }

  // Dismiss dropdown on outside click
  document.addEventListener('click', (e) => {
    if (!searchInput.contains(e.target) && !dropdown.contains(e.target)) {
      dropdown.classList.remove('is-open');
    }
  });

  // Re-open if query is still present on focus
  searchInput.addEventListener('focus', () => {
    if (searchInput.value.trim().length >= 2 && dropdown.children.length > 0) {
      dropdown.classList.add('is-open');
    }
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
