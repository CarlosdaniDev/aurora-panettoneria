# Aurora Panettoneria · Natal 2026

Landing page de e-commerce sazonal (marca fictícia) com animações de scroll, vitrine com holofote e montador de kit de presente. Projeto de portfólio.

![Hero com a caixa 3D](docs/hero.jpg)

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS v4 · Three.js · GSAP + ScrollTrigger · Lenis

**Site no ar:** https://carlosdanidev.github.io/aurora-panettoneria/

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera a pasta dist/
```

## O que tem e onde está

| Seção | Arquivo | Técnica |
| --- | --- | --- |
| Intro (chocolate escorrendo + cortina) | `src/components/Intro.tsx` | timeline do GSAP, SVG gerado por código, canvas de partículas |
| Hero "o SABOR do NATAL" | `src/components/Hero.tsx` | seção travada (`pin`) no desktop enquanto a tampa abre, contagem regressiva |
| Caixa 3D | `src/components/Box3D.tsx` | Three.js puro: faces desenhadas em `<canvas>` viram textura, arrastar com inércia, tampa com dobradiça ligada ao scroll, brilhos com `Points`, fallback em imagem se não houver WebGL |
| Faixa dourada | `Marquee` em `Sections.tsx` | `x` ligado à rolagem (`scrub`) |
| Panettone & Chocottone | `Duo` em `Sections.tsx` | `gsap.matchMedia` (animação diferente no desktop e no celular) |
| Coleção | `Collection` em `Sections.tsx` | `ScrollTrigger.batch` para os cards entrarem em lote |
| Vitrine | `src/components/Showcase.tsx` | variável CSS `--spot` animada pelo GSAP, teclado (setas), scroller com snap |
| Monte seu kit | `src/components/KitBuilder.tsx` | estado em React, desconto por faixa, embrulho com `clip-path` e laço `elastic.out` |
| Carrinho | `src/context/CartContext.tsx`, `src/components/CartDrawer.tsx` | Context API, gaveta lateral, quantidades, kits com conteúdo e cartão, frete grátis, salvo no `localStorage`, pedido pronto pelo WhatsApp |
| Rolagem suave | `src/lib/motion.ts` | Lenis sincronizado com o ScrollTrigger |

Tudo respeita `prefers-reduced-motion`: quem desliga animações no sistema vê o site estático.

## Telas

| Monte seu kit | Carrinho |
| --- | --- |
| ![Kit embrulhado](docs/kit.jpg) | ![Carrinho com pedido pelo WhatsApp](docs/carrinho.jpg) |

## Desempenho

- O Three.js fica num arquivo separado (`React.lazy`) e só é montado durante a pausa da intro.
- Shaders compilados em paralelo (`compileAsync`), resolução do 3D limitada (1,25× no celular, 1,5× no PC).
- Imagens em `.webp` no tamanho em que aparecem, versões menores no celular (`srcSet`) e `loading="lazy"`.
- Rolagem suave com limite de velocidade (Lenis `virtualScroll`), para as animações não passarem rápido demais.

## Imagens

As embalagens foram geradas com IA no Canva e recortadas com `scripts/cutout.py` (remove o fundo branco e salva `.webp` com transparência):

```bash
pip install pillow numpy scipy
python scripts/cutout.py caixa.png src/assets/products/classico.webp 900
```

Para trocar uma embalagem, substitua o arquivo em `src/assets/products/` mantendo o nome.

---
Marca, produtos, preços e contatos são fictícios.
