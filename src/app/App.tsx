import { useEffect, useSyncExternalStore } from 'react';
import { Styleguide } from '../features/styleguide/Styleguide';
import styles from './App.module.css';
import { MainShell } from './MainShell';
import { PhoneFrame } from './PhoneFrame';
import { PrototypePanel } from './PrototypePanel';
import { useResolvedTheme } from './useResolvedTheme';

function useHash(): string {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener('hashchange', onChange);
      return () => window.removeEventListener('hashchange', onChange);
    },
    () => window.location.hash,
  );
}

// Bis zur Onboarding-Aufgabe (Task 7) wird das Onboarding immer übersprungen.
export default function App() {
  const theme = useResolvedTheme();
  const hash = useHash();

  // Einfacher Anker (#styleguide) funktioniert auch als Deep-Link aus dem Artifact; #/styleguide bleibt gültig.
  const isStyleguide = hash === '#styleguide' || hash === '#/styleguide';
  // Der Styleguide ist hell; seine Boards setzen ihr Theme selbst. Sonst würde ein dunkles App-Theme
  // auf <html> über theme-spezifische Regeln in die hellen Boards durchschlagen.
  const documentTheme = isStyleguide ? 'light' : theme;

  useEffect(() => {
    document.documentElement.dataset.theme = documentTheme;
  }, [documentTheme]);

  if (isStyleguide) {
    return (
      <div data-testid="app-root" data-theme="light" className={styles.root}>
        <Styleguide />
      </div>
    );
  }

  return (
    <div data-testid="app-root" data-theme={theme} className={styles.root}>
      <PhoneFrame side={<PrototypePanel />}><MainShell /></PhoneFrame>
    </div>
  );
}
