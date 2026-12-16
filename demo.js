// The demo sites are in Traditional Chinese. Visitors who arrive from the
// English portfolio (?lang=en) get English links back to the English page.
(() => {
  if (new URLSearchParams(location.search).get('lang') !== 'en') return;
  const bar = document.querySelector('.demo-links');
  if (!bar) return;
  const [back, contact] = bar.querySelectorAll('a');
  const demo = new URLSearchParams(contact.getAttribute('href').split(/[?#]/)[1] || '').get('demo');
  bar.lang = 'en';
  bar.setAttribute('aria-label', 'Portfolio');
  const note = document.createElement('span');
  note.textContent = 'This demo site is in Traditional Chinese.';
  bar.prepend(note);
  back.href = '../en/#work';
  back.textContent = '← Back to portfolio';
  contact.href = '../en/?demo=' + encodeURIComponent(demo) + '#contact';
  contact.textContent = (demo === 'rate-tracker' ? 'I want a tool like this' : 'I want a site like this') + ' ↗';
})();
