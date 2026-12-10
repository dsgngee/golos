import { useState } from 'react';
import { useNav } from '../../app/navigation';
import { t } from '../../content/ru';
import { sampleTextRu, sampleTextZh, samplePhrasesRu, samplePhrasesZh } from '../../data/materials';
import { phraseById } from '../../data/phrases';
import { useFlow } from '../../store/flow';
import { useMaterials } from '../../store/materials';
import { Button } from '../../ui/Button';
import { PhraseText } from '../../ui/PhraseText';
import { PrototypeHint } from '../../ui/PrototypeHint';
import { TextField } from '../../ui/TextField';
import { Icon } from '../../ui/icons';
import styles from './AddMaterialFlow.module.css';

type Lang = 'zh' | 'ru';
type Step = 'source' | 'detect' | 'review' | 'name' | 'done';

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;
const CYRILLIC = /[\u0400-\u04ff]/;

/** Mehr als 30 % der Nicht-Leerzeichen sind CJK: Chinesisch. Sonst Kyrillisch: Russisch. Sonst unbekannt. */
export function detectLang(text: string): Lang | null {
  const chars = text.replace(/\s/g, '');
  if (!chars) return null;
  const cjk = chars.match(CJK)?.length ?? 0;
  if (cjk / chars.length > 0.3) return 'zh';
  return CYRILLIC.test(chars) ? 'ru' : null;
}

const PREVIOUS: Record<Step, Step | null> = { source: null, detect: 'source', review: 'detect', name: 'review', done: null };

/** Material hinzufügen: Text eingeben, Sprache erkennen, Phrasen prüfen, benennen. Die Phrasen sind simuliert. */
export function AddMaterialFlow() {
  const close = useFlow((s) => s.close);
  const add = useMaterials((s) => s.add);
  const [step, setStep] = useState<Step>('source');
  const [text, setText] = useState('');
  const [ids, setIds] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [addedId, setAddedId] = useState<string | null>(null);
  const lang = detectLang(text);

  const back = PREVIOUS[step];
  const goBack = () => back && setStep(back);

  const toReview = () => {
    // Der Text wird nicht geparst: der Prototyp zeigt feste Beispielphrasen.
    setIds(lang === 'zh' ? samplePhrasesZh : samplePhrasesRu);
    setStep('review');
  };
  const toName = () => {
    if (lang && !name) setName(t.material.defaultName(lang));
    setStep('name');
  };
  const finish = () => {
    // Nur einmal hinzufügen, auch bei Doppelklick.
    if (addedId || !lang || !name.trim()) return;
    const id = `mat-${Date.now()}`;
    add({ id, title: name.trim(), lang, phraseIds: ids });
    setAddedId(id);
    setStep('done');
  };
  const openMaterial = () => {
    if (!addedId) return;
    close();
    const nav = useNav.getState();
    nav.switchTab('course');
    nav.push({ name: 'course.material', params: { id: addedId } });
  };

  return (
    <div className={styles.flow}>
      <header className={styles.head}>
        <button className={styles.close} aria-label={t.flow.close} onClick={close}>
          <Icon name="close" size={24} />
        </button>
        <h2 className={styles.title}>{t.material.title}</h2>
      </header>

      <div className={styles.body}>
        {step === 'source' && (
          <>
            <TextField label={t.material.sourceLabel} value={text} onChange={setText} placeholder={t.material.sourcePlaceholder} multiline rows={7} />
            <div className={styles.tools}>
              <Button variant="outline" full={false} onClick={() => setText(sampleTextZh)}>
                {t.material.file}
              </Button>
              <PrototypeHint onClick={() => setText(sampleTextZh)}>{t.material.exampleZh}</PrototypeHint>
              <PrototypeHint onClick={() => setText(sampleTextRu)}>{t.material.exampleRu}</PrototypeHint>
            </div>
          </>
        )}

        {step === 'detect' && (
          <p className={styles.notice} role="status">
            {lang ? t.material.detected[lang] : t.material.unknown}
          </p>
        )}

        {step === 'review' && (
          <>
            <h3 className={styles.heading}>{t.material.reviewTitle}</h3>
            <ul className={styles.list}>
              {ids.map((id) => {
                const phrase = phraseById(id);
                return (
                  <li key={id} className={styles.item}>
                    <div className={styles.itemText}>
                      <PhraseText phrase={phrase} reveal={{ hanzi: true, pinyin: true, ru: true }} size="row" />
                      {lang === 'ru' && <span className={styles.check}>{t.material.checkTranslation}</span>}
                    </div>
                    <button
                      className={styles.remove}
                      aria-label={t.material.removeOf(phrase.ru)}
                      onClick={() => setIds((cur) => cur.filter((x) => x !== id))}
                    >
                      {t.material.remove}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {step === 'name' && <TextField label={t.material.nameLabel} value={name} onChange={setName} />}

        {step === 'done' && (
          <div className={styles.doneBox} role="status">
            <h3 className={styles.doneTitle}>{t.material.ready}</h3>
            <p className={styles.notice}>{t.material.readyBody(ids.length)}</p>
          </div>
        )}
      </div>

      <footer className={styles.foot}>
        {step === 'source' && (
          <Button disabled={!text.trim()} onClick={() => setStep('detect')}>
            {t.material.next}
          </Button>
        )}
        {step === 'detect' && (
          <>
            {lang && <Button onClick={toReview}>{t.material.next}</Button>}
            <Button variant="outline" onClick={goBack}>
              {t.material.back}
            </Button>
          </>
        )}
        {step === 'review' && (
          <>
            <Button disabled={ids.length === 0} onClick={toName}>
              {t.material.next}
            </Button>
            <Button variant="outline" onClick={goBack}>
              {t.material.back}
            </Button>
          </>
        )}
        {step === 'name' && (
          <>
            <Button disabled={!name.trim()} onClick={finish}>
              {t.material.done}
            </Button>
            <Button variant="outline" onClick={goBack}>
              {t.material.back}
            </Button>
          </>
        )}
        {step === 'done' && <Button onClick={openMaterial}>{t.material.toMaterial}</Button>}
      </footer>
    </div>
  );
}
