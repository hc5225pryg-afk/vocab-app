// VocabApp 深色主題設定
// 現代化語言學習 APP 風格

const theme = {
  colors: {
    // 主要色彩
    primary: '#4361ee',
    primaryLight: '#5a7bff',
    primaryDark: '#2d4acc',
    secondary: '#7209b7',
    secondaryLight: '#8f2ed0',
    accent: '#f72585',
    accentLight: '#ff4da6',

    // 功能色彩
    success: '#06d6a0',
    successLight: '#1aebb5',
    warning: '#ffd166',
    warningLight: '#ffe08a',
    danger: '#ef476f',
    dangerLight: '#f26b8a',

    // 背景與卡片
    background: '#0f0f23',
    backgroundLight: '#141430',
    card: '#1a1a3e',
    cardLight: '#252550',
    cardHighlight: '#2e2e60',

    // 文字
    text: '#ffffff',
    textSecondary: '#a0a0c0',
    textMuted: '#6a6a8e',
    textInverse: '#0f0f23',

    // 邊框與分隔線
    border: '#333366',
    borderLight: '#444480',
    divider: '#252550',

    // 漸層
    gradientPrimary: ['#4361ee', '#7209b7'],
    gradientAccent: ['#f72585', '#7209b7'],
    gradientSuccess: ['#06d6a0', '#4361ee'],
    gradientCard: ['#1a1a3e', '#252550'],

    // 透明色
    overlay: 'rgba(15, 15, 35, 0.85)',
    cardOverlay: 'rgba(26, 26, 62, 0.95)',
    ripple: 'rgba(67, 97, 238, 0.3)',
  },

  fonts: {
    sizes: {
      tiny: 10,
      small: 12,
      medium: 16,
      large: 20,
      xlarge: 28,
      xxlarge: 36,
      hero: 48,
    },
    weights: {
      light: '300',
      regular: '400',
      medium: '500',
      semibold: '600',
      bold: '700',
      extrabold: '800',
    },
    lineHeights: {
      tight: 1.2,
      normal: 1.5,
      relaxed: 1.8,
    },
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
    xxxl: 64,
  },

  borderRadius: {
    sm: 8,
    md: 12,
    lg: 20,
    xl: 30,
    full: 9999,
  },

  shadows: {
    card: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 6,
    },
    cardHover: {
      shadowColor: '#4361ee',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.4,
      shadowRadius: 12,
      elevation: 10,
    },
    button: {
      shadowColor: '#4361ee',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.35,
      shadowRadius: 6,
      elevation: 4,
    },
    subtle: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 4,
      elevation: 2,
    },
    glow: {
      shadowColor: '#4361ee',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.5,
      shadowRadius: 16,
      elevation: 8,
    },
    accentGlow: {
      shadowColor: '#f72585',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.5,
      shadowRadius: 16,
      elevation: 8,
    },
  },

  animation: {
    fast: 150,
    normal: 300,
    slow: 500,
    spring: {
      damping: 15,
      stiffness: 150,
      mass: 1,
    },
  },

  layout: {
    screenPadding: 20,
    cardPadding: 20,
    headerHeight: 56,
    tabBarHeight: 64,
    bottomSafeArea: 34,
  },
};

// 命名匯出方便各畫面直接 import
export const COLORS = theme.colors;
export const FONTS = theme.fonts.sizes;
export const SPACING = theme.spacing;
export const RADIUS = theme.borderRadius;
export const SHADOWS = theme.shadows;

export default theme;
