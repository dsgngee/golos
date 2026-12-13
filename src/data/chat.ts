// Freier Chat «Разговор»: Begrüßung, Themen und vorbereitete Gesprächsverläufe (HSK 1–2).
// Der Prototyp simuliert die KI: Jedes Thema hat feste Fragen, die Antworten der Nutzerin sind frei.

export interface ChatLine {
  hanzi: string;
  pinyin: string;
  ru: string;
}

export interface ChatTurn {
  /** Was der Gesprächspartner sagt. */
  partner: ChatLine;
  /** Eine passende Antwort: Подсказка, Übersetzung russischer Eingaben und simulierte Spracherkennung. */
  answer: ChatLine;
  /** Typischer Fehler: so «erkennt» der Prototyp eine Sprachnachricht in diesem Zug, mit Hinweis zur Korrektur. */
  slip?: { said: string; note: string };
}

export interface ChatWord {
  hanzi: string;
  pinyin: string;
  ru: string;
}

export interface ChatTopic {
  id: string;
  /** Name des Themas für Chips und Kopfzeile. */
  title: string;
  /** Wortanfänge, an denen eine getippte Themenwahl erkannt wird (Kleinbuchstaben). */
  keys: string[];
  turns: ChatTurn[];
  closing: ChatLine;
  words: ChatWord[];
}

export const CHAT_PARTNER = { name: 'Сяо Линь', initial: '林' } as const;

export const chatGreeting: ChatLine = {
  hanzi: '你好！我是小林。今天想聊什么？',
  pinyin: 'Nǐ hǎo! Wǒ shì Xiǎo Lín. Jīntiān xiǎng liáo shénme?',
  ru: 'Привет! Я Сяо Линь. О чём сегодня поговорим?',
};

/** Neuer Dialog im selben Chat: Der Partner fragt wieder nach dem Thema. */
export const chatAgain: ChatLine = {
  hanzi: '好啊！我们聊点儿别的吧。你想聊什么？',
  pinyin: 'Hǎo a! Wǒmen liáo diǎnr bié de ba. Nǐ xiǎng liáo shénme?',
  ru: 'Давайте! Поговорим о другом. О чём хотите поговорить?',
};

/** Sprachnachricht nach dem Ende: Der Prototyp «hört» den Wunsch nach einem neuen Gespräch. */
export const chatRestartSaid: ChatLine = { hanzi: '我们聊点儿别的吧。', pinyin: 'Wǒmen liáo diǎnr bié de ba.', ru: 'Давайте поговорим о другом.' };

/** Sprachnachricht vor der Themenwahl: Der Prototyp «hört» ein allgemeines «einfach plaudern». */
export const chatAnyTopic: ChatLine = { hanzi: '随便聊聊。', pinyin: 'Suíbiàn liáoliao.', ru: 'Давай просто поболтаем.' };

export const chatTopics: ChatTopic[] = [
  {
    id: 'rent',
    title: 'Аренда квартиры',
    keys: ['квартир', 'аренд', 'снять', 'жиль', '房', '租'],
    turns: [
      {
        partner: { hanzi: '好啊！你想租什么样的房子？', pinyin: 'Hǎo a! Nǐ xiǎng zū shénme yàng de fángzi?', ru: 'Хорошо! Какую квартиру вы хотите снять?' },
        answer: { hanzi: '我想租一个小房子，离地铁近。', pinyin: 'Wǒ xiǎng zū yí ge xiǎo fángzi, lí dìtiě jìn.', ru: 'Хочу снять небольшую квартиру рядом с метро.' },
        slip: { said: '我想租一个小房子，地铁近。', note: '«离 … 近» — «близко к чему-то». Без 离 непонятно, что рядом.' },
      },
      {
        partner: { hanzi: '好的。你一个月想花多少钱？', pinyin: 'Hǎo de. Nǐ yí ge yuè xiǎng huā duōshao qián?', ru: 'Хорошо. Сколько вы готовы платить в месяц?' },
        answer: { hanzi: '三千块左右。', pinyin: 'Sānqiān kuài zuǒyòu.', ru: 'Около трёх тысяч юаней.' },
      },
      {
        partner: { hanzi: '这套房子三千五，押金一个月。可以吗？', pinyin: 'Zhè tào fángzi sānqiān wǔ, yājīn yí ge yuè. Kěyǐ ma?', ru: 'Эта квартира — три с половиной тысячи, залог за месяц. Подходит?' },
        answer: { hanzi: '有点儿贵。可以便宜一点儿吗？', pinyin: 'Yǒudiǎnr guì. Kěyǐ piányi yìdiǎnr ma?', ru: 'Дороговато. Можно чуть дешевле?' },
      },
      {
        partner: { hanzi: '好，三千三。你什么时候想看房？', pinyin: 'Hǎo, sānqiān sān. Nǐ shénme shíhou xiǎng kàn fáng?', ru: 'Ладно, три триста. Когда хотите посмотреть квартиру?' },
        answer: { hanzi: '星期六上午可以吗？', pinyin: 'Xīngqīliù shàngwǔ kěyǐ ma?', ru: 'В субботу утром можно?' },
      },
    ],
    closing: { hanzi: '可以！星期六上午见。', pinyin: 'Kěyǐ! Xīngqīliù shàngwǔ jiàn.', ru: 'Можно! До встречи в субботу утром.' },
    words: [
      { hanzi: '押金', pinyin: 'yājīn', ru: 'залог' },
      { hanzi: '看房', pinyin: 'kàn fáng', ru: 'смотреть квартиру' },
      { hanzi: '左右', pinyin: 'zuǒyòu', ru: 'примерно' },
    ],
  },
  {
    id: 'cafe',
    title: 'В кафе',
    keys: ['кафе', 'кофе', 'чай', 'ресторан', '咖啡', '茶'],
    turns: [
      {
        partner: { hanzi: '你好！你想喝点儿什么？', pinyin: 'Nǐ hǎo! Nǐ xiǎng hē diǎnr shénme?', ru: 'Здравствуйте! Что будете пить?' },
        answer: { hanzi: '我要一杯咖啡。', pinyin: 'Wǒ yào yì bēi kāfēi.', ru: 'Мне чашку кофе.' },
        slip: { said: '我要一个咖啡。', note: 'Для напитков счётное слово 杯 — «чашка», а не 个.' },
      },
      {
        partner: { hanzi: '要热的还是冰的？', pinyin: 'Yào rè de háishi bīng de?', ru: 'Горячий или холодный?' },
        answer: { hanzi: '热的，谢谢。', pinyin: 'Rè de, xièxie.', ru: 'Горячий, спасибо.' },
      },
      {
        partner: { hanzi: '好的。在这儿喝还是带走？', pinyin: 'Hǎo de. Zài zhèr hē háishi dàizǒu?', ru: 'Хорошо. Здесь или с собой?' },
        answer: { hanzi: '带走。多少钱？', pinyin: 'Dàizǒu. Duōshao qián?', ru: 'С собой. Сколько стоит?' },
      },
      {
        partner: { hanzi: '二十八块。你用微信还是支付宝？', pinyin: 'Èrshíbā kuài. Nǐ yòng Wēixìn háishi Zhīfùbǎo?', ru: 'Двадцать восемь юаней. Платите через WeChat или Alipay?' },
        answer: { hanzi: '我用微信。', pinyin: 'Wǒ yòng Wēixìn.', ru: 'Через WeChat.' },
      },
    ],
    closing: { hanzi: '好了，请拿好。慢走！', pinyin: 'Hǎo le, qǐng ná hǎo. Màn zǒu!', ru: 'Готово, держите. Всего доброго!' },
    words: [
      { hanzi: '杯', pinyin: 'bēi', ru: 'чашка (счётное слово)' },
      { hanzi: '带走', pinyin: 'dàizǒu', ru: 'с собой' },
      { hanzi: '还是', pinyin: 'háishi', ru: 'или (в вопросе)' },
    ],
  },
  {
    id: 'intro',
    title: 'Знакомство',
    keys: ['знаком', 'о себе', 'познаком', '认识', '介绍'],
    turns: [
      {
        partner: { hanzi: '好啊！我们先认识一下吧。你叫什么名字？', pinyin: 'Hǎo a! Wǒmen xiān rènshi yíxià ba. Nǐ jiào shénme míngzi?', ru: 'Давайте сначала познакомимся. Как вас зовут?' },
        answer: { hanzi: '我叫安娜。', pinyin: 'Wǒ jiào Ānnà.', ru: 'Меня зовут Анна.' },
      },
      {
        partner: { hanzi: '你是哪国人？', pinyin: 'Nǐ shì nǎ guó rén?', ru: 'Из какой вы страны?' },
        answer: { hanzi: '我是俄罗斯人。', pinyin: 'Wǒ shì Éluósī rén.', ru: 'Я из России.' },
        slip: { said: '我是俄罗斯。', note: 'После страны нужно 人 — «человек из…». Без него получается «я — Россия».' },
      },
      {
        partner: { hanzi: '你为什么学中文？', pinyin: 'Nǐ wèishénme xué Zhōngwén?', ru: 'Почему вы учите китайский?' },
        answer: { hanzi: '因为我要去中国工作。', pinyin: 'Yīnwèi wǒ yào qù Zhōngguó gōngzuò.', ru: 'Потому что я еду работать в Китай.' },
      },
      {
        partner: { hanzi: '太好了！你什么时候去中国？', pinyin: 'Tài hǎo le! Nǐ shénme shíhou qù Zhōngguó?', ru: 'Здорово! Когда вы едете в Китай?' },
        answer: { hanzi: '明年春天。', pinyin: 'Míngnián chūntiān.', ru: 'Следующей весной.' },
      },
    ],
    closing: { hanzi: '祝你一切顺利！下次再聊。', pinyin: 'Zhù nǐ yíqiè shùnlì! Xià cì zài liáo.', ru: 'Удачи во всём! Поговорим ещё.' },
    words: [
      { hanzi: '认识', pinyin: 'rènshi', ru: 'знакомиться' },
      { hanzi: '为什么', pinyin: 'wèishénme', ru: 'почему' },
      { hanzi: '明年', pinyin: 'míngnián', ru: 'в следующем году' },
    ],
  },
  {
    id: 'taxi',
    title: 'Такси',
    keys: ['такси', 'машин', 'вокзал', 'поехать', '打车', '出租'],
    turns: [
      {
        partner: { hanzi: '你好！你去哪儿？', pinyin: 'Nǐ hǎo! Nǐ qù nǎr?', ru: 'Здравствуйте! Куда едем?' },
        answer: { hanzi: '我去火车站。', pinyin: 'Wǒ qù huǒchēzhàn.', ru: 'Мне на вокзал.' },
      },
      {
        partner: { hanzi: '好的。你赶时间吗？', pinyin: 'Hǎo de. Nǐ gǎn shíjiān ma?', ru: 'Хорошо. Вы торопитесь?' },
        answer: { hanzi: '对，我的火车三点开。', pinyin: 'Duì, wǒ de huǒchē sān diǎn kāi.', ru: 'Да, мой поезд в три.' },
        slip: { said: '对，我的火车三点。', note: 'Нужен глагол 开 — «отправляется». Без него фраза обрывается.' },
      },
      {
        partner: { hanzi: '现在有点儿堵车，大概要四十分钟。', pinyin: 'Xiànzài yǒudiǎnr dǔchē, dàgài yào sìshí fēnzhōng.', ru: 'Сейчас пробки, примерно сорок минут.' },
        answer: { hanzi: '没问题，来得及。', pinyin: 'Méi wèntí, láidejí.', ru: 'Ничего, успеваю.' },
      },
      {
        partner: { hanzi: '到了。一共六十五块。', pinyin: 'Dào le. Yígòng liùshíwǔ kuài.', ru: 'Приехали. Всего шестьдесят пять юаней.' },
        answer: { hanzi: '好的，谢谢师傅！', pinyin: 'Hǎo de, xièxie shīfu!', ru: 'Хорошо, спасибо!' },
      },
    ],
    closing: { hanzi: '不客气，一路平安！', pinyin: 'Bú kèqi, yílù píng’ān!', ru: 'Не за что, счастливого пути!' },
    words: [
      { hanzi: '火车站', pinyin: 'huǒchēzhàn', ru: 'вокзал' },
      { hanzi: '堵车', pinyin: 'dǔchē', ru: 'пробка' },
      { hanzi: '一共', pinyin: 'yígòng', ru: 'всего' },
    ],
  },
  {
    id: 'weekend',
    title: 'Выходные',
    keys: ['выходн', 'суббот', 'воскрес', 'отдых', 'парк', '周末'],
    turns: [
      {
        partner: { hanzi: '好啊！你这个周末做什么？', pinyin: 'Hǎo a! Nǐ zhège zhōumò zuò shénme?', ru: 'Хорошо! Чем займётесь в эти выходные?' },
        answer: { hanzi: '我想去公园走走。', pinyin: 'Wǒ xiǎng qù gōngyuán zǒuzou.', ru: 'Хочу погулять в парке.' },
      },
      {
        partner: { hanzi: '你一个人去吗？', pinyin: 'Nǐ yí ge rén qù ma?', ru: 'Пойдёте один или с кем-то?' },
        answer: { hanzi: '不，跟朋友一起去。', pinyin: 'Bù, gēn péngyou yìqǐ qù.', ru: 'Нет, с друзьями.' },
        slip: { said: '不，我去跟朋友。', note: '«跟 … 一起» стоит перед глаголом: сначала «с кем», потом «что делаю».' },
      },
      {
        partner: { hanzi: '听说星期六会下雨。', pinyin: 'Tīngshuō xīngqīliù huì xià yǔ.', ru: 'Говорят, в субботу будет дождь.' },
        answer: { hanzi: '那我们星期天去吧。', pinyin: 'Nà wǒmen xīngqītiān qù ba.', ru: 'Тогда пойдём в воскресенье.' },
      },
      {
        partner: { hanzi: '好主意！你们去哪个公园？', pinyin: 'Hǎo zhǔyi! Nǐmen qù nǎge gōngyuán?', ru: 'Хорошая идея! В какой парк пойдёте?' },
        answer: { hanzi: '去人民公园。', pinyin: 'Qù Rénmín Gōngyuán.', ru: 'В Народный парк.' },
      },
    ],
    closing: { hanzi: '周末愉快！', pinyin: 'Zhōumò yúkuài!', ru: 'Хороших выходных!' },
    words: [
      { hanzi: '公园', pinyin: 'gōngyuán', ru: 'парк' },
      { hanzi: '一起', pinyin: 'yìqǐ', ru: 'вместе' },
      { hanzi: '下雨', pinyin: 'xià yǔ', ru: 'идёт дождь' },
    ],
  },
];

/** Thema ohne Treffer: Der Partner schlägt vor, sich erst einmal kennenzulernen. */
export const DEFAULT_TOPIC = 'intro';

export function topicById(id: string): ChatTopic {
  const topic = chatTopics.find((x) => x.id === id);
  if (!topic) throw new Error(`Unbekanntes Chat-Thema: ${id}`);
  return topic;
}

/** Erkennt ein Thema in frei getipptem Text (russisch oder chinesisch); ohne Treffer `null`. */
export function detectTopic(text: string): ChatTopic | null {
  const s = text.toLowerCase();
  return chatTopics.find((x) => x.keys.some((k) => s.includes(k))) ?? null;
}

/** Wunsch nach einem neuen Gespräch, getippt auf Russisch oder Chinesisch. */
export function isRestart(text: string): boolean {
  return /нов(ый|ую|ое|ая)\s+(диалог|разговор|тем)|друг(ая|ую|ой)\s+тем|смен(ить|им)\s+тем|(начать|начнём|начнем)\s+(заново|сначала)|^заново|换个话题|新的对话|重新开始|聊点儿?别的/i.test(
    text.trim(),
  );
}

/** Text enthält kyrillische Buchstaben, ist also (auch) russisch geschrieben. */
export function isRussian(text: string): boolean {
  return /[а-яё]/i.test(text);
}
