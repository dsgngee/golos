import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { useNav } from '../../app/navigation';
import { t } from '../../content/ru';
import { sampleTextZh, samplePhrasesRu, samplePhrasesZh } from '../../data/materials';
import { phraseById } from '../../data/phrases';
import { useFlow } from '../../store/flow';
import { useMaterials } from '../../store/materials';
import { Button } from '../../ui/Button';
import { PhraseText } from '../../ui/PhraseText';
import { TextField } from '../../ui/TextField';
import { Icon } from '../../ui/icons';
import styles from './AddMaterialFlow.module.css';

type Lang = 'zh' | 'ru';
type Step = 'source' | 'review' | 'name' | 'done';

const MAX_CHARS = 2000;
const MAX_FILE_BYTES = 20 * 1024 * 1024;
/** Simulierte Texterkennung für Foto, PDF und Word-Dokument. */
const RECOGNIZE_MS = 1500;
/** Fotos, PDF und Textdokumente. Ohne `capture`: iOS und Android bieten so Mediathek, Kamera und Dateien an. */
export const UPLOAD_ACCEPT = [
  'image/*',
  'application/pdf',
  '.pdf',
  'text/plain',
  '.txt',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.doc',
  '.docx',
].join(',');

export type FileKind = 'image' | 'pdf' | 'text' | 'doc';

/** Art der Datei aus MIME-Typ oder Endung; null, wenn sie nicht passt. */
export function fileKind(file: { name: string; type: string }): FileKind | null {
  const ext = file.name.toLowerCase().split('.').pop() ?? '';
  if (file.type.startsWith('image/')) return 'image';
  if (file.type === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (file.type === 'text/plain' || ext === 'txt') return 'text';
  if (ext === 'doc' || ext === 'docx' || file.type.includes('msword') || file.type.includes('wordprocessingml')) return 'doc';
  return null;
}

const sizeFormat = new Intl.NumberFormat('ru', { maximumFractionDigits: 1 });
export function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return t.material.kb(sizeFormat.format(Math.max(1, Math.round(bytes / 1024))));
  return t.material.mb(sizeFormat.format(bytes / (1024 * 1024)));
}

const baseName = (name: string) => name.replace(/\.[^.]+$/, '').trim();

interface Upload {
  name: string;
  kind: FileKind;
  size: number;
  /** Vorschau-URL, nur für Fotos. */
  url: string | null;
}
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
  const [upload, setUpload] = useState<Upload | null>(null);
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const readToken = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lang = detectLang(text);
  const hasText = text.trim().length > 0;
  const fieldId = useId();
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const stepNumber = STEP_NUMBER[step];

  const changeText = (v: string) => setText(v.slice(0, MAX_CHARS));

  // Vorschau-URL freigeben, sobald das Foto wechselt oder der Ablauf schließt.
  const previewUrl = upload?.url ?? null;
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const stopReading = () => {
    readToken.current += 1;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setReading(false);
  };
  const removeFile = () => {
    stopReading();
    setUpload(null);
    setText('');
  };
  const clearText = () => {
    if (upload) removeFile();
    else setText('');
    areaRef.current?.focus();
  };

  const pickFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const kind = fileKind(file);
    if (!kind) return setFileError(t.material.fileUnsupported);
    if (file.size > MAX_FILE_BYTES) return setFileError(t.material.fileTooBig);

    stopReading();
    setFileError(null);
    setText('');
    const url = kind === 'image' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : null;
    setUpload({ name: file.name, kind, size: file.size, url });
    setReading(true);
    const token = readToken.current;
    const done = (value: string) => {
      if (token !== readToken.current) return;
      changeText(value);
      setReading(false);
    };

    if (kind === 'text') {
      // Textdatei wird wirklich gelesen.
      file.text().then(done, () => done(''));
    } else {
      // Foto, PDF, Word: Erkennung ist im Prototyp simuliert und liefert den Beispieltext.
      timer.current = setTimeout(() => done(sampleTextZh), RECOGNIZE_MS);
    }
  };

  const back = PREVIOUS[step];
  const goBack = () => back && setStep(back);

  const toReview = () => {
    // Der Text wird nicht geparst: der Prototyp zeigt feste Beispielphrasen.
    setIds(lang === 'zh' ? samplePhrasesZh : samplePhrasesRu);
    setStep('review');
  };
  const toName = () => {
    if (lang && !name) setName((upload && baseName(upload.name)) || t.material.defaultName(lang));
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
                  placeholder={reading ? '' : t.material.sourcePlaceholder}
                  maxLength={MAX_CHARS}
                  readOnly={reading}
                  aria-busy={reading}
                  onChange={(e) => changeText(e.target.value)}
                />
                {reading && (
                  <span className={styles.reading} aria-hidden="true">
                    <span className={styles.pulse} />
                    {t.material.recognizing}
                  </span>
                )}
                {hasText && (
                  <>
                    <button className={styles.clear} aria-label={t.material.clear} onClick={clearText}>
                      <span className={styles.clearDot}>
                        <Icon name="close" size={14} />
                      </span>
                    </button>
                    <span className={styles.counter}>{t.material.counter(text.length)}</span>
                  </>
                )}
              </div>
            </div>

            {reading ? (
              <p className={styles.srOnly} role="status">
                {t.material.recognizing}
              </p>
            ) : hasText ? (
              <p className={`${styles.detect} ${lang ? '' : styles.detectError}`} role="status">
                {lang && <span className={styles.dot} />}
                {lang ? t.material.detected[lang](countSentences(text)) : t.material.unknown}
              </p>
            ) : fileError ? (
              <p className={`${styles.detect} ${styles.detectError}`} role="alert">
                {fileError}
              </p>
            ) : (
              <p className={styles.hint}>{t.material.sourceHint}</p>
            )}

            <input
              ref={inputRef}
              type="file"
              accept={UPLOAD_ACCEPT}
              className={styles.fileInput}
              tabIndex={-1}
              aria-hidden="true"
              data-testid="material-file"
              onChange={pickFile}
            />
            {upload ? (
              <div className={styles.fileCard}>
                {upload.url ? (
                  <img className={styles.thumb} src={upload.url} alt="" />
                ) : (
                  <span className={styles.thumbDoc} aria-hidden="true">
                    <Icon name="file" size={20} />
                    <span className={styles.thumbExt}>{upload.kind === 'pdf' ? 'PDF' : upload.kind === 'doc' ? 'DOC' : 'TXT'}</span>
                  </span>
                )}
                <div className={styles.fileText}>
                  <span className={styles.fileName}>{upload.name}</span>
                  <span className={styles.fileMeta}>
                    {t.material.fileMeta(t.material.fileKind[upload.kind], formatSize(upload.size))}
                    {!reading && ` · ${upload.kind === 'text' ? t.material.loaded : t.material.recognized}`}
                  </span>
                </div>
                <button className={styles.fileRemove} aria-label={t.material.removeFile(upload.name)} onClick={removeFile}>
                  <Icon name="close" size={18} />
                </button>
              </div>
            ) : (
              <div className={styles.uploadBlock}>
                <button className={styles.uploadButton} onClick={() => inputRef.current?.click()}>
                  <Icon name="upload" size={20} />
                  {t.material.upload}
                </button>
                <span className={styles.uploadFormats}>{t.material.uploadFormats}</span>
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
            {!hasText && !reading && <p className={styles.needText}>{t.material.needText}</p>}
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
