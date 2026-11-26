# Rótula

**Abre a caixa. Faz a pose.**

Site imersivo de uma loja de colecionáveis de bairro, a Rótula. É uma peça de portfólio: a loja, o endereço, as editoras, as linhas de boneco e todos os personagens foram inventados. Nenhum personagem, logo ou marca real aparece no texto ou no visual, e nenhuma imagem é de banco: tudo sai de código.

## O conceito

O site é a embalagem impressa em gráfica. Cartão branco-osso, tinta quase preta, laranja-segurança e verde-garrafa, com retícula de pontos no lugar de degradê. O detalhe que amarra tudo é o **registro de cor**: quando algo se mexe, a chapa de cor sai do lugar em relação à chapa de tinta, como numa impressão desalinhada. Quando a pose fecha, o registro assenta. Isso acontece no boneco 3D e também em todos os títulos do site.

## O hero

Uma rolagem de 10 telas em quatro atos, tudo em Three.js:

1. **O lacre.** A caixa do Fagulha (herói da Liga do Mormaço, editora fictícia Prensa Trovão) aparece fechada. O selo holográfico descola e a janela de acetato abre na dobradiça.
2. **A bandeja.** As amarras de arame estouram uma por uma, o boneco sai da bandeja e a caixa recua para a estante.
3. **As poses.** Quatro trocas de pose (guarda, salto, soco carregado e pose de capa). Cada uma das 14 juntas anda em degraus de catraca, como um boneco de verdade, e acende em laranja no clique. O rodapé mostra qual junta clicou e quanto o registro está desalinhado, em milímetros.
4. **A capa.** Uma folha sobe atrás dele e a capa do gibi se imprime chapa por chapa: laranja, verde e tinta, cada uma assentando no registro.

## As seções

- **Parede de ganchos:** catálogo em cartelas penduradas que balançam como pêndulo com a rolagem e o mouse, com filtro por tipo.
- **Lote numerado:** pré-venda em ingressos com o seu número no lote, contagem de dias e barra de reservas.
- **Encomenda de fora:** etiqueta de envio em que o pacote percorre a rota com a rolagem e os carimbos aparecem em cada etapa.
- **Restauro e pintura:** você arrasta o pincel sobre o busto gasto e a pintura original volta, com medidor de quanto foi restaurado.
- **Clube do mês:** caixa de papelão em CSS 3D que recebe os itens, fecha as abas, leva fita e etiqueta conforme a rolagem.
- **Mesa de troca:** você escolhe uma carta sua e uma da mesa e fecha a troca.
- **Visita:** comprovante de visita com endereço e horários, e um mapa desenhado.

## Técnica

- **Vite**, **Three.js** (carregado por import dinâmico), **GSAP + ScrollTrigger**, **Lenis** só em desktop com mouse.
- Boneco montado em código: cada osso é uma única geometria fundida, com cor por vértice. São dois materiais por osso: um toon com sombra em retícula presa à tela (é a chapa de cor, a que sai de registro) e um contorno em casco invertido com espessura constante em pixels (é a chapa de tinta).
- Luz calculada no shader, sem PMREM e sem luzes de cena. Os shaders são compilados durante o carregamento.
- Artes impressas da caixa e da capa desenhadas em **Web Worker com OffscreenCanvas**. Elas chegam como pixels crus e viram `DataTexture`. A capa guarda uma chapa de impressão em cada canal (R, G e B), e o shader imprime uma de cada vez.
- A bancada de restauro também desenha no worker. Na tela, o pincel só recorta círculos da versão pintada.
- `?lite=1` e navegadores sem WebGL recebem uma ilustração em SVG da caixa aberta, e o resto do site continua igual.
- O celular tem a mesma imersão do desktop, testado em 390x844 e 375x667 sem rolagem lateral.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5211
npm run build
npm run preview  # http://localhost:5212
```

O WhatsApp abre com a mensagem pronta e sem número (`wa.me/?text=`), já que a loja não existe.
