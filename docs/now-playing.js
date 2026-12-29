(() => {
  const endpoint = 'https://bhargav-portfolio-spotify.b31461668.workers.dev/api/now-playing';
  const link = document.querySelector('.spotify');
  const profile = link.href;
  const title = link.querySelector('.track-title');
  let timer, pending = false, lastUpdate = 0;

  function display(track) {
    const playing = track?.state === 'playing' && track.title && track.artist &&
      /^[a-zA-Z0-9]{22}$/.test(track.id);
    const text = playing ? track.title : '';
    link.classList.toggle('live', Boolean(playing));
    if (title.textContent !== text) title.textContent = text;
    if (!playing) {
      link.href = profile;
      link.removeAttribute('title');
      link.removeAttribute('aria-label');
      return;
    }
    const label = 'live on Spotify — bhargav is listening to ' + track.title + ' by ' + track.artist;
    if (link.title === label && link.href.endsWith('/' + track.id)) return;
    link.title = label;
    link.setAttribute('aria-label', label + ' (opens in a new tab)');
    link.href = 'https://open.spotify.com/track/' + track.id;
  }

  async function refresh() {
    clearTimeout(timer);
    if (pending || document.hidden) return;
    if (link.classList.contains('live') && Date.now() - lastUpdate > 20000) {
      display(null);
    }
    pending = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const options = {cache: 'no-store', credentials: 'omit', signal: controller.signal};
    let next = 30000;
    try {
      const result = await fetch(endpoint, options);
      if (!result.ok) {
        next = Math.max(next, Number(result.headers.get('Retry-After')) * 1000 || 0);
        display(null);
        return;
      }
      const track = await result.json();
      lastUpdate = Date.now();
      display(track);
      if (track.state === 'playing') next = 9000;
      else if (track.state === 'idle') next = 16000;
    } catch {
      display(null);
    } finally {
      clearTimeout(timeout);
      pending = false;
      if (!document.hidden) timer = setTimeout(refresh, next);
    }
  }

  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('offline', () => display(null));
  window.addEventListener('online', refresh);
  refresh();
})();
