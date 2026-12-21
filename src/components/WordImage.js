import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { getWordVisual } from '../utils/wordImages';

const PIXABAY_KEY = '59300150-8db879cd29a86f7b041f2f5fc';

// 記憶體快取
const imageCache = {};
// 圖片預載入快取（瀏覽器會快取已載入的圖片）
const preloadedImages = {};

/**
 * 從 Pixabay 取得單字圖片 URL
 */
async function fetchImageUrl(word) {
  if (imageCache[word]) return imageCache[word];

  try {
    const url = `https://pixabay.com/api/?key=${PIXABAY_KEY}&q=${encodeURIComponent(word)}&image_type=photo&per_page=3&safesearch=true&lang=en`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.hits && data.hits.length > 0) {
      const imgUrl = data.hits[0].webformatURL;
      imageCache[word] = imgUrl;
      return imgUrl;
    }
  } catch (e) {
    console.log('Pixabay error:', e);
  }
  imageCache[word] = 'NONE'; // 標記為無圖，避免重複呼叫
  return null;
}

/**
 * 預先載入多個單字的圖片（在背景呼叫 API + 預載圖片）
 * 在 StudyScreen 中呼叫，提前準備接下來的卡片
 */
export async function prefetchImages(words) {
  for (const w of words) {
    if (imageCache[w.word] && imageCache[w.word] !== 'NONE') continue;
    if (imageCache[w.word] === 'NONE') continue;

    const imgUrl = await fetchImageUrl(w.word);
    // 在瀏覽器中預載圖片到快取
    if (imgUrl && Platform.OS === 'web' && typeof window !== 'undefined') {
      if (!preloadedImages[w.word]) {
        const img = new window.Image();
        img.src = imgUrl;
        preloadedImages[w.word] = true;
      }
    }
  }
}

const CATEGORY_BG = {
  office: '#dbeafe', meeting: '#e0e7ff', finance: '#d1fae5',
  travel: '#cffafe', hr: '#ede9fe', marketing: '#fce7f3',
  legal: '#fee2e2', document: '#fef3c7', communication: '#d1fae5',
  technology: '#e0f2fe', shipping: '#ffedd5', manufacture: '#f3e8ff',
  time: '#ffe4e6', money: '#d1fae5', people: '#ede9fe',
  place: '#fed7aa', general: '#e0e7ff',
};

export default function WordImage({ word, meaning, height = 220 }) {
  const [imgUrl, setImgUrl] = useState(imageCache[word] && imageCache[word] !== 'NONE' ? imageCache[word] : null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const visual = getWordVisual(word);
  const bgColor = CATEGORY_BG[visual.category] || '#e0e7ff';

  useEffect(() => {
    // 如果快取已有，直接用
    if (imageCache[word] && imageCache[word] !== 'NONE') {
      setImgUrl(imageCache[word]);
      setLoaded(false);
      setError(false);
      return;
    }
    if (imageCache[word] === 'NONE') {
      setError(true);
      return;
    }

    setLoaded(false);
    setError(false);
    setImgUrl(null);

    fetchImageUrl(word).then((url) => {
      if (url) {
        setImgUrl(url);
      } else {
        setError(true);
      }
    });
  }, [word]);

  // 備用圖
  if (error) {
    return (
      <View style={[styles.fallback, { height, backgroundColor: bgColor }]}>
        <View style={[styles.circle1, { backgroundColor: visual.color + '20' }]} />
        <View style={[styles.circle2, { backgroundColor: visual.color + '15' }]} />
        <Text style={styles.emoji}>{visual.emoji}</Text>
      </View>
    );
  }

  // 載入中（還沒拿到 URL）
  if (!imgUrl) {
    return (
      <View style={[styles.loadingBox, { height, backgroundColor: bgColor }]}>
        <Text style={styles.loadingEmoji}>{visual.emoji}</Text>
      </View>
    );
  }

  // Web
  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, { height, backgroundColor: bgColor }]}>
        {!loaded && (
          <View style={[styles.loadingOverlay, { height }]}>
            <Text style={styles.loadingEmoji}>{visual.emoji}</Text>
          </View>
        )}
        <img
          src={imgUrl}
          alt={word}
          style={{
            width: '100%',
            height: height,
            objectFit: 'cover',
            display: loaded ? 'block' : 'none',
          }}
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
        />
      </View>
    );
  }

  // Native
  const { Image } = require('react-native');
  return (
    <View style={[styles.container, { height, backgroundColor: bgColor }]}>
      {!loaded && (
        <View style={[styles.loadingOverlay, { height }]}>
          <Text style={styles.loadingEmoji}>{visual.emoji}</Text>
        </View>
      )}
      <Image
        source={{ uri: imgUrl }}
        style={{ width: '100%', height, opacity: loaded ? 1 : 0 }}
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', overflow: 'hidden' },
  loadingBox: { width: '100%', justifyContent: 'center', alignItems: 'center' },
  loadingOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0,
    justifyContent: 'center', alignItems: 'center', zIndex: 1,
  },
  loadingEmoji: { fontSize: 48 },
  fallback: {
    width: '100%', justifyContent: 'center', alignItems: 'center',
    overflow: 'hidden', position: 'relative',
  },
  circle1: { position: 'absolute', width: 180, height: 180, borderRadius: 90, top: -30, right: -30 },
  circle2: { position: 'absolute', width: 120, height: 120, borderRadius: 60, bottom: -20, left: -20 },
  emoji: { fontSize: 64 },
});
