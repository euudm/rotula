// Arte da bancada de restauro: o busto do Fagulha sobre a base de corte, em duas versões.
// "pintado" é o boneco restaurado; "gasto" é o mesmo desenho desbotado, amarelado, lascado e riscado.
// Pesado (retícula + varredura de pixels): roda no Web Worker com OffscreenCanvas.

const TINTA = '#14161c', LARANJA = '#ff5b14', VERDE = '#1a6650', OSSO = '#f3eee3', JUNTA = '#3a3d46';

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

function sombraReticula(ctx, forma, S, lado = 1) {
  ctx.save();
  forma();
  ctx.clip();
  ctx.fillStyle = 'rgba(20,22,28,0.38)';
  const passo = S / 64;
  for (let y = 0; y < S; y += passo) {
    for (let x = (y / passo) % 2 ? passo / 2 : 0; x < S; x += passo) {
      const t = lado > 0 ? x / S : 1 - x / S;
      const raio = passo * 0.46 * Math.max(0, (t - 0.45) / 0.55);
      if (raio < 0.4) continue;
      ctx.beginPath(); ctx.arc(x, y, raio, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function contorno(ctx, forma, larg) {
  forma();
  ctx.lineWidth = larg; ctx.strokeStyle = TINTA; ctx.lineJoin = 'round';
  ctx.stroke();
}

// formas do busto (coordenadas relativas ao tamanho S)
function formas(ctx, S) {
  const k = S / 640;
  const f = {
    tronco: () => { ctx.beginPath(); ctx.moveTo(150 * k, 640 * k); ctx.bezierCurveTo(150 * k, 470 * k, 190 * k, 420 * k, 320 * k, 418 * k); ctx.bezierCurveTo(450 * k, 420 * k, 490 * k, 470 * k, 490 * k, 640 * k); ctx.closePath(); },
    placa: () => { rr(ctx, 232 * k, 470 * k, 176 * k, 120 * k, 26 * k); },
    ombroE: () => { ctx.beginPath(); ctx.ellipse(170 * k, 470 * k, 74 * k, 56 * k, -0.3, 0, Math.PI * 2); },
    ombroD: () => { ctx.beginPath(); ctx.ellipse(470 * k, 470 * k, 74 * k, 56 * k, 0.3, 0, Math.PI * 2); },
    pescoco: () => { rr(ctx, 282 * k, 360 * k, 76 * k, 80 * k, 20 * k); },
    crista: () => { ctx.beginPath(); ctx.moveTo(306 * k, 128 * k); ctx.lineTo(334 * k, 128 * k); ctx.lineTo(352 * k, 40 * k); ctx.lineTo(296 * k, 52 * k); ctx.closePath(); },
    cabeca: () => { ctx.beginPath(); ctx.ellipse(320 * k, 258 * k, 118 * k, 136 * k, 0, 0, Math.PI * 2); },
    queixo: () => { rr(ctx, 262 * k, 318 * k, 116 * k, 62 * k, 26 * k); },
    visor: () => { rr(ctx, 214 * k, 232 * k, 212 * k, 60 * k, 30 * k); },
    emblema: () => { ctx.beginPath(); ctx.moveTo(320 * k, 494 * k); ctx.lineTo(354 * k, 530 * k); ctx.lineTo(320 * k, 566 * k); ctx.lineTo(286 * k, 530 * k); ctx.closePath(); },
  };
  return f;
}

function silhueta(ctx, S) {
  const f = formas(ctx, S);
  ['tronco', 'ombroE', 'ombroD', 'pescoco', 'crista', 'cabeca'].forEach((n) => { f[n](); ctx.fill(); });
}

function base(ctx, S) {
  // base de corte verde com grade e régua
  ctx.fillStyle = '#0e4a3a'; ctx.fillRect(0, 0, S, S);
  const passo = S / 16;
  ctx.strokeStyle = 'rgba(243,238,227,0.16)'; ctx.lineWidth = 1;
  for (let i = 0; i <= 16; i++) {
    ctx.beginPath(); ctx.moveTo(i * passo, 0); ctx.lineTo(i * passo, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * passo); ctx.lineTo(S, i * passo); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(243,238,227,0.34)'; ctx.lineWidth = 1.5;
  for (let i = 0; i <= 64; i++) {
    const l = i % 4 === 0 ? 14 : 7;
    ctx.beginPath(); ctx.moveTo(i * S / 64, 0); ctx.lineTo(i * S / 64, l); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(243,238,227,0.12)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, S * 0.15); ctx.lineTo(S * 0.15, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(S * 0.85, S); ctx.lineTo(S, S * 0.85); ctx.stroke();
}

export function desenharBusto(novo, S = 640) {
  const c = novo(S, S), ctx = c.getContext('2d', { willReadFrequently: true });
  base(ctx, S);
  const f = formas(ctx, S), k = S / 640, L = 6 * k;
  const peca = (n, cor, sombra = true, lado = 1) => {
    f[n](); ctx.fillStyle = cor; ctx.fill();
    if (sombra) sombraReticula(ctx, f[n], S, lado);
    contorno(ctx, f[n], L);
  };
  // sombra projetada do busto na base
  ctx.save(); ctx.translate(16 * k, 12 * k); ctx.fillStyle = 'rgba(8,20,16,0.45)'; silhueta(ctx, S); ctx.restore();
  peca('tronco', LARANJA);
  peca('placa', VERDE);
  peca('emblema', OSSO, false);
  peca('ombroE', VERDE, true, -1);
  peca('ombroD', VERDE);
  peca('pescoco', JUNTA);
  peca('crista', LARANJA);
  peca('cabeca', VERDE);
  peca('queixo', OSSO);
  peca('visor', '#1b1e26', false);
  // brilhos chapados
  ctx.fillStyle = 'rgba(255,253,246,0.92)';
  rr(ctx, 244 * k, 244 * k, 70 * k, 12 * k, 6 * k); ctx.fill();
  ctx.beginPath(); ctx.ellipse(262 * k, 176 * k, 34 * k, 16 * k, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(214 * k, 462 * k, 22 * k, 10 * k, -0.4, 0, Math.PI * 2); ctx.fill();
  rr(ctx, 210 * k, 470 * k, 14 * k, 120 * k, 7 * k); ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1;
  return c;
}

// quais células de uma grade GxG caem dentro do boneco (pra medir o "% restaurado")
export function gradeSilhueta(novo, S, G) {
  const m = novo(S, S), mc = m.getContext('2d', { willReadFrequently: true });
  mc.fillStyle = '#fff';
  silhueta(mc, S);
  const d = mc.getImageData(0, 0, S, S).data, g = new Uint8Array(G * G);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const x = Math.floor((i + 0.5) * S / G), y = Math.floor((j + 0.5) * S / G);
    g[j * G + i] = d[(y * S + x) * 4 + 3] > 128 ? 1 : 0;
  }
  return g;
}

export function desenharGasto(novo, pintado, S = 640) {
  const c = novo(S, S), ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(pintado, 0, 0);
  const m = novo(S, S), mc = m.getContext('2d', { willReadFrequently: true });
  mc.fillStyle = '#fff';
  silhueta(mc, S);
  const img = ctx.getImageData(0, 0, S, S), d = img.data;
  const mask = mc.getImageData(0, 0, S, S).data;
  for (let i = 0; i < d.length; i += 4) {
    const a = mask[i + 3] / 255;
    if (a < 0.01) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const l = r * 0.3 + g * 0.59 + b * 0.11;
    // desbota e amarela: tinta velha com verniz oxidado
    const nr = l * 1.02 + 18, ng = l * 0.95 + 10, nb = l * 0.78;
    d[i] = r + (nr * 0.86 + r * 0.14 - r) * a * 0.82;
    d[i + 1] = g + (ng * 0.86 + g * 0.14 - g) * a * 0.82;
    d[i + 2] = b + (nb * 0.86 + b * 0.14 - b) * a * 0.82;
  }
  ctx.putImageData(img, 0, 0);
  // lascas, riscos e poeira só dentro do boneco
  ctx.save();
  const clip = new Path2D();
  const k = S / 640;
  clip.ellipse(320 * k, 258 * k, 118 * k, 136 * k, 0, 0, Math.PI * 2);
  clip.rect(150 * k, 418 * k, 340 * k, 222 * k);
  clip.ellipse(170 * k, 470 * k, 74 * k, 56 * k, -0.3, 0, Math.PI * 2);
  clip.ellipse(470 * k, 470 * k, 74 * k, 56 * k, 0.3, 0, Math.PI * 2);
  ctx.clip(clip);
  let s = 41;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 120; i++) {
    const x = 150 * k + rnd() * 340 * k, y = 120 * k + rnd() * 520 * k, raio = (3 + rnd() * 13) * k;
    ctx.beginPath();
    const n = 6 + Math.floor(rnd() * 4);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2, rr2 = raio * (0.5 + rnd() * 0.7);
      ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
    }
    ctx.closePath();
    ctx.fillStyle = '#a9a396'; ctx.fill();
    ctx.strokeStyle = 'rgba(20,22,28,0.35)'; ctx.lineWidth = 1.2 * k; ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(240,236,226,0.5)'; ctx.lineWidth = 1.4 * k;
  for (let i = 0; i < 40; i++) {
    const x = 160 * k + rnd() * 320 * k, y = 140 * k + rnd() * 480 * k, a = rnd() * Math.PI, l = (16 + rnd() * 50) * k;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.4); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(70,60,40,0.22)';
  for (let i = 0; i < 900; i++) { ctx.fillRect(150 * k + rnd() * 340 * k, 110 * k + rnd() * 530 * k, 1.6 * k, 1.6 * k); }
  ctx.restore();
  return c;
}
