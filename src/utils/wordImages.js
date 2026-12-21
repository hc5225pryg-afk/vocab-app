// 單字圖像映射工具
// 根據單字內容自動匹配相關 emoji 和分類色彩，提供視覺記憶輔助

// 分類定義：每個分類有 emoji、色彩、標籤
const CATEGORIES = {
  office: { emoji: '🏢', color: '#4361ee', label: '辦公室' },
  meeting: { emoji: '🤝', color: '#3a86ff', label: '會議' },
  finance: { emoji: '💰', color: '#06d6a0', label: '財務' },
  travel: { emoji: '✈️', color: '#4cc9f0', label: '旅行' },
  hr: { emoji: '👥', color: '#7209b7', label: '人事' },
  marketing: { emoji: '📢', color: '#f72585', label: '行銷' },
  legal: { emoji: '⚖️', color: '#ff6b6b', label: '法律' },
  document: { emoji: '📄', color: '#ffd166', label: '文件' },
  communication: { emoji: '💬', color: '#06d6a0', label: '溝通' },
  technology: { emoji: '💻', color: '#4cc9f0', label: '科技' },
  shipping: { emoji: '📦', color: '#ff9f1c', label: '物流' },
  manufacture: { emoji: '🏭', color: '#8338ec', label: '製造' },
  time: { emoji: '⏰', color: '#ef476f', label: '時間' },
  money: { emoji: '💵', color: '#06d6a0', label: '金錢' },
  people: { emoji: '👤', color: '#7209b7', label: '人物' },
  place: { emoji: '📍', color: '#f77f00', label: '地點' },
  general: { emoji: '📘', color: '#4361ee', label: '一般' },
};

// 單字 → Emoji 精確映射（高頻詞優先）
const WORD_EMOJI_MAP = {
  // Level 1 基礎
  schedule: '📅', office: '🏢', meeting: '🤝', customer: '🧑‍💼',
  payment: '💳', order: '📋', product: '📦', service: '🛎️',
  report: '📊', manager: '👔', employee: '🧑‍💻', department: '🏛️',
  company: '🏢', telephone: '📞', message: '✉️', address: '📍',
  price: '🏷️', sale: '💲', store: '🏬', receipt: '🧾',
  invoice: '🧾', delivery: '🚚', shipping: '🚢', package: '📦',
  supply: '📦', factory: '🏭', quality: '✅', inspection: '🔍',
  equipment: '🔧', material: '🧱', document: '📄', contract: '📝',
  signature: '✍️', approval: '✅', confirm: '☑️', available: '🟢',
  passenger: '🧳', reservation: '🎫', accommodation: '🏨', itinerary: '🗺️',
  luggage: '🧳', destination: '📍',

  // Level 2 初級
  negotiate: '🤝', deadline: '⏰', inventory: '📦', budget: '💰',
  warranty: '🛡️', refund: '💸', complaint: '😤', survey: '📋',
  advertise: '📢', promotion: '🎯', discount: '🏷️', profit: '📈',
  expense: '💸', revenue: '💹', investment: '📊', loan: '🏦',
  interest: '💱', insurance: '🛡️', policy: '📜', regulation: '⚖️',
  candidate: '👤', interview: '🎤', resume: '📄', salary: '💵',
  benefit: '🎁', performance: '📈', evaluation: '📝', training: '🎓',
  conference: '🏛️', presentation: '📽️', agenda: '📋', minutes: '📝',
  proposal: '💡', strategy: '♟️', implement: '🔨', achieve: '🏆',
  efficient: '⚡', improve: '📈', maintain: '🔧', operate: '⚙️',
  assist: '🤲', cooperate: '🤝',

  // Level 3 中級
  acquisition: '🏢', merger: '🔗', stakeholder: '👥', shareholder: '📊',
  dividend: '💰', fluctuate: '📉', forecast: '🔮', quarterly: '📅',
  audit: '🔍', compliance: '✅', liability: '⚠️', asset: '💎',
  collateral: '🏠', portfolio: '📁', benchmark: '📏', feasible: '✅',
  preliminary: '📝', comprehensive: '📚', correspondence: '✉️',
  memorandum: '📝', agenda: '📋', itinerary: '🗺️',
  reimburse: '💸', allocate: '📊', subsidiary: '🏢', logistics: '🚚',
  procurement: '🛒', vendor: '🏪', warehouse: '🏭', distributor: '🚛',
  franchise: '🏪', entrepreneur: '🚀', startup: '🌱', innovative: '💡',
  sustainable: '♻️', initiative: '🎯', collaborate: '👥',

  // Level 4 中高級
  depreciation: '📉', amortization: '📊', arbitration: '⚖️',
  contingency: '🔄', fiscal: '🏦', monetary: '💱', tariff: '🏛️',
  subsidy: '💰', deduction: '➖', exemption: '🔓', jurisdiction: '⚖️',
  litigation: '⚖️', indemnity: '🛡️', proprietary: '🔒',
  confidential: '🤫', disclosure: '📢', amendment: '✏️',
  ratification: '✅', stipulate: '📜', provision: '📋',
  remuneration: '💵', severance: '📄', probation: '⏳',
  appraisal: '📋', tenure: '🏅', attrition: '📉',
  outsource: '🌐', consolidate: '🔗', diversify: '🔀',
  leverage: '⚡', liquidate: '💧', solvent: '✅',

  // Level 5 高級
  adjudicate: '⚖️', fiduciary: '🤝', circumvent: '🔄',
  unprecedented: '⭐', substantiate: '📋', promulgate: '📢',
  rescind: '❌', supersede: '🔄', abrogate: '🚫',
  mitigate: '🛡️', exacerbate: '🔥', ameliorate: '✨',
  expedite: '⚡', facilitate: '🤲', impede: '🚧',
  scrutinize: '🔍', corroborate: '✅', extrapolate: '📊',
  interpolate: '📈', juxtapose: '↔️', delineate: '✏️',
  enumerate: '🔢', articulate: '🗣️', disseminate: '📡',
  galvanize: '⚡', incentivize: '🎯', marginalize: '↗️',
  monopolize: '👑', rationalize: '🧠', capitalize: '💰',
};

// 關鍵字 → 分類映射
const KEYWORD_CATEGORY_MAP = [
  { keywords: ['office', 'desk', 'work', 'employ', 'staff', 'department'], category: 'office' },
  { keywords: ['meet', 'conference', 'agenda', 'present', 'discuss'], category: 'meeting' },
  { keywords: ['money', 'pay', 'price', 'cost', 'fund', 'financ', 'invest', 'profit', 'revenue', 'budget', 'loan', 'interest', 'dividend', 'fiscal', 'monetary'], category: 'finance' },
  { keywords: ['travel', 'flight', 'hotel', 'passport', 'luggage', 'destination', 'reservation', 'itinerary', 'passenger', 'accommodation'], category: 'travel' },
  { keywords: ['hire', 'recruit', 'candidate', 'interview', 'resume', 'salary', 'benefit', 'training', 'evaluation', 'probation', 'tenure', 'severance', 'attrition'], category: 'hr' },
  { keywords: ['market', 'advertis', 'promot', 'brand', 'campaign', 'survey', 'franchise'], category: 'marketing' },
  { keywords: ['legal', 'law', 'court', 'contract', 'regulat', 'comply', 'litigat', 'jurisdict', 'arbitrat', 'adjudicat', 'indemn', 'rescind', 'abrogate'], category: 'legal' },
  { keywords: ['document', 'report', 'file', 'record', 'memo', 'correspond', 'letter', 'form'], category: 'document' },
  { keywords: ['ship', 'deliver', 'package', 'warehouse', 'logistics', 'cargo', 'freight', 'distribut'], category: 'shipping' },
  { keywords: ['manufactur', 'produc', 'factory', 'assembly', 'quality', 'inspect', 'equipment', 'material', 'supply', 'vendor', 'procur'], category: 'manufacture' },
  { keywords: ['time', 'schedule', 'deadline', 'quarter', 'annual', 'period'], category: 'time' },
  { keywords: ['phone', 'call', 'email', 'messag', 'communicat', 'notify', 'inform', 'announc', 'disseminat'], category: 'communication' },
  { keywords: ['computer', 'software', 'system', 'data', 'digital', 'online', 'tech', 'innovat'], category: 'technology' },
];

/**
 * 取得單字對應的 emoji
 * @param {string} word - 英文單字
 * @returns {string} emoji
 */
export function getWordEmoji(word) {
  const lower = word.toLowerCase();
  // 先查精確映射
  if (WORD_EMOJI_MAP[lower]) {
    return WORD_EMOJI_MAP[lower];
  }
  // 再查分類
  const cat = getWordCategory(word);
  return CATEGORIES[cat].emoji;
}

/**
 * 取得單字的分類
 * @param {string} word - 英文單字
 * @returns {string} category key
 */
export function getWordCategory(word) {
  const lower = word.toLowerCase();
  for (const mapping of KEYWORD_CATEGORY_MAP) {
    for (const kw of mapping.keywords) {
      if (lower.includes(kw) || kw.includes(lower)) {
        return mapping.category;
      }
    }
  }
  return 'general';
}

/**
 * 取得分類的色彩
 * @param {string} word - 英文單字
 * @returns {string} hex color
 */
export function getWordColor(word) {
  const cat = getWordCategory(word);
  return CATEGORIES[cat].color;
}

/**
 * 取得分類標籤
 * @param {string} word - 英文單字
 * @returns {string} category label in Chinese
 */
export function getWordCategoryLabel(word) {
  const cat = getWordCategory(word);
  return CATEGORIES[cat].label;
}

/**
 * 取得完整的單字圖像資訊
 * @param {string} word - 英文單字
 * @returns {{ emoji: string, color: string, label: string, category: string }}
 */
export function getWordVisual(word) {
  const cat = getWordCategory(word);
  const catInfo = CATEGORIES[cat];
  return {
    emoji: WORD_EMOJI_MAP[word.toLowerCase()] || catInfo.emoji,
    color: catInfo.color,
    label: catInfo.label,
    category: cat,
  };
}

export default {
  getWordEmoji,
  getWordCategory,
  getWordColor,
  getWordCategoryLabel,
  getWordVisual,
};
