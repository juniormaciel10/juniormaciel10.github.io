// Projetos v5 (linha de dados; desenho em linha.js): rolagem nativa; tudo é função da posição da página.
// Sem este arquivo, a página fica completa e parada, com os vídeos com controles.
// Ganchos de QA: ?p=<0..1>, ?screenshot=1 (marca body#screenshot-ready e expõe __QA_TEXT_BOXES__), ?reducedMotion=1.
(() => {
  const q = new URLSearchParams(location.search);
  const root = document.documentElement;
  const shot = q.has('screenshot');
  const reduced = q.has('reducedMotion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const parado = reduced || shot;
  if (parado) root.classList.add('p4-mm');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t * t * (3 - 2 * t);
  const irPara = p => scrollTo({ top: clamp(p) * (root.scrollHeight - innerHeight), behavior: 'instant' });

  // Menu do celular
  const topo = document.querySelector('.topo');
  const toggle = document.querySelector('.menu-toggle');
  const menu = open => { topo.classList.toggle('aberto', open); toggle.setAttribute('aria-expanded', String(open)); toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu'); };
  toggle.addEventListener('click', () => menu(toggle.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { menu(false); toggle.focus(); } });
  addEventListener('resize', () => { if (innerWidth > 760) menu(false); });

  // Copiar e-mail
  const status = document.querySelector('[data-copy-status]');
  document.querySelectorAll('[data-copy-email]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copyEmail); status.textContent = 'E-mail copiado.'; }
    catch { status.textContent = 'O e-mail é ' + b.dataset.copyEmail + '.'; }
  }));

  // Vídeos: tocam sem som só quando aparecem; clique pausa e retoma
  if (!parado && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target;
      if (e.isIntersecting && e.intersectionRatio >= .35) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
    }), { threshold: [0, .35, .6] });
    document.querySelectorAll('.p4 video').forEach(v => {
      v.removeAttribute('controls');
      v.addEventListener('click', () => { if (v.paused) v.play().catch(() => {}); else v.pause(); });
      io.observe(v);
    });
  }

  // Revelações e contagens
  const contar = el => {
    const fim = +el.dataset.p4Conta, milhar = el.hasAttribute('data-p4-milhar'), t0 = performance.now();
    const fmt = n => milhar ? Math.round(n).toLocaleString('pt-BR') : String(Math.round(n));
    const passo = t => { const k = clamp((t - t0) / 1000); el.textContent = fmt(fim * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
  };
  const revelar = [...document.querySelectorAll('.plataforma, .projeto-texto, .projeto-midia, .seguir a, .numeros li')];
  if (!parado && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('visto');
      e.target.querySelectorAll('[data-p4-conta]').forEach(contar);
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    revelar.forEach((el, i) => { el.classList.add('p4-revelar'); if (el.matches('.numeros li')) el.style.transitionDelay = (i % 4) * 90 + 'ms'; io.observe(el); });
    if (location.hash) revelar.forEach(el => el.classList.add('visto'));
    addEventListener('hashchange', () => revelar.forEach(el => el.classList.add('visto')));
  }
  document.querySelectorAll('[data-p4-papeis] figure').forEach((f, i) => f.style.setProperty('--i', i));

  // Passos que acompanham a leitura
  function passos(fig, p) {
    if (fig.classList.contains('quadros')) {
      const imgs = [...fig.querySelectorAll('img')];
      const k = Math.min(imgs.length - 1, Math.floor(p * imgs.length));
      imgs.forEach((img, i) => img.classList.toggle('aceso', parado ? i === 0 : i === k));
      return;
    }
    if (fig.classList.contains('modelos')) {
      const z = parado ? 0 : clamp(1 - p / .45);
      fig.style.setProperty('--p4-zoom', (1 + z * .6).toFixed(3));
      fig.style.setProperty('--p4-outros', (1 - z).toFixed(3));
      return;
    }
    const itens = [...fig.querySelectorAll('li')];
    const n = parado ? itens.length : Math.max(1, Math.ceil(p * itens.length + .001));
    itens.forEach((li, i) => li.classList.toggle('aceso', i < n));
  }

  const abertura = document.querySelector('[data-p4-abertura]');
  const portais = [...document.querySelectorAll('[data-p4-portal]')].map(el => ({ el, planeta: el.querySelector('.portal-planeta'), texto: el.querySelector('.portal-texto') }));
  const projetos = [...document.querySelectorAll('.projeto')].map(el => ({ el, fig: el.querySelector('[data-p4-passos]') })).filter(x => x.fig);
  const abas = [...document.querySelectorAll('[data-p4-aba]')];
  const barra = document.querySelector('[data-p4-progresso]');
  const largo = matchMedia('(min-width: 1024px)');

  let frame = 0;
  function render() {
    frame = 0;
    const vh = innerHeight;
    const alto = topo.getBoundingClientRect().height;
    const linha = alto + (vh - alto) * .4;
    const max = root.scrollHeight - vh;
    if (barra) barra.parentElement.style.setProperty('--p4-prog', max > 0 ? clamp(scrollY / max).toFixed(4) : 0);

    if (!parado && abertura) root.style.setProperty('--p4-intro', clamp(scrollY / Math.max(1, abertura.offsetHeight)).toFixed(3));

    let atual = null;
    for (const a of abas) { const alvo = document.getElementById(a.dataset.p4Aba); if (alvo && alvo.getBoundingClientRect().top < linha) atual = a; }
    abas.forEach(a => a.classList.toggle('ativa', a === atual));
    if (atual && !shot) { const t = atual.parentElement, r = atual.getBoundingClientRect(), tr = t.getBoundingClientRect(); if (r.left < tr.left || r.right > tr.right) t.scrollLeft += r.left - tr.left - 20; }

    // portal: com a rolagem, a câmera chega perto do planeta e passa por ele; o título entra e sai
    for (const { el, planeta, texto } of portais) {
      if (parado || !planeta) continue;
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - (vh - alto));
      const p = largo.matches ? clamp((alto - r.top) / span) : clamp((vh - r.top) / (r.height + vh));
      const t = ease(p);
      planeta.style.setProperty('--p4-ps', (0.85 + t * 0.55).toFixed(3));
      planeta.style.setProperty('--p4-px', (-t * 14).toFixed(2) + 'vw');
      planeta.style.setProperty('--p4-py', ((.5 - t) * 18).toFixed(2) + 'vh');
      planeta.style.setProperty('--p4-pr', (-8 + t * 16).toFixed(2) + 'deg');
      planeta.style.setProperty('--p4-pb', (largo.matches ? clamp((t - .85) / .15) * 4 : 0).toFixed(1) + 'px');
      planeta.style.opacity = (largo.matches ? .9 - clamp((t - .88) / .12) * .5 : .6).toFixed(3);
      texto.style.setProperty('--p4-to', (largo.matches ? .25 + clamp(p / .12) * .75 : 1).toFixed(3));
      texto.style.setProperty('--p4-ty', ((1 - clamp(p / .12)) * 32 - clamp((p - .5) / .5) * 60).toFixed(1) + 'px');
    }

    for (const { el, fig } of projetos) {
      const r = el.getBoundingClientRect();
      const p = largo.matches ? clamp((linha - r.top) / Math.max(1, r.height - vh * .5)) : clamp((vh * .85 - fig.getBoundingClientRect().top) / (vh * .6));
      passos(fig, p);
    }
  }
  const pedir = () => { if (!frame) frame = requestAnimationFrame(render); };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  render();

  // QA de contraste (gancho da skill): caixas do texto que está de fato à vista
  function caixasDeTexto() {
    const out = [];
    for (const el of document.querySelectorAll('h1,h2,h3,h4,p,a,button,li,figcaption,strong,span,dt,dd,b,small')) {
      const nos = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
      if (!nos.length) continue;
      const cs = getComputedStyle(el);
      let op = 1; for (let c = el; c && c.nodeType === 1; c = c.parentElement) { const k = getComputedStyle(c); if (k.visibility === 'hidden' || k.display === 'none') { op = 0; break; } op *= +k.opacity; }
      if (op < .25) continue;
      for (const n of nos) {
        const rg = document.createRange(); rg.selectNodeContents(n);
        for (const b of rg.getClientRects()) {
          if (b.width < 4 || b.height < 4 || b.bottom <= 0 || b.top >= innerHeight || b.right <= 0 || b.left >= innerWidth) continue;
          const pts = [[b.left + 2, b.top + b.height / 2], [b.right - 2, b.top + b.height / 2], [b.left + b.width / 2, b.top + 2], [b.left + b.width / 2, b.bottom - 2]];
          if (!pts.every(([x, y]) => { const h = document.elementFromPoint(x, y); return h && (h === el || el.contains(h)); })) continue;
          const e = el.getBoundingClientRect(), fs = parseFloat(cs.fontSize), fx = fs * .6, fy = fs * .3;
          out.push({ label: el.tagName.toLowerCase() + ': ' + n.textContent.trim().slice(0, 32), color: cs.color, opacity: op, fontSize: fs, fontWeight: parseInt(cs.fontWeight, 10) || 400,
            x0: Math.max(0, Math.floor(Math.max(e.left, b.left - fx))), y0: Math.max(0, Math.floor(Math.max(e.top, b.top - fy))),
            x1: Math.min(innerWidth, Math.ceil(Math.min(e.right, b.right + fx))), y1: Math.min(innerHeight, Math.ceil(Math.min(e.bottom, b.bottom + fy))) });
        }
      }
    }
    return out;
  }

  if (shot) document.querySelectorAll('img[loading="lazy"]').forEach(i => { i.loading = 'eager'; });
  const pronto = Promise.all([document.fonts.ready, ...[...document.images].filter(i => shot || i.loading !== 'lazy').map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))]);
  if (q.has('p') && !shot) pronto.then(() => { irPara(parseFloat(q.get('p')) || 0); render(); });
  if (shot) {
    revelar.forEach(el => el.classList.add('visto'));
    pronto.then(() => new Promise(r => { let ultima = -1, iguais = 0; const t0 = performance.now();
      const ver = () => { const h = root.scrollHeight; iguais = h === ultima ? iguais + 1 : 0; ultima = h; if (iguais >= 4 || performance.now() - t0 > 6000) r(); else setTimeout(ver, 120); }; ver(); }))
      .then(() => {
        if (q.has('p')) irPara(parseFloat(q.get('p')) || 0);
        render();
        requestAnimationFrame(() => requestAnimationFrame(() => { Object.defineProperty(window, '__QA_TEXT_BOXES__', { get: caixasDeTexto, configurable: true }); document.body.id = 'screenshot-ready'; }));
      });
  }
})();
