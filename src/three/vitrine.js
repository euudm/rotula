// Hero "Rótula", guiado pelo progresso (0..1) da rolagem.
//   ato 1  o lacre     caixa fechada; o selo holográfico descola e a janela de acetato abre na dobradiça
//   ato 2  a saída     as amarras estouram, o boneco sai da bandeja e a caixa recua pra estante
//   ato 3  as poses    quatro trocas de pose; cada junta anda em degraus de catraca e acende ao clicar;
//                      enquanto ele se mexe a chapa de cor sai de registro, e assenta quando a pose fecha
//   ato 4  a capa      uma folha sobe atrás dele e a capa se imprime chapa por chapa (laranja, verde, tinta)
// Tudo em ShaderMaterial com a luz no shader (sem luzes da cena, sem PMREM). As artes impressas vêm
// de um Web Worker com OffscreenCanvas.
import * as THREE from 'three';
import { criarBoneco, JUNTAS, POSES3D, U, parte, malhaToon } from './boneco.js';
import { CAIXA, TODAS, usarFontes } from './arte.desenho.js';
import ArteWorker from './arte.worker.js?worker';

THREE.ColorManagement.enabled = false; // cores em sRGB direto

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const faixa = (p, a, b) => clamp01((p - a) / (b - a));
const suave = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const rad = THREE.MathUtils.degToRad;
const PI = Math.PI;

// linha do tempo (o main.js usa as mesmas faixas pros textos)
export const TEMPO = {
  selo: [0.05, 0.11], janela: [0.1, 0.19], amarras: [0.2, 0.235], saida: [0.235, 0.3], caixa: [0.27, 0.37],
  trans: [[0.34, 0.44], [0.48, 0.58], [0.62, 0.72], [0.76, 0.86]],
  capaSobe: [0.78, 0.84], chapas: [[0.83, 0.875], [0.86, 0.905], [0.89, 0.94]],
};

// câmera: [progresso, posição, alvo, deslocamento da imagem]
const CAM = [
  [0.0, [0.0, 1.15, 4.7], [0, 1.08, 0], 0.13],
  [0.06, [0.35, 1.2, 4.3], [0, 1.08, 0], 0.13],
  [0.15, [1.75, 1.35, 3.3], [0.05, 1.05, 0.2], 0.12],
  [0.24, [1.4, 1.1, 4.1], [0, 0.95, 0.5], 0.12],
  [0.33, [0.5, 1.0, 4.6], [0, 0.9, 1.1], 0.12],
  [0.45, [-1.75, 1.15, 4.2], [0, 0.88, 1.1], 0.12],
  [0.59, [0.95, 0.42, 4.4], [0, 1.15, 1.1], 0.12],
  [0.73, [2.3, 1.2, 3.9], [0, 0.9, 1.1], 0.12],
  [0.87, [0.35, 0.7, 5.7], [0, 1.22, 0.6], 0.13],
  [1.0, [0.0, 0.85, 6.3], [0, 1.4, 0.4], 0.13],
];

const PAPEL_VS = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vN, vP;
  void main() {
    vUv = uv;
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vP = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
// cartão impresso: arte por fora, papelão cru por dentro
const PAPEL_FS = /* glsl */ `
  uniform sampler2D uMapa;
  uniform float uUsaMapa;
  uniform vec3 uCor, uDentro, uLuz;
  varying vec2 vUv;
  varying vec3 vN, vP;
  void main() {
    vec3 N = normalize(vN);
    vec3 c;
    if (gl_FrontFacing) c = uUsaMapa > 0.5 ? texture2D(uMapa, vec2(vUv.x, 1.0 - vUv.y)).rgb : uCor;
    else { c = uDentro; N = -N; }
    float l = dot(N, uLuz) * 0.5 + 0.5;
    gl_FragColor = vec4(c * mix(0.74, 1.03, l), 1.0);
  }
`;
const ACETATO_FS = /* glsl */ `
  uniform float uAlfa;
  varying vec2 vUv;
  varying vec3 vN, vP;
  void main() {
    vec3 N = normalize(vN);
    vec3 V = normalize(cameraPosition - vP);
    if (!gl_FrontFacing) N = -N;
    float f = pow(1.0 - abs(dot(N, V)), 2.2);
    float s = vUv.x * 1.4 + vUv.y * 0.8 + V.x * 1.6 + V.y * 0.6;
    float faixa = smoothstep(0.82, 0.9, sin(s * 7.0)) + smoothstep(0.9, 0.97, sin(s * 3.1 + 1.3)) * 0.7;
    float a = 0.04 + min(f, 0.6) * 0.32 + faixa * 0.26;
    gl_FragColor = vec4(vec3(1.0, 0.995, 0.98), a * uAlfa);
  }
`;
const MASCARA_FS = /* glsl */ `
  uniform sampler2D uMapa;
  uniform float uAlfa;
  varying vec2 vUv;
  void main() {
    float a = texture2D(uMapa, vec2(vUv.x, 1.0 - vUv.y)).a;
    gl_FragColor = vec4(vec3(1.0), a * uAlfa);
  }
`;
// selo holográfico: a cor gira com o ângulo de visão
const SELO_FS = /* glsl */ `
  uniform sampler2D uMapa;
  uniform float uAlfa, uTempo;
  varying vec2 vUv;
  varying vec3 vN, vP;
  void main() {
    float a = texture2D(uMapa, vec2(vUv.x, 1.0 - vUv.y)).a;
    if (a < 0.5) discard;
    vec3 N = normalize(vN);
    vec3 V = normalize(cameraPosition - vP);
    float h = dot(N, V) * 2.6 + vUv.x * 1.6 - vUv.y * 0.7 + uTempo * 0.12;
    vec3 holo = 0.55 + 0.45 * cos(6.2831 * (h + vec3(0.0, 0.33, 0.67)));
    holo = mix(holo, vec3(0.96, 0.94, 0.9), 0.3);
    gl_FragColor = vec4(holo, uAlfa);
  }
`;
const CHAO_FS = /* glsl */ `
  uniform vec3 uOsso, uSombra;
  uniform vec4 uB1, uB2;
  uniform float uPonto, uGiro;
  varying vec2 vUv;
  varying vec3 vN, vP;
  void main() {
    float s1 = uB1.w * exp(-pow(length(vP.xz - uB1.xy) / uB1.z, 2.0));
    vec2 d2 = vP.xz - uB2.xy;
    d2 = mat2(cos(uGiro), -sin(uGiro), sin(uGiro), cos(uGiro)) * d2;
    float s2 = uB2.w * exp(-pow(length(d2 * vec2(1.0, 2.2)) / uB2.z, 2.0));
    float s = clamp(s1 + s2, 0.0, 1.0);
    vec2 q = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / uPonto;
    float r = length(fract(q) - 0.5);
    float raio = sqrt(s) * 0.62;
    float pt = 1.0 - smoothstep(raio - 0.07, raio + 0.07, r);
    float d = length(vP.xz - vec2(0.0, 0.6));
    vec3 base = mix(uOsso * 0.955, uOsso, smoothstep(1.2, 6.5, d));
    gl_FragColor = vec4(mix(base, uSombra, pt * 0.8), 1.0);
  }
`;
// capa: cada canal da textura é uma chapa; o rolo imprime de cima pra baixo e o registro assenta no fim
const CAPA_FS = /* glsl */ `
  uniform sampler2D uMapa;
  uniform vec3 uPlaca, uOsso, uLaranja, uVerde, uTinta;
  uniform float uDes;
  varying vec2 vUv;
  varying vec3 vN, vP;
  float rolo(float t, float y) { float b = 1.0 - t * 1.08; return smoothstep(b, b + 0.012, y); }
  void main() {
    vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
    float o1 = (1.0 - smoothstep(0.55, 1.0, uPlaca.x)) + uDes;
    float o2 = (1.0 - smoothstep(0.55, 1.0, uPlaca.y)) + uDes;
    float r = texture2D(uMapa, uv + vec2(0.014, -0.009) * o1).r * rolo(uPlaca.x, vUv.y);
    float g = texture2D(uMapa, uv + vec2(-0.011, 0.007) * o2).g * rolo(uPlaca.y, vUv.y);
    float b = texture2D(uMapa, uv).b * rolo(uPlaca.z, vUv.y);
    vec3 c = uOsso;
    c *= mix(vec3(1.0), uLaranja / uOsso, r);
    c *= mix(vec3(1.0), uVerde / uOsso * 1.25, g);
    c = mix(c, uTinta, b * 0.96);
    float l = dot(normalize(vN), vec3(-0.3, 0.5, 0.8)) * 0.5 + 0.5;
    gl_FragColor = vec4(c * mix(0.9, 1.02, l), 1.0);
  }
`;

async function gerarArtes(fontes) {
  const podeWorker = typeof OffscreenCanvas !== 'undefined' && 'transferToImageBitmap' in OffscreenCanvas.prototype;
  if (podeWorker) {
    try {
      return await new Promise((ok, erro) => {
        const w = new ArteWorker();
        const t = setTimeout(() => { w.terminate(); erro(new Error('worker demorou')); }, 9000);
        w.onmessage = (e) => { clearTimeout(t); w.terminate(); ok(e.data); };
        w.onerror = (e) => { clearTimeout(t); w.terminate(); erro(e); };
        w.postMessage({ fontes });
      });
    } catch (e) { console.warn('[rotula] worker das artes falhou, desenhando aqui', e); }
  }
  usarFontes('Dela Gothic One', 'Red Hat Mono');
  const novo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const out = {};
  for (const [n, f] of Object.entries(TODAS)) out[n] = f(novo);
  return out;
}

export async function criarVitrine(el, { leve = false, fontes = [] } = {}) {
  const artes = await gerarArtes(fontes);
  const tex = {};
  for (const [n, img] of Object.entries(artes)) {
    // do worker vêm pixels crus (linha 0 = topo); do fallback vem um <canvas>
    const t = img.data
      ? new THREE.DataTexture(new Uint8Array(img.data.buffer), img.w, img.h, THREE.RGBAFormat)
      : new THREE.Texture(img);
    if (img.data) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; }
    t.flipY = false;
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    tex[n] = t;
  }

  const renderer = new THREE.WebGLRenderer({ antialias: !leve, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor('#f3eee3', 1);
  let pr = Math.min(devicePixelRatio || 1, leve ? 1.5 : 2);
  renderer.setPixelRatio(pr);
  el.appendChild(renderer.domElement);

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  const cor = (h) => new THREE.Color(h);
  const vec = (h) => { const c = cor(h); return new THREE.Vector3(c.r, c.g, c.b); };

  // ---------- chão ----------
  const chaoMat = new THREE.ShaderMaterial({
    uniforms: {
      uOsso: { value: cor('#f3eee3') }, uSombra: { value: cor('#3a3d46') },
      uB1: { value: new THREE.Vector4(0, 0, 0.5, 0.8) }, uB2: { value: new THREE.Vector4(0, 0, 0.9, 0.7) },
      uGiro: { value: 0 }, uPonto: U.uPonto,
    },
    vertexShader: PAPEL_VS, fragmentShader: CHAO_FS,
  });
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), chaoMat);
  chao.rotation.x = -PI / 2;
  cena.add(chao);

  // ---------- caixa ----------
  const { w: CW, h: CH, d: CD, janW, janH, janY } = CAIXA;
  const papel = (mapa, opts = {}) => new THREE.ShaderMaterial({
    uniforms: {
      uMapa: { value: mapa || null }, uUsaMapa: { value: mapa ? 1 : 0 }, uCor: { value: cor(opts.cor || '#14161c') },
      uDentro: { value: cor('#d6cbb6') }, uLuz: U.uLuz,
    },
    vertexShader: PAPEL_VS, fragmentShader: PAPEL_FS, side: THREE.DoubleSide,
  });
  const caixa = new THREE.Group();
  cena.add(caixa);

  const forma = new THREE.Shape();
  forma.moveTo(-CW / 2, 0); forma.lineTo(CW / 2, 0); forma.lineTo(CW / 2, CH); forma.lineTo(-CW / 2, CH); forma.closePath();
  const furo = new THREE.Path();
  furo.moveTo(-janW / 2, janY); furo.lineTo(-janW / 2, janY + janH); furo.lineTo(janW / 2, janY + janH); furo.lineTo(janW / 2, janY); furo.closePath();
  forma.holes.push(furo);
  const geoFrente = new THREE.ShapeGeometry(forma);
  const pos = geoFrente.attributes.position, uvF = geoFrente.attributes.uv;
  for (let i = 0; i < pos.count; i++) uvF.setXY(i, (pos.getX(i) + CW / 2) / CW, pos.getY(i) / CH);
  const frente = new THREE.Mesh(geoFrente, papel(tex.frente));
  frente.position.z = CD / 2;
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), papel(tex.fundo));
  fundo.position.set(0, CH / 2, -CD / 2);
  const costas = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), papel(null, { cor: '#14161c' }));
  costas.position.set(0, CH / 2, -CD / 2 - 0.003); costas.rotation.y = PI;
  const latE = new THREE.Mesh(new THREE.PlaneGeometry(CD, CH), papel(tex.lateral));
  latE.position.set(CW / 2, CH / 2, 0); latE.rotation.y = PI / 2;
  const latD = new THREE.Mesh(new THREE.PlaneGeometry(CD, CH), papel(tex.lateral));
  latD.position.set(-CW / 2, CH / 2, 0); latD.rotation.y = -PI / 2;
  const tampa = new THREE.Mesh(new THREE.PlaneGeometry(CW, CD), papel(tex.topo));
  tampa.position.set(0, CH, 0); tampa.rotation.x = -PI / 2;
  const base = new THREE.Mesh(new THREE.PlaneGeometry(CW, CD), papel(null, { cor: '#14161c' }));
  base.position.set(0, 0.004, 0); base.rotation.x = PI / 2;
  caixa.add(frente, fundo, costas, latE, latD, tampa, base);
  // quinas em tinta
  const quinas = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(CW, CH, CD)),
    new THREE.LineBasicMaterial({ color: '#14161c' }),
  );
  quinas.position.y = CH / 2;
  caixa.add(quinas);

  const bandeja = new THREE.Mesh(new THREE.PlaneGeometry(janW * 0.94, janH * 1.02), new THREE.ShaderMaterial({
    uniforms: { uMapa: { value: tex.bandeja }, uAlfa: { value: 0.75 } },
    vertexShader: PAPEL_VS, fragmentShader: MASCARA_FS, transparent: true, depthWrite: false,
  }));
  bandeja.position.set(0, janY + janH / 2, -CD / 2 + 0.07);
  bandeja.renderOrder = 2;
  caixa.add(bandeja);

  // janela de acetato com dobradiça na borda esquerda
  const dobra = new THREE.Group();
  dobra.position.set(-janW / 2, janY + janH / 2, CD / 2 + 0.004);
  const geoAcet = new THREE.PlaneGeometry(janW, janH, 10, 16);
  const pa = geoAcet.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const u = pa.getX(i) / janW + 0.5, v = pa.getY(i) / janH + 0.5;
    pa.setZ(i, 0.03 * Math.max(0, Math.sin(PI * u)) * Math.max(0, Math.sin(PI * v)));
  }
  geoAcet.translate(janW / 2, 0, 0);
  geoAcet.computeVertexNormals();
  const acetMat = new THREE.ShaderMaterial({
    uniforms: { uAlfa: { value: 1 } }, vertexShader: PAPEL_VS, fragmentShader: ACETATO_FS,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const acetato = new THREE.Mesh(geoAcet, acetMat);
  acetato.renderOrder = 10;
  dobra.add(acetato);
  caixa.add(dobra);

  // selo holográfico atravessando a emenda da janela, do lado da abertura
  const seloPivo = new THREE.Group();
  seloPivo.position.set(janW / 2 + 0.13, janY + janH * 0.6, CD / 2 + 0.012);
  const seloMat = new THREE.ShaderMaterial({
    uniforms: { uMapa: { value: tex.selo }, uAlfa: { value: 1 }, uTempo: { value: 0 } },
    vertexShader: PAPEL_VS, fragmentShader: SELO_FS, transparent: true, side: THREE.DoubleSide,
  });
  const selo = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), seloMat);
  selo.position.x = -0.17;
  selo.renderOrder = 11;
  seloPivo.add(selo);
  caixa.add(seloPivo);

  // amarras: arame em volta dos pulsos e tornozelos, preso na bandeja
  const ESC = 0.9; // o boneco tem 1/12 de herói: cabe inteiro na janela
  const amarras = [[0.31, 0.76], [-0.31, 0.76], [0.1, 0.18], [-0.1, 0.18]].map(([x, y], i) => {
    const m = malhaToon([
      parte(new THREE.TorusGeometry(i < 2 ? 0.062 : 0.09, 0.011, 6, 22), '#c9c3b6', { r: [PI / 2, 0, 0] }),
      parte(new THREE.CylinderGeometry(0.007, 0.007, 0.24, 5), '#c9c3b6', { p: [0, 0, -0.16], r: [PI / 2, 0, 0] }),
    ]);
    m.position.set(x, y, -0.03);
    m.userData.giro = (i % 2 ? -1 : 1) * 2.2;
    caixa.add(m);
    return m;
  });

  // ---------- boneco ----------
  const figura = new THREE.Group();
  const { raiz, ossos } = criarBoneco({ leve });
  figura.add(raiz);
  figura.scale.setScalar(ESC);
  cena.add(figura);

  // ---------- capa ----------
  const capa = new THREE.Group();
  capa.position.set(0, 0, -0.7);
  const geoCapa = new THREE.PlaneGeometry(3.05, 3.05);
  geoCapa.translate(0, 1.525, 0);
  const capaMat = new THREE.ShaderMaterial({
    uniforms: {
      uMapa: { value: tex.capa }, uPlaca: { value: new THREE.Vector3() }, uDes: { value: 0 },
      uOsso: { value: vec('#f3eee3') }, uLaranja: { value: vec('#ff5b14') }, uVerde: { value: vec('#0e4a3a') }, uTinta: { value: vec('#14161c') },
    },
    vertexShader: PAPEL_VS, fragmentShader: CAPA_FS,
  });
  const folha = new THREE.Mesh(geoCapa, capaMat);
  capa.add(folha);
  cena.add(capa);

  // ---------- tamanho ----------
  let largura = 1, altura = 1, aspecto = 1;
  function redimensionar() {
    largura = el.clientWidth || innerWidth;
    altura = el.clientHeight || innerHeight;
    aspecto = largura / altura;
    renderer.setSize(largura, altura, false);
    camera.aspect = aspecto;
    camera.fov = aspecto < 1 ? 41 : 34;
    camera.updateProjectionMatrix();
    U.uRes.value.set(largura * pr, altura * pr);
    U.uPonto.value = (aspecto < 1 ? 4.6 : 5.6) * pr;
    U.uLinha.value = (aspecto < 1 ? 2.1 : 2.6) * pr;
  }

  // ---------- estado ----------
  const estado = { junta: '', juntaN: 0, registro: 0, pose: 0, cliques: 0 };
  const camPos = new THREE.Vector3(), camAlvo = new THREE.Vector3();
  let camOff = 0.12;
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  function chaveCamera(p) {
    let i = 0;
    while (i < CAM.length - 2 && p > CAM[i + 1][0]) i++;
    const a = CAM[i], b = CAM[i + 1];
    const t = suave(faixa(p, a[0], b[0]));
    camPos.set(...a[1]).lerp(tmpA.set(...b[1]), t);
    camAlvo.set(...a[2]).lerp(tmpB.set(...b[2]), t);
    camOff = mix(a[3], b[3], t);
    if (aspecto < 1) {
      // em pé: afasta a câmera pra caber a largura e sobe a imagem (o texto fica embaixo)
      const k = 1 + (1 - aspecto) * 0.62;
      camPos.sub(camAlvo).multiplyScalar(k).add(camAlvo);
    }
  }

  const nomes = JUNTAS.map((j) => j[0]);
  const clique = Object.fromEntries(nomes.map((n) => [n, 0]));
  let ultimoK = {}, ultimaTrans = -2;
  const ZERO = [0, 0, 0];
  const PASSOS = 4;

  function poses(p) {
    let ia = 0, ib = 0, t = 1, ti = -1;
    TEMPO.trans.forEach(([a, b], i) => { if (p >= a) { ti = i; ia = i; ib = i + 1; t = faixa(p, a, b); } });
    if (ti !== ultimaTrans) { ultimoK = {}; ultimaTrans = ti; }
    const A = POSES3D[ia], B = POSES3D[ib];
    const ts = suave(t);
    const ra = A.raiz || [0, 0, 0, 0], rb = B.raiz || [0, 0, 0, 0];
    raiz.position.set(mix(ra[0], rb[0], ts), mix(ra[1], rb[1], ts), mix(ra[2], rb[2], ts));
    raiz.rotation.y = rad(mix(ra[3], rb[3], ts));
    const qa = A.quadril || ZERO, qb = B.quadril || ZERO;
    ossos.quadril.rotation.set(rad(mix(qa[0], qb[0], ts)), rad(mix(qa[1], qb[1], ts)), rad(mix(qa[2], qb[2], ts)));
    nomes.forEach((n, j) => {
      const d = (j / nomes.length) * 0.4;
      const tj = clamp01((t - d) / 0.6);
      let s, k;
      if (tj >= 1) { s = 1; k = PASSOS; } else {
        k = Math.floor(tj * PASSOS);
        s = (k + suave(Math.min(1, (tj * PASSOS - k) / 0.32))) / PASSOS;
      }
      if (ti >= 0 && ultimoK[n] !== undefined && k !== ultimoK[n]) {
        clique[n] = 1; estado.junta = JUNTAS[j][1]; estado.juntaN = j + 1; estado.cliques++;
      }
      ultimoK[n] = k;
      const a = A[n] || ZERO, b = B[n] || ZERO;
      ossos[n].rotation.set(rad(mix(a[0], b[0], s)), rad(mix(a[1], b[1], s)), rad(mix(a[2], b[2], s)));
    });
    estado.pose = ti < 0 ? 0 : (t > 0.5 ? ib : ia);
    return ti >= 0 && t < 1 ? Math.sin(PI * t) : 0;
  }

  function aplicar(p, dt, tempo) {
    // lacre e janela
    const sp = faixa(p, ...TEMPO.selo);
    seloPivo.rotation.y = suave(sp) * 2.2;
    seloPivo.position.y = janY + janH * 0.6 + sp * sp * 0.5;
    seloPivo.position.z = CD / 2 + 0.012 + sp * 0.5;
    seloMat.uniforms.uAlfa.value = 1 - faixa(sp, 0.75, 1);
    seloPivo.visible = sp < 1;
    seloMat.uniforms.uTempo.value = tempo;
    const jp = suave(faixa(p, ...TEMPO.janela));
    dobra.rotation.y = -jp * 1.95;
    // amarras estouram uma por uma
    amarras.forEach((m, i) => {
      const a = TEMPO.amarras[0] + i * 0.007;
      const t = faixa(p, a, a + 0.012);
      const s = 1 - suave(t);
      m.scale.setScalar(Math.max(0.0001, s));
      m.rotation.z = t * m.userData.giro;
      m.visible = t < 1;
    });
    // saída do boneco
    const so = suave(faixa(p, ...TEMPO.saida));
    figura.position.set(0, 0.012 * (1 - so) + Math.sin(PI * so) * 0.12, mix(-0.03, 1.1, so));
    // caixa recua
    const cx = suave(faixa(p, ...TEMPO.caixa));
    caixa.position.set(mix(0, -2.15, cx), 0, mix(0, -1.6, cx));
    caixa.rotation.y = mix(0, 0.55, cx);
    bandeja.material.uniforms.uAlfa.value = 0.75;
    // poses
    const bump = poses(p);
    const regPx = bump * 7;
    estado.registro = regPx / 3.78;
    U.uReg.value.set(regPx * 0.86 * pr, -regPx * 0.5 * pr);
    nomes.forEach((n) => {
      if (clique[n] > 0) clique[n] = Math.max(0, clique[n] - dt * 3.2);
      ossos[n].userData.fill.uniforms.uClique.value = clique[n];
    });
    // capa
    const cs = suave(faixa(p, ...TEMPO.capaSobe));
    folha.scale.y = Math.max(0.001, cs);
    folha.visible = cs > 0.001;
    const [c1, c2, c3] = TEMPO.chapas;
    capaMat.uniforms.uPlaca.value.set(faixa(p, ...c1), faixa(p, ...c2), faixa(p, ...c3));
    capaMat.uniforms.uDes.value = bump * 0.4;
    // sombras no chão
    const fp = figura.position;
    chaoMat.uniforms.uB1.value.set(fp.x, fp.z + 0.02, 0.42 + raiz.position.y * 0.4, 0.78 - Math.max(0, raiz.position.y) * 1.2);
    chaoMat.uniforms.uB2.value.set(caixa.position.x, caixa.position.z, 0.95, 0.62);
    chaoMat.uniforms.uGiro.value = caixa.rotation.y;
  }

  // ---------- laço ----------
  let p = 0, alvoP = 0, ativo = true, raf = 0, ultimo = performance.now(), tempo = 0;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let quadros = 0, janela = 0, rebaixado = false, ultimoDesenho = -1;

  function desenhar() {
    chaveCamera(p);
    camera.position.set(camPos.x + mouse.sx * 0.28, camPos.y - mouse.sy * 0.16, camPos.z);
    camera.lookAt(camAlvo);
    if (aspecto >= 1) camera.setViewOffset(largura, altura, -largura * camOff, 0, largura, altura);
    else camera.setViewOffset(largura, altura, 0, altura * 0.15, largura, altura);
    renderer.render(cena, camera);
  }

  function quadro(agora) {
    raf = requestAnimationFrame(quadro);
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    if (!ativo) return;
    tempo += dt;
    p += (alvoP - p) * Math.min(1, dt * 5.5);
    if (Math.abs(alvoP - p) < 0.00015) p = alvoP;
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 2.5);
    mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 2.5);
    const piscando = nomes.some((n) => clique[n] > 0);
    const mexendo = Math.abs(mouse.x - mouse.sx) + Math.abs(mouse.y - mouse.sy) > 0.001;
    if (p === ultimoDesenho && !piscando && !mexendo && p > 0.12) return; // parado: não redesenha
    ultimoDesenho = p;
    aplicar(p, dt, tempo);
    desenhar();
    if (!rebaixado) {
      quadros++; janela += dt;
      if (janela > 3) {
        if (quadros / janela < 30 && pr > 1) { pr = 1; renderer.setPixelRatio(pr); redimensionar(); rebaixado = true; }
        quadros = 0; janela = 0;
      }
    }
  }

  redimensionar();
  addEventListener('resize', () => { redimensionar(); ultimoDesenho = -1; });
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  // aquecimento: tudo visível, compila os programas e sobe as texturas durante o loader
  aplicar(0.9, 0, 0);
  cena.traverse((o) => { o.visible = true; });
  folha.scale.y = 1;
  chaveCamera(0.5);
  camera.position.copy(camPos); camera.lookAt(camAlvo);
  await renderer.compileAsync(cena, camera).catch(() => renderer.compile(cena, camera));
  Object.values(tex).forEach((t) => renderer.initTexture(t));
  renderer.render(cena, camera);
  ultimaTrans = -2;
  aplicar(0, 0, 0);
  Object.keys(clique).forEach((n) => { clique[n] = 0; });
  estado.junta = ''; estado.juntaN = 0;
  desenhar();
  raf = requestAnimationFrame(quadro);

  return {
    set progresso(v) { alvoP = clamp01(v); },
    get progresso() { return p; },
    set ativo(v) { ativo = v; if (v) { ultimo = performance.now(); ultimoDesenho = -1; } },
    get ativo() { return ativo; },
    estado,
    destruir() { cancelAnimationFrame(raf); renderer.dispose(); },
  };
}
