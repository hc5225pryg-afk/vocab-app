// 完整單字庫
// TOEIC: 4,620 字 | KET: 1,500 字 | PET: 2,200 字 = 共 8,320 字
// 原有 TOEIC 3000 字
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
// 新增 TOEIC 批次
import w16 from './toeicWords_3001_3700';
import w17 from './toeicWords_4681_5400';
import w18 from './toeicWords_5401_5500_part';
import w19 from './toeicWords_6101_6500';
// KET A2（1,500 字）
import ket1 from './ketWords';
import ket2 from './ketWords_2';
import ket3 from './ketWords_3';
// PET B1（2,200 字）
import pet1 from './petWords';
import pet2 from './petWords_2';
import pet3 from './petWords_3';
import pet4 from './petWords_4';

// TOEIC
const toeicAll = [
  ...w1, ...w2, ...w3, ...w4, ...w5,
  ...w6, ...w7, ...w8, ...w9, ...w10,
  ...w11, ...w12, ...w13, ...w14, ...w15,
  ...w16, ...w17, ...w18, ...w19,
].map(w => ({ ...w, exam: w.exam || 'toeic' }));

// KET
const ketAll = [...ket1, ...ket2, ...ket3];

// PET
const petAll = [...pet1, ...pet2, ...pet3, ...pet4];

const allWords = [...toeicAll, ...ketAll, ...petAll];

export default allWords;

export const getWordsByExam = (exam) => allWords.filter(w => w.exam === exam);
export const getToeicWords = () => toeicAll;
export const getKetWords = () => ketAll;
export const getPetWords = () => petAll;
