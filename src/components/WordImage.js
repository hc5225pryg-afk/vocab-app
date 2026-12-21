import React, { useState } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { getWordVisual } from '../utils/wordImages';

/**
 * 單字圖片元件
 * 使用 Lorem Flickr 免費圖庫 — 根據單字關鍵字顯示真實照片
 * 無 API Key、無使用限制、不會過期
 * 載入失敗時顯示精美 emoji 備用圖
 */

const CATEGORY_BG = {
  office: '#dbeafe', meeting: '#e0e7ff', finance: '#d1fae5',
  travel: '#cffafe', hr: '#ede9fe', marketing: '#fce7f3',
  legal: '#fee2e2', document: '#fef3c7', communication: '#d1fae5',
  technology: '#e0f2fe', shipping: '#ffedd5', manufacture: '#f3e8ff',
  time: '#ffe4e6', money: '#d1fae5', people: '#ede9fe',
  place: '#fed7aa', general: '#e0e7ff',
};

export default function WordImage({ word, meaning, height = 220 }) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const visual = getWordVisual(word);
  const bgColor = CATEGORY_BG[visual.category] || '#e0e7ff';

  // Lorem Flickr: 用單字當關鍵字取得真實照片
  // lock 參數確保同一個單字每次顯示同一張圖
  const lockId = word.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const imgUrl = `https://loremflickr.com/640/400/${encodeURIComponent(word)}?lock=${lockId}`;

  // 備用圖（emoji + 漸層背景）
  if (error) {
    return (
      <View style={[styles.fallback, { height, backgroundColor: bgColor }]}>
        <View style={[styles.circle1, { backgroundColor: visual.color + '20' }]} />
        <View style={[styles.circle2, { backgroundColor: visual.color + '15' }]} />
        <Text style={styles.emoji}>{visual.emoji}</Text>
        <Text style={styles.label}>{visual.label}</Text>
      </View>
    );
  }

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, { height }]}>
        {!loaded && (
          <View style={[styles.loading, { height, backgroundColor: bgColor }]}>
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
    <View style={[styles.container, { height }]}>
      {!loaded && (
        <View style={[styles.loading, { height, backgroundColor: bgColor }]}>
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
  container: { width: '100%', overflow: 'hidden', backgroundColor: '#e8e8e8' },
  loading: {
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
  emoji: { fontSize: 72, marginBottom: 6 },
  label: { fontSize: 14, color: '#666', fontWeight: '500' },
});
