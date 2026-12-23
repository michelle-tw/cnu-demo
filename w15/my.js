(() => {
  const answerEl = document.getElementById('answer');
  const answerBoxEl = document.getElementById('answerBox');
  const resultEl = document.getElementById('result');
  const askBtnEl = document.getElementById('askBtn');

  if (!answerEl) {
    return;
  }

  const hasSpeech =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function';

  let isSpeaking = false;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'speakBtn';
  btn.textContent = '🔊 朗讀說明';

  Object.assign(btn.style, {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    marginTop: '14px',
    padding: '14px 24px',
    fontSize: '22px',
    fontWeight: 'bold',
    lineHeight: '1.3',
    minHeight: '56px',
    borderRadius: '12px',
    border: '2px solid #1d4ed8',
    backgroundColor: '#2563eb',
    color: '#ffffff',
    cursor: 'pointer',
    userSelect: 'none',
    transition: 'background-color 0.2s ease, transform 0.1s ease',
  });

  const setIdleState = () => {
    isSpeaking = false;
    btn.textContent = '🔊 朗讀說明';
    btn.style.backgroundColor = '#2563eb';
    btn.style.borderColor = '#1d4ed8';
    btn.style.color = '#ffffff';
  };

  const setSpeakingState = () => {
    isSpeaking = true;
    btn.textContent = '⏹ 停止朗讀';
    btn.style.backgroundColor = '#dc2626';
    btn.style.borderColor = '#991b1b';
    btn.style.color = '#ffffff';
  };

  const stopSpeaking = () => {
    if (hasSpeech) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {
        // 忽略瀏覽器停止語音時的例外
      }
    }
    setIdleState();
  };

  const pickChineseVoice = () => {
    if (!hasSpeech) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    const exactZhTW = voices.find((v) => /^zh[-_]TW$/i.test(v.lang));
    if (exactZhTW) return exactZhTW;

    const anyZh = voices.find((v) => /^zh\b/i.test(v.lang) || /chinese|中文|台灣|臺灣/i.test(v.name));
    return anyZh || null;
  };

  const getTextToRead = () => {
    const raw = (answerEl.innerText || answerEl.textContent || '').trim();
    return raw.replace(/\s+/g, ' ');
  };

  const startSpeaking = () => {
    const text = getTextToRead();
    if (!text) {
      alert('目前還沒有可以朗讀的說明文字。');
      return;
    }

    if (!hasSpeech) {
      alert('您的瀏覽器不支援語音朗讀功能。');
      return;
    }

    try {
      window.speechSynthesis.cancel();
    } catch (_) {
      // 忽略取消前次語音時的例外
    }

    const utterance = new window.SpeechSynthesisUtterance(text);
    const voice = pickChineseVoice();
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'zh-TW';
    }

    utterance.rate = 0.8; // 放慢語速，方便長輩聽清楚
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    utterance.onstart = () => {
      setSpeakingState();
    };

    utterance.onend = () => {
      setIdleState();
    };

    utterance.onerror = () => {
      setIdleState();
    };

    setSpeakingState();

    try {
      window.speechSynthesis.speak(utterance);
    } catch (_) {
      setIdleState();
      alert('語音朗讀啟動失敗，請再試一次。');
    }
  };

  btn.addEventListener('click', () => {
    if (isSpeaking || (hasSpeech && window.speechSynthesis.speaking)) {
      stopSpeaking();
    } else {
      startSpeaking();
    }
  });

  if (hasSpeech && typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      pickChineseVoice();
    });
  }

  // 將按鈕放在 #answer 下方
  if (answerEl.parentNode) {
    answerEl.parentNode.insertBefore(btn, answerEl.nextSibling);
  } else if (answerBoxEl) {
    answerBoxEl.appendChild(btn);
  } else {
    document.body.appendChild(btn);
  }

  // 當重新點擊「請 AI 說明」或辨識結果更新時，停止正在進行的舊朗讀
  if (askBtnEl) {
    askBtnEl.addEventListener('click', () => {
      stopSpeaking();
    });
  }

  if (resultEl) {
    const resultObserver = new MutationObserver(() => {
      stopSpeaking();
    });
    resultObserver.observe(resultEl, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }

  if (answerEl) {
    const answerObserver = new MutationObserver(() => {
      if (isSpeaking) {
        stopSpeaking();
      }
    });
    answerObserver.observe(answerEl, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }

  window.addEventListener('beforeunload', () => {
    stopSpeaking();
  });
})();
