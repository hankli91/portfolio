// Set only the portfolio's own GA4 web stream measurement ID here.
(() => {
  const id = '';
  const enabled = /^G-[A-Z0-9]+$/.test(id) && location.hostname === 'hankli91.github.io'
    && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1';
  if (!enabled) return;
  const english = document.documentElement.lang === 'en';
  const choiceKey = 'portfolio-analytics-consent';
  const dialog = document.createElement('dialog');
  const label = document.createElement('button');
  label.textContent = english ? 'Analytics settings' : '網站分析設定';
  const footer = document.querySelector('footer');
  if (footer) footer.append(label);
  document.body.append(dialog);
  dialog.style.cssText='color:#192b42;max-width:min(90vw,400px);border:0;border-radius:14px;padding:24px';
  dialog.textContent=english ? 'Allow Google Analytics to measure page visits and clicks? You can change this in the footer.' : '是否允許 Google Analytics 統計瀏覽與點擊？您可隨時從頁尾更改設定。';
  const allow = document.createElement('button'), decline = document.createElement('button');
  allow.textContent=english?'Allow':'允許';
  decline.textContent=english?'Decline':'拒絕';
  for (const button of [decline,allow,label]) button.style.cssText='margin:10px;padding:8px 14px;border-radius:10px;cursor:pointer;font:inherit;color:#142a49;background:#e8f0fe;border:none';
  dialog.append(document.createElement('br'),decline,allow);
  label.onclick=()=>dialog.showModal();
  function start(){
    window['ga-disable-'+id]=false;
    if (window.gtag) return;
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){window.dataLayer.push(arguments)};
    const script=document.createElement('script');
    script.src='https://www.googletagmanager.com/gtag/js?id='+id;
    script.async=true;
    document.head.append(script);
    window.gtag('js',new Date());
    window.gtag('config',id,{page_location:location.origin+location.pathname,allow_google_signals:false,allow_ad_personalization_signals:false});
    document.addEventListener('click',e=>{
      const a=e.target.closest('a');
      if (!a || window['ga-disable-'+id]) return;
      const target=a.dataset.track || (a.matches('.work') ? 'work' : a.hash==='#contact' ? 'consult' : '');
      if (!target) return;
      const source=new URLSearchParams(location.search).get('demo');
      const demo=['stay','cafe','studio','rate-tracker'].includes(source)?source:'direct';
      const destination=target==='work'?a.pathname:target;
      window.gtag('event',target==='work'?'portfolio_view':'contact_click',{destination,demo,language:document.documentElement.lang});
    });
  }
  function choose(yes){
    try{localStorage.setItem(choiceKey,yes?'yes':'no')}catch{}
    dialog.close();
    if(yes) start();
    else window['ga-disable-'+id]=true;
  }
  allow.onclick=()=>choose(true);
  decline.onclick=()=>choose(false);
  let choice;
  try{choice=localStorage.getItem(choiceKey)}catch{}
  if(choice==='yes') start();
  else if(!choice) dialog.showModal();
})();
