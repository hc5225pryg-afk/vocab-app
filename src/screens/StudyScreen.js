import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Image,
  ActivityIndicator,
} from 'react-native';
import { speak } from '../utils/speech';
import { getWordVisual } from '../utils/wordImages';
import { COLORS } from '../styles/theme';
import { saveProgress, getProgress, updateDailyStats } from '../utils/storage';
import toeicWords from '../data/toeicWords';

const { width } = Dimensions.get('window');
const CARD_WIDTH = Math.min(width - 32, 420);
const IMAGE_HEIGHT = CARD_WIDTH * 0.65;
const SWIPE_THRESHOLD = 80;

// 詞性顏色
const POS_COLORS = {
  '名詞': '#7c3aed',
  '動詞': '#2563eb',
  '形容詞': '#059669',
  '副詞': '#d97706',
  '名詞/動詞': '#7c3aed',
  '形容詞/副詞': '#059669',
};

function getPosColor(pos) {
  for (const key of Object.keys(POS_COLORS)) {
    if (pos && pos.includes(key)) return POS_COLORS[key];
  }
  return '#6b7280';
}

function getPosShort(pos) {
  if (!pos) return '';
  if (pos.includes('名詞') && pos.includes('動詞')) return 'n/v';
  if (pos.includes('名詞')) return 'n';
  if (pos.includes('動詞')) return 'v';
  if (pos.includes('形容詞')) return 'adj';
  if (pos.includes('副詞')) return 'adv';
  return pos.charAt(0);
}

export default function StudyScreen({ route }) {
  const mode = route?.params?.mode || 'new';
  const level = route?.params?.level || null;

  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sessionStats, setSessionStats] = useState({ known: 0, unknown: 0 });
  const [isComplete, setIsComplete] = useState(false);
  const [cycle, setCycle] = useState(1);
  const [showMeaning, setShowMeaning] = useState(true);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  // 滑動
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startX = useRef(0);

  useEffect(() => {
    const loadWords = async () => {
      let selectedWords = [];
      const progress = await getProgress();
      if (mode === 'level' && level) {
        selectedWords = toeicWords.filter((w) => w.level === level);
      } else if (mode === 'review') {
        const unknownIds = Object.keys(progress).filter((id) => !progress[id].known).map(Number);
        selectedWords = toeicWords.filter((w) => unknownIds.includes(w.id));
      } else {
        const studiedIds = Object.keys(progress).map(Number);
        selectedWords = toeicWords.filter((w) => !studiedIds.includes(w.id));
        if (selectedWords.length === 0) selectedWords = toeicWords;
      }
      selectedWords = selectedWords.sort(() => Math.random() - 0.5).slice(0, 24);
      setWords(selectedWords);
    };
    loadWords();
  }, [mode, level]);

  const currentWord = words[currentIndex];

  // 每換一張卡重置圖片狀態
  useEffect(() => {
    setImgLoaded(false);
    setImgError(false);
  }, [currentIndex]);

  // 滑動
  const handlePointerDown = (e) => {
    startX.current = e.touches ? e.touches[0].clientX : e.clientX;
    setIsDragging(true);
  };
  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    setDragX(clientX - startX.current);
  };
  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    if (dragX < -SWIPE_THRESHOLD) handleKnow();
    else if (dragX > SWIPE_THRESHOLD) handleDontKnow();
    setDragX(0);
  };

  const handleKnow = useCallback(async () => {
    if (!currentWord) return;
    await saveProgress(currentWord.id, true);
    await updateDailyStats(true);
    setSessionStats((prev) => ({ ...prev, known: prev.known + 1 }));
    nextCard();
  }, [currentWord, currentIndex, words.length]);

  const handleDontKnow = useCallback(async () => {
    if (!currentWord) return;
    await saveProgress(currentWord.id, false);
    await updateDailyStats(false);
    setSessionStats((prev) => ({ ...prev, unknown: prev.unknown + 1 }));
    nextCard();
  }, [currentWord, currentIndex, words.length]);

  const nextCard = () => {
    setShowMeaning(cycle === 1);
    setDragX(0);
    if (currentIndex + 1 >= words.length) {
      setIsComplete(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const speakWord = (e) => {
    if (e?.stopPropagation) e.stopPropagation();
    if (currentWord) speak(currentWord.word, { language: 'en-US', rate: 0.8 });
  };
  const speakExample = (e) => {
    if (e?.stopPropagation) e.stopPropagation();
    if (currentWord) speak(currentWord.example, { language: 'en-US', rate: 0.75 });
  };

  const handleCardPress = () => {
    if (cycle >= 2 && !showMeaning) setShowMeaning(true);
  };

  // 圖片 URL
  const getImageUrl = (word, meaning) => {
    const prompt = encodeURIComponent(
      `realistic scene depicting "${word}" meaning "${meaning}", cinematic lighting, detailed, no text no letters`
    );
    return `https://image.pollinations.ai/prompt/${prompt}?width=640&height=400&nologo=true&seed=${word.length * 13}`;
  };

  if (words.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.center}>
          <Text style={{ fontSize: 64 }}>🎉</Text>
          <Text style={styles.doneTitle}>目前沒有新單字</Text>
        </View>
      </View>
    );
  }

  if (isComplete) {
    const total = sessionStats.known + sessionStats.unknown;
    const pct = total > 0 ? Math.round((sessionStats.known / total) * 100) : 0;
    return (
      <View style={styles.container}>
        <View style={styles.center}>
          <Text style={{ fontSize: 64, marginBottom: 12 }}>🏆</Text>
          <Text style={styles.doneTitle}>第 {cycle} 輪完成！</Text>
          <View style={styles.doneStats}>
            <View style={styles.doneStat}>
              <Text style={[styles.doneNum, { color: '#06d6a0' }]}>{sessionStats.known}</Text>
              <Text style={styles.doneLabel}>已掌握</Text>
            </View>
            <View style={styles.doneStat}>
              <Text style={[styles.doneNum, { color: '#ef476f' }]}>{sessionStats.unknown}</Text>
              <Text style={styles.doneLabel}>需複習</Text>
            </View>
            <View style={styles.doneStat}>
              <Text style={[styles.doneNum, { color: '#4361ee' }]}>{pct}%</Text>
              <Text style={styles.doneLabel}>正確率</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.blackBtn} onPress={() => {
            setCurrentIndex(0); setIsComplete(false);
            setSessionStats({ known: 0, unknown: 0 });
            setCycle((p) => p + 1); setShowMeaning(false);
            setWords((p) => [...p].sort(() => Math.random() - 0.5));
          }}>
            <Text style={styles.blackBtnText}>
              {cycle === 1 ? '開始第 2 輪（翻牌模式）' : '再來一輪'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const visual = currentWord ? getWordVisual(currentWord.word) : null;
  const posColor = currentWord ? getPosColor(currentWord.partOfSpeech) : '#6b7280';
  const posShort = currentWord ? getPosShort(currentWord.partOfSpeech) : '';
  const imageUrl = currentWord ? getImageUrl(currentWord.word, currentWord.meaning) : '';

  return (
    <View style={styles.container}>
      {/* 頂部狀態列 */}
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          <Text style={styles.trashIcon}>🗑️ {sessionStats.known}</Text>
        </View>
        <View style={styles.topCenter}>
          <Text style={styles.counterGreen}>✅</Text>
          <Text style={styles.counterText}>{currentIndex}/{words.length}</Text>
        </View>
        <Text style={styles.cycleTag}>
          {cycle === 1 ? '預覽' : `第${cycle}輪`}
        </Text>
      </View>

      {/* 字卡 */}
      <View
        style={[styles.card, { transform: [{ translateX: dragX }] }]}
        onTouchStart={handlePointerDown}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerUp}
        onMouseDown={handlePointerDown}
        onMouseMove={isDragging ? handlePointerMove : undefined}
        onMouseUp={handlePointerUp}
        onMouseLeave={isDragging ? handlePointerUp : undefined}
        onClick={handleCardPress}
      >
        {/* 滑動提示 */}
        {dragX < -40 && (
          <View style={styles.swipeLabelLeft}>
            <Text style={styles.swipeLabelText}>✓ 我知道了</Text>
          </View>
        )}
        {dragX > 40 && (
          <View style={styles.swipeLabelRight}>
            <Text style={styles.swipeLabelText}>📚 我要學習</Text>
          </View>
        )}

        {/* AI 圖片 */}
        <View style={styles.imageContainer}>
          {!imgLoaded && !imgError && (
            <View style={styles.imgPlaceholder}>
              <Text style={{ fontSize: 48 }}>{visual?.emoji}</Text>
              <ActivityIndicator size="small" color="#999" style={{ marginTop: 8 }} />
            </View>
          )}
          {imgError ? (
            <View style={styles.imgPlaceholder}>
              <Text style={{ fontSize: 64 }}>{visual?.emoji}</Text>
            </View>
          ) : (
            <Image
              source={{ uri: imageUrl }}
              style={[styles.cardImage, { opacity: imgLoaded ? 1 : 0 }]}
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              resizeMode="cover"
            />
          )}
        </View>

        {/* 文字內容 */}
        <ScrollView style={styles.cardBody} contentContainerStyle={styles.cardBodyContent}>
          {/* 單字 + 發音按鈕 */}
          <View style={styles.wordRow}>
            <Text style={styles.wordText}>{currentWord.word}</Text>
            <TouchableOpacity style={styles.soundBtn} onPress={speakWord}>
              <Text style={styles.soundIcon}>🔊</Text>
            </TouchableOpacity>
          </View>

          {/* 音標 */}
          <Text style={styles.phoneticText}>{currentWord.phonetic}</Text>

          {/* 詞性 + 中文（第一輪顯示，第二輪要點擊） */}
          {(cycle === 1 || showMeaning) ? (
            <>
              <View style={styles.meaningRow}>
                <View style={[styles.posBadge, { backgroundColor: posColor }]}>
                  <Text style={styles.posBadgeText}>{posShort}</Text>
                </View>
                <Text style={styles.meaningText}>{currentWord.meaning}</Text>
              </View>

              {/* 分隔線 */}
              <View style={styles.separator} />

              {/* 例句 */}
              <View style={styles.exampleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.exampleText}>
                    {currentWord.example.split(currentWord.word).map((part, i, arr) => (
                      <Text key={i}>
                        {part}
                        {i < arr.length - 1 && <Text style={styles.exampleBold}>{currentWord.word}</Text>}
                      </Text>
                    ))}
                  </Text>
                  <Text style={styles.exampleChinese}>{currentWord.exampleMeaning}</Text>
                </View>
                <TouchableOpacity style={styles.soundBtnSmall} onPress={speakExample}>
                  <Text style={styles.soundIconSmall}>🔊</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <View style={styles.tapToReveal}>
              <Text style={styles.tapToRevealText}>點擊卡片查看中文意思</Text>
            </View>
          )}

          {/* 底部資訊 */}
          <View style={styles.cardFooter}>
            <Text style={styles.footerText}>Level {currentWord.level} · {visual?.label}</Text>
          </View>
        </ScrollView>
      </View>

      {/* 滑動提示文字 */}
      <Text style={styles.swipeHint}>
        {dragX < -40 ? '← 放開：我知道了' : dragX > 40 ? '放開：我要學習 →' : '已經會的往左滑，要背的往右滑'}
      </Text>

      {/* 底部按鈕 */}
      <View style={styles.bottomRow}>
        <TouchableOpacity style={styles.outlineBtn} onPress={handleKnow}>
          <Text style={styles.outlineBtnText}>我知道了</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.blackBtn} onPress={handleDontKnow}>
          <Text style={styles.blackBtnText}>我要學習</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', paddingHorizontal: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // 頂部
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  topLeft: { flexDirection: 'row', alignItems: 'center' },
  trashIcon: { fontSize: 14, color: '#888' },
  topCenter: { flexDirection: 'row', alignItems: 'center' },
  counterGreen: { fontSize: 16, marginRight: 4 },
  counterText: { fontSize: 15, color: '#ccc', fontWeight: '600' },
  cycleTag: { fontSize: 12, color: '#4361ee', backgroundColor: '#4361ee20', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' },

  // 字卡（白色背景，仿 26秒）
  card: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 8,
    cursor: 'pointer',
    userSelect: 'none',
  },
  swipeLabelLeft: { position: 'absolute', top: 16, left: 16, backgroundColor: '#06d6a0', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6, zIndex: 20 },
  swipeLabelRight: { position: 'absolute', top: 16, right: 16, backgroundColor: '#4361ee', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6, zIndex: 20 },
  swipeLabelText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  // 圖片
  imageContainer: { width: '100%', height: IMAGE_HEIGHT, backgroundColor: '#e5e5e5' },
  cardImage: { width: '100%', height: '100%' },
  imgPlaceholder: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f0f0' },

  // 卡片文字區域
  cardBody: { flex: 1, paddingHorizontal: 20 },
  cardBodyContent: { paddingTop: 16, paddingBottom: 16 },

  wordRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wordText: { fontSize: 30, fontWeight: 'bold', color: '#1a1a1a' },
  soundBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' },
  soundIcon: { fontSize: 18 },

  phoneticText: { fontSize: 15, color: '#888', marginTop: 2, marginBottom: 8 },

  meaningRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  posBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginRight: 8 },
  posBadgeText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
  meaningText: { fontSize: 20, color: '#333', fontWeight: '600' },

  separator: { height: 1, backgroundColor: '#eee', marginBottom: 12 },

  exampleRow: { flexDirection: 'row', alignItems: 'flex-start' },
  exampleText: { fontSize: 15, color: '#444', lineHeight: 24 },
  exampleBold: { fontWeight: 'bold', color: '#1a1a1a' },
  exampleChinese: { fontSize: 14, color: '#888', lineHeight: 22, marginTop: 4 },
  soundBtnSmall: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
  soundIconSmall: { fontSize: 16 },

  tapToReveal: { alignItems: 'center', paddingVertical: 24 },
  tapToRevealText: { fontSize: 16, color: '#aaa' },

  cardFooter: { marginTop: 16 },
  footerText: { fontSize: 13, color: '#bbb' },

  // 滑動提示
  swipeHint: { textAlign: 'center', color: '#666', fontSize: 13, marginBottom: 8 },

  // 底部按鈕（仿 26秒）
  bottomRow: { flexDirection: 'row', paddingBottom: 12 },
  outlineBtn: {
    flex: 1, marginRight: 6, borderWidth: 1.5, borderColor: '#555',
    borderRadius: 14, paddingVertical: 14, alignItems: 'center', backgroundColor: 'transparent',
  },
  outlineBtnText: { fontSize: 16, fontWeight: '600', color: '#ccc' },
  blackBtn: {
    flex: 1, marginLeft: 6, backgroundColor: '#333',
    borderRadius: 14, paddingVertical: 14, alignItems: 'center',
  },
  blackBtnText: { fontSize: 16, fontWeight: '600', color: '#fff' },

  // 完成畫面
  doneTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff', marginBottom: 8 },
  doneStats: { flexDirection: 'row', justifyContent: 'space-around', width: '100%', marginVertical: 20 },
  doneStat: { alignItems: 'center' },
  doneNum: { fontSize: 32, fontWeight: 'bold' },
  doneLabel: { fontSize: 14, color: '#888', marginTop: 4 },
});
