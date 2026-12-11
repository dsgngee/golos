import { t } from '../../content/ru';
import { phraseById } from '../../data/phrases';
import { useFlow } from '../../store/flow';
import { useProto } from '../../store/proto';
import { useSettings } from '../../store/settings';
import { useStudy } from '../../store/study';
import { Button } from '../../ui/Button';
import { listenIds, listenMinutes, type ListenSource } from './sources';

/** Knopf auf einer Inhaltsseite: startet die passive Wiederholung genau dieses Inhalts und nennt ihre Dauer. */
export function ListenButton({ source }: { source: ListenSource }) {
  const open = useFlow((s) => s.open);
  const rate = useSettings((s) => s.sampleRate);
  // Netz und Lernstand bestimmen, welche Phrasen ohne Netz übrig bleiben.
  useProto((s) => s.offline);
  useStudy((s) => s.learned);
  const hanzi = listenIds(source).map((id) => phraseById(id).hanzi);
  if (hanzi.length === 0) return null;
  return (
    <Button variant="plain" onClick={() => open({ kind: 'listen', source })}>
      {t.listen.openWith(listenMinutes(hanzi, rate))}
    </Button>
  );
}
