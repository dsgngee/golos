import { y } from './phrases';
import type { Dialog } from './types';

const CLERK = 'Сотрудник';

/** Fixed script, exactly 5 turns. The clerk speaks, then the user answers to a Russian cue. */
export const dialogs: Dialog[] = [
  {
    id: 'bank',
    scenarioId: 'bank',
    title: 'В банке',
    turns: [
      {
        partner: {
          role: CLERK,
          hanzi: '你好，请问您要办什么业务？',
          syllables: [y('nǐ', 3, 2), y('hǎo', 3), y('qǐng', 3), y('wèn', 4), y('nín', 2), y('yào', 4), y('bàn', 4), y('shén', 2), y('me', 5), y('yè', 4), y('wù', 4)],
          ru: 'Здравствуйте, чем могу помочь?',
        },
        user: {
          cue: 'Хочу открыть счёт',
          hanzi: '我想开一个账户。',
          syllables: [y('wǒ', 3, 2), y('xiǎng', 3), y('kāi', 1), y('yí', 2), y('gè', 4), y('zhàng', 4), y('hù', 4)],
          ru: 'Я хочу открыть счёт.',
          grade: 'good',
        },
      },
      {
        partner: {
          role: CLERK,
          hanzi: '好的，请出示您的护照。',
          syllables: [y('hǎo', 3), y('de', 5), y('qǐng', 3), y('chū', 1), y('shì', 4), y('nín', 2), y('de', 5), y('hù', 4), y('zhào', 4)],
          ru: 'Хорошо, покажите, пожалуйста, паспорт.',
        },
        user: {
          cue: 'Вот, пожалуйста',
          hanzi: '给您，这是我的护照。',
          syllables: [y('gěi', 3), y('nín', 2), y('zhè', 4), y('shì', 4), y('wǒ', 3), y('de', 5), y('hù', 4), y('zhào', 4)],
          ru: 'Вот, пожалуйста, мой паспорт.',
          grade: 'good',
        },
      },
      {
        partner: {
          role: CLERK,
          hanzi: '您还需要办银行卡吗？',
          syllables: [y('nín', 2), y('hái', 2), y('xū', 1), y('yào', 4), y('bàn', 4), y('yín', 2), y('háng', 2), y('kǎ', 3), y('ma', 5)],
          ru: 'Банковская карта вам тоже нужна?',
        },
        user: {
          cue: 'Да, оформите карту',
          hanzi: '要，请帮我办一张卡。',
          syllables: [y('yào', 4), y('qǐng', 3), y('bāng', 1), y('wǒ', 3), y('bàn', 4), y('yì', 4), y('zhāng', 1), y('kǎ', 3)],
          ru: 'Да, оформите мне, пожалуйста, карту.',
          grade: 'work',
          focus: {
            syllable: 1,
            kind: 'sound',
            text: 'qǐng — после q нужен сильный выдох, а у вас мягкое «ч», и слышно jǐng',
            pair: ['qǐng', 'jǐng'],
          },
        },
      },
      {
        partner: {
          role: CLERK,
          hanzi: '请在这里签字。',
          syllables: [y('qǐng', 3), y('zài', 4), y('zhè', 4), y('lǐ', 3), y('qiān', 1), y('zì', 4)],
          ru: 'Распишитесь, пожалуйста, здесь.',
        },
        user: {
          cue: 'Хорошо. Когда будет готова карта?',
          hanzi: '好的。卡什么时候能拿到？',
          syllables: [y('hǎo', 3), y('de', 5), y('kǎ', 3), y('shén', 2), y('me', 5), y('shí', 2), y('hou', 5), y('néng', 2), y('ná', 2), y('dào', 4)],
          ru: 'Хорошо. Когда можно будет получить карту?',
          grade: 'work',
          focus: { syllable: 8, kind: 'tone', text: 'ná — тон должен идти вверх, а у вас он падает', pair: ['ná', 'nà'] },
        },
      },
      {
        partner: {
          role: CLERK,
          hanzi: '大概一个星期以后。',
          syllables: [y('dà', 4), y('gài', 4), y('yí', 2), y('gè', 4), y('xīng', 1), y('qī', 1), y('yǐ', 3), y('hòu', 4)],
          ru: 'Примерно через неделю.',
        },
        user: {
          cue: 'Спасибо, до свидания',
          hanzi: '谢谢您，再见！',
          syllables: [y('xiè', 4), y('xie', 5), y('nín', 2), y('zài', 4), y('jiàn', 4)],
          ru: 'Спасибо, до свидания!',
          grade: 'good',
        },
      },
    ],
  },
];
