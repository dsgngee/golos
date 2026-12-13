import { useEffect, useRef } from 'react';
import { useFlow } from '../store/flow';
import { Banner } from '../ui/Banner';
import { TabBar } from '../ui/TabBar';
import styles from './MainShell.module.css';
import { TABS, useNav } from './navigation';
import { FlowHost } from './FlowHost';
import { screenFor } from './screens';

export function MainShell() {
  const tab = useNav((s) => s.tab);
  const stacks = useNav((s) => s.stacks);
  const depth = stacks[tab].length;
  const flowOpen = useFlow((s) => s.flow !== null);
  const dockHidden = tab === 'chat';

  // Richtung der Animation: tiefer = Push von rechts, flacher = Pop von links.
  const prev = useRef({ tab, depth });
  const p = prev.current;
  const direction = p.tab !== tab ? 'none' : depth > p.depth ? 'push' : depth < p.depth ? 'pop' : 'none';
  useEffect(() => {
    prev.current = { tab, depth };
  });

  return (
    // Im Chat gibt es nur das Chatfenster: Das Dock verschwindet, zurück geht es über das Kreuz.
    <div className={`${styles.shell} ${dockHidden ? styles.noDock : ''}`}>
      {/* Offener Ablauf: Tabs und Dock bleiben im DOM, sind aber inert und für Screenreader verborgen. */}
      <div className={styles.underlay} inert={flowOpen} aria-hidden={flowOpen ? 'true' : undefined}>
      {/* Alle Screens aller Tab-Stacks bleiben montiert (iOS: Zustand bleibt beim Zurückgehen und Tab-Wechsel). */}
      {TABS.flatMap((tabId) =>
        stacks[tabId].map((screen, i) => {
          const isTop = tabId === tab && i === stacks[tabId].length - 1;
          const Screen = screenFor(screen.name);
          return (
            <main
              key={`${tabId}:${i}:${screen.name}:${JSON.stringify(screen.params ?? {})}`}
              hidden={!isTop}
              className={`${styles.content} ${isTop ? styles[direction] : ''}`}
            >
              <Screen params={screen.params} />
            </main>
          );
        }),
      )}
      {!dockHidden && <TabBar />}
      </div>
      <FlowHost />
      <Banner />
    </div>
  );
}
