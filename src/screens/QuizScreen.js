import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  ScrollView,
  Alert,
} from 'react-native';
import { speak } from '../utils/speech';
import { COLORS, FONTS, SPACING, RADIUS } from '../styles/theme';
import { saveProgress, updateDailyStats, getProgress } from '../utils/storage';
import toeicWords from '../data/toeicWords';

const QUIZ_SIZE = 20;

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateQuiz(words) {
  const quizWords = shuffleArray(words).slice(0, QUIZ_SIZE);
  return quizWords.map((word) => {
    // Get 3 wrong options from other words
    const otherWords = words.filter((w) => w.id !== word.id);
    const wrongOptions = shuffleArray(otherWords)
      .slice(0, 3)
      .map((w) => w.meaning);
    const options = shuffleArray([word.meaning, ...wrongOptions]);
    return {
      word,
      options,
      correctAnswer: word.meaning,
    };
  });
}

export default function QuizScreen() {
  const [quizMode, setQuizMode] = useState(null); // null = select mode, 'all', 'unknown', 'level1-5'
  const [questions, setQuestions] = useState([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState(null);
  const [isCorrect, setIsCorrect] = useState(null);
  const [score, setScore] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [answers, setAnswers] = useState([]);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const startQuiz = async (mode) => {
    let selectedWords = [];
    const progress = await getProgress();

    if (mode === 'unknown') {
      const unknownIds = Object.keys(progress)
        .filter((id) => !progress[id].known)
        .map(Number);
      selectedWords = toeicWords.filter((w) => unknownIds.includes(w.id));
      if (selectedWords.length < 4) {
        Alert.alert('單字不足', '需要至少 4 個不熟的單字才能開始測驗，請先學習更多單字！');
        return;
      }
    } else if (mode.startsWith('level')) {
      const level = parseInt(mode.replace('level', ''));
      selectedWords = toeicWords.filter((w) => w.level === level);
    } else {
      selectedWords = toeicWords;
    }

    const quiz = generateQuiz(selectedWords);
    if (quiz.length === 0) {
      Alert.alert('無法開始', '沒有足夠的單字來生成測驗');
      return;
    }
    setQuestions(quiz);
    setQuizMode(mode);
    setCurrentQ(0);
    setScore(0);
    setSelected(null);
    setIsCorrect(null);
    setIsComplete(false);
    setAnswers([]);
  };

  const handleAnswer = async (option) => {
    if (selected !== null) return; // Already answered

    const correct = option === questions[currentQ].correctAnswer;
    setSelected(option);
    setIsCorrect(correct);

    // Animation
    if (correct) {
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
      setScore((prev) => prev + 1);
    } else {
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]).start();
    }

    // Save progress
    const wordId = questions[currentQ].word.id;
    await saveProgress(wordId, correct);
    await updateDailyStats(correct);

    setAnswers((prev) => [
      ...prev,
      {
        word: questions[currentQ].word,
        userAnswer: option,
        correct,
      },
    ]);

    // Auto advance after delay
    setTimeout(() => {
      if (currentQ + 1 >= questions.length) {
        setIsComplete(true);
      } else {
        setCurrentQ((prev) => prev + 1);
        setSelected(null);
        setIsCorrect(null);
        scaleAnim.setValue(1);
      }
    }, 1200);
  };

  const speakWord = () => {
    if (questions[currentQ]) {
      speak(questions[currentQ].word.word, { language: 'en-US', rate: 0.8 });
    }
  };

  // Mode Selection
  if (!quizMode) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.modeContent}>
        <Text style={styles.modeTitle}>選擇測驗模式</Text>
        <Text style={styles.modeSubtitle}>每次測驗 {QUIZ_SIZE} 題</Text>

        <TouchableOpacity
          style={[styles.modeCard, { borderColor: COLORS.primary }]}
          onPress={() => startQuiz('all')}
        >
          <Text style={styles.modeEmoji}>📚</Text>
          <Text style={styles.modeCardTitle}>全部單字</Text>
          <Text style={styles.modeCardDesc}>從所有 {toeicWords.length} 個單字中隨機出題</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeCard, { borderColor: COLORS.danger }]}
          onPress={() => startQuiz('unknown')}
        >
          <Text style={styles.modeEmoji}>🔄</Text>
          <Text style={styles.modeCardTitle}>不熟單字</Text>
          <Text style={styles.modeCardDesc}>只測驗你還不熟的單字</Text>
        </TouchableOpacity>

        <Text style={styles.modeSectionTitle}>分級測驗</Text>
        {[
          { level: 1, label: '基礎 (~400分)', color: '#06d6a0' },
          { level: 2, label: '初級 (~500分)', color: '#4cc9f0' },
          { level: 3, label: '中級 (~600分)', color: '#4361ee' },
          { level: 4, label: '中高級 (~700分)', color: '#7209b7' },
          { level: 5, label: '高級 (~800分+)', color: '#f72585' },
        ].map((item) => (
          <TouchableOpacity
            key={item.level}
            style={[styles.levelBtn, { borderColor: item.color }]}
            onPress={() => startQuiz(`level${item.level}`)}
          >
            <View style={[styles.levelDot, { backgroundColor: item.color }]} />
            <Text style={styles.levelBtnText}>Level {item.level} - {item.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  }

  // Quiz Complete
  if (isComplete) {
    const percent = questions.length > 0
      ? Math.round((score / questions.length) * 100)
      : 0;
    const grade =
      percent >= 90 ? '🏆 太厲害了！' :
      percent >= 70 ? '👏 很棒！' :
      percent >= 50 ? '💪 繼續加油！' :
      '📖 多練習幾次！';

    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.resultContent}>
        <Text style={styles.resultEmoji}>
          {percent >= 90 ? '🏆' : percent >= 70 ? '🌟' : percent >= 50 ? '💪' : '📖'}
        </Text>
        <Text style={styles.resultTitle}>測驗完成！</Text>
        <Text style={styles.resultGrade}>{grade}</Text>

        <View style={styles.resultStats}>
          <View style={styles.resultStat}>
            <Text style={[styles.resultNum, { color: COLORS.success }]}>{score}</Text>
            <Text style={styles.resultLabel}>答對</Text>
          </View>
          <View style={styles.resultStat}>
            <Text style={[styles.resultNum, { color: COLORS.danger }]}>
              {questions.length - score}
            </Text>
            <Text style={styles.resultLabel}>答錯</Text>
          </View>
          <View style={styles.resultStat}>
            <Text style={[styles.resultNum, { color: COLORS.primary }]}>{percent}%</Text>
            <Text style={styles.resultLabel}>正確率</Text>
          </View>
        </View>

        {/* Wrong answers review */}
        {answers.filter((a) => !a.correct).length > 0 && (
          <View style={styles.wrongSection}>
            <Text style={styles.wrongTitle}>❌ 答錯的單字：</Text>
            {answers
              .filter((a) => !a.correct)
              .map((a, i) => (
                <View key={i} style={styles.wrongItem}>
                  <Text style={styles.wrongWord}>{a.word.word}</Text>
                  <Text style={styles.wrongMeaning}>{a.word.meaning}</Text>
                </View>
              ))}
          </View>
        )}

        <View style={styles.resultActions}>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => startQuiz(quizMode)}
          >
            <Text style={styles.retryBtnText}>再測一次</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => setQuizMode(null)}
          >
            <Text style={styles.backBtnText}>換個模式</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // Quiz Question
  const question = questions[currentQ];
  if (!question) return null;

  return (
    <View style={styles.container}>
      {/* Progress */}
      <View style={styles.quizProgress}>
        <View style={styles.quizProgressBar}>
          <View
            style={[
              styles.quizProgressFill,
              { width: `${((currentQ + 1) / questions.length) * 100}%` },
            ]}
          />
        </View>
        <View style={styles.quizProgressInfo}>
          <Text style={styles.quizProgressText}>
            第 {currentQ + 1} / {questions.length} 題
          </Text>
          <Text style={[styles.quizScore, { color: COLORS.success }]}>
            ✓ {score}
          </Text>
        </View>
      </View>

      {/* Question Card */}
      <Animated.View
        style={[
          styles.questionCard,
          { transform: [{ translateX: shakeAnim }, { scale: scaleAnim }] },
        ]}
      >
        <Text style={styles.questionLabel}>這個單字的意思是？</Text>
        <Text style={styles.questionWord}>{question.word.word}</Text>
        <Text style={styles.questionPhonetic}>{question.word.phonetic}</Text>
        <TouchableOpacity style={styles.listenBtn} onPress={speakWord}>
          <Text style={styles.listenBtnText}>🔊 聽發音</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Options */}
      <View style={styles.optionsContainer}>
        {question.options.map((option, index) => {
          let optionStyle = styles.optionBtn;
          let textStyle = styles.optionText;

          if (selected !== null) {
            if (option === question.correctAnswer) {
              optionStyle = [styles.optionBtn, styles.optionCorrect];
              textStyle = [styles.optionText, { color: '#fff' }];
            } else if (option === selected && !isCorrect) {
              optionStyle = [styles.optionBtn, styles.optionWrong];
              textStyle = [styles.optionText, { color: '#fff' }];
            }
          }

          return (
            <TouchableOpacity
              key={index}
              style={optionStyle}
              onPress={() => handleAnswer(option)}
              disabled={selected !== null}
            >
              <Text style={styles.optionIndex}>
                {String.fromCharCode(65 + index)}
              </Text>
              <Text style={textStyle}>{option}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Feedback */}
      {selected !== null && (
        <View style={styles.feedback}>
          <Text
            style={[
              styles.feedbackText,
              { color: isCorrect ? COLORS.success : COLORS.danger },
            ]}
          >
            {isCorrect ? '✓ 答對了！' : `✗ 正確答案：${question.correctAnswer}`}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: SPACING.md,
  },
  // Mode Selection
  modeContent: {
    paddingBottom: SPACING.xl,
  },
  modeTitle: {
    fontSize: FONTS.xlarge,
    fontWeight: 'bold',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  modeSubtitle: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  modeCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.md,
    borderWidth: 1,
  },
  modeEmoji: {
    fontSize: 40,
    marginBottom: SPACING.sm,
  },
  modeCardTitle: {
    fontSize: FONTS.large,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  modeCardDesc: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  modeSectionTitle: {
    fontSize: FONTS.large,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.md,
  },
  levelBtn: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    borderWidth: 1,
  },
  levelDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: SPACING.md,
  },
  levelBtnText: {
    fontSize: FONTS.medium,
    color: COLORS.text,
  },
  // Quiz
  quizProgress: {
    marginBottom: SPACING.md,
  },
  quizProgressBar: {
    height: 6,
    backgroundColor: COLORS.cardLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  quizProgressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  quizProgressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.xs,
  },
  quizProgressText: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
  },
  quizScore: {
    fontSize: FONTS.small,
    fontWeight: 'bold',
  },
  questionCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  questionLabel: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  questionWord: {
    fontSize: 38,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  questionPhonetic: {
    fontSize: FONTS.large,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  listenBtn: {
    backgroundColor: COLORS.cardLight,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.xl,
  },
  listenBtnText: {
    fontSize: FONTS.medium,
    color: COLORS.text,
  },
  optionsContainer: {
    flex: 1,
  },
  optionBtn: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  optionCorrect: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  optionWrong: {
    backgroundColor: COLORS.danger,
    borderColor: COLORS.danger,
  },
  optionIndex: {
    fontSize: FONTS.medium,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginRight: SPACING.md,
    width: 24,
    textAlign: 'center',
  },
  optionText: {
    fontSize: FONTS.medium,
    color: COLORS.text,
    flex: 1,
  },
  feedback: {
    padding: SPACING.md,
    alignItems: 'center',
  },
  feedbackText: {
    fontSize: FONTS.large,
    fontWeight: 'bold',
  },
  // Results
  resultContent: {
    paddingBottom: SPACING.xl,
    alignItems: 'center',
  },
  resultEmoji: {
    fontSize: 72,
    marginBottom: SPACING.md,
    marginTop: SPACING.xl,
  },
  resultTitle: {
    fontSize: FONTS.xlarge,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  resultGrade: {
    fontSize: FONTS.large,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xl,
  },
  resultStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: SPACING.xl,
  },
  resultStat: {
    alignItems: 'center',
  },
  resultNum: {
    fontSize: 36,
    fontWeight: 'bold',
  },
  resultLabel: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  wrongSection: {
    width: '100%',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  wrongTitle: {
    fontSize: FONTS.medium,
    fontWeight: 'bold',
    color: COLORS.danger,
    marginBottom: SPACING.md,
  },
  wrongItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  wrongWord: {
    fontSize: FONTS.medium,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  wrongMeaning: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
  },
  resultActions: {
    flexDirection: 'row',
    gap: 12,
  },
  retryBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.xl,
  },
  retryBtnText: {
    fontSize: FONTS.medium,
    fontWeight: 'bold',
    color: '#fff',
  },
  backBtn: {
    backgroundColor: COLORS.cardLight,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.xl,
  },
  backBtnText: {
    fontSize: FONTS.medium,
    fontWeight: 'bold',
    color: COLORS.text,
  },
});
