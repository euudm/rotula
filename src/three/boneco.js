// Fagulha, o boneco do hero. Personagem nosso (Liga do Mormaço, editora inventada Prensa Trovão).
// Esqueleto de grupos com 14 juntas articuláveis, cada osso é UMA geometria (peças fundidas) com
// cor por vértice. Dois materiais por osso:
//   preenchimento: toon de 3 tons, sombra em retícula de pontos na tela, brilho chapado;
//                  é a "chapa de cor" e pode sair de registro (uReg desloca em pixels de tela)
//   contorno:      casco invertido com espessura constante em pixels, é a "chapa de tinta"
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const COR = {
  laranja: '#ff5b14', verde: '#1a6650', osso: '#f3eee3', junta: '#3a3d46', visor: '#1b1e26', tinta: '#14161c',
};

// as 14 juntas, na ordem em que "clicam" numa troca de pose (de cima pra baixo)
export const JUNTAS = [
  ['pescoco', 'pescoço'], ['abdomen', 'abdômen'],
  ['ombroD', 'ombro dir.'], ['ombroE', 'ombro esq.'], ['cotoveloD', 'cotovelo dir.'], ['cotoveloE', 'cotovelo esq.'],
  ['pulsoD', 'pulso dir.'], ['pulsoE', 'pulso esq.'],
  ['quadrilD', 'quadril dir.'], ['quadrilE', 'quadril esq.'], ['joelhoD', 'joelho dir.'], ['joelhoE', 'joelho esq.'],
  ['tornozeloD', 'tornozelo dir.'], ['tornozeloE', 'tornozelo esq.'],
];

// uniforms compartilhados por todos os materiais do boneco (e das amarras)
export const U = {
  uLuz: { value: new THREE.Vector3(-0.45, 0.9, 0.65).normalize() },
  uReg: { value: new THREE.Vector2(0, 0) },
  uRes: { value: new THREE.Vector2(1, 1) },
  uPonto: { value: 6 },
  uLinha: { value: 2.6 },
  uTinta: { value: new THREE.Color(COR.tinta) },
};

const FILL_VS = /* glsl */ `
  attribute vec3 color;
  attribute float aJunta;
  uniform vec2 uReg, uRes;
  varying vec3 vCor, vN, vP;
  varying float vJ;
  void main() {
    vCor = color; vJ = aJunta;
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vP = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
    gl_Position.xy += uReg * 2.0 / uRes * gl_Position.w;
  }
`;
const FILL_FS = /* glsl */ `
  uniform vec3 uLuz;
  uniform float uPonto, uClique;
  varying vec3 vCor, vN, vP;
  varying float vJ;
  void main() {
    vec3 N = normalize(vN);
    vec3 V = normalize(cameraPosition - vP);
    float luz = dot(N, uLuz) * 0.5 + 0.5;
    vec3 c = vCor;
    vec3 sombra = c * vec3(0.6, 0.58, 0.66);
    // retícula girada 45 graus, presa à tela (como impressão), cresce com a sombra
    vec2 q = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / uPonto;
    float r = length(fract(q) - 0.5);
    float cobre = smoothstep(0.74, 0.3, luz);
    float raio = sqrt(cobre) * 0.64;
    float ponto = 1.0 - smoothstep(raio - 0.07, raio + 0.07, r);
    vec3 cor = mix(c, sombra, ponto);
    cor = mix(cor, sombra * 0.86, step(luz, 0.24));
    float esp = pow(max(dot(N, normalize(uLuz + V)), 0.0), 50.0);
    cor = mix(cor, vec3(1.0, 0.985, 0.95), step(0.5, esp) * 0.8);
    cor = mix(cor, vec3(1.0, 0.42, 0.12), vJ * uClique * 0.85);
    gl_FragColor = vec4(cor, 1.0);
  }
`;
const LINHA_VS = /* glsl */ `
  uniform vec2 uRes;
  uniform float uLinha;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vec4 clip = projectionMatrix * viewMatrix * w;
    vec3 nW = normalize(mat3(modelMatrix) * normal);
    vec2 nc = (projectionMatrix * viewMatrix * vec4(nW, 0.0)).xy;
    float l = length(nc);
    if (l > 1e-5) clip.xy += nc / l * uLinha * 2.0 / uRes * clip.w;
    gl_Position = clip;
  }
`;
const LINHA_FS = /* glsl */ `
  uniform vec3 uTinta;
  void main() { gl_FragColor = vec4(uTinta, 1.0); }
`;

export function materiaisToon() {
  const fill = new THREE.ShaderMaterial({
    uniforms: { ...U, uClique: { value: 0 } }, vertexShader: FILL_VS, fragmentShader: FILL_FS,
  });
  const linha = new THREE.ShaderMaterial({
    uniforms: U, vertexShader: LINHA_VS, fragmentShader: LINHA_FS, side: THREE.BackSide,
  });
  return { fill, linha };
}

const v3 = (a) => new THREE.Vector3(...a);
export function parte(geo, cor, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], junta = 0 } = {}) {
  Object.keys(geo.attributes).forEach((k) => { if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k); });
  // tudo indexado pra fundir sem triplicar vértices (a RoundedBox vem sem índice)
  const g = geo.index ? geo : mergeVertices(geo);
  g.applyMatrix4(new THREE.Matrix4().compose(v3(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), v3(s)));
  const n = g.attributes.position.count, c = new THREE.Color(cor);
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  g.setAttribute('aJunta', new THREE.BufferAttribute(new Float32Array(n).fill(junta), 1));
  return g;
}

export function malhaToon(partes) {
  const geo = mergeGeometries(partes);
  const { fill, linha } = materiaisToon();
  const g = new THREE.Group();
  const mf = new THREE.Mesh(geo, fill), ml = new THREE.Mesh(geo, linha);
  g.add(mf, ml);
  g.userData.fill = fill;
  return g;
}

export function criarBoneco({ leve = false } = {}) {
  const seg = leve ? 0.6 : 1;
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, Math.round(5 * seg), Math.round(14 * seg));
  const esf = (r) => new THREE.SphereGeometry(r, Math.round(18 * seg), Math.round(12 * seg));
  const cx = (w, h, d, rr = 0.03) => new RoundedBoxGeometry(w, h, d, 3, rr);
  const cil = (r, h) => new THREE.CylinderGeometry(r, r, h, Math.round(14 * seg));
  const { laranja: LA, verde: VE, osso: OS, junta: JU, visor: VI } = COR;

  const ossos = {};
  const raiz = new THREE.Group();
  const osso = (nome, pai, pos, partes) => {
    const o = new THREE.Group();
    o.name = nome;
    o.position.set(...pos);
    pai.add(o);
    if (partes.length) {
      const m = malhaToon(partes);
      o.add(m);
      o.userData.fill = m.userData.fill;
    }
    ossos[nome] = o;
    return o;
  };

  const quadril = osso('quadril', raiz, [0, 1.0, 0], [
    parte(cx(0.34, 0.2, 0.22, 0.06), VE, { p: [0, -0.03, 0] }),
    parte(cx(0.37, 0.075, 0.245, 0.03), JU, { p: [0, 0.06, 0] }),
    parte(cx(0.09, 0.07, 0.04, 0.015), OS, { p: [0, 0.06, 0.125] }),
  ]);
  const abdomen = osso('abdomen', quadril, [0, 0.07, 0], [
    parte(esf(0.1), JU, { junta: 1 }),
    parte(cx(0.27, 0.2, 0.19, 0.07), LA, { p: [0, 0.11, 0] }),
    parte(cx(0.47, 0.31, 0.28, 0.1), LA, { p: [0, 0.3, 0] }),
    parte(cx(0.36, 0.2, 0.06, 0.03), VE, { p: [0, 0.31, 0.125] }),
    parte(cx(0.1, 0.1, 0.035, 0.012), OS, { p: [0, 0.31, 0.162], r: [0, 0, Math.PI / 4] }),
    parte(esf(0.125), VE, { p: [0.27, 0.38, 0], s: [1, 0.72, 1] }),
    parte(esf(0.125), VE, { p: [-0.27, 0.38, 0], s: [1, 0.72, 1] }),
  ]);
  const pescoco = osso('pescoco', abdomen, [0, 0.45, 0], [
    parte(esf(0.062), JU, { junta: 1 }),
    parte(cil(0.05, 0.1), JU, { p: [0, 0.05, 0] }),
  ]);
  osso('cabeca', pescoco, [0, 0.1, 0], [
    parte(esf(0.13), VE, { p: [0, 0.07, 0], s: [0.92, 1.06, 1] }),
    parte(cx(0.21, 0.06, 0.1, 0.028), VI, { p: [0, 0.075, 0.075] }),
    parte(cx(0.11, 0.05, 0.08, 0.02), OS, { p: [0, -0.01, 0.07] }),
    parte(cx(0.035, 0.13, 0.2, 0.014), LA, { p: [0, 0.2, -0.01], r: [0.25, 0, 0] }),
  ]);

  [['E', 1], ['D', -1]].forEach(([L, s]) => {
    const ombro = osso('ombro' + L, abdomen, [s * 0.29, 0.37, 0], [
      parte(esf(0.078), JU, { junta: 1 }),
      parte(cap(0.066, 0.18), LA, { p: [0, -0.15, 0] }),
    ]);
    const cot = osso('cotovelo' + L, ombro, [0, -0.3, 0], [
      parte(esf(0.06), JU, { junta: 1 }),
      parte(cap(0.072, 0.13), VE, { p: [0, -0.15, 0] }),
      parte(cil(0.078, 0.03), OS, { p: [0, -0.2, 0] }),
    ]);
    osso('pulso' + L, cot, [0, -0.27, 0], [
      parte(esf(0.045), JU, { junta: 1 }),
      parte(cx(0.1, 0.11, 0.1, 0.035), OS, { p: [0, -0.07, 0.005] }),
    ]);
    const qd = osso('quadril' + L, quadril, [s * 0.11, -0.04, 0], [
      parte(esf(0.088), JU, { junta: 1 }),
      parte(cap(0.09, 0.27), LA, { p: [0, -0.22, 0] }),
    ]);
    const jo = osso('joelho' + L, qd, [0, -0.44, 0], [
      parte(esf(0.076), JU, { junta: 1 }),
      parte(esf(0.072), VE, { p: [0, 0.0, 0.055], s: [1, 1, 0.6] }),
      parte(cap(0.078, 0.25), VE, { p: [0, -0.21, 0] }),
    ]);
    osso('tornozelo' + L, jo, [0, -0.42, 0], [
      parte(esf(0.05), JU, { junta: 1 }),
      parte(cx(0.125, 0.09, 0.25, 0.035), OS, { p: [0, -0.055, 0.045] }),
    ]);
  });

  return { raiz, ossos };
}

// ---------- poses (graus; x dobra pra frente/trás, y gira, z abre pro lado) ----------
// E = esquerda do boneco (+x quando ele olha pra câmera). raiz: [x, y, z, giro]
export const POSES3D = [
  { // 01 bandeja
    raiz: [0, 0, 0, 0], quadril: [0, 0, 0],
    ombroE: [0, 0, 5], ombroD: [0, 0, -5],
  },
  { // 02 guarda
    raiz: [0, -0.08, 0, 0], quadril: [0, 28, 0],
    abdomen: [6, -14, 0], pescoco: [-4, -18, 0],
    ombroE: [-70, 0, 22], cotoveloE: [-118, 0, 0], pulsoE: [0, 0, -10],
    ombroD: [-42, 0, -28], cotoveloD: [-122, 0, 0], pulsoD: [0, 0, 10],
    quadrilE: [-30, 0, 12], joelhoE: [45, 0, 0], tornozeloE: [-14, 0, -8],
    quadrilD: [15, 0, -12], joelhoD: [16, 0, 0], tornozeloD: [-30, 0, 8],
  },
  { // 03 salto
    raiz: [0, 0.34, 0, 0], quadril: [-8, -12, 0],
    abdomen: [-10, 10, 0], pescoco: [-16, 0, 0],
    ombroD: [0, 0, -165], cotoveloD: [-18, 0, 0],
    ombroE: [38, 0, 32], cotoveloE: [-62, 0, 0],
    quadrilE: [-95, 0, 5], joelhoE: [112, 0, 0], tornozeloE: [22, 0, 0],
    quadrilD: [14, 0, -6], joelhoD: [58, 0, 0], tornozeloD: [32, 0, 0],
  },
  { // 04 soco carregado
    raiz: [0, -0.17, 0, 0], quadril: [0, -34, 0],
    abdomen: [4, -30, 0], pescoco: [-4, 36, 0],
    ombroD: [-88, 0, -6], cotoveloD: [-6, 0, 0], pulsoD: [0, 0, 0],
    ombroE: [26, 0, 30], cotoveloE: [-122, 0, 0],
    quadrilE: [-55, 0, 12], joelhoE: [60, 0, 0], tornozeloE: [-6, 0, -10],
    quadrilD: [30, 0, -14], joelhoD: [12, 0, 0], tornozeloD: [-22, 0, 12],
  },
  { // 05 pose de capa
    raiz: [0, -0.045, 0, 0], quadril: [0, 14, 0],
    abdomen: [-8, -10, 0], pescoco: [-14, 22, 0],
    ombroD: [-14, 0, -150], cotoveloD: [-24, 0, 0], pulsoD: [0, 0, 0],
    ombroE: [10, -30, 44], cotoveloE: [-96, 0, 0], pulsoE: [0, 0, 20],
    quadrilE: [0, 0, 18], joelhoE: [0, 0, 0], tornozeloE: [0, 0, -18],
    quadrilD: [0, 0, -18], joelhoD: [0, 0, 0], tornozeloD: [0, 0, 18],
  },
];
