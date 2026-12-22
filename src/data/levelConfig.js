// TOEIC 分級設定
// Level  目標分數  新增字數  累積字數
// 1      400      1,500    1,500
// 2      500      1,000    2,500
// 3      600      1,000    3,500
// 4      750      1,500    5,000
// 5      850      1,500    6,500

export const TOEIC_LEVELS = [
  { level: 1, targetScore: 400, wordCount: 1500, cumulative: 1500, label: '基礎 (~400分)', color: '#22c55e' },
  { level: 2, targetScore: 500, wordCount: 1000, cumulative: 2500, label: '初級 (~500分)', color: '#06b6d4' },
  { level: 3, targetScore: 600, wordCount: 1000, cumulative: 3500, label: '中級 (~600分)', color: '#4361ee' },
  { level: 4, targetScore: 750, wordCount: 1500, cumulative: 5000, label: '中高級 (~750分)', color: '#8b5cf6' },
  { level: 5, targetScore: 850, wordCount: 1500, cumulative: 6500, label: '高級 (~850分)', color: '#f43f5e' },
];

export const EXAM_TYPES = [
  { exam: 'ket', label: 'KET 劍橋 A2', color: '#22c55e', desc: '基礎日常英文（入門級）' },
  { exam: 'pet', label: 'PET 劍橋 B1', color: '#3b82f6', desc: '中級一般英文' },
  { exam: 'toeic', label: 'TOEIC 多益', color: '#f59e0b', desc: '商務職場英文（400~850分）' },
];
