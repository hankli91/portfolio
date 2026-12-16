const nav = document.querySelector('.nav');
const burger = document.querySelector('.burger');
const menu = document.getElementById('menu');
const mobileNav = window.matchMedia('(max-width: 820px)');
function setMenuOpen(open) {
  open = mobileNav.matches && open;
  if (!open && mobileNav.matches && menu.contains(document.activeElement)) burger.focus();
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
}
burger.addEventListener('click', () => setMenuOpen(!nav.classList.contains('open')));
menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenuOpen(false)));
nav.addEventListener('keydown', e => {
  if (e.key === 'Escape' && mobileNav.matches && nav.classList.contains('open')) {
    e.preventDefault();
    setMenuOpen(false);
    burger.focus();
  }
});
mobileNav.addEventListener('change', () => {
  const wasBurgerFocused = document.activeElement === burger;
  setMenuOpen(false);
  if (!mobileNav.matches && wasBurgerFocused) menu.querySelector('a').focus();
});
setMenuOpen(false);

const tabs = [...document.querySelectorAll('#schedule .tab')];
function selectTab(tab) {
  tabs.forEach(t => {
    const on = t === tab;
    t.classList.toggle('active', on);
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', e => {
    let next;
    if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    else return;
    e.preventDefault();
    selectTab(tabs[next]);
    tabs[next].focus();
  });
});

const form = document.getElementById('bookingForm');
const msg = form.querySelector('.form-msg');
const dateInput = form.elements.date;
const now = new Date();
dateInput.min = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const plan = form.elements.plan;
const submit = form.querySelector('button');
const course = form.elements.class;
function choosePlan() {
  const card = plan.selectedIndex > 0;
  submit.textContent = card ? '模擬購買' : '模擬預約';
  document.querySelector('#booking h2').textContent = card ? '選購課卡' : '預約體驗';
  document.getElementById('dateLabel').textContent = card ? '希望啟用日期' : '希望日期';
  course.disabled = card;
  course.closest('label').hidden = card;
  if (card) {
    course.classList.remove('invalid');
    course.removeAttribute('aria-invalid');
  }
  msg.textContent = '';
}
document.querySelectorAll('a[href="#booking"]').forEach(a => a.addEventListener('click', () => {
  const cards = [...document.querySelectorAll('#pricing .plan')];
  plan.selectedIndex = Math.max(0, cards.indexOf(a.closest('.plan')));
  choosePlan();
}));
plan.addEventListener('change', choosePlan);
form.addEventListener('input', e => {
  msg.textContent = '';
  msg.className = 'form-msg full';
  const field = e.target;
  if (!field.classList.contains('invalid')) return;
  const valid = field.checkValidity() && (field.name !== 'name' || field.value.trim() !== '');
  if (valid) {
    field.classList.remove('invalid');
    field.removeAttribute('aria-invalid');
  }
});
choosePlan();
form.addEventListener('submit', e => {
  e.preventDefault();
  form.elements.name.value = form.elements.name.value.trim();
  let ok = true;
  [...form.elements].forEach(el => {
    if (!el.willValidate) return;
    const bad = !el.checkValidity();
    el.classList.toggle('invalid', bad);
    if (bad) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
    if (bad) ok = false;
  });
  if (!ok) {
    msg.className = 'form-msg full err';
    msg.textContent = '請確認紅框欄位；姓名不可空白，手機格式為 09 開頭共 10 碼。';
    form.querySelector('.invalid').focus();
    return;
  }
  msg.className = 'form-msg full ok';
  msg.textContent = plan.selectedIndex
    ? '已模擬選購 ' + plan.value + '，預計 ' + dateInput.value + ' 啟用。未收款，也未發送訊息。'
    : '已模擬預約 ' + dateInput.value + ' 的' + course.value + '。未實際送出，也不會寄送簡訊。';
});
submit.disabled = false;
