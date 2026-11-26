// Desenhos em SVG feitos à mão em código: marca, artes das cartelas e o boneco 2D.
// Os padrões de retícula (#ret-*) ficam num <svg> de defs no index.html e servem a todos.

const T = '#14161c';

export function svgMarca() {
  // uma rótula: a bola da junta encaixada no soquete, vista de lado
  return `<svg viewBox="0 0 40 40" aria-hidden="true" class="marca-svg">
    <path d="M6 22a14 14 0 0 0 28 0" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="20" cy="18" r="10.5" fill="currentColor"/>
    <circle cx="16.4" cy="14.6" r="3.2" fill="var(--osso)" opacity=".9"/>
    <rect x="17.6" y="28" width="4.8" height="9" rx="2" fill="currentColor"/>
  </svg>`;
}

// ---------- boneco 2D (cinemática direta com grupos SVG) ----------
// ângulos em graus, sentido horário; membros nascem apontando pra baixo
const POSES2D = {
  capa: { tronco: 0, cabeca: -8, bE: 148, aE: 12, bD: -38, aD: 104, cE: 16, kE: -8, cD: -16, kD: 8, y: 0 },
  guarda: { tronco: 8, cabeca: -6, bE: 118, aE: -112, bD: 70, aD: -100, cE: 26, kE: -30, cD: -28, kD: 14, y: 3 },
  salto: { tronco: -6, cabeca: -10, bE: 165, aE: 10, bD: -60, aD: 50, cE: 70, kE: -110, cD: -14, kD: 40, y: -8 },
  soco: { tronco: 14, cabeca: -4, bE: 96, aE: 0, bD: 30, aD: -120, cE: 44, kE: -40, cD: -30, kD: 10, y: 5 },
  vilao: { tronco: -4, cabeca: 6, bE: 40, aE: -70, bD: -40, aD: 70, cE: 10, kE: 0, cD: -10, kD: 0, y: 0 },
};

const r = (x, y, w, h, rx, cor, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${cor}" stroke="${T}" stroke-width="2.2" ${extra}/>`;
const junta = (x, y, raio = 3.4) => `<circle cx="${x}" cy="${y}" r="${raio}" fill="#34373f" stroke="${T}" stroke-width="1.6"/>`;

export function figura2D(pose = 'capa', [c1, c2, c3] = ['#ff5b14', '#0e4a3a', '#f3eee3']) {
  const p = POSES2D[pose] || POSES2D.capa;
  const perna = (a, k) => `<g transform="rotate(${a})">${r(-5.5, 0, 11, 27, 5.5, c1)}
      <g transform="translate(0 26) rotate(${k})">${r(-5, 0, 10, 25, 5, c2)}${r(-6, 23, 13, 7, 3, c3)}${junta(0, 0, 3.2)}</g>${junta(0, 0, 4)}</g>`;
  const braco = (a, b) => `<g transform="rotate(${a})">${r(-4.2, 0, 8.4, 19, 4.2, c1)}
      <g transform="translate(0 18) rotate(${b})">${r(-4.4, 0, 8.8, 15, 4.2, c2)}${r(-4.6, 14, 9.2, 8.5, 3, c3)}${junta(0, 0, 3)}</g>${junta(0, 0, 3.6)}</g>`;
  return `<g transform="translate(0 ${p.y})">
    <g transform="translate(-6 0)">${perna(p.cE, p.kE)}</g>
    <g transform="translate(6 0)">${perna(p.cD, p.kD)}</g>
    <g transform="rotate(${p.tronco})">
      <g transform="translate(14 -33)">${braco(p.bD, p.aD)}</g>
      ${r(-11, -18, 22, 18, 6, c1)}
      ${r(-15, -40, 30, 25, 8, c1)}
      ${r(-11, -36, 22, 14, 4, c2)}
      <path d="M0 -34 l4.5 4.5 -4.5 4.5 -4.5 -4.5z" fill="${c3}" stroke="${T}" stroke-width="1.4"/>
      ${r(-14, -3, 28, 7, 3, c2)}
      <g transform="translate(0 -44) rotate(${p.cabeca})">
        <path d="M-1.6 -12 l3.2 0 2 -9 -7.2 0z" fill="${c1}" stroke="${T}" stroke-width="1.8" stroke-linejoin="round"/>
        <ellipse cx="0" cy="-2" rx="9" ry="10.5" fill="${c2}" stroke="${T}" stroke-width="2.2"/>
        <rect x="-7.5" y="-4.5" width="15" height="4.6" rx="2.2" fill="${T}"/>
        <rect x="-2" y="-3.8" width="5" height="1.6" rx=".8" fill="${c3}" opacity=".85"/>
      </g>
      <g transform="translate(-14 -33)">${braco(p.bE, p.aE)}</g>
      ${r(-17, -42, 9, 9, 4.5, c2)}${r(8, -42, 9, 9, 4.5, c2)}
    </g>
  </g>`;
}

// ---------- artes das cartelas ----------
function vinil([c1, c2, c3], orelha) {
  return `<g transform="translate(60 86)">
    <ellipse cx="0" cy="44" rx="26" ry="5" fill="url(#ret-tinta)" opacity=".5"/>
    ${r(-17, 6, 34, 34, 12, c2)}
    ${r(-24, 30, 14, 12, 6, c3)}${r(10, 30, 14, 12, 6, c3)}
    ${orelha ? `<circle cx="-26" cy="-30" r="9" fill="${c1}" stroke="${T}" stroke-width="2.2"/><circle cx="26" cy="-30" r="9" fill="${c1}" stroke="${T}" stroke-width="2.2"/>` : `<path d="M-6 -48 q6 -14 14 -4" fill="none" stroke="${T}" stroke-width="3" stroke-linecap="round"/>`}
    <circle cx="0" cy="-14" r="30" fill="${c1}" stroke="${T}" stroke-width="2.4"/>
    <path d="M-30 -14 a30 30 0 0 0 52 20" fill="url(#ret-tinta)" opacity=".35"/>
    <ellipse cx="-11" cy="-16" rx="5" ry="6.5" fill="${T}"/><ellipse cx="11" cy="-16" rx="5" ry="6.5" fill="${T}"/>
    <circle cx="-9.5" cy="-18" r="1.8" fill="${c3}"/><circle cx="12.5" cy="-18" r="1.8" fill="${c3}"/>
    <path d="M-7 -3 q7 6 14 0" fill="none" stroke="${T}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="-12" cy="-26" r="5" fill="${c3}" opacity=".55"/>
  </g>`;
}

function hq([c1, c2, c3], titulo) {
  return `<g transform="translate(22 14) rotate(-3 38 60)">
    ${r(0, 0, 76, 112, 2, c3)}
    <rect x="4" y="22" width="68" height="86" fill="${c1}"/>
    <g opacity=".95">${Array.from({ length: 14 }, (_, i) => `<path d="M38 70 L${38 + Math.cos(i * 0.449) * 70} ${70 + Math.sin(i * 0.449) * 70} L${38 + Math.cos(i * 0.449 + 0.2) * 70} ${70 + Math.sin(i * 0.449 + 0.2) * 70}z" fill="${c3}" opacity=".35"/>`).join('')}</g>
    <rect x="4" y="22" width="68" height="86" fill="url(#ret-tinta)" opacity=".22"/>
    <g transform="translate(38 92) scale(.72)">${figura2D('capa', [c3, c2, c1])}</g>
    <rect x="4" y="4" width="68" height="18" fill="${T}"/>
    <text x="38" y="17.5" text-anchor="middle" font-family="Dela Gothic One" font-size="11" fill="${c3}" letter-spacing=".5">${titulo}</text>
    <rect x="58" y="26" width="12" height="15" fill="${c3}" stroke="${T}" stroke-width="1.4"/>
    <text x="64" y="37" text-anchor="middle" font-family="Red Hat Mono" font-weight="700" font-size="9" fill="${T}">1</text>
    <rect x="0" y="0" width="76" height="112" rx="2" fill="none" stroke="${T}" stroke-width="2.4"/>
  </g>`;
}

function manga([c1, c2, c3], titulo) {
  return `<g transform="translate(26 12)">
    ${r(0, 0, 64, 112, 2, c2)}
    <rect x="0" y="0" width="12" height="112" fill="${c1}" stroke="${T}" stroke-width="2.2"/>
    <text x="6" y="16" font-family="Dela Gothic One" font-size="8.5" fill="${T}" writing-mode="vertical-rl" letter-spacing="2">${titulo}</text>
    <circle cx="40" cy="52" r="22" fill="${c3}" stroke="${T}" stroke-width="2.2"/>
    <path d="M26 52 q14 -12 28 0 q-14 10 -28 0z" fill="${T}"/>
    <circle cx="40" cy="51" r="4.4" fill="${c3}"/>
    <path d="M18 52 h-4 M66 52 h-4 M40 26 v-4" stroke="${T}" stroke-width="2.2"/>
    <rect x="12" y="84" width="52" height="28" fill="url(#ret-osso)" opacity=".5"/>
    <text x="38" y="102" text-anchor="middle" font-family="Red Hat Mono" font-weight="700" font-size="9" fill="${c3}">VOL. 1</text>
  </g>`;
}

function booster([c1, c2, c3]) {
  const serr = Array.from({ length: 13 }, (_, i) => `${22 + i * 6},${i % 2 ? 14 : 10}`).join(' ');
  return `<g transform="translate(0 4)">
    <path d="M22 14 L94 14 L96 126 L20 126z" fill="${c1}" stroke="${T}" stroke-width="2.4" stroke-linejoin="round"/>
    <polyline points="${serr}" fill="none" stroke="${T}" stroke-width="1.6"/>
    <path d="M22 26 L94 26 M20 114 L96 114" stroke="${T}" stroke-width="1.6" stroke-dasharray="2 3"/>
    <path d="M30 30 L92 30 L92 64 L30 92z" fill="${c3}" opacity=".9"/>
    <path d="M30 30 L92 30 L92 64 L30 92z" fill="url(#ret-tinta)" opacity=".25"/>
    <circle cx="58" cy="72" r="20" fill="${c2}" stroke="${T}" stroke-width="2.4"/>
    <text x="58" y="77" text-anchor="middle" font-family="Dela Gothic One" font-size="13" fill="${c3}">DQ</text>
    <text x="58" y="106" text-anchor="middle" font-family="Red Hat Mono" font-weight="700" font-size="7.5" fill="${T}">10 CARTAS</text>
  </g>`;
}

function cards([c1, c2, c3]) {
  const carta = (rot, dx, cor) => `<g transform="translate(${60 + dx} 76) rotate(${rot})">
    ${r(-24, -38, 48, 70, 4, c3)}
    <rect x="-20" y="-34" width="40" height="34" fill="${cor}" stroke="${T}" stroke-width="1.6"/>
    <rect x="-20" y="-34" width="40" height="34" fill="url(#ret-tinta)" opacity=".3"/>
    <path d="M-16 6 h32 M-16 13 h22 M-16 20 h28" stroke="${T}" stroke-width="2" stroke-linecap="round"/>
  </g>`;
  return carta(-14, -16, c2) + carta(0, 0, c1) + carta(13, 16, c2);
}

export function arteProduto(a) {
  let dentro = '';
  if (a.tipo === 'figure') dentro = `<g transform="translate(60 84) scale(.94)">${figura2D(a.pose, a.c)}</g>`;
  else if (a.tipo === 'estatua') dentro = `<g transform="translate(60 108) scale(.86)">
      <ellipse cx="0" cy="8" rx="38" ry="9" fill="${a.c[1]}" stroke="${T}" stroke-width="2.4"/>
      <path d="M-38 8 v8 a38 9 0 0 0 76 0 v-8" fill="#34373f" stroke="${T}" stroke-width="2.4"/>
      <g transform="translate(0 -24) scale(.98)">${figura2D(a.pose, a.c)}</g></g>`;
  else if (a.tipo === 'vinil') dentro = vinil(a.c, a.orelha);
  else if (a.tipo === 'hq') dentro = hq(a.c, a.titulo);
  else if (a.tipo === 'manga') dentro = manga(a.c, a.titulo);
  else if (a.tipo === 'booster') dentro = booster(a.c);
  else dentro = cards(a.c);
  return `<svg viewBox="0 0 120 140" aria-hidden="true" focusable="false">${dentro}</svg>`;
}

// ---------- hero sem WebGL: a caixa aberta com o boneco na pose de capa ----------
export function svgCaixaFallback() {
  const raios = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2, b = a + 0.17;
    return `<path d="M150 190 L${150 + Math.cos(a) * 260} ${190 + Math.sin(a) * 260} L${150 + Math.cos(b) * 260} ${190 + Math.sin(b) * 260}z" fill="#ff5b14"/>`;
  }).join('');
  return `<svg viewBox="0 0 300 420" class="fallback-caixa" role="img" aria-label="Caixa aberta com o boneco Fagulha na pose de capa">
    <rect x="10" y="10" width="280" height="400" rx="6" fill="#14161c"/>
    <clipPath id="fb-janela"><rect x="34" y="62" width="232" height="290" rx="4"/></clipPath>
    <g clip-path="url(#fb-janela)">
      <rect x="34" y="62" width="232" height="290" fill="#f3eee3"/>
      <g opacity=".9">${raios}</g>
      <rect x="34" y="62" width="232" height="290" fill="url(#ret-tinta)" opacity=".12"/>
      <path d="M34 300 l30 -40 30 20 30 -50 40 30 30 -36 40 46 32 -10 v92 h-232z" fill="#0e4a3a"/>
      <g transform="translate(150 300) scale(2.35)">${figura2D('capa')}</g>
    </g>
    <text x="150" y="46" text-anchor="middle" font-family="Dela Gothic One" font-size="30" fill="#ff5b14">FAGULHA</text>
    <text x="150" y="384" text-anchor="middle" font-family="Red Hat Mono" font-weight="700" font-size="11" fill="#f3eee3" letter-spacing="2">LIGA DO MORMAÇO · 14 PONTOS</text>
  </svg>`;
}
