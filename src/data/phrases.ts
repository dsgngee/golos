import type { Attempt, Phrase, Syllable, Tone } from './types';

/**
 * Learning content: Mandarin (simplified), pinyin per syllable, Russian translation.
 *
 * Pinyin convention (HSK Standard Course):
 * - tone changes of 一 and 不 are written (yì zhāng, yí gè, bú tài);
 * - 3rd-tone sandhi is not written (nǐ hǎo); the first of two 3rd tones carries `spoken: 2`.
 *
 * `tone` is written explicitly next to the tone mark on purpose: the content test
 * checks both against each other, so a typo in either one is caught.
 */
export const y = (py: string, tone: Tone, spoken?: Tone): Syllable =>
  spoken === undefined ? { py, tone } : { py, tone, spoken };

type Details = Attempt['details'];
const ALL_OK: Details = { sound: 'ok', rhythm: 'ok', intonation: 'ok', fluency: 'ok', completeness: 'ok' };
const good = (details: Partial<Details> = {}, userTones?: Tone[]): Attempt =>
  userTones ? { grade: 'good', userTones, details: { ...ALL_OK, ...details } } : { grade: 'good', details: { ...ALL_OK, ...details } };

/** Fixed phrase texts for the most common prepared errors. */
const RISE = (py: string, was: 'падает' | 'ровный') => `${py} — тон должен идти вверх, а у вас он ${was}`;
const SANDHI = (py: string) => `${py} — перед 3-м тоном 3-й звучит как 2-й, а у вас он остаётся низким`;
const Q = (py: string, asJ: string) => `${py} — после q нужен сильный выдох, а у вас мягкое «ч», и слышно ${asJ}`;

export const BANK_PHRASE_ID = 'bank-card';

export const phrases: Phrase[] = [
  // ── Урок 1 · Знакомство ────────────────────────────────────────────
  {
    id: 'greet-hello',
    hanzi: '你好！很高兴认识您',
    syllables: [y('nǐ', 3, 2), y('hǎo', 3), y('hěn', 3), y('gāo', 1), y('xìng', 4), y('rèn', 4), y('shi', 5), y('nín', 2)],
    ru: 'Здравствуйте! Очень приятно познакомиться.',
    situation: 'Знакомство · первая встреча',
    scene: 'Вы впервые встречаете нового знакомого.',
    hsk: 1,
    attempts: [
      {
        grade: 'work',
        focus: { syllable: 0, kind: 'tone', text: SANDHI('nǐ'), pair: ['ní hǎo', 'nǐ hǎo'], pairHanzi: ['你好', null] },
        userTones: [3, 3, 3, 1, 4, 4, 5, 2],
        details: { ...ALL_OK, intonation: 'mid' },
      },
      good(),
    ],
  },
  {
    id: 'greet-from',
    hanzi: '我是从俄罗斯来的',
    syllables: [y('wǒ', 3), y('shì', 4), y('cóng', 2), y('é', 2), y('luó', 2), y('sī', 1), y('lái', 2), y('de', 5)],
    ru: 'Я из России.',
    situation: 'Знакомство · откуда вы',
    scene: 'Вас спрашивают, откуда вы.',
    hsk: 2,
    attempts: [
      {
        grade: 'work',
        focus: { syllable: 2, kind: 'tone', text: RISE('cóng', 'ровный'), pair: ['cóng', 'cōng'], pairHanzi: ['从', '葱'] },
        userTones: [3, 4, 1, 2, 2, 1, 2, 5],
        details: { ...ALL_OK, rhythm: 'mid' },
      },
      good(),
    ],
  },
  {
    id: 'greet-new',
    hanzi: '我刚来中国',
    syllables: [y('wǒ', 3), y('gāng', 1), y('lái', 2), y('zhōng', 1), y('guó', 2)],
    ru: 'Я недавно в Китае.',
    situation: 'Знакомство · о себе',
    scene: 'Вы рассказываете о себе: вы недавно приехали.',
    hsk: 2,
    attempts: [good({}, [3, 1, 2, 1, 2]), good()],
  },
  {
    id: 'greet-chinese',
    hanzi: '我的中文不太好',
    syllables: [y('wǒ', 3), y('de', 5), y('zhōng', 1), y('wén', 2), y('bú', 2), y('tài', 4), y('hǎo', 3)],
    ru: 'Я не очень хорошо говорю по-китайски.',
    situation: 'Знакомство · о языке',
    scene: 'Вы предупреждаете, что пока плохо говорите по-китайски.',
    hsk: 1,
    attempts: [
      {
        grade: 'work',
        focus: {
          syllable: 4,
          kind: 'tone',
          text: 'bú — перед 4-м тоном 不 произносится во 2-м тоне, а у вас он падает',
          pair: ['bú tài', 'bù tài'],
          pairHanzi: ['不太', null],
        },
        userTones: [3, 5, 1, 2, 4, 4, 3],
        details: ALL_OK,
      },
      good(),
    ],
  },

  // ── Урок 2 · Просьбы и вопросы ────────────────────────────────────
  {
    id: 'ask-slow',
    hanzi: '请说慢一点',
    syllables: [y('qǐng', 3), y('shuō', 1), y('màn', 4), y('yì', 4), y('diǎn', 3)],
    ru: 'Говорите, пожалуйста, помедленнее.',
    situation: 'Разговор · не успеваете за собеседником',
    scene: 'Собеседник говорит слишком быстро.',
    hsk: 2,
    attempts: [
      {
        grade: 'work',
        focus: { syllable: 0, kind: 'sound', text: Q('qǐng', 'jǐng'), pair: ['qǐng', 'jǐng'], pairHanzi: ['请', '井'] },
        userTones: [3, 1, 4, 4, 3],
        details: { ...ALL_OK, sound: 'hard' },
      },
      good(),
    ],
  },
  {
    id: 'ask-again',
    hanzi: '请再说一遍',
    syllables: [y('qǐng', 3), y('zài', 4), y('shuō', 1), y('yí', 2), y('biàn', 4)],
    ru: 'Повторите, пожалуйста, ещё раз.',
    situation: 'Разговор · не расслышали',
    scene: 'Вы не расслышали, что вам сказали.',
    hsk: 2,
    attempts: [good({}, [3, 4, 1, 2, 4]), good()],
  },
  {
    id: 'ask-sorry',
    hanzi: '对不起，我听不懂',
    syllables: [y('duì', 4), y('bu', 5), y('qǐ', 3), y('wǒ', 3), y('tīng', 1), y('bu', 5), y('dǒng', 3)],
    ru: 'Извините, я не понимаю.',
    situation: 'Разговор · не понимаете',
    scene: 'Вы не понимаете, что вам говорят.',
    hsk: 2,
    attempts: [
      {
        grade: 'work',
        focus: {
          syllable: 6,
          kind: 'tone',
          text: 'dǒng — голос должен опуститься вниз и немного подняться, а у вас он резко падает',
          pair: ['dǒng', 'dòng'],
          pairHanzi: ['懂', '动'],
        },
        userTones: [4, 5, 3, 3, 1, 5, 4],
        details: { ...ALL_OK, intonation: 'mid' },
      },
      good(),
    ],
  },
  {
    id: 'ask-toilet',
    hanzi: '请问，洗手间在哪里？',
    syllables: [y('qǐng', 3), y('wèn', 4), y('xǐ', 3, 2), y('shǒu', 3), y('jiān', 1), y('zài', 4), y('nǎ', 3, 2), y('lǐ', 3)],
    ru: 'Скажите, пожалуйста, где туалет?',
    situation: 'В городе · найти туалет',
    scene: 'Вы в городе и ищете туалет.',
    hsk: 1,
    attempts: [
      {
        grade: 'work',
        focus: { syllable: 6, kind: 'tone', text: SANDHI('nǎ'), pair: ['ná lǐ', 'nǎ lǐ'], pairHanzi: ['哪里', null] },
        userTones: [3, 4, 2, 3, 1, 4, 3, 3],
        details: { ...ALL_OK, intonation: 'mid' },
      },
      {
        grade: 'work',
        focus: { syllable: 6, kind: 'tone', text: SANDHI('nǎ'), pair: ['ná lǐ', 'nǎ lǐ'], pairHanzi: ['哪里', null] },
        userTones: [3, 4, 2, 3, 1, 4, 3, 3],
        details: { ...ALL_OK, intonation: 'mid' },
      },
    ],
  },

  // ── Урок 3 · Такси ────────────────────────────────────────────────
  {
    id: 'taxi-address',
    hanzi: '师傅，请去这个地址',
    syllables: [y('shī', 1), y('fu', 5), y('qǐng', 3), y('qù', 4), y('zhè', 4), y('ge', 5), y('dì', 4), y('zhǐ', 3)],
    ru: 'Отвезите, пожалуйста, по этому адресу.',
    situation: 'Такси · показываете адрес',
    scene: 'Вы садитесь в такси и показываете водителю адрес.',
    hsk: 2,
    attempts: [
      {
        grade: 'work',
        focus: { syllable: 3, kind: 'sound', text: Q('qù', 'jù'), pair: ['qù', 'jù'], pairHanzi: ['去', '句'] },
        userTones: [1, 5, 3, 4, 4, 5, 4, 3],
        details: { ...ALL_OK, sound: 'hard' },
      },
      good(),
    ],
  },
  {
    id: 'taxi-airport',
    hanzi: '到机场要多长时间？',
    syllables: [y('dào', 4), y('jī', 1), y('chǎng', 3), y('yào', 4), y('duō', 1), y('cháng', 2), y('shí', 2), y('jiān', 1)],
    ru: 'Сколько ехать до аэропорта?',
    situation: 'Такси · дорога в аэропорт',
    scene: 'Вы едете в аэропорт и хотите знать, сколько ехать.',
    hsk: 2,
    attempts: [
      {
        grade: 'work',
        focus: { syllable: 5, kind: 'tone', text: RISE('cháng', 'падает'), pair: ['cháng', 'chàng'], pairHanzi: ['常', '唱'] },
        userTones: [4, 1, 3, 4, 1, 4, 2, 1],
        details: ALL_OK,
      },
      good(),
    ],
  },
  {
    id: 'taxi-stop',
    hanzi: '请在这里停车',
    syllables: [y('qǐng', 3), y('zài', 4), y('zhè', 4), y('lǐ', 3), y('tíng', 2), y('chē', 1)],
    ru: 'Остановите, пожалуйста, здесь.',
    situation: 'Такси · приехали',
    scene: 'Вы приехали и просите водителя остановиться.',
    hsk: 1,
    attempts: [good({}, [3, 4, 4, 3, 2, 1]), good()],
  },
  {
    id: 'taxi-wechat',
    hanzi: '可以用微信付钱吗？',
    syllables: [y('kě', 3, 2), y('yǐ', 3), y('yòng', 4), y('wēi', 1), y('xìn', 4), y('fù', 4), y('qián', 2), y('ma', 5)],
    ru: 'Можно заплатить через WeChat?',
    situation: 'Такси · оплата',
    scene: 'Пора платить за такси, а у вас только WeChat.',
    hsk: 2,
    attempts: [
      {
        grade: 'work',
        focus: { syllable: 0, kind: 'tone', text: SANDHI('kě'), pair: ['ké yǐ', 'kě yǐ'], pairHanzi: ['可以', null] },
        userTones: [3, 3, 4, 1, 4, 4, 2, 5],
        details: { ...ALL_OK, fluency: 'mid' },
      },
      good(),
    ],
  },

  // ── Урок 4 · В банке ──────────────────────────────────────────────
  {
    id: BANK_PHRASE_ID,
    hanzi: '我想办一张银行卡',
    syllables: [y('wǒ', 3, 2), y('xiǎng', 3), y('bàn', 4), y('yì', 4), y('zhāng', 1), y('yín', 2), y('háng', 2), y('kǎ', 3)],
    ru: 'Я хочу оформить банковскую карту.',
    situation: 'В банке · оформить карту',
    scene: 'Вы хотите оформить банковскую карту.',
    hsk: 2,
    attempts: [
      {
        grade: 'work',
        focus: { syllable: 6, kind: 'tone', text: RISE('háng', 'падает'), pair: ['háng', 'hàng'], pairHanzi: ['航', '沆'] },
        userTones: [2, 3, 4, 4, 1, 2, 4, 3],
        details: { ...ALL_OK, rhythm: 'mid' },
      },
      good(),
    ],
  },
  {
    id: 'bank-account',
    hanzi: '我想开一个账户',
    syllables: [y('wǒ', 3, 2), y('xiǎng', 3), y('kāi', 1), y('yí', 2), y('gè', 4), y('zhàng', 4), y('hù', 4)],
    ru: 'Я хочу открыть счёт.',
    situation: 'В банке · открыть счёт',
    scene: 'Вы пришли в банк, чтобы открыть счёт.',
    hsk: 2,
    attempts: [good({}, [2, 3, 1, 2, 4, 4, 4]), good()],
  },
  {
    id: 'bank-passport',
    hanzi: '这是我的护照',
    syllables: [y('zhè', 4), y('shì', 4), y('wǒ', 3), y('de', 5), y('hù', 4), y('zhào', 4)],
    ru: 'Вот мой паспорт.',
    situation: 'В банке · документы',
    scene: 'Сотрудник банка просит документы.',
    hsk: 2,
    attempts: [
      {
        grade: 'work',
        focus: {
          syllable: 5,
          kind: 'sound',
          text: 'zhào — кончик языка нужно загнуть назад, а у вас получается z',
          pair: ['zhào', 'zào'],
          pairHanzi: ['照', '造'],
        },
        userTones: [4, 4, 3, 5, 4, 4],
        details: { ...ALL_OK, sound: 'mid' },
      },
      good(),
    ],
  },
  {
    id: 'bank-phone',
    hanzi: '我没有中国手机号',
    syllables: [y('wǒ', 3), y('méi', 2), y('yǒu', 3), y('zhōng', 1), y('guó', 2), y('shǒu', 3), y('jī', 1), y('hào', 4)],
    ru: 'У меня нет китайского номера телефона.',
    situation: 'В банке · контактные данные',
    scene: 'Банк просит номер телефона, а китайского у вас нет.',
    hsk: 2,
    attempts: [
      {
        grade: 'work',
        focus: { syllable: 4, kind: 'tone', text: RISE('guó', 'падает'), pair: ['guó', 'guò'], pairHanzi: ['国', '过'] },
        userTones: [3, 2, 3, 1, 4, 3, 1, 4],
        details: { ...ALL_OK, rhythm: 'mid' },
      },
      {
        grade: 'work',
        focus: { syllable: 4, kind: 'tone', text: RISE('guó', 'падает'), pair: ['guó', 'guò'], pairHanzi: ['国', '过'] },
        details: { ...ALL_OK, rhythm: 'mid' },
      },
    ],
  },
  {
    id: 'bank-exchange',
    hanzi: '我要换钱',
    syllables: [y('wǒ', 3), y('yào', 4), y('huàn', 4), y('qián', 2)],
    ru: 'Мне нужно обменять деньги.',
    situation: 'В банке · обмен валюты',
    scene: 'Вам нужно поменять рубли на юани.',
    hsk: 2,
    attempts: [
      {
        grade: 'work',
        focus: { syllable: 3, kind: 'tone', text: RISE('qián', 'падает'), pair: ['qián', 'qiàn'], pairHanzi: ['钱', '欠'] },
        userTones: [3, 4, 4, 4],
        details: { ...ALL_OK, intonation: 'mid' },
      },
      good(),
    ],
  },
  {
    id: 'bank-when',
    hanzi: '卡什么时候能拿到？',
    syllables: [y('kǎ', 3), y('shén', 2), y('me', 5), y('shí', 2), y('hou', 5), y('néng', 2), y('ná', 2), y('dào', 4)],
    ru: 'Когда можно будет получить карту?',
    situation: 'В банке · срок выпуска карты',
    scene: 'Вы хотите узнать, когда будет готова карта.',
    hsk: 2,
    attempts: [good({ fluency: 'mid' }, [3, 2, 5, 2, 5, 2, 2, 4]), good()],
  },

  // ── Урок 5 · Аренда квартиры ──────────────────────────────────────
  {
    id: 'flat-rent',
    hanzi: '我想租一套公寓',
    syllables: [y('wǒ', 3, 2), y('xiǎng', 3), y('zū', 1), y('yí', 2), y('tào', 4), y('gōng', 1), y('yù', 4)],
    ru: 'Я хочу снять квартиру.',
    situation: 'Аренда · звонок агенту',
    scene: 'Вы звоните агенту, потому что ищете квартиру.',
    hsk: 2,
    attempts: [
      {
        grade: 'work',
        focus: { syllable: 0, kind: 'tone', text: SANDHI('wǒ'), pair: ['wó xiǎng', 'wǒ xiǎng'], pairHanzi: ['我想', null] },
        userTones: [3, 3, 1, 2, 4, 1, 4],
        details: ALL_OK,
      },
      good(),
    ],
  },
  {
    id: 'flat-price',
    hanzi: '一个月房租多少钱？',
    syllables: [y('yí', 2), y('gè', 4), y('yuè', 4), y('fáng', 2), y('zū', 1), y('duō', 1), y('shao', 5), y('qián', 2)],
    ru: 'Сколько стоит аренда в месяц?',
    situation: 'Аренда · цена',
    scene: 'Вы спрашиваете агента о цене аренды.',
    hsk: 2,
    attempts: [
      {
        grade: 'work',
        focus: { syllable: 3, kind: 'tone', text: RISE('fáng', 'падает'), pair: ['fáng', 'fàng'], pairHanzi: ['房', '放'] },
        userTones: [2, 4, 4, 4, 1, 1, 5, 2],
        details: ALL_OK,
      },
      good(),
    ],
  },
  {
    id: 'flat-metro',
    hanzi: '离地铁站远吗？',
    syllables: [y('lí', 2), y('dì', 4), y('tiě', 3), y('zhàn', 4), y('yuǎn', 3), y('ma', 5)],
    ru: 'Это далеко от метро?',
    situation: 'Аренда · расположение',
    scene: 'Вы хотите знать, удобно ли добираться до метро.',
    hsk: 2,
    attempts: [good({}, [2, 4, 3, 4, 3, 5]), good()],
  },
  {
    id: 'flat-see',
    hanzi: '可以看看房子吗？',
    syllables: [y('kě', 3, 2), y('yǐ', 3), y('kàn', 4), y('kan', 5), y('fáng', 2), y('zi', 5), y('ma', 5)],
    ru: 'Можно посмотреть квартиру?',
    situation: 'Аренда · просмотр',
    scene: 'Квартира понравилась по фото, и вы хотите её увидеть.',
    hsk: 2,
    attempts: [good({}, [2, 3, 4, 5, 2, 5, 5]), good()],
  },
  {
    id: 'flat-deposit',
    hanzi: '押金是多少？',
    syllables: [y('yā', 1), y('jīn', 1), y('shì', 4), y('duō', 1), y('shao', 5)],
    ru: 'Какой нужен залог?',
    situation: 'Аренда · условия',
    scene: 'Вы обсуждаете с агентом условия аренды.',
    hsk: 2,
    attempts: [good({ rhythm: 'mid' }, [1, 1, 4, 1, 5]), good()],
  },
  {
    id: 'flat-when',
    hanzi: '什么时候可以入住？',
    syllables: [y('shén', 2), y('me', 5), y('shí', 2), y('hou', 5), y('kě', 3, 2), y('yǐ', 3), y('rù', 4), y('zhù', 4)],
    ru: 'Когда можно заселиться?',
    situation: 'Аренда · дата въезда',
    scene: 'Вы договариваетесь о дате въезда.',
    hsk: 2,
    attempts: [
      {
        grade: 'work',
        focus: {
          syllable: 6,
          kind: 'sound',
          text: 'rù — язык не должен вибрировать: r звучит как звонкий sh, а у вас раскатистое «р»',
          pair: ['rù', 'shù'],
          pairHanzi: ['入', '树'],
        },
        userTones: [2, 5, 2, 5, 2, 3, 4, 4],
        details: { ...ALL_OK, sound: 'hard' },
      },
      good(),
    ],
  },

  // ── Материал «Числа и деньги» (без подготовленного разбора) ──────
  {
    id: 'num-total',
    hanzi: '一共多少钱？',
    syllables: [y('yí', 2), y('gòng', 4), y('duō', 1), y('shao', 5), y('qián', 2)],
    ru: 'Сколько всего?',
    situation: 'Покупки · на кассе',
    scene: 'Вы на кассе и хотите узнать сумму.',
    hsk: 2,
  },
  {
    id: 'num-cheaper',
    hanzi: '能便宜一点吗？',
    syllables: [y('néng', 2), y('pián', 2), y('yi', 5), y('yì', 4), y('diǎn', 3), y('ma', 5)],
    ru: 'Можно немного дешевле?',
    situation: 'Рынок · торгуетесь',
    scene: 'Вы на рынке и торгуетесь.',
    hsk: 2,
  },
  {
    id: 'num-apples',
    hanzi: '苹果多少钱一斤？',
    syllables: [y('píng', 2), y('guǒ', 3), y('duō', 1), y('shao', 5), y('qián', 2), y('yì', 4), y('jīn', 1)],
    ru: 'Почём полкило яблок?',
    situation: 'Рынок · фрукты',
    scene: 'Вы на рынке и спрашиваете цену фруктов.',
    hsk: 1,
  },
  {
    id: 'num-change',
    hanzi: '我没有零钱',
    syllables: [y('wǒ', 3), y('méi', 2), y('yǒu', 3), y('líng', 2), y('qián', 2)],
    ru: 'У меня нет мелочи.',
    situation: 'Покупки · оплата',
    scene: 'Вы платите, а мелких денег у вас нет.',
    hsk: 2,
  },
  {
    id: 'num-time',
    hanzi: '现在几点？',
    syllables: [y('xiàn', 4), y('zài', 4), y('jǐ', 3, 2), y('diǎn', 3)],
    ru: 'Который час?',
    situation: 'На улице · узнать время',
    scene: 'Вы на улице, а телефон разрядился.',
    hsk: 1,
  },
  {
    id: 'num-date',
    hanzi: '今天几号？',
    syllables: [y('jīn', 1), y('tiān', 1), y('jǐ', 3), y('hào', 4)],
    ru: 'Какое сегодня число?',
    situation: 'Календарь · дата',
    scene: 'Вы заполняете бланк и не помните дату.',
    hsk: 1,
  },

  // ── Пример «китайский текст» для добавления материала ────────────
  {
    id: 'zh-parcel',
    hanzi: '我想寄一个包裹',
    syllables: [y('wǒ', 3, 2), y('xiǎng', 3), y('jì', 4), y('yí', 2), y('gè', 4), y('bāo', 1), y('guǒ', 3)],
    ru: 'Я хочу отправить посылку.',
    situation: 'На почте · отправка',
    scene: 'Вы пришли на почту с коробкой.',
    hsk: 2,
  },
  {
    id: 'zh-to-russia',
    hanzi: '寄到俄罗斯要多少钱？',
    syllables: [y('jì', 4), y('dào', 4), y('é', 2), y('luó', 2), y('sī', 1), y('yào', 4), y('duō', 1), y('shao', 5), y('qián', 2)],
    ru: 'Сколько стоит отправить в Россию?',
    situation: 'На почте · цена',
    scene: 'Вы узнаёте, сколько стоит отправка в Россию.',
    hsk: 2,
  },
  {
    id: 'zh-days',
    hanzi: '大概几天能到？',
    syllables: [y('dà', 4), y('gài', 4), y('jǐ', 3), y('tiān', 1), y('néng', 2), y('dào', 4)],
    ru: 'Примерно за сколько дней дойдёт?',
    situation: 'На почте · срок доставки',
    scene: 'Вы хотите знать, когда посылка дойдёт.',
    hsk: 2,
  },
  {
    id: 'zh-alipay',
    hanzi: '可以用支付宝吗？',
    syllables: [y('kě', 3, 2), y('yǐ', 3), y('yòng', 4), y('zhī', 1), y('fù', 4), y('bǎo', 3), y('ma', 5)],
    ru: 'Можно оплатить через Alipay?',
    situation: 'На почте · оплата',
    scene: 'Вы хотите оплатить отправку телефоном.',
    hsk: 2,
  },

  // ── Пример «русский текст» (перевод на китайский) ────────────────
  {
    id: 'ru-headache',
    hanzi: '我头疼',
    syllables: [y('wǒ', 3), y('tóu', 2), y('téng', 2)],
    ru: 'У меня болит голова.',
    situation: 'В аптеке · симптомы',
    scene: 'Вы в аптеке и описываете симптомы.',
    hsk: 2,
  },
  {
    id: 'ru-fever',
    hanzi: '我好像发烧了',
    syllables: [y('wǒ', 3, 2), y('hǎo', 3), y('xiàng', 4), y('fā', 1), y('shāo', 1), y('le', 5)],
    ru: 'Кажется, у меня температура.',
    situation: 'В аптеке · симптомы',
    scene: 'Вы в аптеке и плохо себя чувствуете.',
    hsk: 2,
  },
  {
    id: 'ru-medicine',
    hanzi: '有感冒药吗？',
    syllables: [y('yǒu', 3, 2), y('gǎn', 3), y('mào', 4), y('yào', 4), y('ma', 5)],
    ru: 'Есть лекарство от простуды?',
    situation: 'В аптеке · лекарство',
    scene: 'Вы простыли и ищете лекарство.',
    hsk: 2,
  },
  {
    id: 'ru-how-often',
    hanzi: '一天吃几次？',
    syllables: [y('yì', 4), y('tiān', 1), y('chī', 1), y('jǐ', 3), y('cì', 4)],
    ru: 'Сколько раз в день его принимать?',
    situation: 'В аптеке · как принимать',
    scene: 'Вы уточняете, как принимать лекарство.',
    hsk: 2,
  },
];

const byId = new Map(phrases.map((p) => [p.id, p]));

export function phraseById(id: string): Phrase {
  const p = byId.get(id);
  if (!p) throw new Error(`Unknown phrase: ${id}`);
  return p;
}
