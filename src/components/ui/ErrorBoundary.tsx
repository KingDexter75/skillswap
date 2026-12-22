import { Component, type ReactNode } from 'react';
import { RotateCcw, WifiOff } from 'lucide-react';
import { EmptyState } from './EmptyState';

// Un écran chargé à la demande peut échouer (réseau coupé) : sans cette garde, toute l'application deviendrait blanche.
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <EmptyState
        icon={WifiOff}
        title="Cet écran n'a pas pu s'afficher"
        description="Vérifiez votre connexion, puis rechargez la page."
        action={<button type="button" className="btn btn-primary" onClick={() => window.location.reload()}><RotateCcw className="size-4" aria-hidden="true" /> Recharger</button>}
      />
    );
  }
}
