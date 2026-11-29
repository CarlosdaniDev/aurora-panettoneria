import pedestal from '../assets/scenes/pedestal.webp'
import type { Product } from '../data/products'
import { reducedMotion } from '../lib/motion'

/** Pedestal de mármore preto com aro dourado (foto gerada no Canva, fundo recortado) */
export function Pedestal({ className = '' }: { className?: string }) {
  return <img src={pedestal} alt="" aria-hidden="true" loading="lazy" decoding="async" draggable={false} className={`block w-full ${className}`} />
}

/** Caixa do produto em cima do pedestal. A classe "lift" é o alvo das animações GSAP. */
export default function Podium({ product, float = false, className = '' }: { product: Product; float?: boolean; className?: string }) {
  const s = product.scale ?? 1
  return (
    <div className={`podium flex w-full flex-col items-center ${className}`}>
      <div className="lift relative z-[2] flex w-[58%] justify-center">
        <div className={float && !reducedMotion ? 'float' : ''} style={{ width: `${s * 100}%` }}>
          <img src={product.img} alt={product.name} loading="lazy" decoding="async" className="product-img block w-full" draggable={false} />
        </div>
      </div>
      <Pedestal className="ped -mt-[9.5%] drop-shadow-[0_24px_30px_rgba(0,0,0,.55)]" />
    </div>
  )
}
