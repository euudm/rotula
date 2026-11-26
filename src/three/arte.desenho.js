// Artes impressas da caixa e da capa, desenhadas em canvas 2D.
// Roda dentro do Web Worker (OffscreenCanvas). Se o navegador não tiver OffscreenCanvas no worker,
// o mesmo código roda na thread principal durante o loader.
//
// A capa não sai colorida: cada canal guarda uma "chapa" de impressão (R = laranja, G = verde, B = tinta).
// O shader imprime chapa por chapa, cada uma com o registro fora do lugar até assentar.

const OSSO = '#f3eee3', TINTA = '#14161c', LARANJA = '#ff5b14', GARRAFA = '#0e4a3a';
let DISPLAY = 'Dela Gothic One, Impact, sans-serif';
let MONO = '"Red Hat Mono", ui-monospace, monospace';

export function usarFontes(display, mono) {
  if (display) DISPLAY = `"${display}", Impact, sans-serif`;
  if (mono) MONO = `"${mono}", ui-monospace, monospace`;
}

// dimensões da caixa (mesmas do vitrine.js)
export const CAIXA = { w: 1.25, h: 2.15, d: 0.5, janW: 0.96, janH: 1.62, janY: 0.17 };

function retícula(ctx, x0, y0, w, h, passo, raio, cor) {
  ctx.fillStyle = cor;
  for (let y = y0; y < y0 + h + passo; y += passo) {
    for (let x = x0 + ((y / passo) % 2 ? passo / 2 : 0); x < x0 + w + passo; x += passo) {
      const rr = raio(x, y);
      if (rr < 0.25) continue;
      ctx.beginPath();
      ctx.arc(x, y, rr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function raios(ctx, cx, cy, n, raio, cor, larg = 0.5) {
  ctx.fillStyle = cor;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = a + (Math.PI * 2 / n) * larg;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * raio, cy + Math.sin(a) * raio);
    ctx.lineTo(cx + Math.cos(b) * raio, cy + Math.sin(b) * raio);
    ctx.closePath();
    ctx.fill();
  }
}

function cidade(ctx, w, base, altMax, cor, sem = 7) {
  let s = sem;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.moveTo(0, base);
  let x = 0;
  while (x < w) {
    const lw = 30 + rnd() * 70, h = altMax * (0.35 + rnd() * 0.65);
    ctx.lineTo(x, base - h);
    if (rnd() > 0.6) { ctx.lineTo(x + lw * 0.4, base - h); ctx.lineTo(x + lw * 0.4, base - h - 26); ctx.lineTo(x + lw * 0.55, base - h - 26); ctx.lineTo(x + lw * 0.55, base - h); }
    ctx.lineTo(x + lw, base - h);
    x += lw;
  }
  ctx.lineTo(w, base);
  ctx.closePath();
  ctx.fill();
}

function marcasDeCorte(ctx, w, h, m, cor) {
  ctx.strokeStyle = cor;
  ctx.lineWidth = 2;
  [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(([x, y, sx, sy]) => {
    ctx.beginPath();
    ctx.moveTo(x - sx * 22, y); ctx.lineTo(x - sx * 4, y);
    ctx.moveTo(x, y - sy * 22); ctx.lineTo(x, y - sy * 4);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(x - sx * 12, y - sy * 12, 5, 0, Math.PI * 2); ctx.stroke();
  });
}

function texto(ctx, t, x, y, fonte, cor, alin = 'center', esp = 0) {
  ctx.font = fonte;
  ctx.fillStyle = cor;
  ctx.textAlign = alin;
  ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${esp}px`;
  ctx.fillText(t, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

// ---------- frente da caixa (moldura em volta da janela) ----------
export function frente(novo) {
  const W = 512, H = 880;
  const c = novo(W, H), ctx = c.getContext('2d', { willReadFrequently: true });
  const { w, h, janW, janH, janY } = CAIXA;
  const jx0 = ((w - janW) / 2 / w) * W, jx1 = W - jx0;
  const jy1 = H - (janY / h) * H, jy0 = H - ((janY + janH) / h) * H;

  ctx.fillStyle = TINTA; ctx.fillRect(0, 0, W, H);
  // retícula laranja descendo do cabeçalho
  retícula(ctx, 0, 0, W, jy0, 9, (x, y) => 3.6 * Math.pow(y / jy0, 1.6), LARANJA);
  ctx.fillStyle = TINTA; ctx.fillRect(0, 0, W, 44);
  texto(ctx, 'LIGA DO MORMAÇO', W / 2, 31, `700 17px ${MONO}`, OSSO, 'center', 4);
  // título com a chapa verde fora de registro
  texto(ctx, 'FAGULHA', W / 2 + 5, 118, `86px ${DISPLAY}`, GARRAFA);
  ctx.lineWidth = 7; ctx.strokeStyle = TINTA; ctx.lineJoin = 'round';
  ctx.font = `86px ${DISPLAY}`; ctx.textAlign = 'center';
  ctx.strokeText('FAGULHA', W / 2, 113);
  texto(ctx, 'FAGULHA', W / 2, 113, `86px ${DISPLAY}`, OSSO);
  // filete em volta da janela
  ctx.strokeStyle = OSSO; ctx.lineWidth = 3;
  ctx.strokeRect(jx0 - 6, jy0 - 6, jx1 - jx0 + 12, jy1 - jy0 + 12);
  // laterais
  ctx.save();
  ctx.translate(jx0 / 2 + 2, (jy0 + jy1) / 2); ctx.rotate(-Math.PI / 2);
  texto(ctx, '14 PONTOS DE ARTICULAÇÃO', 0, 6, `700 15px ${MONO}`, LARANJA, 'center', 3);
  ctx.restore();
  ctx.save();
  ctx.translate(W - jx0 / 2 - 2, (jy0 + jy1) / 2); ctx.rotate(Math.PI / 2);
  texto(ctx, 'EDIÇÃO POSE DE CAPA', 0, 6, `700 15px ${MONO}`, OSSO, 'center', 3);
  ctx.restore();
  // rodapé
  texto(ctx, 'PRENSA TROVÃO', jx0, H - 24, `17px ${DISPLAY}`, LARANJA, 'left');
  texto(ctx, 'ESCALA 1/12', jx1, H - 26, `700 12px ${MONO}`, OSSO, 'right', 2);
  return c;
}

export function lateral(novo) {
  const W = 232, H = 880;
  const c = novo(W, H), ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = LARANJA; ctx.fillRect(0, 0, W, H);
  retícula(ctx, 0, 0, W, H, 10, (x, y) => 4.2 * (1 - y / H), TINTA);
  ctx.fillStyle = TINTA; ctx.fillRect(0, H - 150, W, 150);
  ctx.save();
  ctx.translate(W / 2 + 26, H / 2 - 60); ctx.rotate(-Math.PI / 2);
  ctx.font = `132px ${DISPLAY}`; ctx.textAlign = 'center';
  ctx.lineWidth = 8; ctx.strokeStyle = TINTA; ctx.lineJoin = 'round';
  ctx.strokeText('FAGULHA', 0, 0);
  texto(ctx, 'FAGULHA', 0, 0, `132px ${DISPLAY}`, OSSO);
  ctx.restore();
  texto(ctx, 'Nº 001', W / 2, H - 92, `34px ${DISPLAY}`, LARANJA);
  texto(ctx, 'LIGA DO MORMAÇO', W / 2, H - 52, `700 13px ${MONO}`, OSSO, 'center', 2);
  return c;
}

// fundo interno da caixa: o que aparece atrás do boneco pela janela
export function fundo(novo) {
  const W = 512, H = 880;
  const c = novo(W, H), ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = OSSO; ctx.fillRect(0, 0, W, H);
  raios(ctx, W / 2, H * 0.42, 22, 900, LARANJA, 0.5);
  retícula(ctx, 0, 0, W, H, 11, (x, y) => 2.6 * Math.hypot(x - W / 2, y - H * 0.42) / 520, TINTA);
  cidade(ctx, W, H, 210, GARRAFA, 11);
  retícula(ctx, 0, H - 210, W, 210, 8, (x, y) => (y > H - 120 ? 1.6 : 0), OSSO);
  return c;
}

export function topo(novo) {
  const W = 512, H = 120;
  const c = novo(W, H), ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = TINTA; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = LARANJA; ctx.fillRect(0, H - 22, W, 10);
  ctx.fillStyle = '#3a3d46';
  ctx.beginPath(); ctx.roundRect(W / 2 - 46, 34, 92, 26, 13); ctx.fill();
  return c;
}

// bandeja de plástico (canal alfa) com a cavidade do boneco
export function bandeja(novo) {
  const W = 256, H = 440;
  const c = novo(W, H), ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.beginPath(); ctx.roundRect(8, 8, W - 16, H - 16, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(20,22,28,0.18)';
  const cx = W / 2;
  ctx.beginPath(); ctx.ellipse(cx, 72, 26, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx - 44, 98, 88, 120, 22); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx - 66, 104, 22, 150, 11); ctx.roundRect(cx + 44, 104, 22, 150, 11); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx - 38, 214, 32, 210, 14); ctx.roundRect(cx + 6, 214, 32, 210, 14); ctx.fill();
  return c;
}

// selo holográfico "conferido"
export function selo(novo) {
  const W = 256, H = 128;
  const c = novo(W, H), ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.roundRect(4, 4, W - 8, H - 8, 26); ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  texto(ctx, 'LACRADO', W / 2, 62, `40px ${DISPLAY}`, '#000');
  texto(ctx, 'RÓTULA CONFERIU', W / 2, 96, `700 17px ${MONO}`, '#000', 'center', 2);
  ctx.globalCompositeOperation = 'source-over';
  return c;
}

// ---------- capa em três chapas ----------
export function capa(novo) {
  const S = 1024;
  const chapa = (desenhar) => {
    const c = novo(S, S), ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff';
    desenhar(ctx);
    return ctx.getImageData(0, 0, S, S).data;
  };
  const tituloY = 236;
  const tit = (ctx, modo) => {
    ctx.font = `168px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if (modo === 'fill') ctx.fillText('FAGULHA', S / 2, tituloY);
    else { ctx.lineWidth = 16; ctx.lineJoin = 'round'; ctx.strokeText('FAGULHA', S / 2, tituloY); }
  };
  const laranja = chapa((ctx) => {
    raios(ctx, S / 2, S * 0.6, 26, 1200, '#fff', 0.52);
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(S / 2, S * 0.6, 150, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    tit(ctx, 'fill');
    ctx.beginPath(); ctx.arc(130, 340, 64, 0, Math.PI * 2); ctx.fill();
  });
  const verde = chapa((ctx) => {
    ctx.fillRect(0, 0, S, 66);
    // texto do cabeçalho vazado na chapa verde: aparece o papel
    ctx.fillStyle = '#000';
    ctx.font = `700 30px ${MONO}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '6px';
    ctx.fillText('LIGA DO MORMAÇO', 60, 46);
    ctx.textAlign = 'right'; ctx.fillText('Nº 1', S - 60, 46);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.fillStyle = '#fff';
    cidade(ctx, S, S, 300, '#fff', 5);
    ctx.save(); ctx.translate(10, 12); tit(ctx, 'fill'); ctx.restore();
    ctx.fillStyle = '#000'; tit(ctx, 'fill');
    ctx.fillStyle = '#fff';
    ctx.fillRect(S - 220, S - 150, 170, 92);
  });
  const tinta = chapa((ctx) => {
    ctx.lineWidth = 14; ctx.strokeRect(22, 22, S - 44, S - 44);
    tit(ctx, 'stroke');
    ctx.textAlign = 'center';
    ctx.font = `46px ${DISPLAY}`; ctx.fillText('1', 130, 358);
    ctx.font = `700 18px ${MONO}`; ctx.fillText('EDIÇÃO', 130, 316);
    ctx.font = `700 26px ${MONO}`; ctx.fillText('A ESTREIA DA PATRULHA DO CALOR', S / 2, 292);
    ctx.font = `24px ${DISPLAY}`; ctx.fillText('PRENSA', S - 135, S - 110);
    ctx.fillText('TROVÃO', S - 135, S - 78);
    ctx.lineWidth = 6; ctx.strokeRect(S - 220, S - 150, 170, 92);
    retícula(ctx, 0, 330, S, S - 330, 14, (x, y) => 5.6 * Math.pow(Math.min(1, Math.hypot(x - S / 2, y - S * 0.6) / 640), 1.4), '#fff');
    marcasDeCorte(ctx, S, S, 6, '#fff');
  });
  const c = novo(S, S), ctx = c.getContext('2d', { willReadFrequently: true });
  const img = ctx.createImageData(S, S), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = laranja[i]; d[i + 1] = verde[i]; d[i + 2] = tinta[i]; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export const TODAS = { frente, lateral, fundo, topo, bandeja, selo, capa };
