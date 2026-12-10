import type { Material } from './types';

export const seedMaterials: Material[] = [
  {
    id: 'numbers',
    title: 'Конспект „Числа и деньги“',
    lang: 'zh',
    phraseIds: ['num-total', 'num-cheaper', 'num-apples', 'num-change', 'num-time', 'num-date'],
  },
];

/** Examples for «Добавить материал». The entered text is not parsed: the flow shows these phrases. */
export const sampleTextZh = '我想寄一个包裹。寄到俄罗斯要多少钱？大概几天能到？可以用支付宝吗？';
export const samplePhrasesZh: string[] = ['zh-parcel', 'zh-to-russia', 'zh-days', 'zh-alipay'];

export const sampleTextRu =
  'У меня болит голова. Кажется, у меня температура. Есть лекарство от простуды? Сколько раз в день его принимать?';
export const samplePhrasesRu: string[] = ['ru-headache', 'ru-fever', 'ru-medicine', 'ru-how-often'];
