import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PanResponder,
  Dimensions,
  Alert,
} from 'react-native';
import { speak } from '../utils/speech';
import { getWordVisual } from '../utils/wordImages';
import WordImage from '../components/WordImage';
import { COLORS, FONTS, SPACING, RADIUS } from '../styles/theme';
import { saveProgress, getProgress, updateDailyStats } from '../utils/storage';
import toeicWords from '../data/toeicWords';

const { width, height } = Dimensions.get('window');
const SWIPE_THRESHOLD = width * 0.25;
const SWIPE_OUT_DURATION = 300;

export default function StudyScreen({ route }) {
  const mode = route?.params?.mode || 'new';
  const level = route?.params?.level || null;

  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionStats, setSessionStats] = useState({ known: 0, unknown: 0 });
  const [isComplete, setIsComplete] = useState(false);

  const position = useRef(new Animated.ValueXY()).current;
  const flipAnim = useRef(new Animated.Value(0)).current;

  // Load words based on mode
  useEffect(() => {
    const loadWords = async () => {
      let selectedWords = [];
      const progress = await getProgress();

      if (mode === 'level' && level) {
        selectedWords = toeicWords.filter((w) => w.level === level);
      } else if (mode === 'review') {
        // Words marked as unknown
        const unknownIds = Object.keys(progress)
          .filter((id) => !progress[id].known)
          .map(Number);
        selectedWords = toeicWords.filter((w) => unknownIds.includes(w.id));
      } else {
        // New words - ones not yet studied
        const studiedIds = Object.keys(progress).map(Number);
        selectedWords = toeicWords.filter((w) => !studiedIds.includes(w.id));
        if (selectedWords.length === 0) {
          selectedWords = toeicWords; // If all studied, show all
        }
      }

      // Shuffle
      selectedWords = selectedWords.sort(() => Math.random() - 0.5);
      // Limit to 40 per session
      selectedWords = selectedWords.slice(0, 40);
      setWords(selectedWords);
    };
    loadWords();
  }, [mode, level]);

  const currentWord = words[currentIndex];

  // Pan responder for swipe gesture
  // 不在 onStart 攔截，只在移動超過門檻才接管，讓點擊能觸發翻牌
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 10,
      onPanResponderMove: (_, gesture) => {
        position.setValue({ x: gesture.dx, y: gesture.dy * 0.3 });
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx > SWIPE_THRESHOLD) {
          swipeRight(); // Don't know
        } else if (gesture.dx < -SWIPE_THRESHOLD) {
          swipeLeft(); // Know
        } else {
          resetPosition();
        }
      },
    })
  ).current;

  const swipeLeft = useCallback(() => {
    // Know it
    Animated.timing(position, {
      toValue: { x: -width * 1.5, y: 0 },
      duration: SWIPE_OUT_DURATION,
      useNativeDriver: false,
    }).start(() => onSwipeComplete(true));
  }, [currentIndex, words]);

  const swipeRight = useCallback(() => {
    // Don't know
    Animated.timing(position, {
      toValue: { x: width * 1.5, y: 0 },
      duration: SWIPE_OUT_DURATION,
      useNativeDriver: false,
    }).start(() => onSwipeComplete(false));
  }, [currentIndex, words]);

  const resetPosition = () => {
    Animated.spring(position, {
      toValue: { x: 0, y: 0 },
      friction: 5,
      useNativeDriver: false,
    }).start();
  };

  const onSwipeComplete = async (known) => {
    const word = words[currentIndex];
    if (word) {
      await saveProgress(word.id, known);
      await updateDailyStats(known);
    }

    setSessionStats((prev) => ({
      known: prev.known + (known ? 1 : 0),
      unknown: prev.unknown + (known ? 0 : 1),
    }));

    position.setValue({ x: 0, y: 0 });
    setIsFlipped(false);
    flipAnim.setValue(0);

    if (currentIndex + 1 >= words.length) {
      setIsComplete(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const flipCard = () => {
    setIsFlipped(!isFlipped);
    Animated.spring(flipAnim, {
      toValue: isFlipped ? 0 : 1,
      friction: 8,
      tension: 10,
      useNativeDriver: true,
    }).start();
  };

  const speakWord = () => {
    if (currentWord) {
      speak(currentWord.word, { language: 'en-US', rate: 0.8 });
    }
  };

  const speakExample = () => {
    if (currentWord) {
      speak(currentWord.example, { language: 'en-US', rate: 0.75 });
    }
  };

  // Card rotation and opacity
  const rotate = position.x.interpolate({
    inputRange: [-width, 0, width],
    outputRange: ['-15deg', '0deg', '15deg'],
  });

  const knowOpacity = position.x.interpolate({
    inputRange: [-width * 0.3, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const dontKnowOpacity = position.x.interpolate({
    inputRange: [0, width * 0.3],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const frontInterpolate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const backInterpolate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });

  if (words.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyEmoji}>🎉</Text>
          <Text style={styles.emptyTitle}>太棒了！</Text>
          <Text style={styles.emptyText}>
            目前沒有新的單字需要學習
          </Text>
        </View>
      </View>
    );
  }

  if (isComplete) {
    const total = sessionStats.known + sessionStats.unknown;
    const percent = total > 0 ? Math.round((sessionStats.known / total) * 100) : 0;
    return (
      <View style={styles.container}>
        <View style={styles.completeCard}>
          <Text style={styles.completeEmoji}>🏆</Text>
          <Text style={styles.completeTitle}>本次學習完成！</Text>
          <View style={styles.completeStats}>
            <View style={styles.completeStat}>
              <Text style={[styles.completeNum, { color: COLORS.success }]}>
                {sessionStats.known}
              </Text>
              <Text style={styles.completeLabel}>已掌握 ✓</Text>
            </View>
            <View style={styles.completeStat}>
              <Text style={[styles.completeNum, { color: COLORS.danger }]}>
                {sessionStats.unknown}
              </Text>
              <Text style={styles.completeLabel}>需複習 ✗</Text>
            </View>
            <View style={styles.completeStat}>
              <Text style={[styles.completeNum, { color: COLORS.primary }]}>
                {percent}%
              </Text>
              <Text style={styles.completeLabel}>正確率</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.restartBtn}
            onPress={() => {
              setCurrentIndex(0);
              setIsComplete(false);
              setSessionStats({ known: 0, unknown: 0 });
              setWords((prev) => prev.sort(() => Math.random() - 0.5));
            }}
          >
            <Text style={styles.restartBtnText}>再學一輪</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Progress */}
      <View style={styles.progressSection}>
        <View style={styles.progressBarBg}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${((currentIndex) / words.length) * 100}%`,
              },
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          {currentIndex + 1} / {words.length}
        </Text>
      </View>

      {/* Session Stats Mini */}
      <View style={styles.miniStats}>
        <Text style={[styles.miniStat, { color: COLORS.success }]}>
          ✓ {sessionStats.known}
        </Text>
        <Text style={[styles.miniStat, { color: COLORS.danger }]}>
          ✗ {sessionStats.unknown}
        </Text>
      </View>

      {/* Swipeable Card */}
      <View style={styles.cardArea}>
        {currentWord && (
          <Animated.View
            {...panResponder.panHandlers}
            style={[
              styles.card,
              {
                transform: [
                  { translateX: position.x },
                  { translateY: position.y },
                  { rotate },
                ],
              },
            ]}
          >
            {/* Know overlay */}
            <Animated.View
              style={[styles.overlayLeft, { opacity: knowOpacity }]}
            >
              <Text style={styles.overlayText}>✓ 會了</Text>
            </Animated.View>

            {/* Don't know overlay */}
            <Animated.View
              style={[styles.overlayRight, { opacity: dontKnowOpacity }]}
            >
              <Text style={styles.overlayTextRed}>✗ 不熟</Text>
            </Animated.View>

            <TouchableOpacity
              style={styles.cardContent}
              onPress={flipCard}
              activeOpacity={0.95}
            >
              {!isFlipped ? (
                // Front - English word + 圖像
                <View style={styles.cardFront}>
                  {/* AI 圖像區域 */}
                  <WordImage
                    word={currentWord.word}
                    meaning={currentWord.meaning}
                    size={130}
                  />
                  <View style={styles.categoryRow}>
                    <View style={[
                      styles.categoryBadge,
                      { backgroundColor: getWordVisual(currentWord.word).color + '30' }
                    ]}>
                      <Text style={[
                        styles.categoryText,
                        { color: getWordVisual(currentWord.word).color }
                      ]}>
                        {getWordVisual(currentWord.word).label}
                      </Text>
                    </View>
                    <Text style={styles.levelBadge}>
                      Level {currentWord.level}
                    </Text>
                  </View>
                  <Text style={styles.wordText}>{currentWord.word}</Text>
                  <Text style={styles.phoneticText}>
                    {currentWord.phonetic}
                  </Text>
                  <Text style={styles.posText}>
                    {currentWord.partOfSpeech}
                  </Text>
                  <TouchableOpacity
                    style={styles.speakBtn}
                    onPress={speakWord}
                  >
                    <Text style={styles.speakBtnText}>🔊 聽發音</Text>
                  </TouchableOpacity>
                  <Text style={styles.tapHint}>👆 點擊翻面看中文</Text>
                </View>
              ) : (
                // Back - Chinese meaning + 圖像
                <View style={styles.cardBack}>
                  <WordImage
                    word={currentWord.word}
                    meaning={currentWord.meaning}
                    size={80}
                  />
                  <Text style={styles.wordTextSmall}>
                    {currentWord.word}
                  </Text>
                  <Text style={styles.meaningText}>
                    {currentWord.meaning}
                  </Text>
                  <View style={styles.exampleBox}>
                    <Text style={styles.exampleLabel}>例句：</Text>
                    <Text style={styles.exampleText}>
                      {currentWord.example}
                    </Text>
                    <Text style={styles.exampleMeaning}>
                      {currentWord.exampleMeaning}
                    </Text>
                    <TouchableOpacity
                      style={styles.speakExampleBtn}
                      onPress={speakExample}
                    >
                      <Text style={styles.speakExampleText}>
                        🔊 聽例句
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.tapHint}>👆 點擊翻回正面</Text>
                </View>
              )}
            </TouchableOpacity>
          </Animated.View>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[styles.actionBtn, styles.knowBtn]}
          onPress={swipeLeft}
        >
          <Text style={styles.knowBtnText}>✓ 會了</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, styles.dontKnowBtn]}
          onPress={swipeRight}
        >
          <Text style={styles.dontKnowBtnText}>✗ 不熟</Text>
        </TouchableOpacity>
      </View>

      {/* Swipe hint */}
      <Text style={styles.swipeHint}>
        ← 左滑會了 ｜ 右滑不熟 →
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: SPACING.md,
  },
  progressSection: {
    marginBottom: SPACING.sm,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: COLORS.cardLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  progressText: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  miniStats: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginBottom: SPACING.sm,
  },
  miniStat: {
    fontSize: FONTS.medium,
    fontWeight: 'bold',
  },
  cardArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: width - 40,
    minHeight: height * 0.5,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  overlayLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(6, 214, 160, 0.15)',
    borderRadius: RADIUS.xl,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  overlayRight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(239, 71, 111, 0.15)',
    borderRadius: RADIUS.xl,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  overlayText: {
    fontSize: 42,
    fontWeight: 'bold',
    color: COLORS.success,
    transform: [{ rotate: '-20deg' }],
  },
  overlayTextRed: {
    fontSize: 42,
    fontWeight: 'bold',
    color: COLORS.danger,
    transform: [{ rotate: '20deg' }],
  },
  cardContent: {
    flex: 1,
    padding: SPACING.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardFront: {
    alignItems: 'center',
  },
  emojiContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  emojiIcon: {
    fontSize: 52,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: SPACING.md,
  },
  categoryBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.xl,
  },
  categoryText: {
    fontSize: FONTS.small,
    fontWeight: 'bold',
  },
  backEmoji: {
    fontSize: 44,
    marginBottom: SPACING.sm,
  },
  levelBadge: {
    fontSize: FONTS.small,
    color: COLORS.primary,
    backgroundColor: COLORS.cardLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    marginBottom: SPACING.lg,
  },
  wordText: {
    fontSize: 42,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  phoneticText: {
    fontSize: FONTS.large,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  posText: {
    fontSize: FONTS.medium,
    color: COLORS.primary,
    marginBottom: SPACING.lg,
  },
  speakBtn: {
    backgroundColor: COLORS.cardLight,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.xl,
    marginBottom: SPACING.lg,
  },
  speakBtnText: {
    fontSize: FONTS.medium,
    color: COLORS.text,
  },
  tapHint: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  cardBack: {
    alignItems: 'center',
    width: '100%',
  },
  wordTextSmall: {
    fontSize: FONTS.xlarge,
    fontWeight: 'bold',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  meaningText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  exampleBox: {
    backgroundColor: COLORS.cardLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    width: '100%',
    marginBottom: SPACING.md,
  },
  exampleLabel: {
    fontSize: FONTS.small,
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  exampleText: {
    fontSize: FONTS.medium,
    color: COLORS.text,
    lineHeight: 24,
    marginBottom: SPACING.sm,
  },
  exampleMeaning: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
    lineHeight: 24,
  },
  speakExampleBtn: {
    marginTop: SPACING.sm,
    alignSelf: 'flex-start',
  },
  speakExampleText: {
    fontSize: FONTS.small,
    color: COLORS.primary,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: SPACING.md,
  },
  actionBtn: {
    paddingHorizontal: 36,
    paddingVertical: 14,
    borderRadius: RADIUS.xl,
    minWidth: 130,
    alignItems: 'center',
  },
  knowBtn: {
    backgroundColor: 'rgba(6, 214, 160, 0.2)',
    borderWidth: 2,
    borderColor: COLORS.success,
  },
  dontKnowBtn: {
    backgroundColor: 'rgba(239, 71, 111, 0.2)',
    borderWidth: 2,
    borderColor: COLORS.danger,
  },
  knowBtnText: {
    fontSize: FONTS.large,
    fontWeight: 'bold',
    color: COLORS.success,
  },
  dontKnowBtnText: {
    fontSize: FONTS.large,
    fontWeight: 'bold',
    color: COLORS.danger,
  },
  swipeHint: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    fontSize: FONTS.small,
    paddingBottom: SPACING.sm,
  },
  emptyCard: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: SPACING.md,
  },
  emptyTitle: {
    fontSize: FONTS.xlarge,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  emptyText: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  completeCard: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  completeEmoji: {
    fontSize: 72,
    marginBottom: SPACING.md,
  },
  completeTitle: {
    fontSize: FONTS.xlarge,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xl,
  },
  completeStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: SPACING.xl,
  },
  completeStat: {
    alignItems: 'center',
  },
  completeNum: {
    fontSize: 36,
    fontWeight: 'bold',
  },
  completeLabel: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  restartBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.xl,
  },
  restartBtnText: {
    fontSize: FONTS.large,
    fontWeight: 'bold',
    color: COLORS.text,
  },
});
