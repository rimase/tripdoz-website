(() => {
  'use strict';
  const ID = '__GA_MEASUREMENT_ID__';
  const KEY = 'tripdoz_analytics_consent_v1';
  const TTL = 180 * 24 * 60 * 60 * 1000;
  if (!/^(?:www\.)?tripdoz\.com$/i.test(location.hostname) ||
      !/^G-[A-Z0-9]{8,16}$/.test(ID) || document.querySelector('#td-analytics-settings')) return;

  let active = false;
  let panel;
  let settings;
  let choice = readChoice();

  function readChoice() {
    try {
      const stored = JSON.parse(localStorage.getItem(KEY));
      if (stored && ['accepted', 'declined'].includes(stored.choice) &&
          Number.isFinite(stored.time) && Date.now() - stored.time >= 0 &&
          Date.now() - stored.time < TTL) return stored.choice;
    } catch { /* Storage unavailable: ask again on the next visit. */ }
    return null;
  }

  function saveChoice(value) {
    choice = value;
    try { localStorage.setItem(KEY, JSON.stringify({ choice: value, time: Date.now() })); } catch {}
  }

  // Send only the page path and conventional campaign tags, not arbitrary query strings.
  function pageLocation() {
    const source = new URL(location.href);
    const safe = new URL(source.origin + source.pathname);
    for (const name of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
      const value = source.searchParams.get(name);
      if (value && /^[a-z0-9_-]{1,100}$/i.test(value)) safe.searchParams.set(name, value);
    }
    return safe.href;
  }

  function pageReferrer() {
    try {
      const ref = new URL(document.referrer);
      if (!['http:', 'https:'].includes(ref.protocol)) return '';
      return ref.origin === location.origin ? ref.origin + ref.pathname : ref.origin + '/';
    } catch { return ''; }
  }

  function clearCookies() {
    for (const part of document.cookie.split(';')) {
      const name = part.split('=')[0].trim();
      if (/^_ga(?:_[A-Z0-9]+)?$/i.test(name)) {
        for (const domain of ['', '; Domain=tripdoz.com', '; Domain=.tripdoz.com', '; Domain=' + location.hostname]) {
          document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax; Secure' + domain;
        }
      }
    }
  }

  function startAnalytics() {
    if (active || choice !== 'accepted') return;
    active = true;
    window['ga-disable-' + ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'denied', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: 15552000,
      cookie_update: false,
      page_location: pageLocation(),
      page_referrer: pageReferrer(),
      page_title: document.title
    });
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID);
    tag.referrerPolicy = 'origin';
    document.head.appendChild(tag);
  }

  // Only explicit clicks on the two official Tripdoz store listings are measured.
  function storeEvent(href) {
    try {
      const u = new URL(href, location.href);
      if (u.protocol !== 'https:') return null;
      if (u.hostname === 'apps.apple.com' && /\/app\/(?:[^/]+\/)?id6831702367\/?$/.test(u.pathname)) return 'app_store_click';
      if (u.hostname === 'play.google.com' && u.pathname === '/store/apps/details' && u.searchParams.get('id') === 'com.tripdoz.app') return 'google_play_click';
    } catch {}
    return null;
  }

  function trackStore(event) {
    if (!active || choice !== 'accepted' || event.defaultPrevented) return;
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const name = storeEvent(link.href);
    if (!name) return;
    window.gtag('event', name, {
      send_to: ID,
      page_location: pageLocation(),
      page_referrer: pageReferrer(),
      link_position: link.closest('footer, [data-footer]') ? 'footer' :
        link.closest('header, [data-header]') ? 'header' : 'content',
      transport_type: 'beacon'
    });
  }
  document.addEventListener('click', trackStore, { passive: true });
  document.addEventListener('auxclick', event => {
    if (event.button === 1) trackStore(event);
  }, { passive: true });

  function stopAnalytics() {
    window['ga-disable-' + ID] = true;
    clearCookies();
    if (active) location.reload();
  }

  function select(value) {
    saveChoice(value);
    if (value === 'accepted') startAnalytics();
    else stopAnalytics();
    panel.hidden = true;
    settings.focus({ preventScroll: true });
  }

  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = '/analytics.css?v=20261230-1';
  document.head.appendChild(stylesheet);

  settings = document.createElement('button');
  settings.type = 'button';
  settings.id = 'td-analytics-settings';
  settings.className = 'td-analytics-settings';
  settings.textContent = 'Cookie settings';
  settings.setAttribute('aria-controls', 'td-analytics-panel');
  const footer = document.querySelector('.site-footer') || document.querySelector('main') || document.body;
  footer.appendChild(settings);

  panel = document.createElement('section');
  panel.id = 'td-analytics-panel';
  panel.className = 'td-analytics-panel';
  panel.setAttribute('aria-labelledby', 'td-analytics-title');
  panel.hidden = choice !== null;
  panel.innerHTML = '<div class="td-analytics-copy"><h2 id="td-analytics-title">Your privacy choices</h2><p>We use optional analytics to understand which travel guides and app links are helpful. You can decline and still use the website. <a href="/privacy.html#p5">Privacy policy</a></p></div><div class="td-analytics-actions"><button type="button" data-consent="declined">Decline</button><button type="button" data-consent="accepted">Accept analytics</button></div>';
  document.body.appendChild(panel);

  settings.addEventListener('click', () => {
    panel.hidden = false;
    panel.querySelector('button').focus({ preventScroll: true });
  });
  panel.querySelector('[data-consent="accepted"]').addEventListener('click', () => select('accepted'));
  panel.querySelector('[data-consent="declined"]').addEventListener('click', () => select('declined'));

  addEventListener('storage', event => {
    if (event.key !== KEY && event.key !== null) return;
    choice = readChoice();
    if (choice !== 'accepted') {
      stopAnalytics();
      panel.hidden = choice !== null;
    } else {
      panel.hidden = true;
      startAnalytics();
    }
  });

  if (choice === 'accepted') startAnalytics();
  else clearCookies();
})();
