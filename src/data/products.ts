import classico from '../assets/products/classico.webp'
import choco from '../assets/products/choco.webp'
import trufado from '../assets/products/trufado.webp'
import zero from '../assets/products/zero.webp'
import frutas from '../assets/products/frutas.webp'
import classicoPhoto from '../assets/textures/classico-photo.webp'
import chocoPhoto from '../assets/textures/choco-photo.webp'
import trufadoPhoto from '../assets/textures/trufado-photo.webp'
import zeroPhoto from '../assets/textures/zero-photo.webp'
import frutasPhoto from '../assets/textures/frutas-photo.webp'
import classicoFront from '../assets/textures/classico-front.webp'
import classicoSide from '../assets/textures/classico-side.webp'
import classicoHandle from '../assets/textures/classico-handle.webp'
import chocoFront from '../assets/textures/choco-front.webp'
import chocoSide from '../assets/textures/choco-side.webp'
import trufadoFront from '../assets/textures/trufado-front.webp'
import trufadoSide from '../assets/textures/trufado-side.webp'
import zeroFront from '../assets/textures/zero-front.webp'
import zeroSide from '../assets/textures/zero-side.webp'
import frutasFront from '../assets/textures/frutas-front.webp'
import frutasSide from '../assets/textures/frutas-side.webp'

/** dados para desenhar a embalagem em 3D (texturas feitas em canvas) */
export type BoxArt = {
  c1: string; c2: string; ink: string; ribbon: string; label: string; photo: string
  /** frente e lateral "desentortadas" da foto do Canva (scripts/unwarp.py) */
  front?: string; side?: string
  /** alça de fita recortada da foto (fica sempre de frente pra câmera) */
  handle?: string
}

export type Product = {
  id: string
  name: string
  weight: string
  desc: string
  price: number
  img: string
  /** cor do holofote e do brilho do card */
  spot: string
  /** escala da caixa (o mini é menor) */
  scale?: number
  box?: BoxArt
}

// Marca, produtos e preços fictícios (projeto de portfólio)
export const products: Product[] = [
  { id: 'classico', name: 'Panettone Clássico', weight: '500 g', price: 39.9, img: classico, spot: '#c2304a',
    box: { c1: '#f0cd6c', c2: '#b78322', ink: '#8e1a1f', ribbon: '#a3121f', label: 'PANETTONE', photo: classicoPhoto, front: classicoFront, side: classicoSide, handle: classicoHandle },
    desc: 'Massa de fermentação natural, uvas-passas e frutas cristalizadas, com raspas de laranja.' },
  { id: 'choco', name: 'Chocottone', weight: '500 g', price: 42.9, img: choco, spot: '#a2552a',
    box: { c1: '#efcb6a', c2: '#b37f20', ink: '#5a2a14', ribbon: '#5a2410', label: 'CHOCOTTONE', photo: chocoPhoto, front: chocoFront, side: chocoSide },
    desc: 'A mesma massa macia, recheada de gotas de chocolate ao leite que não derretem no forno.' },
  { id: 'trufado', name: 'Chocottone Trufado', weight: '550 g', price: 54.9, img: trufado, spot: '#8b3f86',
    box: { c1: '#6e4128', c2: '#3a1e10', ink: '#e8c26a', ribbon: '#d4a63a', label: 'TRUFADO', photo: trufadoPhoto, front: trufadoFront, side: trufadoSide },
    desc: 'Recheio cremoso de trufa meio amarga e cobertura de chocolate com crocante.' },
  { id: 'zero', name: 'Panettone Zero Açúcar', weight: '400 g', price: 44.9, img: zero, spot: '#4c78d8',
    box: { c1: '#dbeaf7', c2: '#a9c6e2', ink: '#1b2f78', ribbon: '#1b2a63', label: 'ZERO AÇÚCAR', photo: zeroPhoto, front: zeroFront, side: zeroSide },
    desc: 'Adoçado com xilitol, com frutas desidratadas e o mesmo tempo de fermentação.' },
  { id: 'frutas', name: 'Frutas Vermelhas', weight: '500 g', price: 49.9, img: frutas, spot: '#d9344e',
    box: { c1: '#d22a45', c2: '#8e0f24', ink: '#fbe9cc', ribbon: '#efe1c4', label: 'FRUTAS VERMELHAS', photo: frutasPhoto, front: frutasFront, side: frutasSide },
    desc: 'Cranberry, framboesa e morango desidratados, com gotas de chocolate branco.' },
  { id: 'familia', name: 'Panettone Família', weight: '1 kg', price: 69.9, img: classico, spot: '#d08a1c',
    desc: 'O clássico em tamanho grande, para ceias com a casa cheia. Rende cerca de 16 fatias.' },
  { id: 'mini', name: 'Mini Chocottone', weight: '80 g', price: 9.9, img: choco, spot: '#b8642a', scale: 0.72,
    desc: 'Uma porção individual para lembrancinhas de fim de ano e amigo secreto.' },
]

export const byId = Object.fromEntries(products.map((p) => [p.id, p])) as Record<string, Product>
