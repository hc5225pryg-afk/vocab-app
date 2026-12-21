// 3000 個 TOEIC 核心高頻單字 — 合併檔
import w1 from './toeicWords';
import w2 from './toeicWords_201_400';
import w3 from './toeicWords_401_600';
import w4 from './toeicWords_601_800';
import w5 from './toeicWords_801_1000';
import w6 from './toeicWords_1001_1200';
import w7 from './toeicWords_1201_1400';
import w8 from './toeicWords_1401_1600';
import w9 from './toeicWords_1601_1800';
import w10 from './toeicWords_1801_2000';
import w11 from './toeicWords_2001_2200';
import w12 from './toeicWords_2201_2400';
import w13 from './toeicWords_2401_2600';
import w14 from './toeicWords_2601_2800';
import w15 from './toeicWords_2801_3000';

const allWords = [
  ...w1, ...w2, ...w3, ...w4, ...w5,
  ...w6, ...w7, ...w8, ...w9, ...w10,
  ...w11, ...w12, ...w13, ...w14, ...w15,
];

export default allWords;
