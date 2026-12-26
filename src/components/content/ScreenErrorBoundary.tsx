import { Component, type ReactNode } from 'react'

/** Unexpected content must not make the rest of the site unreachable. */
export class ScreenErrorBoundary extends Component<{ children: ReactNode }, { hasFailed: boolean }> {
  state = { hasFailed: false }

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
