import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { speak } from '../utils/speech';
import { getWordVisual } from '../utils/wordImages';
import WordImage, { prefetchImages } from '../components/WordImage';
import { saveProgress, getProgress, updateDailyStats } from '../utils/storage';
import toeicWords from '../data/allWords';

const { width: SW, height: SH } = Dimensions.get('window');
const SWIPE_THRESHOLD = 80;

// 詞性縮寫
function posShort(pos) {
  if (!pos) return '';
  if (pos.includes('名詞') && pos.includes('動詞')) return 'n/v';
  if (pos.includes('名詞')) return 'n';
  if (pos.includes('動詞')) return 'v';
  if (pos.includes('形容詞')) return 'adj';
  if (pos.includes('副詞')) return 'adv';
  return pos.charAt(0);
}
function posColor(pos) {
  if (!pos) return '#6b7280';
  if (pos.includes('名詞')) return '#7c3aed';
  if (pos.includes('動詞')) return '#2563eb';
  if (pos.includes('形容詞')) return '#059669';
  if (pos.includes('副詞')) return '#d97706';
  return '#6b7280';
}

// 音波 SVG icon（仿 26秒）
function SoundIcon({ size = 22, color = '#666' }) {
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ fontSize: size * 0.75, color }}>🔊</Text>
    </View>
  );
}

export default function StudyScreen({ route }) {
  const mode = route?.params?.mode || 'new';
  const level = route?.params?.level || null;
  const exam = route?.params?.exam || null;

  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [stats, setStats] = useState({ known: 0, unknown: 0 });
  const [isComplete, setIsComplete] = useState(false);
  const [cycle, setCycle] = useState(1);
  const [showMeaning, setShowMeaning] = useState(true);

  // 滑動
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startX = useRef(0);
  const startY = useRef(0);
  const isHorizontal = useRef(null);

  useEffect(() => {
    (async () => {
      let sel = [];
      const progress = await getProgress();
      if (mode === 'exam' && exam) {
        sel = toeicWords.filter(w => w.exam === exam);
      } else if (mode === 'level' && level) {
        sel = toeicWords.filter(w => (!w.exam || w.exam === 'toeic') && w.level === level);
      } else if (mode === 'review') {
        const ids = Object.keys(progress).filter(id => !progress[id].known).map(Number);
        sel = toeicWords.filter(w => ids.includes(w.id));
      } else {
        const ids = Object.keys(progress).map(Number);
        sel = toeicWords.filter(w => !ids.includes(w.id));
        if (!sel.length) sel = toeicWords;
      }
      // 過濾已學過的（新單字模式）
      if (mode === 'new' || mode === 'exam') {
        const studiedIds = Object.keys(progress).map(Number);
        const unstudied = sel.filter(w => !studiedIds.includes(w.id));
        if (unstudied.length > 0) sel = unstudied;
      }
      sel = sel.sort(() => Math.random() - 0.5).slice(0, 24);
      setWords(sel);
    })();
  }, [mode, level]);

  const word = words[currentIndex];

  // 預載
  useEffect(() => {
    if (words.length) prefetchImages(words.slice(currentIndex, currentIndex + 5));
  }, [currentIndex, words]);

  // 滑動手勢
  const onDown = e => {
    startX.current = e.touches ? e.touches[0].clientX : e.clientX;
    startY.current = e.touches ? e.touches[0].clientY : e.clientY;
    setIsDragging(true);
    isHorizontal.current = null;
  };
  const onMove = e => {
    if (!isDragging) return;
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    const dx = cx - startX.current;
    const dy = cy - startY.current;
    // 判斷方向：只有水平滑動才移動卡片
    if (isHorizontal.current === null) {
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
        isHorizontal.current = Math.abs(dx) > Math.abs(dy);
      }
    }
    if (isHorizontal.current) {
      e.preventDefault && e.preventDefault();
      setDragX(dx);
    }
  };
  const onUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    if (isHorizontal.current) {
      if (dragX < -SWIPE_THRESHOLD) doKnow();
      else if (dragX > SWIPE_THRESHOLD) doDontKnow();
    }
    setDragX(0);
    isHorizontal.current = null;
  };

  const doKnow = useCallback(async () => {
    if (!word) return;
    await saveProgress(word.id, true);
    await updateDailyStats(true);
    setStats(p => ({ ...p, known: p.known + 1 }));
    next();
  }, [word, currentIndex, words.length]);

  const doDontKnow = useCallback(async () => {
    if (!word) return;
    await saveProgress(word.id, false);
    await updateDailyStats(false);
    setStats(p => ({ ...p, unknown: p.unknown + 1 }));
    next();
  }, [word, currentIndex, words.length]);

  const next = () => {
    setShowMeaning(cycle === 1);
    setDragX(0);
    if (currentIndex + 1 >= words.length) setIsComplete(true);
    else setCurrentIndex(p => p + 1);
  };

  const onCardPress = () => { if (cycle >= 2 && !showMeaning) setShowMeaning(true); };
  const speakW = e => { e?.stopPropagation?.(); if (word) speak(word.word, { language: 'en-US', rate: 0.8 }); };
  const speakE = e => { e?.stopPropagation?.(); if (word) speak(word.example, { language: 'en-US', rate: 0.75 }); };

  // ===== 空 / 完成 =====
  if (!words.length) return (
    <View style={s.page}><View style={s.center}>
      <Text style={{ fontSize: 56 }}>🎉</Text>
      <Text style={s.doneTitle}>目前沒有新單字</Text>
    </View></View>
  );

  if (isComplete) {
    const total = stats.known + stats.unknown;
    const pct = total ? Math.round(stats.known / total * 100) : 0;
    return (
      <View style={s.page}><View style={s.center}>
        <Text style={{ fontSize: 56, marginBottom: 12 }}>🏆</Text>
        <Text style={s.doneTitle}>第 {cycle} 輪完成！</Text>
        <View style={s.doneRow}>
          <View style={s.doneItem}><Text style={[s.doneNum, { color: '#06d6a0' }]}>{stats.known}</Text><Text style={s.doneLbl}>已掌握</Text></View>
          <View style={s.doneItem}><Text style={[s.doneNum, { color: '#ef476f' }]}>{stats.unknown}</Text><Text style={s.doneLbl}>需複習</Text></View>
          <View style={s.doneItem}><Text style={[s.doneNum, { color: '#4361ee' }]}>{pct}%</Text><Text style={s.doneLbl}>正確率</Text></View>
        </View>
        <TouchableOpacity style={s.blackBtn} onPress={() => {
          setCurrentIndex(0); setIsComplete(false); setStats({ known: 0, unknown: 0 });
          setCycle(p => p + 1); setShowMeaning(false);
          setWords(p => [...p].sort(() => Math.random() - 0.5));
        }}>
          <Text style={s.blackBtnTxt}>{cycle === 1 ? '開始第 2 輪（翻牌模式）' : '再來一輪'}</Text>
        </TouchableOpacity>
      </View></View>
    );
  }

  // ===== 主畫面 =====
  const vis = getWordVisual(word.word);
  const pc = posColor(word.partOfSpeech);
  const ps = posShort(word.partOfSpeech);

  const hintText = dragX < -40 ? '← 放開：我知道了'
    : dragX > 40 ? '放開：我要學習 →'
    : '已經會的往左滑，要背的往右滑';
  const hintColor = dragX < -40 ? '#06d6a0' : dragX > 40 ? '#ef476f' : '#888';

  return (
    <View style={s.page}>
      {/* 頂部列 */}
      <View style={s.top}>
        <Text style={s.topTxt}>🗑️ {stats.known}</Text>
        <Text style={s.topTxt}>✅ {currentIndex}/{words.length}</Text>
        <Text style={s.topTag}>{cycle === 1 ? '預覽' : `第${cycle}輪`}</Text>
      </View>

      {/* 卡片 */}
      <View
        style={[s.card, { transform: [{ translateX: dragX * 0.8 }] }]}
        onTouchStart={onDown} onTouchMove={onMove} onTouchEnd={onUp}
        onMouseDown={onDown} onMouseMove={isDragging ? onMove : undefined}
        onMouseUp={onUp} onMouseLeave={isDragging ? onUp : undefined}
        onClick={onCardPress}
      >
        {/* 滑動標籤 */}
        {dragX < -40 && <View style={s.sLabelL}><Text style={s.sLabelTxt}>✓ 我知道了</Text></View>}
        {dragX > 40 && <View style={s.sLabelR}><Text style={s.sLabelTxt}>📚 我要學習</Text></View>}

        {/* 圖片區（上半部，圓角） */}
        <View style={s.imgWrap}>
          <WordImage word={word.word} meaning={word.meaning} height={Math.min(SH * 0.3, 260)} />
        </View>

        {/* 文字區（白→灰漸層） */}
        <ScrollView style={s.body} contentContainerStyle={s.bodyInner} showsVerticalScrollIndicator={false}>
          {/* 單字 + 發音 */}
          <View style={s.wordRow}>
            <Text style={s.wordTxt}>{word.word}</Text>
            <TouchableOpacity style={s.soundBtn} onPress={speakW}>
              <SoundIcon size={20} color="#555" />
            </TouchableOpacity>
          </View>

          {/* 音標 */}
          <Text style={s.phonetic}>[{word.phonetic.replace(/\//g, '')}]</Text>

          {/* 詞性 + 中文 */}
          {(cycle === 1 || showMeaning) ? (
            <>
              <View style={s.posRow}>
                <View style={[s.posBadge, { backgroundColor: pc }]}>
                  <Text style={s.posTxt}>{ps}</Text>
                </View>
                <Text style={s.meaningTxt}>{word.meaning}</Text>
              </View>

              <View style={s.sep} />

              {/* 例句 */}
              <View style={s.exRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.exTxt}>
                    {word.example.split(word.word).map((part, i, arr) => (
                      <Text key={i}>{part}{i < arr.length - 1 && <Text style={s.exBold}>{word.word}</Text>}</Text>
                    ))}
                  </Text>
                  <Text style={s.exCn}>{word.exampleMeaning}</Text>
                </View>
                <TouchableOpacity style={s.soundBtnSm} onPress={speakE}>
                  <SoundIcon size={18} color="#777" />
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <View style={{ paddingVertical: 32, alignItems: 'center' }}>
              <Text style={{ fontSize: 16, color: '#bbb' }}>👆 點擊卡片查看中文</Text>
            </View>
          )}

          {/* 底部資訊列 */}
          <View style={s.footer}>
            <Text style={s.footerTxt}>Level {word.level} · {vis.label}</Text>
            <View style={s.footerBtn}>
              <Text style={s.footerBtnTxt}>例句 + ›</Text>
            </View>
          </View>
        </ScrollView>
      </View>

      {/* 提示文字 */}
      <Text style={[s.hint, { color: hintColor }]}>{hintText}</Text>

      {/* 底部按鈕 */}
      <View style={s.btns}>
        <TouchableOpacity style={s.outBtn} onPress={doKnow}>
          <Text style={s.outBtnTxt}>我知道了</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.blackBtn} onPress={doDontKnow}>
          <Text style={s.blackBtnTxt}>我要學習</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#1a1a1a', paddingHorizontal: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // 頂部
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  topTxt: { fontSize: 14, color: '#999' },
  topTag: { fontSize: 12, color: '#4361ee', backgroundColor: '#4361ee20', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' },

  // 卡片（仿26秒：上圖下白，整張圓角）
  card: {
    flex: 1, backgroundColor: '#f5f5f5', borderRadius: 16, overflow: 'hidden',
    marginBottom: 6, cursor: 'pointer', userSelect: 'none',
  },
  sLabelL: { position: 'absolute', top: 14, left: 14, backgroundColor: '#06d6a0ee', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6, zIndex: 20 },
  sLabelR: { position: 'absolute', top: 14, right: 14, backgroundColor: '#4361eeee', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6, zIndex: 20 },
  sLabelTxt: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  // 圖片
  imgWrap: { width: '100%', overflow: 'hidden' },

  // 文字區（白→淺灰漸層效果用 backgroundColor 模擬）
  body: { flex: 1, backgroundColor: '#fff' },
  bodyInner: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14 },

  // 單字列
  wordRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wordTxt: { fontSize: 28, fontWeight: 'bold', color: '#1a1a1a', letterSpacing: -0.5 },
  soundBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#ececec', justifyContent: 'center', alignItems: 'center' },

  // 音標
  phonetic: { fontSize: 14, color: '#999', marginTop: 2, marginBottom: 10 },

  // 詞性 + 意思
  posRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  posBadge: { width: 26, height: 26, borderRadius: 13, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  posTxt: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
  meaningTxt: { fontSize: 20, color: '#333', fontWeight: '600' },

  // 分隔線
  sep: { height: 1, backgroundColor: '#e5e5e5', marginBottom: 14 },

  // 例句
  exRow: { flexDirection: 'row', alignItems: 'flex-start' },
  exTxt: { fontSize: 15, color: '#444', lineHeight: 24 },
  exBold: { fontWeight: 'bold', color: '#1a1a1a' },
  exCn: { fontSize: 14, color: '#999', lineHeight: 22, marginTop: 6 },
  soundBtnSm: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#ececec', justifyContent: 'center', alignItems: 'center', marginLeft: 10, marginTop: 2 },

  // 底部資訊列
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, paddingTop: 10 },
  footerTxt: { fontSize: 13, color: '#bbb' },
  footerBtn: { backgroundColor: '#f0f0f0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  footerBtnTxt: { fontSize: 13, color: '#666', fontWeight: '500' },

  // 提示
  hint: { textAlign: 'center', fontSize: 14, fontWeight: '600', marginBottom: 8, height: 20 },

  // 底部按鈕（仿 26秒）
  btns: { flexDirection: 'row', paddingBottom: 14 },
  outBtn: { flex: 1, marginRight: 6, borderWidth: 1.5, borderColor: '#555', borderRadius: 14, paddingVertical: 15, alignItems: 'center', backgroundColor: 'transparent' },
  outBtnTxt: { fontSize: 16, fontWeight: '600', color: '#ccc' },
  blackBtn: { flex: 1, marginLeft: 6, backgroundColor: '#2a2a2a', borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  blackBtnTxt: { fontSize: 16, fontWeight: '600', color: '#fff' },

  // 完成
  doneTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff', marginTop: 8 },
  doneRow: { flexDirection: 'row', justifyContent: 'space-around', width: '100%', marginVertical: 24 },
  doneItem: { alignItems: 'center' },
  doneNum: { fontSize: 32, fontWeight: 'bold' },
  doneLbl: { fontSize: 14, color: '#888', marginTop: 4 },
});
