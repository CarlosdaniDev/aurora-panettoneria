import { Component, type ReactNode } from 'react'

/** Se algo dentro dele quebrar (ex.: o arquivo do 3D não baixou no 4G ruim),
 *  mostra o fallback no lugar em vez de derrubar o site inteiro (tela branca). */
export default class ErrorBoundary extends Component<{ fallback: ReactNode; onError?: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.warn('[Aurora] parte da página falhou, usando a versão simples:', error)
    this.props.onError?.()
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
