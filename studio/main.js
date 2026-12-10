const nav = document.querySelector('.nav');
const burger = document.querySelector('.burger');
burger.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
});
document.querySelectorAll('#menu a').forEach(a => a.addEventListener('click', () => {
  nav.classList.remove('open');
  burger.setAttribute('aria-expanded', false);
}));

document.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach(t => {
    const on = t === tab;
    t.classList.toggle('active', on);
    t.setAttribute('aria-selected', on);
  });
  document.querySelectorAll('.schedule').forEach(p => { p.hidden = p.dataset.panel !== tab.dataset.day; });
}));

const form = document.getElementById('bookingForm');
const msg = form.querySelector('.form-msg');
const dateInput = form.elements.date;
const now = new Date();
dateInput.min = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
form.addEventListener('submit', e => {
  e.preventDefault();
  let ok = true;
  [...form.elements].forEach(el => {
    if (!el.willValidate) return;
    const bad = !el.checkValidity();
    el.classList.toggle('invalid', bad);
    if (bad) ok = false;
  });
  if (!ok) {
    msg.className = 'form-msg full err';
    msg.textContent = '請確認紅框欄位，手機格式為 09 開頭共 10 碼。';
    return;
  }
  msg.className = 'form-msg full ok';
  msg.textContent = `${form.elements.name.value} 您好，已收到 ${dateInput.value} 的${form.elements.class.value}預約，我們會以簡訊確認。（示範）`;
  form.reset();
});
