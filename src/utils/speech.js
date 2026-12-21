// 語音朗讀工具 — 自動偵測平台
// Web 使用瀏覽器原生 Web Speech API
// Native 使用 expo-speech

import { Platform } from 'react-native';

let ExpoSpeech = null;

// 只在非 Web 平台載入 expo-speech
if (Platform.OS !== 'web') {
  try {
    ExpoSpeech = require('expo-speech');
  } catch (e) {
    console.log('expo-speech not available:', e);
  }
}

/**
 * 朗讀文字
 * @param {string} text - 要朗讀的文字
 * @param {object} options - 選項 { language: 'en-US', rate: 0.8 }
 */
export function speak(text, options = {}) {
  const { language = 'en-US', rate = 0.8 } = options;

  if (Platform.OS === 'web') {
    // 使用瀏覽器 Web Speech API
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      // 先停止之前的朗讀
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language;
      utterance.rate = rate;

      // 嘗試找英文語音
      const voices = window.speechSynthesis.getVoices();
      const englishVoice = voices.find(
        (v) => v.lang.startsWith('en') && v.localService
      );
      if (englishVoice) {
        utterance.voice = englishVoice;
      }

      window.speechSynthesis.speak(utterance);
    }
  } else {
    // 使用 expo-speech
    if (ExpoSpeech) {
      ExpoSpeech.speak(text, { language, rate });
    }
  }
}

/**
 * 停止朗讀
 */
export function stop() {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  } else {
    if (ExpoSpeech) {
      ExpoSpeech.stop();
    }
  }
}

export default { speak, stop };
