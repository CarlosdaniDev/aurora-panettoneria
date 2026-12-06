# Aurora Panettoneria · Natal 2026

Landing page de e-commerce sazonal para uma marca fictícia de panetones. Tem uma caixa 3D que abre com o scroll, um montador de kit de presente com embrulho animado e um carrinho que fecha o pedido pelo WhatsApp. Projeto de portfólio feito para treinar animação web de alto nível sem sacrificar desempenho em celular.

**🔗 Site no ar:** https://carlosdanidev.github.io/aurora-panettoneria/

![Demonstração: intro, caixa 3D abrindo com o scroll e seções do site](docs/demo.gif)

![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8?logo=tailwindcss&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.170-000?logo=threedotjs&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-ScrollTrigger-88ce02?logo=greensock&logoColor=white)

## Destaques

- **Caixa 3D em Three.js puro.** Ela gira com o dedo ou o mouse, com inércia. A tampa abre conforme a rolagem e o panetone sobe de dentro dela, seguido por uma fatia que se solta.
- **Monte seu kit.** Você escolhe o tamanho da caixa, o papel de presente e escreve um cartão. O desconto aumenta conforme a caixa enche, e o embrulho é animado com som sintetizado.
- **Carrinho completo.** Gaveta lateral, quantidades, kits com conteúdo, barra de frete grátis e pedido montado direto no WhatsApp. O carrinho fica salvo no navegador.
- **Responsivo de verdade.** O layout e as animações mudam no celular (`gsap.matchMedia`), em vez de só encolher.
- **Acessível.** Respeita `prefers-reduced-motion`, funciona pelo teclado, devolve o foco ao fechar a gaveta e marca as partes decorativas com `aria-hidden`.

| Celular | Coleção | Monte seu kit | Carrinho |
| --- | --- | --- | --- |
| ![Hero no celular](docs/mobile-hero.jpg) | ![Coleção no celular](docs/mobile-colecao.jpg) | ![Kit embrulhado](docs/kit.jpg) | ![Carrinho com pedido pelo WhatsApp](docs/carrinho.jpg) |

## Desafios que resolvi

**3D bonito sem travar celular fraco.** A resolução da caixa é decidida pelo próprio aparelho. O site começa em 1,75×, mede o tempo de quadro **uma única vez** durante a intro (quando ninguém está olhando para a caixa) e, se o aparelho não aguentar, baixa a resolução. Depois disso ela fica fixa. A primeira versão ajustava a resolução continuamente e causava engasgos no meio da animação, por isso a medição passou a acontecer só no início.

**Intro sem engasgo.** O 3D fica num arquivo separado (`React.lazy`), e a montagem é dividida em vários quadros: primeiro o tamanho, depois a compilação dos shaders em paralelo (`compileAsync`) e por último o envio das texturas para a GPU. A intro só começa quando o 3D avisa que está pronto. Esse aviso é guardado numa *promise*, não num evento, então não se perde se o 3D terminar antes da intro começar a ouvir.

**Rede ruim não quebra a página.** Cada imagem da caixa tenta carregar de novo se falhar, e a caixa é pintada na hora com uma versão dourada, recebendo a arte assim que ela chega. Se o próprio arquivo do 3D não baixar, um `ErrorBoundary` mostra a caixa em imagem estática no lugar, sem tela branca.

**Lista animada sem bug.** No kit, cada panetone tem um id estável. Antes, os itens eram identificados pela posição: ao remover um, o React reaproveitava o elemento ainda com a animação de saída, e o item seguinte ficava invisível. Hoje há também uma trava contra cliques rápidos e atualizações funcionais de estado.

**Dados salvos que não derrubam o site.** O carrinho lido do `localStorage` passa por validação: produto inexistente é descartado e a quantidade fica entre 1 e 20. Um dado antigo ou editado à mão não quebra a página.

**Rolagem suave com ScrollTrigger.** O Lenis é sincronizado com o ScrollTrigger e a velocidade da roda tem um limite, para as animações não passarem rápido demais. O zoom de telas grandes é aplicado por bloco, e não no `<html>`, porque no `<html>` ele quebrava o cálculo das seções travadas (`pin`).

## Modo gravação

Abra o site com `?rec` no final do link: https://carlosdanidev.github.io/aurora-panettoneria/?rec

Esse modo esconde o cursor e as dicas e faz um passeio automático e suave pelo site: a caixa abrindo, a coleção, a vitrine, o kit sendo embrulhado e o rodapé. Foi feito para gravar a tela e gerar vídeos para redes sociais.

## Rodar localmente

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera a pasta dist/
npm run lint     # oxlint
```

O deploy é automático: cada push na `main` roda o build no GitHub Actions e publica no GitHub Pages (`.github/workflows/deploy.yml`).

## Estrutura

| Parte | Arquivo | Técnica |
| --- | --- | --- |
| Configuração | `src/config.ts` | WhatsApp, frete grátis e data da ceia num lugar só |
| Intro | `src/components/Intro.tsx` | timeline do GSAP, chocolate em SVG gerado por código, partículas em canvas |
| Hero | `src/components/Hero.tsx` | seção travada (`pin`) enquanto a tampa abre, contagem que vira "Feliz Natal" e passa ao ano seguinte |
| Caixa 3D | `src/components/Box3D.tsx` | faces desenhadas em `<canvas>` com mapa de material (efeito *hot stamping*), dobradiça ligada ao scroll, brilhos com `Points` |
| Faixa e Duo | `src/components/Sections.tsx` | `scrub`, `gsap.matchMedia`, `ScrollTrigger.batch` |
| Vitrine | `src/components/Showcase.tsx` | variável CSS `--spot` animada pelo GSAP, navegação pelas setas do teclado |
| Monte seu kit | `src/components/KitBuilder.tsx` | desconto por faixa, embrulho com `clip-path`, laço com `elastic.out` |
| Carrinho | `src/context/CartContext.tsx`, `src/components/CartDrawer.tsx` | Context API, `localStorage` validado, pedido via WhatsApp |
| Rolagem e sons | `src/lib/motion.ts`, `src/lib/sfx.ts` | Lenis + ScrollTrigger, sons gerados com Web Audio (sem arquivos) |

## Imagens

As embalagens foram geradas com IA no Canva e tratadas com scripts Python em `scripts/`:

- `cutout.py` remove o fundo e salva em `.webp` com transparência;
- `unwarp.py` desentorta a frente e a lateral da caixa para virarem textura do 3D.

```bash
pip install pillow numpy scipy
python scripts/cutout.py caixa.png src/assets/products/classico.webp 900
```

---

Marca, produtos e preços são fictícios. O WhatsApp do pedido é o do autor, para demonstrar o fluxo de ponta a ponta.

Feito por [Carlos](https://github.com/CarlosdaniDev).
