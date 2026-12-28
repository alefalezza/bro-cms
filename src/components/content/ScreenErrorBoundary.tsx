import { Component, type ReactNode } from 'react'

interface ScreenErrorBoundaryProps {
  /** Address of the screen: a new one gives it another chance. */
  address: string
  children: ReactNode
}

/** Unexpected content must not make the rest of the site unreachable. */
export class ScreenErrorBoundary extends Component<ScreenErrorBoundaryProps, { hasFailed: boolean; address: string }> {
  state = { hasFailed: false, address: this.props.address }

  // Not a `key`: a screen that works keeps its state from one Page to another.
  static getDerivedStateFromProps({ address }: ScreenErrorBoundaryProps, state: { address: string }) {
    return address === state.address ? null : { hasFailed: false, address }
  }

  static getDerivedStateFromError() {
    return { hasFailed: true }
  }

  render() {
    if (!this.state.hasFailed) return this.props.children
    return (
      <div className="error-message" role="alert">
        <p>Questa schermata non riesce a mostrare il contenuto. Il file potrebbe contenere dati non previsti: chiedi a un tecnico di controllarlo.</p>
      </div>
    )
  }
}
