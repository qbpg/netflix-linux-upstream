const fs = require('fs');
const path = require('path');
const { GENRES, updateGenres } = require('../../renderer/netflix/genres');

const ORIGINS = new Set(['https://www.netflix.com', 'https://netflix.com']);
const HOME_PATH = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?browse\/?$/i;
const GENRE_WORLD = 1010;
const STYLES = fs.readFileSync(path.join(__dirname, '../../renderer/netflix/genres.css'), 'utf8');

function attachNetflixGenres(contents, logger) {
  let page;

  function refresh() {
    if (!page || contents.isDestroyed()) return;
    const address = contents.getURL();
    if (!address) return;
    const url = new URL(address);
    if (!ORIGINS.has(url.origin)) return;
    const show = HOME_PATH.test(url.pathname);
    if (show === page.show) return;
    page.show = show;

    const current = page;
    const script = contents.executeJavaScriptInIsolatedWorld(GENRE_WORLD, [
      { code: `(${updateGenres})(${show}, ${JSON.stringify(GENRES)})` },
    ]);
    if (show && !page.styles) {
      page.styles = contents.insertCSS(STYLES).catch(() => {
        current.styles = undefined;
        logger.debug('Could not insert the Netflix genre styles');
      });
    }
    script.catch(() => {
      if (page === current && current.show === show) current.show = !show;
      logger.debug('Could not update the Netflix genre strip');
    });
  }

  contents.on('did-navigate', () => {
    page = undefined;
  });
  contents.on('dom-ready', () => {
    page = { show: false };
    refresh();
  });
  contents.on('did-navigate-in-page', (_event, _url, isMainFrame) => {
    if (isMainFrame) refresh();
  });
}

module.exports = { attachNetflixGenres };
