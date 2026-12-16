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

document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && nav.classList.contains('open')){burger.click();burger.focus()}
});
const form = document.getElementById('bookingForm');
const msg = form.querySelector('.form-msg');
const dateInput = form.elements.date;
const now = new Date();
dateInput.min = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const plan = form.elements.plan;
const submit = form.querySelector('button');
const course = form.elements.class;
function choosePlan(){
  const card = plan.selectedIndex > 0;
  submit.textContent = card ? '模擬購買' : '模擬預約';
  document.querySelector('#booking h2').textContent = card ? '選購課卡' : '預約體驗';
  document.getElementById('dateLabel').textContent = card ? '希望啟用日期' : '希望日期';
  course.disabled = card;
  course.closest('label').hidden = card;
  msg.textContent = '';
}
document.querySelectorAll('a[href="#booking"]').forEach(a=>a.addEventListener('click',()=>{
  const cards=Array.from(document.querySelectorAll('#pricing .plan'));
  plan.selectedIndex=Math.max(0,cards.indexOf(a.closest('.plan')));
  choosePlan();
}));
plan.addEventListener('change',choosePlan);
form.addEventListener('input',()=>msg.textContent='');
choosePlan();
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
  msg.textContent = plan.selectedIndex
    ? '已模擬選購 '+plan.value+'，預計 '+dateInput.value+' 啟用。未收款，也未發送訊息。'
    : '已模擬預約 '+dateInput.value+' 的'+course.value+'。未實際送出，也不會寄送簡訊。';
});
submit.disabled = false;
