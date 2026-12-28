/* Basic navigation remains available in the footer without scripting. */
(() => {
  const toggle = document.querySelector('.navtoggle');
  const menu = document.querySelector('#nav');
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  function setOpen(value) {
    toggle.setAttribute('aria-expanded', String(value));
    toggle.setAttribute('aria-label', value ? 'Close navigation' : 'Open navigation');
  }
  toggle.addEventListener('click', () => setOpen(!isOpen()));
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target)) setOpen(false);
  });
  document.addEventListener('focusin', event => {
    if (!menu.contains(event.target) && event.target !== toggle) setOpen(false);
  });
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isOpen()) {
      setOpen(false);
      toggle.focus();
    }
  });
  window.matchMedia('(max-width:980px)').addEventListener('change', () => setOpen(false));

  const filters = document.querySelector('.filters');
  if (!filters) return;
  const input = document.getElementById('search');
  const options = [...filters.querySelectorAll('button')];
  const gallery = document.querySelector('.gallery-grid');
  const cards = [...document.querySelectorAll(gallery ? '.gallery-card' : '.service')];
  const synonyms = {
    'dental-check-ups.html':'consultation dentist exam checkup appointment',
    'root-canal-treatment.html':'RCT pain infection',
    'smile-designing-whitening.html':'cosmetic bleaching',
    'clear-aligners-braces.html':'orthodontic orthodontics invisible teeth straightening',
    'emergency-dental-care.html':'urgent toothache tooth pain broken tooth',
    'pediatric-dentistry.html':'kids child children paediatric dentistry',
    'tooth-colored-fillings.html':'cavities composite tooth coloured',
    'teeth-cleaning.html':'scaling gum bleeding polishing',
    'wisdom-teeth-extractions.html':'surgery wisdom teeth',
    'digital-x-rays-scanning.html':'xrays imaging radiography'
  };
  const normalise = str => str.toLowerCase().replace(/[^a-z0-9 ]/g, '');
  const matches = cards.map(card => {
    const href = gallery ? card.querySelector('.service-link').getAttribute('href') : card.getAttribute('href');
    return normalise(card.textContent + ' ' + (synonyms[href] || '') + ' ' + (card.querySelector('img')?.alt || ''));
  });
  let chosen = '-1';
  function filter() {
    const query = normalise(input.value.trim()).split(/\s+/).filter(Boolean);
    let count = 0;
    cards.forEach((card, index) => {
      card.hidden = !((chosen === '-1' || chosen === card.dataset.cat) && query.every(word => matches[index].includes(word)));
      if (!card.hidden) count++;
    });
    document.querySelector('.noresult').hidden = count > 0;
    const resultName = gallery ? 'image' : 'treatment';
    document.querySelector('#count').textContent = count + ' ' + resultName + (count === 1 ? '' : 's') + ' shown';
    options.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === chosen)));
  }
  options.forEach(button => button.addEventListener('click', () => { chosen = button.dataset.filter; filter(); }));
  input.addEventListener('input', filter);
  document.querySelector('#reset').addEventListener('click', () => {
    chosen = '-1';
    input.value = '';
    filter();
    input.focus();
  });
  filters.hidden = false;
  filter();
  if (!gallery) return;
  const viewer = document.querySelector('.viewer');
  if (typeof viewer.showModal !== 'function') return;
  const image = viewer.querySelector('.viewer-image');
  const previous = viewer.querySelector('.previous');
  const next = viewer.querySelector('.next');
  let visible = [], current = 0, origin;
  function switchTo(index) {
    current = (index + visible.length) % visible.length;
    const card = visible[current];
    const photo = card.querySelector('img').cloneNode();
    photo.loading = 'eager';
    image.replaceChildren(photo);
    viewer.querySelector('h2').textContent = card.querySelector('h2').textContent;
    viewer.querySelector('#current-description').textContent = photo.alt;
    viewer.querySelector('.btn').href = card.querySelector('.service-link').href;
    viewer.querySelector('.position').textContent = (current + 1) + ' of ' + visible.length;
    previous.hidden = next.hidden = visible.length < 2;
    viewer.scrollTop = 0;
  }
  function enlarge(card) {
    origin = card.querySelector('.open-photo');
    visible = cards.filter(item => !item.hidden);
    switchTo(visible.indexOf(card));
    viewer.showModal();
    document.documentElement.classList.add('viewing');
  }
  cards.forEach(card => {
    const trigger = card.querySelector('.open-photo');
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      enlarge(card);
    });
  });
  viewer.querySelector('.close-photo').addEventListener('click', () => viewer.close());
  previous.addEventListener('click', () => switchTo(current - 1));
  next.addEventListener('click', () => switchTo(current + 1));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      switchTo(current + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  let start = null;
  image.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  image.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 42 && Math.abs(dx) > 1.6 * Math.abs(dy)) switchTo(current + (dx < 0 ? 1 : -1));
    start = null;
  }, {passive:true});
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    document.documentElement.classList.remove('viewing');
    if (origin) origin.focus({preventScroll:true});
    image.replaceChildren();
    if (location.hash && cards.some(card => '#' + card.id === location.hash)) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch { /* Local file preview. */ }
    }
  });
  const linkedPhoto = cards.find(card => '#' + card.id === location.hash);
  if (linkedPhoto && !linkedPhoto.hidden) enlarge(linkedPhoto);
})();
