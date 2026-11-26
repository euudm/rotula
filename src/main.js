import '@fontsource/dela-gothic-one/latin-400.css';
import '@fontsource-variable/schibsted-grotesk';
import '@fontsource/red-hat-mono/latin-400.css';
import '@fontsource/red-hat-mono/latin-700.css';
import delaUrl from '@fontsource/dela-gothic-one/files/dela-gothic-one-latin-400-normal.woff2?url';
import monoUrl from '@fontsource/red-hat-mono/files/red-hat-mono-latin-700-normal.woff2?url';
import './style.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { svgMarca, arteProduto, svgCaixaFallback } from './desenhos.js';
import { LOJA, LINHAS, FILTROS, PRODUTOS, PREVENDA, IMPORTADOS, SERVICOS, PLANOS, CARTAS_MESA, CARTAS_SUAS, POSES } from './data/conteudo.js';
import { montarRestauro } from './modules/restauro.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const faixa = (p, a, b) => clamp01((p - a) / (b - a));
const reais = (v) => `R$ ${v.toLocaleString('pt-BR')}`;

const mmCel = matchMedia('(max-width: 900px)');
const toque = matchMedia('(pointer: coarse)').matches;
const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const leve = mmCel.matches || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;

$$('.js-marca').forEach((e) => { e.innerHTML = svgMarca(); });

// ---------- WhatsApp sem número (loja fictícia): abre com a mensagem pronta e a pessoa escolhe o contato ----------
const zap = (msg) => `https://wa.me/?text=${encodeURIComponent(msg)}`;
const MSGS = {
  geral: 'Oi, Rótula! Vi o site e queria falar com a loja.',
  importado: 'Oi, Rótula! Quero encomendar uma peça de fora. Vou mandar o link ou a foto.',
  restauro: 'Oi, Rótula! Quero um orçamento de restauro. Vou mandar a foto do boneco.',
  troca: 'Oi, Rótula! Vou na mesa de troca deste sábado.',
};
const ligarZap = (root = document) => $$('.js-zap', root).forEach((a) => {
  if (MSGS[a.dataset.msg]) a.href = zap(MSGS[a.dataset.msg]);
});

// ---------- rolagem suave (só desktop com mouse) ----------
let lenis = null;
if (!toque && !reduzido) {
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
  window.__lenis = lenis; // usado nos testes com Playwright
}
const rolarPara = (alvo) => {
  if (lenis) lenis.scrollTo(alvo, { duration: 1.6 });
  else {
    const y = typeof alvo === 'number' ? alvo : alvo.getBoundingClientRect().top + scrollY;
    scrollTo({ top: y, behavior: reduzido ? 'auto' : 'smooth' });
  }
};

// ---------- navegação ----------
const SECOES = [['ganchos', 'Ganchos'], ['pre-venda', 'Pré-venda'], ['importados', 'Importados'], ['restauro', 'Restauro'], ['clube', 'Clube'], ['troca', 'Troca'], ['visita', 'Visita']];
$$('.js-secoes').forEach((ol) => { ol.innerHTML = SECOES.map(([id, nome]) => `<li><a href="#${id}">${nome}</a></li>`).join(''); });
const gaveta = $('#gaveta'), btMenu = $('.topo-menu'), topo = $('.topo');
const abrirGaveta = (abre) => {
  gaveta.hidden = !abre;
  btMenu.setAttribute('aria-expanded', String(abre));
  btMenu.textContent = abre ? 'Fechar' : 'Menu';
  topo.classList.toggle('solido', abre || scrollY > $('.jornada').offsetHeight - innerHeight);
  if (abre) lenis?.stop(); else lenis?.start();
};
btMenu.addEventListener('click', () => abrirGaveta(gaveta.hidden));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !gaveta.hidden) { abrirGaveta(false); btMenu.focus(); } });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href');
  const alvo = id.length > 1 && $(id);
  if (!alvo) return;
  e.preventDefault();
  if (!gaveta.hidden) abrirGaveta(false);
  rolarPara(alvo.id === 'inicio' ? 0 : alvo);
});
SECOES.forEach(([id]) => {
  ScrollTrigger.create({
    trigger: `#${id}`, start: 'top 50%', end: 'bottom 50%',
    onToggle: (s) => $$(`.topo-nav a[href="#${id}"]`).forEach((a) => a.setAttribute('aria-current', String(s.isActive))),
  });
});

// ---------- WebGL? ----------
function temWebGL() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; }
}
const comGL = temWebGL() && !new URLSearchParams(location.search).has('lite');
const semGL = () => {
  document.body.classList.add('sem-webgl');
  $('.fallback').innerHTML = svgCaixaFallback();
};
if (!comGL) semGL();

const fontes = Promise.race([
  Promise.all([
    document.fonts.load("400 60px 'Dela Gothic One'"),
    document.fonts.load("700 14px 'Red Hat Mono'"),
    document.fonts.load("400 14px 'Red Hat Mono'"),
    document.fonts.load("400 16px 'Schibsted Grotesk Variable'"),
    document.fonts.load("700 16px 'Schibsted Grotesk Variable'"),
  ]),
  new Promise((ok) => setTimeout(ok, 3500)),
]);

// ---------- cena 3D (Three.js só chega por import dinâmico) ----------
let cena = null;
const urlAbs = (u) => new URL(u, location.href).href;
const cenaPronta = comGL
  ? fontes.then(() => import('./three/vitrine.js'))
    .then(({ criarVitrine }) => criarVitrine($('#cena'), {
      leve,
      fontes: [{ familia: 'RotulaDisplay', url: urlAbs(delaUrl), peso: 400 }, { familia: 'RotulaMono', url: urlAbs(monoUrl), peso: 700 }],
    }))
    .then((c) => { cena = c; })
    .catch((err) => { console.warn('[rotula] 3D indisponível', err); semGL(); ScrollTrigger.refresh(); })
  : Promise.resolve();

// ---------- loader ----------
const loader = $('#loader');
gsap.set('.titulo-hero .linha > span', { yPercent: 112 });
gsap.set(['.batida-intro .eyebrow', '.hero-sub', '.rolar', '.topo', '.hud'], { opacity: 0, y: 18 });
Promise.all([fontes, cenaPronta, new Promise((ok) => setTimeout(ok, 1100))]).then(abrir);
setTimeout(abrir, 12000);

let aberto = false;
function abrir() {
  if (aberto) return;
  aberto = true;
  const tl = gsap.timeline({ onComplete: () => { loader.remove(); lenis?.start(); ScrollTrigger.refresh(); } });
  tl.to('#loader > *', { opacity: 0, y: -12, duration: 0.4, ease: 'power2.in', stagger: 0.05 }, 0)
    .to(loader, { opacity: 0, duration: 0.6, ease: 'power2.out' }, 0.3)
    .to('.titulo-hero .linha > span', { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1 }, 0.45)
    .to(['.batida-intro .eyebrow', '.hero-sub', '.rolar', '.topo', '.hud'], { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.07, clearProps: 'transform' }, 0.7);
}

// ---------- hero ----------
let pScroll = 0;
const jornada = $('.jornada');
ScrollTrigger.create({
  trigger: jornada, start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => { pScroll = s.progress; if (cena) cena.progresso = s.progress; },
  onLeave: () => topo.classList.add('solido'),
  onEnterBack: () => { if (gaveta.hidden) topo.classList.remove('solido'); },
});
if (comGL) {
  new IntersectionObserver(([en]) => { if (cena) cena.ativo = en.isIntersecting; }).observe(jornada);
  cenaPronta.then(() => { if (cena) cena.progresso = pScroll; });
}

const batidas = [
  { el: $('.batida-intro'), i: [-1, 0], o: [0.03, 0.06] },
  { el: $('[data-b="1"]'), i: [0.065, 0.085], o: [0.175, 0.195] },
  { el: $('[data-b="2"]'), i: [0.205, 0.225], o: [0.305, 0.325] },
  { el: $('.cartao-pose'), i: [0.33, 0.35], o: [0.9, 0.92], fixo: true },
  { el: $('[data-b="3"]'), i: [0.925, 0.95], o: [2, 3] },
];
const cpN = $('#cp-n'), cpNome = $('#cp-nome'), cpDesc = $('#cp-desc'), cartao = $('.cartao-pose');
const hud = $('.hud'), hudN = $('#hud-n'), hudNome = $('#hud-nome'), hudReg = $('#hud-reg');
const tituloFinal = $('[data-b="3"] .reg');
let ultimoP = -1, ultimaPose = -1, ultimoClique = -1, ultimoReg = '', piscaHud = 0;

gsap.ticker.add(() => {
  if (!comGL) return;
  const p = cena ? cena.progresso : pScroll;
  const est = cena?.estado;
  if (est) {
    if (est.pose !== ultimaPose) {
      ultimaPose = est.pose;
      const ps = POSES[est.pose];
      cpN.textContent = ps.n; cpNome.textContent = ps.nome; cpDesc.textContent = ps.d;
      cartao.classList.remove('nova'); void cartao.offsetWidth; cartao.classList.add('nova');
    }
    if (est.cliques !== ultimoClique) {
      ultimoClique = est.cliques;
      hudN.textContent = String(est.juntaN).padStart(2, '0');
      hudNome.textContent = est.junta || 'sem junta';
      hud.classList.add('clicou');
      clearTimeout(piscaHud);
      piscaHud = setTimeout(() => hud.classList.remove('clicou'), 160);
    }
    const r = est.registro.toFixed(2).replace('.', ',');
    if (r !== ultimoReg) { ultimoReg = r; hudReg.textContent = r; }
  }
  if (Math.abs(p - ultimoP) < 0.0002) return;
  ultimoP = p;
  const cel = mmCel.matches;
  batidas.forEach(({ el, i, o, fixo }) => {
    const a = faixa(p, i[0], i[1]), b = faixa(p, o[0], o[1]);
    const op = a * (1 - b);
    el.style.opacity = op;
    el.style.visibility = op < 0.01 ? 'hidden' : 'visible';
    const y = (1 - a) * 26 - b * 26;
    el.style.transform = fixo || cel ? `translate3d(0, ${y}px, 0)` : `translate3d(0, calc(-50% + ${y}px), 0)`;
  });
  tituloFinal.classList.toggle('assentou', p > 0.955);
});

// ---------- títulos: o registro assenta quando entram ----------
$$('.secao .reg').forEach((el) => {
  if (reduzido) { el.classList.add('assentou'); return; }
  ScrollTrigger.create({ trigger: el, start: 'top 82%', once: true, onEnter: () => setTimeout(() => el.classList.add('assentou'), 120) });
});

// ---------- 01 parede de ganchos ----------
const COR_LINHA = { mormaco: 'var(--laranja)', ferrugem: 'var(--ambar)', quintal: '#8fb3a0' };
const parede = $('#parede'), filtrosEl = $('#filtros');
parede.innerHTML = PRODUTOS.map((p) => `
  <li class="gancho" data-cat="${p.cat}">
    <article class="cartela" style="--cor:${COR_LINHA[p.linha]}">
      <div class="cart-topo"><span class="cart-furo" aria-hidden="true"></span><span class="cart-linha">${LINHAS[p.linha].nome}</span></div>
      <div class="bolha">${arteProduto(p.arte)}</div>
      <div class="cart-info">
        <p class="cart-casa">${LINHAS[p.linha].casa}</p>
        <h3 class="cart-nome">${p.nome}</h3>
        <p class="cart-det">${p.det}</p>
        <div class="cart-pe">
          <p class="preco"><small>R$</small>${p.preco.toLocaleString('pt-BR')}</p>
          <a class="reservar" href="${zap(`Oi, Rótula! Quero reservar: ${p.nome} (${reais(p.preco)}).`)}" target="_blank" rel="noopener">Reservar</a>
        </div>
      </div>
      ${p.selo ? `<span class="selo-cart">${p.selo}</span>` : ''}
    </article>
  </li>`).join('');
filtrosEl.innerHTML = FILTROS.map(([id, nome], i) => `<button class="filtro" type="button" data-f="${id}" aria-pressed="${i === 0}">${nome}</button>`).join('');
const ganchos = $$('.gancho', parede);
let filtroAtual = 'todos';
filtrosEl.addEventListener('click', (e) => {
  const b = e.target.closest('.filtro');
  if (!b || b.dataset.f === filtroAtual) return;
  filtroAtual = b.dataset.f;
  $$('.filtro', filtrosEl).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  const mostrar = ganchos.filter((el) => filtroAtual === 'todos' || el.dataset.cat === filtroAtual);
  gsap.to(ganchos, {
    opacity: 0, y: -10, duration: 0.18, ease: 'power2.in',
    onComplete: () => {
      ganchos.forEach((el) => { el.hidden = !mostrar.includes(el); });
      gsap.fromTo(mostrar, { opacity: 0, y: -24 }, { opacity: 1, y: 0, duration: 0.6, ease: 'back.out(2)', stagger: 0.05, clearProps: 'transform' });
      // cartela nova entra balançando
      fis.forEach((f, i) => { if (!f.li.hidden) f.v += (i % 2 ? -1 : 1) * 140; });
      ScrollTrigger.refresh();
    },
  });
});

// as cartelas balançam como pêndulo: rolagem e mouse dão o empurrão
const fis = ganchos.map((li, i) => ({ li, el: $('.cartela', li), a: 0, v: 0, k: 0.7 + ((i * 37) % 10) / 16, parada: true }));
let paredeVisivel = false, ultimoY = scrollY;
new IntersectionObserver(([en]) => { paredeVisivel = en.isIntersecting; ultimoY = scrollY; }).observe(parede);
fis.forEach((f) => {
  f.el.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = f.el.getBoundingClientRect();
    f.v += (e.clientX < r.left + r.width / 2 ? 1 : -1) * 120;
  });
  f.el.addEventListener('click', (e) => { if (!e.target.closest('a')) f.v += 160; });
});
if (!reduzido) {
  gsap.ticker.add((t, dtms) => {
    if (!paredeVisivel) return;
    const dt = Math.min(0.05, dtms / 1000) || 0.016;
    const vel = (scrollY - ultimoY) / dt;
    ultimoY = scrollY;
    const imp = Math.max(-2600, Math.min(2600, vel)) * 0.05;
    fis.forEach((f) => {
      f.v += (-70 * f.a - 5 * f.v) * dt + imp * f.k * dt * 2;
      f.a += f.v * dt;
      f.a = Math.max(-14, Math.min(14, f.a));
      const parado = Math.abs(f.a) < 0.02 && Math.abs(f.v) < 0.05;
      if (parado && f.parada) return;
      f.parada = parado;
      f.el.style.transform = parado ? '' : `rotate(${f.a.toFixed(2)}deg)`;
    });
  });
}

// ---------- 02 pré-venda ----------
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const hoje = new Date();
$('#tickets').innerHTML = PREVENDA.map((t) => {
  const dias = Math.max(1, Math.round((t.chega - hoje) / 864e5));
  const prox = t.reservado + 1;
  return `<li class="ticket">
    <div class="tk-canhoto">
      <span class="tk-rot">seu número</span>
      <span class="tk-num reg" data-t="${prox}">${prox}</span>
      <span class="tk-rot">de ${t.lote}</span>
    </div>
    <div class="tk-corpo">
      <div class="tk-arte">${arteProduto(t.arte)}</div>
      <div>
        <h3 class="tk-nome">${t.nome}</h3>
        <p class="tk-linha">${LINHAS[t.linha].nome} · ${LINHAS[t.linha].casa}</p>
        <p class="tk-dados"><span>Sinal <b>${reais(t.sinal)}</b></span><span>Total <b>${reais(t.preco)}</b></span><span>Restam <b>${t.lote - t.reservado}</b></span></p>
        <div class="tk-barra" role="img" aria-label="${t.reservado} de ${t.lote} reservados"><i data-v="${t.reservado / t.lote}"></i></div>
      </div>
      <div class="tk-acao">
        <p class="tk-dias">${dias}<small>dias pra chegar · ${MESES[t.chega.getMonth()]}/${t.chega.getFullYear()}</small></p>
        <a class="botao" href="${zap(`Oi, Rótula! Quero garantir o Nº ${prox} da pré-venda: ${t.nome}.`)}" target="_blank" rel="noopener">Garantir o número</a>
      </div>
    </div>
  </li>`;
}).join('');
$$('.tk-barra i').forEach((el) => {
  gsap.to(el, { scaleX: +el.dataset.v, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
});
$$('.tk-num.reg').forEach((el) => {
  if (reduzido) { el.classList.add('assentou'); return; }
  ScrollTrigger.create({ trigger: el, start: 'top 80%', once: true, onEnter: () => setTimeout(() => el.classList.add('assentou'), 300) });
});

// ---------- 03 importados ----------
$('#passos').innerHTML = IMPORTADOS.map((p) => `<li class="passo"><span class="passo-n">${p.n}</span><div><h3>${p.t}</h3><p>${p.d}</p></div></li>`).join('');
const rota = $('#rota-feita'), pacote = $('#pacote'), L = rota.getTotalLength();
rota.style.strokeDasharray = `${L}`;
rota.style.strokeDashoffset = `${L}`;
const passosEl = $$('.passo'), pontos = $$('.rota-ponto'), carimbos = $$('.carimbo');
const marcos = [0.02, 0.5, 0.97];
const posRota = (t) => {
  const pt = rota.getPointAtLength(L * t);
  pacote.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
  rota.style.strokeDashoffset = `${L * (1 - t)}`;
  marcos.forEach((m, i) => { const ok = t >= m; pontos[i].classList.toggle('ok', ok); carimbos[i].classList.toggle('ok', ok); });
  const ativo = Math.min(passosEl.length - 1, Math.floor(t * passosEl.length * 0.999));
  passosEl.forEach((el, i) => el.classList.toggle('ativo', i <= ativo && t > 0));
};
posRota(0);
ScrollTrigger.create({
  trigger: '.importados', start: 'top 60%', end: 'bottom 70%', scrub: reduzido ? false : 0.6,
  onUpdate: (s) => posRota(s.progress),
  onLeave: () => posRota(1),
});

// ---------- 04 restauro ----------
$('#servicos').innerHTML = SERVICOS.map((s) => `<li><h3>${s.t}</h3><span class="sv-preco">${s.p}</span><p>${s.d}</p></li>`).join('');
montarRestauro($('#restauro'), { reduzido });

// ---------- 05 clube ----------
$('#planos').innerHTML = PLANOS.map((p) => `
  <li class="plano${p.destaque ? ' destaque' : ''}">
    <div class="plano-topo"><span class="plano-nome">${p.nome}</span><span class="plano-rot">${p.destaque ? 'o mais pedido' : 'plano'}</span></div>
    <p class="plano-preco"><small>R$ </small>${p.preco}<span>/mês</span></p>
    <ul>${p.itens.map((i) => `<li>${i}</li>`).join('')}</ul>
    <a class="botao" href="${zap(`Oi, Rótula! Quero assinar o clube no plano ${p.nome} (${reais(p.preco)} por mês).`)}" target="_blank" rel="noopener">Assinar ${p.nome}</a>
  </li>`).join('');
const cx = $('.cx-cena');
if (reduzido) {
  gsap.set(cx, { '--y1': '60px', '--y2': '50px', '--y3': '64px', '--ae': '90deg', '--ad': '90deg', '--af': '90deg', '--at': '-90deg', '--fita': 1, '--etq': 1 });
} else {
  gsap.timeline({ scrollTrigger: { trigger: '.clube-palco', start: 'top 78%', end: 'bottom 40%', scrub: 0.7 } })
    .fromTo(cx, { rotateY: -48 }, { rotateY: -22, duration: 1, ease: 'none' }, 0)
    .to(cx, { '--y1': '60px', duration: 0.16, ease: 'bounce.out' }, 0.1)
    .to(cx, { '--y2': '50px', duration: 0.16, ease: 'bounce.out' }, 0.18)
    .to(cx, { '--y3': '64px', duration: 0.16, ease: 'bounce.out' }, 0.26)
    .to(cx, { '--ae': '90deg', duration: 0.14, ease: 'power2.inOut' }, 0.42)
    .to(cx, { '--ad': '90deg', duration: 0.14, ease: 'power2.inOut' }, 0.47)
    .to(cx, { '--at': '-90deg', duration: 0.14, ease: 'power2.inOut' }, 0.56)
    .to(cx, { '--af': '90deg', duration: 0.14, ease: 'power2.inOut' }, 0.62)
    .to(cx, { '--fita': 1, duration: 0.14, ease: 'power1.inOut' }, 0.76)
    .to(cx, { '--etq': 1, duration: 0.08, ease: 'back.out(3)' }, 0.92);
}

// ---------- 06 mesa de troca ----------
const COR_CARTA = { mormaco: '#ffd9c6', ferrugem: '#f6e3b0', quintal: '#d3e3da' };
const htmlCarta = (c) => `<li><button type="button" class="carta" data-id="${c.id}" data-nome="${c.nome}" aria-pressed="false" style="--cor:${COR_CARTA[c.linha]}">
    <span class="ct-raro" aria-label="raridade ${c.raro} de 3">${'<b></b>'.repeat(c.raro)}</span>
    <span class="ct-arte">${arteProduto(c.arte)}</span>
    <span class="ct-nome">${c.nome}</span>
    <span class="ct-linha">${LINHAS[c.linha].nome}</span>
    <span class="ct-stats"><span>força<i style="--v:${c.s[0]}"></i></span><span>pose<i style="--v:${c.s[1]}"></i></span><span>brilho<i style="--v:${c.s[2]}"></i></span></span>
  </button></li>`;
const mesaEl = $('#mesa'), suaEl = $('#sua'), status = $('#mesa-status'), btTrocar = $('#trocar');
mesaEl.innerHTML = CARTAS_MESA.map(htmlCarta).join('');
suaEl.innerHTML = CARTAS_SUAS.map(htmlCarta).join('');
const sel = { mesa: null, sua: null };
const atualizarMesa = () => {
  btTrocar.disabled = !(sel.mesa && sel.sua);
  if (sel.mesa && sel.sua) status.textContent = `${sel.sua.dataset.nome} da sua pilha por ${sel.mesa.dataset.nome} da mesa?`;
  else if (sel.mesa) status.textContent = `${sel.mesa.dataset.nome} na mira. Agora escolhe uma da sua pilha.`;
  else if (sel.sua) status.textContent = `Você oferece ${sel.sua.dataset.nome}. Agora escolhe uma da mesa.`;
  else status.textContent = 'Escolhe uma carta da mesa e uma da sua pilha.';
};
$('.mesa').addEventListener('click', (e) => {
  const c = e.target.closest('.carta');
  if (!c) return;
  const lado = c.closest('.cartas').dataset.lado;
  if (sel[lado] === c) { c.setAttribute('aria-pressed', 'false'); sel[lado] = null; }
  else { sel[lado]?.setAttribute('aria-pressed', 'false'); c.setAttribute('aria-pressed', 'true'); sel[lado] = c; }
  atualizarMesa();
});
btTrocar.addEventListener('click', () => {
  const a = sel.mesa, b = sel.sua;
  if (!a || !b) return;
  const la = a.parentNode, lb = b.parentNode;
  const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
  [a, b].forEach((c) => { c.classList.add('voando'); c.setAttribute('aria-pressed', 'false'); });
  lb.appendChild(a); la.appendChild(b);
  const ra2 = a.getBoundingClientRect(), rb2 = b.getBoundingClientRect();
  const voo = (el, de, para, giro) => gsap.fromTo(el, { x: de.left - para.left, y: de.top - para.top, rotate: giro },
    { x: 0, y: 0, rotate: 0, duration: reduzido ? 0.01 : 0.9, ease: 'expo.inOut', clearProps: 'transform', onComplete: () => el.classList.remove('voando') });
  voo(a, ra, ra2, -10); voo(b, rb, rb2, 8);
  status.textContent = `Troca fechada: ${a.dataset.nome} foi pra sua pilha e ${b.dataset.nome} ficou na mesa.`;
  sel.mesa = sel.sua = null;
  btTrocar.disabled = true;
  const selo = document.createElement('span');
  selo.className = 'selo-troca';
  selo.textContent = 'TROCA FECHADA';
  $('.mesa-meio').appendChild(selo);
  gsap.timeline({ onComplete: () => selo.remove() })
    .fromTo(selo, { opacity: 0, scale: 1.8 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(2.5)', delay: 0.55 })
    .to(selo, { opacity: 0, duration: 0.5, delay: 1.4 });
});

// ---------- 07 visita ----------
$('#recibo').innerHTML = [
  ['Endereço', `${LOJA.rua}, ${LOJA.bairro}`],
  ['Como chegar', 'Duas quadras da estação Peltre'],
  ...LOJA.horario,
  ['Estacionamento', 'Bicicletário na porta'],
].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');

ligarZap();
