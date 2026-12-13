import { useId, useRef, useState } from 'react';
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
type Step = 'source' | 'review' | 'name' | 'done';

const MAX_CHARS = 2000;
const STEP_NUMBER: Partial<Record<Step, number>> = { source: 1, review: 2, name: 3 };
const STEP_COUNT = 3;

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

/** Grobe Schätzung der Phrasen: Anzahl der Sätze, mindestens eine. */
export function countSentences(text: string): number {
  return Math.max(1, text.split(/[。！？!?.…]+/).filter((s) => s.trim()).length);
}

const PREVIOUS: Record<Step, Step | null> = { source: null, review: 'source', name: 'review', done: null };

/** Material hinzufügen: Text eingeben (Sprache wird dabei erkannt), Phrasen prüfen, benennen. Die Phrasen sind simuliert. */
export function AddMaterialFlow() {
  const close = useFlow((s) => s.close);
  const add = useMaterials((s) => s.add);
  const [step, setStep] = useState<Step>('source');
  const [text, setText] = useState('');
  const [ids, setIds] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [addedId, setAddedId] = useState<string | null>(null);
  const lang = detectLang(text);
  const hasText = text.trim().length > 0;
  const fieldId = useId();
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const stepNumber = STEP_NUMBER[step];

  const changeText = (v: string) => setText(v.slice(0, MAX_CHARS));
  const clearText = () => {
    setText('');
    areaRef.current?.focus();
  };
  const paste = async () => {
    // Echte Zwischenablage; ohne Erlaubnis oder Inhalt landet der Fokus im Feld.
    try {
      const clip = await navigator.clipboard.readText();
      if (clip.trim()) {
        changeText(clip);
        return;
      }
    } catch {
      // nichts zu tun
    }
    areaRef.current?.focus();
  };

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
        {stepNumber && <span className={styles.step}>{t.material.step(stepNumber, STEP_COUNT)}</span>}
      </header>

      <div className={styles.body}>
        {step === 'source' && (
          <>
            <div className={styles.intro}>
              <h2 className={styles.pageTitle}>{t.material.heading}</h2>
              <p className={styles.lead}>{t.material.intro}</p>
            </div>

            <div className={styles.source}>
              <label htmlFor={fieldId} className={styles.label}>
                {t.material.sourceLabel}
              </label>
              <div className={styles.box}>
                <textarea
                  ref={areaRef}
                  id={fieldId}
                  className={`${styles.area} ${hasText ? styles.areaFilled : ''} ${lang === 'zh' ? styles.cjk : ''}`}
                  value={text}
                  placeholder={t.material.sourcePlaceholder}
                  maxLength={MAX_CHARS}
                  onChange={(e) => changeText(e.target.value)}
                />
                {hasText ? (
                  <>
                    <button className={styles.clear} aria-label={t.material.clear} onClick={clearText}>
                      <span className={styles.clearDot}>
                        <Icon name="close" size={14} />
                      </span>
                    </button>
                    <span className={styles.counter}>{t.material.counter(text.length)}</span>
                  </>
                ) : (
                  <button className={styles.paste} onClick={paste}>
                    <Icon name="paste" size={20} />
                    {t.material.paste}
                  </button>
                )}
              </div>
            </div>

            {hasText ? (
              <p className={`${styles.detect} ${lang ? '' : styles.detectError}`} role="status">
                {lang && <span className={styles.dot} />}
                {lang ? t.material.detected[lang](countSentences(text)) : t.material.unknown}
              </p>
            ) : (
              <p className={styles.hint}>{t.material.sourceHint}</p>
            )}

            <div className={styles.sources}>
              <button className={styles.sourceButton} onClick={() => setText(sampleTextZh)}>
                <Icon name="camera" size={20} />
                {t.material.photo}
              </button>
              <button className={styles.sourceButton} onClick={() => setText(sampleTextZh)}>
                <Icon name="file" size={20} />
                {t.material.file}
              </button>
            </div>

            {!hasText && (
              <div className={styles.tools}>
                <PrototypeHint onClick={() => setText(sampleTextZh)}>{t.material.exampleZh}</PrototypeHint>
                <PrototypeHint onClick={() => setText(sampleTextRu)}>{t.material.exampleRu}</PrototypeHint>
              </div>
            )}
          </>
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
          <>
            {!hasText && <p className={styles.needText}>{t.material.needText}</p>}
            <Button disabled={!lang} onClick={toReview} trailing={<Icon name="arrow" size={20} />}>
              {t.material.analyze}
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
