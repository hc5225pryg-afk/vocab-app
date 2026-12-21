// 1000 個 TOEIC 核心高頻單字 — 合併檔
import toeicWords_1_200 from './toeicWords';
import toeicWords_201_400 from './toeicWords_201_400';
import toeicWords_401_600 from './toeicWords_401_600';
import toeicWords_601_800 from './toeicWords_601_800';
import toeicWords_801_1000 from './toeicWords_801_1000';

const allWords = [
  ...toeicWords_1_200,
  ...toeicWords_201_400,
  ...toeicWords_401_600,
  ...toeicWords_601_800,
  ...toeicWords_801_1000,
];

export default allWords;
