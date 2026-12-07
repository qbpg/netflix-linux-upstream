const GENRES = [
  [1365, 'Action', 'Action', 'action'],
  [6548, 'Comédies', 'Comedies', 'comedy'],
  [5763, 'Drames', 'Dramas', 'drama'],
  [8933, 'Thrillers', 'Thrillers', 'thriller'],
  [1492, 'Science-fiction', 'Sci-fi', 'science-fiction'],
  [8711, 'Horreur', 'Horror', 'horror'],
  [6839, 'Documentaires', 'Documentaries', 'documentary'],
  [7424, 'Animés', 'Anime', 'anime'],
  [783, 'En famille', 'Family', 'family'],
];

// Serialized into a dedicated isolated world by the main window.
function updateGenres(show, genres) {
  globalThis.netflixGenreCleanup?.();
  if (
    !show ||
    !['https://www.netflix.com', 'https://netflix.com'].includes(location.origin) ||
    !/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?browse\/?$/i.test(location.pathname)
  ) {
    return;
  }

  const isFrench = /^fr\b/i.test(document.documentElement.lang || navigator.language);
  const nav = document.createElement('nav');
  nav.id = 'netflix-linux-genres';
  nav.setAttribute('aria-label', isFrench ? 'Explorer par genre' : 'Browse by genre');
  const rail = document.createElement('div');
  rail.className = 'netflix-linux-genre-rail';
  nav.append(rail);

  for (const [id, french, english, genre] of genres) {
    const link = document.createElement('a');
    link.href = `/browse/genre/${id}`;
    link.textContent = isFrench ? french : english;
    link.dataset.genre = genre;
    rail.append(link);
  }

  const heroSelector = '.billboard-row, [data-uia="billboard-row"]';
  const catalogSelector =
    '[data-uia="browse-page-sections"], .branded-hub-page-sections, .lolomo, [data-uia="lolomo"]';
  const rowSelector =
    'section.carousel-row, [data-uia^="carousel-row-section-"], .lolomoRow, [data-uia="lolomo-row"]';
  let anchored = false;
  let frame;
  const observer = new MutationObserver(() => {
    if ((!anchored || !nav.isConnected) && frame === undefined) {
      frame = requestAnimationFrame(place);
    }
  });

  function place() {
    frame = undefined;
    if (anchored && nav.isConnected) return;
    const root = document.getElementById('appMountPoint') || document.querySelector('main');
    if (!root) return;
    const main = root.querySelector('main, [role=main], .mainView') || root;
    const catalog = main.querySelector(catalogSelector) || main;
    const hero = catalog.querySelector(heroSelector);
    const firstRow = [...catalog.querySelectorAll(rowSelector)].find(
      (row) =>
        !row.matches(heroSelector) &&
        !row.querySelector(heroSelector) &&
        (!hero || Boolean(hero.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING))
    );
    anchored = Boolean(firstRow || hero);
    if (firstRow) {
      if (nav.nextElementSibling !== firstRow) firstRow.before(nav);
    } else if (hero) {
      if (hero.nextElementSibling !== nav) hero.after(nav);
    } else if (nav.parentElement !== catalog) {
      catalog.prepend(nav);
    }
  }

  observer.observe(document.documentElement, { childList: true, subtree: true });
  globalThis.netflixGenreCleanup = () => {
    observer.disconnect();
    if (frame !== undefined) cancelAnimationFrame(frame);
    nav.remove();
    delete globalThis.netflixGenreCleanup;
  };
  place();
}

module.exports = { GENRES, updateGenres };
