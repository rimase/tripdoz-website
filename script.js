const STORES = {
  apple: 'https://apps.apple.com/app/id6831702367',
  google: 'https://play.google.com/store/apps/details?id=com.tripdoz.app',
};

// Every link of the website. The menu and the footer are both made from this list.
const LINKS = [
  ['Tripdoz', [
    ['Home', './'],
    ['About', 'about.html'],
    ['FAQs', 'faq.html'],
    ['Contact', 'contact.html'],
  ]],
  ['Travel guides', [
    ['First time in Egypt', 'first-time-in-egypt.html'],
    ['Egypt entrance fees', 'egypt-entrance-fees.html'],
    ['Things to do in Cairo', 'things-to-do-in-cairo.html'],
    ['Weekend trips from Cairo', 'weekend-trips-from-cairo.html'],
    ['Luxor guide', 'luxor-travel-guide.html'],
    ['Alexandria guide', 'alexandria-travel-guide.html'],
    ['Dahab guide', 'dahab-travel-guide.html'],
    ['Fayoum guide', 'fayoum-travel-guide.html'],
    ['Siwa Oasis guide', 'siwa-oasis-guide.html'],
  ]],
  ['Legal', [
    ['Privacy Policy', 'privacy.html'],
    ['Terms & Conditions', 'terms.html'],
    ['Delete your account', 'delete-account/'],
  ]],
];

// Pages in a folder load ../script.js, so their links need the same ../ in front.
const ROOT = document.currentScript.getAttribute('src').replace(/script\.js.*$/, '');

// Prefer the canonical homepage and directory URL, including from nested pages.
const hrefFor = (url) => url === './' ? (ROOT || './') : ROOT + url;
const normalizePath = (path) => path.replace(/\/index\.html$/, '/').replace(/\/$/, '') || '/';
const page = normalizePath(location.pathname);
const linkList = (links) => links
  .map(([name, url]) => {
    const href = hrefFor(url);
    const current = normalizePath(new URL(href, location.href).pathname) === page;
    return `<a href="${href}"${current ? ' aria-current="page"' : ''}>${name.replace('&', '&amp;')}</a>`;
  })
  .join('');
const badges = `
  <div class="badges">
    <a href="${STORES.apple}"><img src="${ROOT}showcase/ui/badge-apple.svg" alt="Download on the App Store" width="150" height="50"></a>
    <a href="${STORES.google}"><img src="${ROOT}showcase/ui/badge-google.svg" alt="Get it on Google Play" width="169" height="50"></a>
  </div>`;

const header = document.querySelector('[data-header]');

if (header) {
  header.innerHTML = `
    <header class="topbar">
      <button class="menu-button" aria-label="Open menu" aria-haspopup="dialog"><i></i><i></i></button>
      <a class="brand" href="${hrefFor('./')}" aria-label="Tripdoz home"><i></i>TRIPDOZ</a>
      <a class="get-app" href="${hrefFor('./')}#download">Get the app</a>
    </header>
    <dialog class="menu" aria-label="Menu">
      <button class="menu-close" aria-label="Close menu"><i></i><i></i></button>
      <nav>
        ${LINKS.map(([title, links]) => `<section><h2>${title}</h2>${linkList(links)}</section>`).join('')}
      </nav>
      ${badges}
    </dialog>
  `;

  const menu = header.querySelector('.menu');
  const root = document.documentElement;

  header.querySelector('.menu-button').addEventListener('click', () => {
    menu.showModal();
    root.classList.add('menu-open');
  });
  header.querySelector('.menu-close').addEventListener('click', () => menu.close());
  menu.addEventListener('click', (e) => {
    // A click outside the panel, or on a link of this page, closes the menu.
    if (e.target === menu || e.target.closest('a')) menu.close();
  });
  menu.addEventListener('close', () => root.classList.remove('menu-open'));
}

// Inner pages: the bar gets a background as soon as the page moves under it.
if (document.querySelector('.page-hero')) {
  const bar = () => document.documentElement.classList.toggle('past', scrollY > 24);
  addEventListener('scroll', bar, {passive: true});
  bar();
}

// The contents list shows where you are.
const contents = [...document.querySelectorAll('.toc a')];

if (contents.length) {
  const parts = contents.map((a) => document.querySelector(a.getAttribute('href')));
  const mark = () => {
    const atEnd = scrollY > 0 && scrollY + innerHeight > document.querySelector('.legal-layout').getBoundingClientRect().bottom + scrollY - 40;
    const now = atEnd ? parts.length - 1 : parts.findLastIndex((p) => p.getBoundingClientRect().top < 180);
    contents.forEach((a, i) => (i === Math.max(0, now) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  addEventListener('scroll', mark, {passive: true});
  mark();
}

const footer = document.querySelector('[data-footer]');

if (footer) {
  const closing = footer.dataset.footer === 'closing' ? `
    <section class="closing">
      <h2>Where will you go first?</h2>
      <p>Tripdoz is free on iPhone and Android.</p>
      ${badges}
    </section>` : '';

  footer.innerHTML = `${closing}
    <footer class="site-footer">
      <div class="footer-inner">
        <div class="footer-about">
          <a class="brand" href="${hrefFor('./')}" aria-label="Tripdoz home"><i></i>TRIPDOZ</a>
          <p>Your companion for discovering Egypt, from famous landmarks to places few people know.</p>
        </div>
        ${LINKS.map(([title, links]) => `<nav aria-label="${title}"><h2>${title}</h2>${linkList(links)}</nav>`).join('')}
      </div>
      <p class="footer-end">© 2026 TRIPDOZ. Made by RIO.</p>
    </footer>
  `;
}

const form = document.querySelector('#contact-form');

if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    if (!form.reportValidity()) return;

    const d = new FormData(form);
    const subject = 'TRIPDOZ: ' + d.get('inquiry');

    const body = `Name: ${d.get('name')}
Email: ${d.get('email')}
Inquiry: ${d.get('inquiry')}

${d.get('message')}`;

    window.location.href =
      'mailto:hello@tripdoz.com?subject=' +
      encodeURIComponent(subject) +
      '&body=' +
      encodeURIComponent(body);

    document.querySelector('#form-status').textContent =
      'Your email app should open with the message ready to send. Please press Send there to complete your inquiry.';
  });
}
