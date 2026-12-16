(() => {
  const byId = id => document.getElementById(id);
  const en = document.documentElement.lang === 'en';
  const t = (zh, english) => en ? english : zh;
  const menu = byId('site-menu');
  const toggle = document.querySelector('.menu-toggle');
  function setMenu(open) {
    menu.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.onclick = () => setMenu(!menu.classList.contains('open'));
  document.addEventListener('click',e => {
    if (!toggle.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('focusin',e => {
    if (!e.target.closest('.nav')) setMenu(false);
  });
  matchMedia('(max-width:1050px)').addEventListener('change',()=>setMenu(false));
  const floating = document.querySelector('.float-line');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { floating.hidden = entry.isIntersecting; }).observe(byId('contact'));
  }
  const email = document.querySelector('[data-track=email]');
  const base = email.getAttribute('href');
  const ctx = byId('context');
  function setContext(subject,body) {
    ctx.textContent = body;
    ctx.hidden = !body;
    email.href = base + (body ? '?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body) : '');
  }
  const demos = {cafe:'巷口森林咖啡',studio:'光合瑜珈',stay:'潮間小屋','rate-tracker':'匯率自動記錄'};
  const key = new URLSearchParams(location.search).get('demo');
  if (Object.hasOwn(demos,key)) setContext('作品詢問：'+demos[key], '我想了解類似「'+demos[key]+'」的專案。');
  const money = value => 'NT$'+value.toLocaleString('en-US');
  const site = byId('sitePlan'), plan = byId('socialPlan'), months = byId('months');
  const pages = byId('pages'), multi = byId('multi'), early = byId('early');
  const action = document.querySelector('[data-track=estimate_contact]');
  let quote = '';
  function update(){
    const website = Number(site.value);
    const social = Number(plan.value);
    months.disabled = !social;
    multi.disabled = pages.disabled = !website;
    early.closest('label').hidden = social !== 10000;
    if (social !== 10000) early.checked = false;
    const monthly = early.checked ? 8000 : social;
    const term = social ? Number(months.value) : 0;
    const discount = term === 6 && website > 0;
    const net = discount ? website * 9 / 10 : website;
    const extras = website ? Number(pages.value)*1500 + (multi.checked ? 3000 : 0) : 0;
    const total = net + extras + term * monthly;
    const lines = [];
    if (website) lines.push(site.selectedOptions[0].text + (discount ? t('（九折）',' (10% off)') : '')+' · '+money(net));
    if (website && +pages.value) lines.push(t('加頁','Extra pages')+' × '+pages.value+' · '+money(+pages.value*1500));
    if (website && multi.checked) lines.push(t('多語系','Multilingual')+' · '+money(3000));
    if (monthly) lines.push(plan.selectedOptions[0].text+' · '+money(monthly)+' × '+months.selectedOptions[0].text+' = '+money(term*monthly));
    if (early.checked) lines.push(t('早鳥名額與適用月份待確認','Early rate and duration subject to confirmation'));
    byId('total').textContent = total ? money(total) : t('請選擇服務','Choose a service');
    byId('breakdown').textContent = lines.join('\n');
    action.hidden = !total;
    quote = [t('我想詢問以下方案','I’d like to discuss these options'),...lines,t('預估總額 ','Estimate ')+money(total)].join('\n');
    if (ctx.dataset.estimate) setContext(t('方案詢問','Estimate inquiry'),total ? quote : '');
  }
  byId('estimate').addEventListener('change',update);
  action.addEventListener('click',()=>{ctx.dataset.estimate='1';setContext(t('方案詢問','Estimate inquiry'),quote);});
  update();
})();
