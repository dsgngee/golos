export type Tone = 1 | 2 | 3 | 4 | 5; // 5 = neutral
export type Grade = 'good' | 'work' | 'unrecognized';
export type Level = 'ok' | 'mid' | 'hard';
export type Dimension = 'tone' | 'sound' | 'rhythm' | 'intonation' | 'fluency' | 'completeness';
export type GoalId = 'hsk' | 'move' | 'work' | 'daily';
export type HskLevel = 1 | 2 | 3;

/** One syllable per Hanzi. `tone` = written tone, `spoken` = spoken tone where 3-3 sandhi applies. */
export interface Syllable {
  py: string;
  tone: Tone;
  spoken?: Tone;
}

export interface Focus {
  syllable: number;
  kind: 'tone' | 'sound';
  text: string;
  pair?: [string, string];
  /**
   * Hanzi je Seite des Minimalpaars, gelesen in genau diesem Ton (Homophon), damit die TTS das Paar hörbar macht.
   * `null`, wenn sich die Seite nicht aus Hanzi erzeugen lässt (z. B. die falsche Seite eines Sandhi-Paars).
   * Konvention: Index 0 = korrekte gesprochene Zielform, Index 1 = typischer Fehler (wie `pair`). Bei Sandhi-Paaren ist nur die Zielform per Hanzi erzeugbar (die TTS wendet Sandhi an), die Fehlerseite ist `null`.
   */
  pairHanzi?: [string | null, string | null];
}

export interface Attempt {
  grade: 'good' | 'work';
  focus?: Focus;
  userTones?: Tone[];
  details: Record<Exclude<Dimension, 'tone'>, Level>;
}

export interface Phrase {
  id: string;
  hanzi: string;
  syllables: Syllable[];
  ru: string;
  /** Ort und Zweck als Etikett, «Ort · Zweck». */
  situation: string;
  /** Situation als Satz für den ersten Schritt einer Phrase (Variante A). */
  scene: string;
  hsk: HskLevel;
  attempts?: [Attempt, Attempt];
}

export interface Lesson {
  title: string;
  phraseIds: string[];
}

/** Exactly 12 lessons. */
export interface Course {
  id: GoalId;
  title: string;
  lessons: Lesson[];
}

export interface Scenario {
  id: string;
  title: string;
  description: string;
  phraseIds: string[];
  dialogId?: string;
  /** Gesetzt bei HSK-Stufen: Sie stehen auf «Курс» unter «Уровни HSK», nicht unter «Сценарии». */
  level?: 1 | 2 | 3;
}

export interface Line {
  hanzi: string;
  syllables: Syllable[];
  ru: string;
}

export interface DialogTurn {
  partner: Line & { role: string };
  user: Line & { cue: string; grade: 'good' | 'work'; focus?: Focus };
}

/** Exactly 5 turns. */
export interface Dialog {
  id: string;
  scenarioId: string;
  title: string;
  turns: DialogTurn[];
}

export interface Material {
  id: string;
  title: string;
  lang: 'zh' | 'ru';
  phraseIds: string[];
}

export interface Spot {
  id: string;
  kind: 'tone' | 'sound';
  label: string;
  tone?: Tone;
  sound?: string;
  level: Level;
  example: Line;
  highlight: number;
  attempts: number;
  phraseIds: string[];
  pair: [string, string];
  /** Hanzi je Seite von `pair` (Homophon im passenden Ton) für die TTS; `null`, wenn sich die Seite nicht aus Hanzi erzeugen lässt. Konvention: Index 0 = korrekte gesprochene Zielform, Index 1 = typischer Fehler (wie `pair`). Bei Sandhi-Paaren ist nur die Zielform per Hanzi erzeugbar (die TTS wendet Sandhi an), die Fehlerseite ist `null`. */
  pairHanzi?: [string | null, string | null];
  explanation: string;
}

export interface DiarySeed {
  phraseId: string;
  daysAgoFirst: number;
  daysAgoLast: number;
}
