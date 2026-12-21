import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableWithoutFeedback,
} from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
  interpolateColor,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import theme from '../styles/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.25;
const CARD_WIDTH = SCREEN_WIDTH - theme.layout.screenPadding * 2;
const CARD_HEIGHT = CARD_WIDTH * 1.35;
const MAX_ROTATION = 15; // degrees

/**
 * SwipeCard 核心互動元件
 *
 * Props:
 *   word          - { word, phonetic, partOfSpeech, meaning, example, exampleTranslation }
 *   onSwipeLeft   - 滑到左邊 (我會了) 的回呼
 *   onSwipeRight  - 滑到右邊 (不熟) 的回呼
 *   onFlip        - 翻牌的回呼
 */
const SwipeCard = ({ word, onSwipeLeft, onSwipeRight, onFlip }) => {
  // ---- 共享數值 ----
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const isFlipped = useSharedValue(false);
  const flipProgress = useSharedValue(0); // 0 = 正面, 1 = 背面
  const cardScale = useSharedValue(1);
  const contextX = useSharedValue(0);
  const contextY = useSharedValue(0);

  // ---- 回呼 (需從 worklet 透過 runOnJS 呼叫) ----
  const handleSwipeLeft = useCallback(() => {
    onSwipeLeft && onSwipeLeft(word);
  }, [onSwipeLeft, word]);

  const handleSwipeRight = useCallback(() => {
    onSwipeRight && onSwipeRight(word);
  }, [onSwipeRight, word]);

  const handleFlip = useCallback(() => {
    onFlip && onFlip(word);
  }, [onFlip, word]);

  // ---- 拖曳手勢 ----
  const panGesture = Gesture.Pan()
    .onStart(() => {
      contextX.value = translateX.value;
      contextY.value = translateY.value;
      cardScale.value = withTiming(1.03, { duration: 150 });
    })
    .onUpdate((event) => {
      translateX.value = contextX.value + event.translationX;
      translateY.value = contextY.value + event.translationY * 0.4; // 限制垂直移動
    })
    .onEnd((event) => {
      cardScale.value = withSpring(1, theme.animation.spring);

      // 判斷是否超過門檻
      if (translateX.value < -SWIPE_THRESHOLD) {
        // 左滑 — 我會了
        translateX.value = withTiming(
          -SCREEN_WIDTH * 1.5,
          { duration: 350, easing: Easing.out(Easing.cubic) },
          () => runOnJS(handleSwipeLeft)()
        );
        translateY.value = withTiming(event.velocityY * 0.1, { duration: 350 });
      } else if (translateX.value > SWIPE_THRESHOLD) {
        // 右滑 — 不熟
        translateX.value = withTiming(
          SCREEN_WIDTH * 1.5,
          { duration: 350, easing: Easing.out(Easing.cubic) },
          () => runOnJS(handleSwipeRight)()
        );
        translateY.value = withTiming(event.velocityY * 0.1, { duration: 350 });
      } else {
        // 彈回原位
        translateX.value = withSpring(0, theme.animation.spring);
        translateY.value = withSpring(0, theme.animation.spring);
      }
    });

  // ---- 點擊翻牌手勢 ----
  const tapGesture = Gesture.Tap().onEnd(() => {
    const nextFlipped = !isFlipped.value;
    isFlipped.value = nextFlipped;
    flipProgress.value = withTiming(nextFlipped ? 1 : 0, {
      duration: 400,
      easing: Easing.inOut(Easing.ease),
    });
    runOnJS(handleFlip)();
  });

  // 合併手勢：拖曳優先，點擊輔助
  const composedGesture = Gesture.Race(panGesture, tapGesture);

  // ---- 動畫樣式 ----

  // 卡片容器：位移 + 旋轉 + 縮放
  const cardAnimatedStyle = useAnimatedStyle(() => {
    const rotation = interpolate(
      translateX.value,
      [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
      [-MAX_ROTATION, 0, MAX_ROTATION]
    );

    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: `${rotation}deg` },
        { scale: cardScale.value },
      ],
    };
  });

  // 正面（3D 翻轉）
  const frontAnimatedStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(flipProgress.value, [0, 1], [0, 180]);
    return {
      transform: [{ perspective: 1200 }, { rotateY: `${rotateY}deg` }],
      backfaceVisibility: 'hidden',
      opacity: flipProgress.value < 0.5 ? 1 : 0,
    };
  });

  // 背面（3D 翻轉）
  const backAnimatedStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(flipProgress.value, [0, 1], [180, 360]);
    return {
      transform: [{ perspective: 1200 }, { rotateY: `${rotateY}deg` }],
      backfaceVisibility: 'hidden',
      opacity: flipProgress.value >= 0.5 ? 1 : 0,
    };
  });

  // 「我會了」綠色覆蓋層
  const knownOverlayStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      translateX.value,
      [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.3, 0],
      [0.85, 0, 0],
      'clamp'
    );
    return { opacity };
  });

  // 「不熟」紅色覆蓋層
  const unknownOverlayStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      translateX.value,
      [0, SWIPE_THRESHOLD * 0.3, SWIPE_THRESHOLD],
      [0, 0, 0.85],
      'clamp'
    );
    return { opacity };
  });

  // ---- 渲染 ----
  if (!word) return null;

  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.View style={[styles.cardWrapper, cardAnimatedStyle]}>
        {/* ===== 正面 ===== */}
        <Animated.View style={[styles.card, frontAnimatedStyle]}>
          <View style={styles.cardInner}>
            {/* 裝飾圓點 */}
            <View style={styles.decorDot1} />
            <View style={styles.decorDot2} />

            <Text style={styles.partOfSpeech}>{word.partOfSpeech}</Text>
            <Text style={styles.word}>{word.word}</Text>
            <Text style={styles.phonetic}>{word.phonetic}</Text>

            <View style={styles.flipHint}>
              <Text style={styles.flipHintText}>點擊查看中文</Text>
            </View>
          </View>

          {/* 綠色覆蓋：我會了 */}
          <Animated.View
            style={[styles.overlay, styles.overlayKnown, knownOverlayStyle]}
          >
            <View style={styles.overlayBadge}>
              <Text style={styles.overlayIcon}>✓</Text>
              <Text style={styles.overlayText}>會了</Text>
            </View>
          </Animated.View>

          {/* 紅色覆蓋：不熟 */}
          <Animated.View
            style={[styles.overlay, styles.overlayUnknown, unknownOverlayStyle]}
          >
            <View style={styles.overlayBadge}>
              <Text style={styles.overlayIcon}>✗</Text>
              <Text style={styles.overlayText}>不熟</Text>
            </View>
          </Animated.View>
        </Animated.View>

        {/* ===== 背面 ===== */}
        <Animated.View style={[styles.card, styles.cardBack, backAnimatedStyle]}>
          <View style={styles.cardInner}>
            <View style={styles.decorDot1} />
            <View style={styles.decorDot2} />

            <Text style={styles.backWord}>{word.word}</Text>
            <View style={styles.meaningContainer}>
              <Text style={styles.meaning}>{word.meaning}</Text>
            </View>

            {word.example ? (
              <View style={styles.exampleContainer}>
                <Text style={styles.exampleLabel}>例句</Text>
                <Text style={styles.example}>{word.example}</Text>
                {word.exampleTranslation ? (
                  <Text style={styles.exampleTranslation}>
                    {word.exampleTranslation}
                  </Text>
                ) : null}
              </View>
            ) : null}

            <View style={styles.flipHint}>
              <Text style={styles.flipHintText}>點擊翻回正面</Text>
            </View>
          </View>

          {/* 綠色覆蓋：我會了 */}
          <Animated.View
            style={[styles.overlay, styles.overlayKnown, knownOverlayStyle]}
          >
            <View style={styles.overlayBadge}>
              <Text style={styles.overlayIcon}>✓</Text>
              <Text style={styles.overlayText}>會了</Text>
            </View>
          </Animated.View>

          {/* 紅色覆蓋：不熟 */}
          <Animated.View
            style={[styles.overlay, styles.overlayUnknown, unknownOverlayStyle]}
          >
            <View style={styles.overlayBadge}>
              <Text style={styles.overlayIcon}>✗</Text>
              <Text style={styles.overlayText}>不熟</Text>
            </View>
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
};

// ---- 樣式 ----
const styles = StyleSheet.create({
  cardWrapper: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    alignSelf: 'center',
  },

  card: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: theme.borderRadius.lg,
    overflow: 'hidden',
    ...theme.shadows.card,
  },

  cardBack: {
    // 背面用稍微不同的底色以區分
  },

  cardInner: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },

  // ---- 裝飾元素 ----
  decorDot1: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: theme.colors.primary,
    opacity: 0.08,
  },
  decorDot2: {
    position: 'absolute',
    bottom: -40,
    left: -40,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: theme.colors.secondary,
    opacity: 0.06,
  },

  // ---- 正面文字 ----
  partOfSpeech: {
    fontSize: theme.fonts.sizes.small,
    fontWeight: theme.fonts.weights.semibold,
    color: theme.colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: theme.spacing.sm,
  },

  word: {
    fontSize: theme.fonts.sizes.hero,
    fontWeight: theme.fonts.weights.extrabold,
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },

  phonetic: {
    fontSize: theme.fonts.sizes.large,
    fontWeight: theme.fonts.weights.light,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
  },

  // ---- 翻牌提示 ----
  flipHint: {
    position: 'absolute',
    bottom: theme.spacing.lg,
    alignSelf: 'center',
  },
  flipHintText: {
    fontSize: theme.fonts.sizes.small,
    color: theme.colors.textMuted,
    letterSpacing: 1,
  },

  // ---- 背面文字 ----
  backWord: {
    fontSize: theme.fonts.sizes.xlarge,
    fontWeight: theme.fonts.weights.bold,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },

  meaningContainer: {
    backgroundColor: theme.colors.cardHighlight,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    width: '100%',
    alignItems: 'center',
  },

  meaning: {
    fontSize: theme.fonts.sizes.xxlarge,
    fontWeight: theme.fonts.weights.bold,
    color: theme.colors.text,
    textAlign: 'center',
  },

  exampleContainer: {
    width: '100%',
    backgroundColor: theme.colors.backgroundLight,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.primary,
  },

  exampleLabel: {
    fontSize: theme.fonts.sizes.tiny,
    fontWeight: theme.fonts.weights.semibold,
    color: theme.colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: theme.spacing.xs,
  },

  example: {
    fontSize: theme.fonts.sizes.medium,
    fontWeight: theme.fonts.weights.regular,
    color: theme.colors.text,
    lineHeight: theme.fonts.sizes.medium * theme.fonts.lineHeights.relaxed,
    marginBottom: theme.spacing.xs,
  },

  exampleTranslation: {
    fontSize: theme.fonts.sizes.small,
    fontWeight: theme.fonts.weights.regular,
    color: theme.colors.textSecondary,
    lineHeight: theme.fonts.sizes.small * theme.fonts.lineHeights.relaxed,
  },

  // ---- 滑動覆蓋層 ----
  overlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: theme.borderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },

  overlayKnown: {
    backgroundColor: 'rgba(6, 214, 160, 0.35)', // success green
  },

  overlayUnknown: {
    backgroundColor: 'rgba(239, 71, 111, 0.35)', // danger red
  },

  overlayBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.xl,
  },

  overlayIcon: {
    fontSize: theme.fonts.sizes.xxlarge,
    fontWeight: theme.fonts.weights.extrabold,
    color: '#ffffff',
    marginRight: theme.spacing.sm,
  },

  overlayText: {
    fontSize: theme.fonts.sizes.xlarge,
    fontWeight: theme.fonts.weights.bold,
    color: '#ffffff',
  },
});

export default SwipeCard;
