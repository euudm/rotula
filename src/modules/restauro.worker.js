// Worker da bancada: desenha o busto pintado e o gasto e devolve os pixels dos dois,
// junto com a grade de células que caem dentro do boneco.
import { desenharBusto, desenharGasto, gradeSilhueta } from './restauro.desenho.js';

self.onmessage = ({ data: { S, G } }) => {
  const novo = (w, h) => new OffscreenCanvas(w, h);
  // pixels crus (transferíveis): a thread principal só faz putImageData, sem decodificar bitmap de GPU
  const ler = (c) => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, S, S).data;
  const pintadoC = desenharBusto(novo, S);
  const gasto = ler(desenharGasto(novo, pintadoC, S));
  const pintado = ler(pintadoC);
  const grade = gradeSilhueta(novo, S, G);
  self.postMessage({ pintado, gasto, grade }, [pintado.buffer, gasto.buffer, grade.buffer]);
};
