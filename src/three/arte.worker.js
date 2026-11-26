// Worker das artes impressas: desenha tudo num OffscreenCanvas e devolve os pixels crus
// (buffer transferível). Na thread principal viram DataTexture: nada de ImageBitmap de GPU,
// que falha em alguns drivers na hora de subir pra textura.
import { TODAS, usarFontes } from './arte.desenho.js';

self.onmessage = async ({ data }) => {
  const { fontes } = data;
  try {
    if (self.FontFace && self.fonts) {
      const carregadas = await Promise.all(fontes.map(({ familia, url, peso }) => {
        const f = new FontFace(familia, `url(${url})`, { weight: String(peso) });
        return f.load().then((ff) => { self.fonts.add(ff); return true; }).catch(() => false);
      }));
      if (carregadas.every(Boolean)) usarFontes(fontes[0].familia, fontes[1].familia);
    }
  } catch { /* segue com fonte de sistema */ }

  const novo = (w, h) => new OffscreenCanvas(w, h);
  const saida = {}, transf = [];
  for (const [nome, desenhar] of Object.entries(TODAS)) {
    const c = desenhar(novo);
    const img = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
    saida[nome] = { w: c.width, h: c.height, data: img.data };
    transf.push(img.data.buffer);
  }
  self.postMessage(saida, transf);
};
