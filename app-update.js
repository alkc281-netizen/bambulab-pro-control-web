(() => {
  const selector = 'script[data-app-bootstrap]';
  const current = new URL(document.querySelector(selector).src);
  if (!current.searchParams.has('v')) return;

  const attemptedKey = 'bpc.lastAutomaticUpdate';
  let checking = false;
  async function checkForUpdate() {
    if (checking || document.visibilityState !== 'visible') return;
    checking = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const probe = new URL(location.href);
      probe.hash = '';
      probe.searchParams.set('_app_check', Date.now().toString());
      const response = await fetch(probe, {
        cache: 'no-store',
        credentials: 'same-origin',
        signal: controller.signal,
      });
      if (!response.ok) return;
      const html = new DOMParser().parseFromString(await response.text(), 'text/html');
      const script = html.querySelector(selector)?.getAttribute('src');
      if (!script) return;
      const next = new URL(script, response.url);
      const version = next.searchParams.get('v');
      if (next.origin !== current.origin || next.pathname !== current.pathname ||
          !version || version === current.searchParams.get('v') ||
          document.visibilityState !== 'visible') return;
      // Avoid repeated reloads if the host still serves the old document.
      const last = JSON.parse(sessionStorage.getItem(attemptedKey) || 'null');
      if (last?.version === version && Date.now() - last.at < 60000) return;
      sessionStorage.setItem(attemptedKey, JSON.stringify({version, at: Date.now()}));
      location.reload();
    } catch {
      // The current app remains usable when the check is unavailable.
    } finally {
      clearTimeout(timeout);
      checking = false;
    }
  }

  window.addEventListener('pageshow', checkForUpdate);
  document.addEventListener('visibilitychange', checkForUpdate);
})();
