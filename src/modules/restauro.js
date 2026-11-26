// Bancada de restauro: arrasta o pincel e a pintura original volta por cima da gasta.
// O desenho pesado vem do worker; aqui só recortamos círculos do "pintado" sobre o canvas visível.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import RestauroWorker from './restauro.worker.js?worker';

const S = 640, G = 24;

async function gerar() {
  if (typeof OffscreenCanvas !== 'undefined' && 'transferToImageBitmap' in OffscreenCanvas.prototype) {
    try {
      return await new Promise((ok, erro) => {
        const w = new RestauroWorker();
        w.onmessage = (e) => { w.terminate(); ok(e.data); };
        w.onerror = (e) => { w.terminate(); erro(e); };
        w.postMessage({ S, G });
      });
    } catch (e) { console.warn('[rotula] worker da bancada falhou', e); }
  }
  const m = await import('./restauro.desenho.js');
  const novo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const pintado = m.desenharBusto(novo, S);
  return { pintado, gasto: m.desenharGasto(novo, pintado, S), grade: m.gradeSilhueta(novo, S, G) };
}

export function montarRestauro(raiz, { reduzido = false } = {}) {
  const tela = raiz.querySelector('.banc-tela');
  const ctx = tela.getContext('2d', { willReadFrequently: true }); // em CPU: recebe putImageData sem subir pra GPU
  tela.width = S; tela.height = S;
  const pctEl = raiz.querySelector('.banc-pct'), barra = raiz.querySelector('.banc-barra i');
  const pincel = raiz.querySelector('.banc-pincel');
  let pintado = null, gasto = null, alvo = null, pronto = false, querDemo = false, demoFeita = false;
  const feitas = new Uint8Array(G * G);
  let total = 1, cobertas = 0;
  const raio = () => S * 0.075;

  function atualizar() {
    const v = Math.min(100, Math.round((cobertas / total) * 100));
    pctEl.textContent = `${v}%`;
    barra.style.transform = `scaleX(${v / 100})`;
    raiz.classList.toggle('restaurado', v >= 96);
  }
  function pintar(x, y, r = raio()) {
    if (!pronto) return;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(pintado, 0, 0);
    ctx.restore();
    const c = S / G;
    for (let j = Math.max(0, Math.floor((y - r) / c)); j <= Math.min(G - 1, Math.floor((y + r) / c)); j++) {
      for (let i = Math.max(0, Math.floor((x - r) / c)); i <= Math.min(G - 1, Math.floor((x + r) / c)); i++) {
        const k = j * G + i;
        if (!alvo[k] || feitas[k]) continue;
        if (Math.hypot((i + 0.5) * c - x, (j + 0.5) * c - y) <= r) { feitas[k] = 1; cobertas++; }
      }
    }
    atualizar();
  }
  let ultimo = null;
  function traco(x, y) {
    if (ultimo) {
      const dx = x - ultimo.x, dy = y - ultimo.y, dist = Math.hypot(dx, dy);
      const n = Math.max(1, Math.ceil(dist / (raio() * 0.35)));
      for (let i = 1; i <= n; i++) pintar(ultimo.x + (dx * i) / n, ultimo.y + (dy * i) / n);
    } else pintar(x, y);
    ultimo = { x, y };
  }
  function resetar() {
    if (!pronto) return;
    ctx.drawImage(gasto, 0, 0);
    feitas.fill(0); cobertas = 0;
    atualizar();
  }
  // passadas de pincel em zigue-zague (demo e "restaurar tudo")
  function passadas(linhas, dur, de = 0.18, ate = 0.98) {
    const pts = [];
    for (let i = 0; i < linhas; i++) {
      const y = S * (de + ((ate - de) * i) / Math.max(1, linhas - 1));
      const a = [S * 0.18, y], b = [S * 0.82, y + S * 0.03];
      if (i % 2) pts.push(b, a); else pts.push(a, b);
    }
    const o = { t: 0 };
    ultimo = null;
    return gsap.to(o, {
      t: pts.length - 1, duration: dur, ease: 'none',
      onUpdate: () => {
        const i = Math.min(pts.length - 2, Math.floor(o.t)), f = o.t - i;
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
        traco(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f);
      },
      onComplete: () => { ultimo = null; },
    });
  }

  const pos = (e) => {
    const r = tela.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * S, ((e.clientY - r.top) / r.height) * S, e.clientX - r.left, e.clientY - r.top];
  };
  let arrastando = false;
  tela.addEventListener('pointerdown', (e) => {
    arrastando = true; ultimo = null;
    const [x, y] = pos(e);
    traco(x, y);
  });
  tela.addEventListener('pointermove', (e) => {
    const [x, y, px, py] = pos(e);
    if (e.pointerType === 'mouse') pincel.style.transform = `translate3d(${px}px, ${py}px, 0)`;
    if (arrastando) traco(x, y);
  });
  const soltar = () => { arrastando = false; ultimo = null; };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => tela.addEventListener(ev, soltar));
  tela.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') raiz.classList.add('com-pincel'); });
  tela.addEventListener('pointerleave', () => raiz.classList.remove('com-pincel'));

  raiz.querySelector('[data-acao="antes"]').addEventListener('click', resetar);
  raiz.querySelector('[data-acao="tudo"]').addEventListener('click', () => {
    if (reduzido) { ctx.drawImage(pintado, 0, 0); alvo.forEach((v, k) => { if (v && !feitas[k]) { feitas[k] = 1; cobertas++; } }); atualizar(); return; }
    passadas(9, 1.8, 0.05, 0.98);
  });

  const demo = () => {
    if (demoFeita || !pronto) return;
    demoFeita = true;
    if (!reduzido) passadas(3, 1.6, 0.22, 0.46);
  };
  ScrollTrigger.create({ trigger: tela, start: 'top 65%', once: true, onEnter: () => { querDemo = true; demo(); } });

  // gera a arte quando a bancada se aproxima da tela (fora do caminho do hero)
  const io = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return;
    io.disconnect();
    const ocioso = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 600 }) : setTimeout(fn, 60));
    gerar().then((r) => {
      // do worker vêm pixels. A tela visível recebe o "gasto" direto; o "pintado" vira um canvas
      // escondido (em CPU) num momento ocioso, pra não somar tudo na mesma tarefa
      if (r.gasto.length) ctx.putImageData(new ImageData(new Uint8ClampedArray(r.gasto.buffer), S, S), 0, 0);
      else ctx.drawImage(r.gasto, 0, 0);
      gasto = tela;
      alvo = r.grade;
      total = Math.max(1, alvo.reduce((s, v) => s + v, 0));
      atualizar();
      ocioso(() => {
        if (r.pintado.length) {
          const c = document.createElement('canvas'); c.width = S; c.height = S;
          c.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(new Uint8ClampedArray(r.pintado.buffer), S, S), 0, 0);
          pintado = c;
        } else pintado = r.pintado;
        // cópia do "gasto" pra poder voltar ao "antes"
        const g = document.createElement('canvas'); g.width = S; g.height = S;
        g.getContext('2d', { willReadFrequently: true }).drawImage(tela, 0, 0);
        gasto = g;
        pronto = true;
        raiz.classList.add('pronta');
        if (querDemo) demo();
      });
    });
  }, { rootMargin: '120% 0px' });
  io.observe(raiz);
}
