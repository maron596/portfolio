// ==================================================
// 共通JS：コンポーネント差し込み・サムネイル補助
// ==================================================

async function injectFragment(url, target, position = "beforeend") {
  try {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} (${url})`);
    }
    const html = await res.text();
    target.insertAdjacentHTML(position, html);
  } catch (err) {
    console.error("[include.js]", err);
  }
}

// <head> はなるべく早く差し込む
const headPromise = injectFragment(
  "/portfolio/components/head.html",
  document.head,
  "beforeend"
);

function initWorkThumbFallback() {
  const imgs = document.querySelectorAll(".work-thumb img[data-fallback]");

  imgs.forEach((img) => {
    const thumb = img.closest(".work-thumb");

    img.addEventListener("load", () => {
      if (!img.currentSrc.startsWith("data:") && thumb) {
        thumb.classList.remove("is-placeholder");
      }
    });

    img.addEventListener(
      "error",
      () => {
        const fallback = img.dataset.fallback;
        if (!fallback) return;
        img.src = fallback;
        if (thumb) thumb.classList.add("is-placeholder");
      },
      { once: true }
    );

    if (img.complete && img.naturalWidth === 0 && img.dataset.fallback) {
      img.src = img.dataset.fallback;
      if (thumb) thumb.classList.add("is-placeholder");
    }
  });
}

// ==================================================
// 作品一覧（works.html）：Shuffle.js 絞り込み・並び替え
// ==================================================

/**
 * 制作実績配列を日付で並び替える
 * @param {Array<Object>} items
 * @param {'date-desc'|'date-asc'} sortOrder
 * @returns {Array<Object>}
 */
function sortWorksByDate(items, sortOrder = 'date-desc') {
  const list = [...items];

  const parseDate = (val) => {
    const normalized = String(val ?? '').trim().replaceAll('.', '-');
    const time = Date.parse(normalized);
    if (!Number.isNaN(time)) return time;

    // YYYY-MM のように一部フォーマットが環境依存になる場合の保険
    const match = normalized.match(/^(\d{4})[-/](\d{1,2})(?:[-/](\d{1,2}))?$/);
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]) - 1;
      const day = Number(match[3] || 1);
      return new Date(year, month, day).getTime();
    }
    return 0;
  };

  return list.sort((a, b) => {
    const diff = parseDate(a.date) - parseDate(b.date);
    return sortOrder === 'date-asc' ? diff : -diff;
  });
}

/**
 * カテゴリ絞り込み（.works-filter）と日付ソート（#sortSelect）を連動させる
 */
function initWorksFilterAndSort({ items, renderItems }) {
  const filterButtons = [...document.querySelectorAll('.works-filter [data-filter]')];
  const sortSelect =
    document.getElementById('sortSelect') ||
    document.getElementById('works-sort-select');

  let currentFilter = 'all';
  let currentSort = 'date-desc';

  // URLパラメータの復元（?category=lp&sort=date-asc など）
  const params = new URLSearchParams(window.location.search);
  const paramCategory = params.get('category');
  if (paramCategory && filterButtons.some((btn) => btn.dataset.filter === paramCategory)) {
    currentFilter = paramCategory;
  }

  const paramSort = params.get('sort');
  if (sortSelect) {
    const normalizedParamSort =
      paramSort === 'old' ? 'date-asc' : paramSort === 'new' ? 'date-desc' : paramSort;
    if (['date-desc', 'date-asc'].includes(normalizedParamSort)) {
      currentSort = normalizedParamSort;
      sortSelect.value = currentSort;
    } else if (sortSelect.value === 'old' || sortSelect.value === 'date-asc') {
      currentSort = 'date-asc';
    }
  }

  const syncButtons = () => {
    filterButtons.forEach((btn) => {
      const isMatch = btn.dataset.filter === currentFilter;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
    });
  };

  const syncUrl = () => {
    const url = new URL(window.location.href);
    if (currentFilter === 'all') {
      url.searchParams.delete('category');
    } else {
      url.searchParams.set('category', currentFilter);
    }
    if (currentSort === 'date-desc') {
      url.searchParams.delete('sort');
    } else {
      url.searchParams.set('sort', currentSort);
    }
    window.history.replaceState({}, '', url);
  };

  const updateView = () => {
    syncButtons();
    const filtered =
      currentFilter === 'all'
        ? items
        : items.filter((item) => item.category === currentFilter);
    const sorted = sortWorksByDate(filtered, currentSort);
    renderItems(sorted, {
      filter: currentFilter,
      sort: currentSort,
      allItems: items
    });
  };

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.filter;
      syncUrl();
      updateView();
    });
  });

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      const val = sortSelect.value;
      currentSort = val === 'old' || val === 'date-asc' ? 'date-asc' : 'date-desc';
      syncUrl();
      updateView();
    });
  }

  updateView();
}

function initWorksShuffle() {
  const grid = document.getElementById('works-grid');
  const sortSelect =
    document.getElementById('sortSelect') ||
    document.getElementById('works-sort-select');

  // 作品一覧ページ以外では実行しない
  if (!grid || !sortSelect) return;

  const cards = [...grid.querySelectorAll('.work-card')];
  const items = cards.map((el, index) => ({
    el,
    index,
    category: (el.dataset.category || '').trim(),
    date: (el.dataset.date || '').trim()
  }));

  // Shuffle.js 未読み込み時のフォールバック（DOM並び替え＋hidden切り替え）
  if (!window.Shuffle) {
    initWorksFilterAndSort({
      items,
      renderItems: (sorted) => {
        const matchedSet = new Set(sorted.map((item) => item.el));
        const fragment = document.createDocumentFragment();

        sorted.forEach((item) => {
          item.el.hidden = false;
          fragment.appendChild(item.el);
        });

        items.forEach((item) => {
          if (!matchedSet.has(item.el)) {
            item.el.hidden = true;
            fragment.appendChild(item.el);
          }
        });

        grid.appendChild(fragment);
      }
    });
    return;
  }

  const shuffle = new window.Shuffle(grid, {
    itemSelector: '.work-card',
    sizer: '.works-sizer',
    gutterWidth: 24,
    speed: 350,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    staggerAmount: 25,
    staggerAmountMax: 140
  });

  // 並び順の優先度を DOM 要素に紐づけて Shuffle.js に渡す
  const rankMap = new WeakMap();

  initWorksFilterAndSort({
    items,
    renderItems: (sorted, { filter }) => {
      sorted.forEach((item, idx) => {
        rankMap.set(item.el, idx);
      });

      const sortOptions = {
        reverse: false,
        by: (el) => rankMap.get(el) ?? Number.MAX_SAFE_INTEGER
      };

      if (filter === 'all') {
        shuffle.filter(window.Shuffle.ALL_ITEMS, sortOptions);
      } else {
        shuffle.filter((el) => el.dataset.category === filter, sortOptions);
      }
    }
  });

  // 画像読み込み後に再配置して高さズレを防ぐ
  grid.querySelectorAll('img').forEach((img) => {
    if (img.complete) return;
    img.addEventListener('load', () => shuffle.layout(), { once: true });
  });
}

// ==================================================
// 初期化エントリーポイント
// ==================================================

document.addEventListener('DOMContentLoaded', async () => {
  await headPromise;

  const headerPlaceholder = document.querySelector('[data-include="header"]');
  if (headerPlaceholder) {
    await injectFragment(
      '/portfolio/components/header.html',
      headerPlaceholder,
      'afterend'
    );
    headerPlaceholder.remove();
  }

  initWorkThumbFallback();
  initWorksShuffle();
});