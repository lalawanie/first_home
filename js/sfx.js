// =========================================
// 김요완 과학 탐구실 — 효과음(SFX)
// 소리 파일 없이 브라우저가 직접 소리를 만들어요 (Web Audio API).
// 사용법: 누를 요소에 data-sfx="이름"을 붙이면 눌렀을 때 그 소리가 나요.
//         예) <div class="planet-card" data-sfx="mercury">
// 소리를 내는 동안 요소에 .sfx-pulse가 붙어 빛 연출도 함께 나와요.
// 규칙: 짧게(약 1초 안쪽), 작게. 스타일.md '효과음(SFX) 연출'을 따릅니다.
// =========================================

let audioCtx = null;

function getAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

// ---------- 소리 재료 ----------

// 전체 음량 조절기
function makeMaster(ac, volume) {
  const g = ac.createGain();
  g.gain.value = volume;
  g.connect(ac.destination);
  return g;
}

// 소음(쉬익·바람·파도 소리 재료). filter로 색깔을 바꾸고, 음량은 attack → peak → release
function noise(ac, out, { start, length, peak, attack = 0.1, filter = "bandpass", from, to, q = 1 }) {
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * length), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const src = ac.createBufferSource();
  src.buffer = buffer;
  const f = ac.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, start);
  f.frequency.exponentialRampToValueAtTime(to, start + length);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + length);

  src.connect(f).connect(g).connect(out);
  src.start(start);
  src.stop(start + length + 0.05);
}

// 음 하나. freqEnd를 주면 음높이가 미끄러지듯 바뀌어요.
function tone(ac, out, { type = "sine", freq, freqEnd, start, length, peak, attack = 0.01 }) {
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, start + length);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(g).connect(out);
  osc.start(start);
  osc.stop(start + length + 0.05);
  return osc;
}

// 떨림(비브라토)을 주는 음
function wobbleTone(ac, out, { type = "sine", freq, start, length, peak, attack = 0.05, rate = 6, depth = 8 }) {
  const osc = tone(ac, out, { type, freq, start, length, peak, attack });
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  lfo.frequency.value = rate;
  lfoGain.gain.value = depth;
  lfo.connect(lfoGain).connect(osc.frequency);
  lfo.start(start);
  lfo.stop(start + length + 0.05);
}

// ---------- 행성별 효과음 ----------
const SFX = {
  // 태양: 태양계의 중심, 타오르는 별 → '화르륵' 불꽃 + 웅장하게 떠오르는 밝은 화음
  sun() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.6);
    tone(ac, out, { type: "sine", freq: 65.4, start: t, length: 1.2, peak: 0.35, attack: 0.25 });                 // C2 낮은 울림
    noise(ac, out, { start: t, length: 1.0, peak: 0.2, attack: 0.2, filter: "highpass", from: 1500, to: 4000, q: 0.6 }); // 불꽃
    [261.6, 392, 523.3, 659.3].forEach((f, i) =>                                                                  // C4 G4 C5 E5
      tone(ac, out, { type: "triangle", freq: f, start: t + 0.1 + 0.08 * i, length: 1.0, peak: 0.1, attack: 0.3 }));
  },

  // 수성: 가장 빠른 행성 → '휙' 날아가는 소리 + 올라가는 반짝 종소리
  mercury() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.6);
    noise(ac, out, { start: t, length: 0.6, peak: 0.5, attack: 0.12, from: 300, to: 3500, q: 1.2 });
    tone(ac, out, { type: "triangle", freq: 1318.5, start: t + 0.18, length: 0.5, peak: 0.18 }); // E6
    tone(ac, out, { type: "triangle", freq: 1661.2, start: t + 0.26, length: 0.5, peak: 0.15 }); // G#6
    tone(ac, out, { type: "triangle", freq: 1975.5, start: t + 0.34, length: 0.7, peak: 0.13 }); // B6
  },

  // 금성: 가장 뜨거운 행성 → '치이익' 달아오르는 소리 + 따뜻하게 부풀어 오르는 화음
  venus() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.55);
    noise(ac, out, { start: t, length: 0.9, peak: 0.25, attack: 0.3, filter: "highpass", from: 2500, to: 5000, q: 0.7 });
    [349.2, 440, 523.3].forEach((f, i) =>                                                      // F4 A4 C5
      tone(ac, out, { type: "sine", freq: f, start: t + 0.05 * i, length: 1.0, peak: 0.12, attack: 0.35 }));
  },

  // 지구: 바다와 생명 → '쏴아' 파도 소리 + 맑은 장조 종소리
  earth() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.55);
    noise(ac, out, { start: t, length: 1.0, peak: 0.35, attack: 0.4, filter: "lowpass", from: 500, to: 1800, q: 0.5 });
    [523.3, 659.3, 784].forEach((f, i) =>                                                      // C5 E5 G5
      tone(ac, out, { type: "sine", freq: f, start: t + 0.25 + 0.12 * i, length: 0.6, peak: 0.16 }));
  },

  // 화성: 붉은 사막과 탐사 로버 → 모래바람 + '삐빅' 로봇 신호음
  mars() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    noise(ac, out, { start: t, length: 0.9, peak: 0.3, attack: 0.25, from: 400, to: 250, q: 2 });
    tone(ac, out, { type: "square", freq: 880, start: t + 0.15, length: 0.09, peak: 0.08 });
    tone(ac, out, { type: "square", freq: 1175, start: t + 0.28, length: 0.12, peak: 0.08 });
  },

  // 목성: 가장 큰 행성, 거대한 폭풍 → '우르릉' 낮게 울리는 천둥
  jupiter() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.7);
    tone(ac, out, { type: "sine", freq: 70, freqEnd: 40, start: t, length: 1.1, peak: 0.5, attack: 0.08 });
    noise(ac, out, { start: t, length: 1.1, peak: 0.45, attack: 0.15, filter: "lowpass", from: 300, to: 90, q: 0.8 });
  },

  // 토성: 아름다운 고리 → 고리를 따라 '링~' 하고 도는 반짝임
  saturn() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    [1046.5, 1318.5, 1568, 1318.5, 1046.5].forEach((f, i) =>                                   // C6 E6 G6 E6 C6
      tone(ac, out, { type: "triangle", freq: f, start: t + 0.07 * i, length: 0.45, peak: 0.12 }));
    wobbleTone(ac, out, { freq: 523.3, start: t, length: 1.0, peak: 0.1, attack: 0.2, rate: 5, depth: 6 });
  },

  // 천왕성: 옆으로 누운 얼음 행성 → 얼음 '띵~' 소리가 기울어지듯 미끄러져 내려가요
  uranus() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    tone(ac, out, { type: "sine", freq: 2093, freqEnd: 1400, start: t, length: 0.9, peak: 0.16 });   // C7 → 아래로
    tone(ac, out, { type: "sine", freq: 3136, freqEnd: 2100, start: t, length: 0.6, peak: 0.06 });   // 얼음 배음
    tone(ac, out, { type: "triangle", freq: 1568, start: t + 0.12, length: 0.5, peak: 0.08 });
  },

  // 해왕성: 가장 강한 바람, 바다의 신 → '휘이잉' 거센 바람 + 깊고 푸른 울림
  neptune() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.55);
    noise(ac, out, { start: t, length: 1.0, peak: 0.45, attack: 0.2, from: 600, to: 2000, q: 3 });
    wobbleTone(ac, out, { freq: 196, start: t + 0.1, length: 0.9, peak: 0.18, attack: 0.25, rate: 4, depth: 5 }); // G3
  }
};

// ---------- 블랙홀 페이지 효과음 ----------
Object.assign(SFX, {
  // 블랙홀: 모든 것을 빨아들여요 → 소리가 '우웅—' 하고 아래로 빨려 들어가요
  blackhole() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.6);
    tone(ac, out, { type: "sine", freq: 440, freqEnd: 40, start: t, length: 1.2, peak: 0.3, attack: 0.05 });
    tone(ac, out, { type: "triangle", freq: 660, freqEnd: 60, start: t + 0.05, length: 1.0, peak: 0.08 });
    noise(ac, out, { start: t, length: 1.1, peak: 0.3, attack: 0.5, from: 3000, to: 120, q: 1.5 });
  },

  // 사건의 지평선: 넘어가면 돌아올 수 없어요 → 낮게 내려가다 '뚝' 끊기는 소리
  horizon() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.55);
    tone(ac, out, { type: "sine", freq: 330, freqEnd: 60, start: t, length: 0.7, peak: 0.28, attack: 0.03 });
    tone(ac, out, { type: "triangle", freq: 880, start: t, length: 0.25, peak: 0.08 });
  },

  // 특이점: 한 점에 모인 무게 → 아주 낮은 울림 + 가운데 작은 '핑'
  singularity() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.6);
    wobbleTone(ac, out, { freq: 48, start: t, length: 1.0, peak: 0.4, attack: 0.1, rate: 3, depth: 4 });
    tone(ac, out, { type: "sine", freq: 2637, start: t + 0.35, length: 0.4, peak: 0.1 });   // E7
  },

  // 강착 원반: 빙글빙글 도는 뜨거운 가스 → 소용돌이치는 바람 + 떨리는 음
  disk() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    noise(ac, out, { start: t, length: 1.0, peak: 0.35, attack: 0.3, from: 600, to: 2400, q: 4 });
    wobbleTone(ac, out, { type: "triangle", freq: 330, start: t, length: 1.0, peak: 0.12, attack: 0.2, rate: 9, depth: 20 });
  },

  // 제트: 빛에 가까운 속도로 뿜어져 나가요 → '슈웅' 하고 높이 솟구치는 소리
  jet() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    noise(ac, out, { start: t, length: 0.6, peak: 0.45, attack: 0.05, filter: "highpass", from: 200, to: 6000, q: 0.8 });
    tone(ac, out, { type: "triangle", freq: 300, freqEnd: 2400, start: t, length: 0.5, peak: 0.12 });
  },

  // 항성 블랙홀: 별의 초신성 폭발 → '쾅' 터지는 소리 뒤 낮게 가라앉아요
  stellar() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.65);
    noise(ac, out, { start: t, length: 0.8, peak: 0.6, attack: 0.01, filter: "lowpass", from: 2000, to: 80, q: 0.7 });
    tone(ac, out, { type: "sine", freq: 90, freqEnd: 35, start: t, length: 0.9, peak: 0.4, attack: 0.01 });
  },

  // 초대질량 블랙홀: 은하 중심의 거인 → 아주 낮고 웅장하게 깔리는 화음
  supermassive() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.6);
    [55, 82.4, 110].forEach((f, i) =>                                                    // A1 E2 A2
      tone(ac, out, { type: "sine", freq: f, start: t + 0.05 * i, length: 1.3, peak: 0.25, attack: 0.3 }));
    tone(ac, out, { type: "triangle", freq: 220, start: t + 0.2, length: 1.0, peak: 0.06, attack: 0.3 });
  },

  // 중간질량 블랙홀: 둘 사이의 크기 → 중간 높이의 떨리는 화음
  intermediate() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    wobbleTone(ac, out, { freq: 220, start: t, length: 0.9, peak: 0.16, attack: 0.15, rate: 5, depth: 4 });
    wobbleTone(ac, out, { freq: 277.2, start: t + 0.08, length: 0.85, peak: 0.12, attack: 0.15, rate: 5, depth: 4 });  // C#4
    noise(ac, out, { start: t, length: 0.8, peak: 0.15, attack: 0.3, from: 1500, to: 300, q: 1.5 });
  },

  // 원시 블랙홀: 빅뱅 직후 태어난 작은 블랙홀들 → 여기저기 톡톡 튀는 작은 반짝임
  primordial() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    [2349, 3136, 2637, 3520, 2794, 3951].forEach((f, i) =>
      tone(ac, out, { type: "triangle", freq: f, start: t + 0.06 * i, length: 0.2, peak: 0.08 }));
    tone(ac, out, { type: "sine", freq: 600, freqEnd: 80, start: t + 0.35, length: 0.5, peak: 0.12 });
  }
});

// ---------- 별과 은하 페이지 효과음 ----------
Object.assign(SFX, {
  // 별: 반짝반짝 → 맑게 반짝이는 종소리 두 번 + 은은한 울림
  star() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    tone(ac, out, { type: "triangle", freq: 1568, start: t, length: 0.5, peak: 0.16 });          // G6
    tone(ac, out, { type: "triangle", freq: 2093, start: t + 0.15, length: 0.7, peak: 0.13 });   // C7
    wobbleTone(ac, out, { freq: 784, start: t, length: 1.0, peak: 0.08, attack: 0.2, rate: 6, depth: 5 });
  },

  // 성운: 별이 태어나는 구름 → 부드럽게 퍼지는 '쉬이' 소리 + 몽글몽글 화음
  nebula() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    noise(ac, out, { start: t, length: 1.1, peak: 0.2, attack: 0.5, filter: "lowpass", from: 400, to: 1400, q: 0.5 });
    [293.7, 370, 440].forEach((f, i) =>                                                          // D4 F#4 A4
      tone(ac, out, { type: "sine", freq: f, start: t + 0.1 * i, length: 1.0, peak: 0.1, attack: 0.4 }));
  },

  // 주계열성: 안정적으로 빛나요 → 흔들림 없이 따뜻하게 울리는 화음
  mainseq() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    [261.6, 329.6, 392].forEach(f =>                                                             // C4 E4 G4
      tone(ac, out, { type: "sine", freq: f, start: t, length: 0.9, peak: 0.13, attack: 0.15 }));
    tone(ac, out, { type: "triangle", freq: 523.3, start: t + 0.1, length: 0.7, peak: 0.07, attack: 0.1 });
  },

  // 적색 거성: 크게 부풀어요 → 음이 아래로 넓게 부풀며 낮아져요
  giant() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.55);
    tone(ac, out, { type: "sine", freq: 220, freqEnd: 110, start: t, length: 1.1, peak: 0.25, attack: 0.3 });
    tone(ac, out, { type: "triangle", freq: 330, freqEnd: 165, start: t, length: 1.0, peak: 0.08, attack: 0.3 });
    noise(ac, out, { start: t, length: 1.0, peak: 0.15, attack: 0.4, filter: "lowpass", from: 800, to: 200, q: 0.7 });
  },

  // 초신성: 거대한 폭발 → '쾅' 터진 뒤 반짝이는 조각이 흩어져요
  supernova() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.6);
    noise(ac, out, { start: t, length: 0.9, peak: 0.6, attack: 0.01, filter: "lowpass", from: 5000, to: 100, q: 0.6 });
    tone(ac, out, { type: "sine", freq: 110, freqEnd: 40, start: t, length: 0.8, peak: 0.35, attack: 0.01 });
    [2637, 3136, 2349, 3520].forEach((f, i) =>
      tone(ac, out, { type: "triangle", freq: f, start: t + 0.25 + 0.07 * i, length: 0.3, peak: 0.06 }));
  },

  // 나선 은하: 소용돌이 → 빙글 돌며 올라가는 소리
  spiral() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    [392, 493.9, 587.3, 784, 987.8].forEach((f, i) =>                                            // G4 B4 D5 G5 B5
      tone(ac, out, { type: "triangle", freq: f, start: t + 0.08 * i, length: 0.5, peak: 0.11 }));
    noise(ac, out, { start: t, length: 0.9, peak: 0.15, attack: 0.3, from: 500, to: 2500, q: 3 });
  },

  // 막대 나선 은하: 가운데 막대 → '쭉' 곧게 뻗는 음 + 돌아가는 반짝임
  barred() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    tone(ac, out, { type: "sawtooth", freq: 196, start: t, length: 0.5, peak: 0.05, attack: 0.05 });   // G3 곧은 음
    [587.3, 784, 987.8, 784].forEach((f, i) =>
      tone(ac, out, { type: "triangle", freq: f, start: t + 0.2 + 0.08 * i, length: 0.45, peak: 0.1 }));
  },

  // 타원 은하: 늙은 별이 많은 둥근 은하 → 낮고 둥글게 울리는 차분한 화음
  elliptical() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.55);
    [146.8, 174.6, 220].forEach(f =>                                                             // D3 F3 A3 (단조)
      tone(ac, out, { type: "sine", freq: f, start: t, length: 1.1, peak: 0.15, attack: 0.35 }));
  },

  // 불규칙 은하: 정해진 모양이 없어요 → 높낮이가 제멋대로 튀는 반짝임
  irregular() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    [1175, 1760, 1319, 2217, 1480].forEach((f, i) =>
      tone(ac, out, { type: "triangle", freq: f, start: t + [0, 0.07, 0.19, 0.24, 0.38][i], length: 0.25, peak: 0.09 }));
  }
});

// ---------- 우주 탐사 페이지 효과음 ----------
Object.assign(SFX, {
  // 로켓: 발사! → 낮게 '부르릉' 점화한 뒤 '슈우웅' 솟아올라요
  rocket() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.6);
    noise(ac, out, { start: t, length: 1.2, peak: 0.5, attack: 0.25, filter: "lowpass", from: 150, to: 1800, q: 0.7 });
    tone(ac, out, { type: "sine", freq: 55, freqEnd: 110, start: t, length: 1.1, peak: 0.3, attack: 0.2 });
    tone(ac, out, { type: "triangle", freq: 300, freqEnd: 1200, start: t + 0.4, length: 0.7, peak: 0.07, attack: 0.2 });
  },

  // 스푸트니크 1호: 최초의 인공위성 신호 → '삐- 삐-' 라디오 신호음
  sputnik() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.45);
    [0, 0.3, 0.6].forEach(d =>
      tone(ac, out, { type: "sine", freq: 1000, start: t + d, length: 0.16, peak: 0.16 }));
    noise(ac, out, { start: t, length: 0.9, peak: 0.04, attack: 0.05, filter: "highpass", from: 3000, to: 3000, q: 0.5 });
  },

  // 아폴로 11호: 달 착륙 → 무선 '치직' + 웅장하게 올라가는 팡파르
  apollo() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    noise(ac, out, { start: t, length: 0.15, peak: 0.15, attack: 0.01, from: 2500, to: 2500, q: 1 });
    [392, 523.3, 659.3, 784].forEach((f, i) =>                                                   // G4 C5 E5 G5
      tone(ac, out, { type: "triangle", freq: f, start: t + 0.12 + 0.12 * i, length: i === 3 ? 0.7 : 0.25, peak: 0.13 }));
  },

  // 보이저호: 머나먼 우주로 → 멀어지며 작아지는 신비로운 신호
  voyager() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    [880, 1108.7, 1318.5].forEach((f, i) =>                                                      // A5 C#6 E6
      tone(ac, out, { type: "sine", freq: f, freqEnd: f * 0.85, start: t + 0.18 * i, length: 0.8, peak: 0.13 - 0.03 * i, attack: 0.05 }));
    wobbleTone(ac, out, { freq: 220, start: t, length: 1.0, peak: 0.08, attack: 0.3, rate: 3, depth: 3 });
  },

  // 국제우주정거장: 지구를 도는 연구소 → '삐빅' 신호 + 정거장 안의 낮은 기계음
  iss() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    tone(ac, out, { type: "sine", freq: 120, start: t, length: 1.0, peak: 0.12, attack: 0.2 });
    noise(ac, out, { start: t, length: 1.0, peak: 0.08, attack: 0.3, filter: "lowpass", from: 600, to: 600, q: 0.5 });
    tone(ac, out, { type: "sine", freq: 1568, start: t + 0.2, length: 0.12, peak: 0.1 });
    tone(ac, out, { type: "sine", freq: 2093, start: t + 0.36, length: 0.18, peak: 0.1 });
  },

  // 화성 탐사 로버: 바퀴로 달리는 로봇 → '위잉' 모터 소리 + 귀여운 로봇 신호
  rover() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.45);
    tone(ac, out, { type: "sawtooth", freq: 140, freqEnd: 220, start: t, length: 0.5, peak: 0.05, attack: 0.05 });
    tone(ac, out, { type: "sawtooth", freq: 220, freqEnd: 160, start: t + 0.45, length: 0.4, peak: 0.04, attack: 0.05 });
    [1319, 1760].forEach((f, i) =>
      tone(ac, out, { type: "square", freq: f, start: t + 0.25 + 0.12 * i, length: 0.08, peak: 0.05 }));
  },

  // 제임스 웹: 금빛 거울이 펼쳐져요 → 하나씩 열리는 반짝임 + 맑은 울림
  jwst() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    [587.3, 740, 880, 1174.7, 1480].forEach((f, i) =>                                            // D5 F#5 A5 D6 F#6
      tone(ac, out, { type: "triangle", freq: f, start: t + 0.06 * i, length: 0.6, peak: 0.09 }));
    tone(ac, out, { type: "sine", freq: 293.7, start: t, length: 1.1, peak: 0.1, attack: 0.3 });
  },

  // 다누리: 달 주위를 빙글빙글 → 오르내리며 도는 부드러운 소리
  danuri() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    wobbleTone(ac, out, { freq: 660, start: t, length: 1.0, peak: 0.12, attack: 0.15, rate: 2.5, depth: 60 });
    tone(ac, out, { type: "sine", freq: 1320, start: t + 0.5, length: 0.4, peak: 0.06 });
  },

  // 아르테미스: 다시 달로! → 발사음 위로 힘차게 솟는 화음
  artemis() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.55);
    noise(ac, out, { start: t, length: 0.9, peak: 0.3, attack: 0.15, filter: "lowpass", from: 200, to: 1500, q: 0.7 });
    [523.3, 659.3, 784, 1046.5].forEach((f, i) =>                                                // C5 E5 G5 C6
      tone(ac, out, { type: "sine", freq: f, start: t + 0.3 + 0.07 * i, length: 0.7, peak: 0.1, attack: 0.05 }));
  }
});

// ---------- 빅뱅 페이지 효과음 ----------
Object.assign(SFX, {
  // 빅뱅: 우주의 시작 → 고요 속 '쿵!' 하고 터진 뒤 밝은 화음이 퍼져요
  bigbang() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.6);
    noise(ac, out, { start: t, length: 1.1, peak: 0.55, attack: 0.01, filter: "lowpass", from: 6000, to: 120, q: 0.6 });
    tone(ac, out, { type: "sine", freq: 80, freqEnd: 30, start: t, length: 1.0, peak: 0.4, attack: 0.01 });
    [523.3, 784, 1046.5, 1568].forEach((f, i) =>                                                 // C5 G5 C6 G6
      tone(ac, out, { type: "sine", freq: f, start: t + 0.15 + 0.05 * i, length: 0.9, peak: 0.07, attack: 0.1 }));
  },

  // 급팽창: 순식간에 부풀어요 → 음이 아래에서 위로 '휘익' 치솟아요
  inflation() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    tone(ac, out, { type: "triangle", freq: 120, freqEnd: 2400, start: t, length: 0.45, peak: 0.14, attack: 0.02 });
    noise(ac, out, { start: t, length: 0.6, peak: 0.25, attack: 0.05, from: 200, to: 5000, q: 1.5 });
    tone(ac, out, { type: "sine", freq: 2400, start: t + 0.42, length: 0.5, peak: 0.06 });
  },

  // 원자의 탄생: 작은 알갱이가 짝을 지어요 → '톡' '톡' 붙는 소리 + 맑은 음
  atoms() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    [0, 0.15, 0.3].forEach((d, i) =>
      tone(ac, out, { type: "sine", freq: 880 + 220 * i, start: t + d, length: 0.12, peak: 0.14 }));
    tone(ac, out, { type: "triangle", freq: 1318.5, start: t + 0.45, length: 0.6, peak: 0.1 });
  },

  // 우주 배경 복사: 빅뱅의 메아리 → '쏴아' 잡음 속에서 희미하게 울리는 메아리
  cmb() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    noise(ac, out, { start: t, length: 1.1, peak: 0.18, attack: 0.2, filter: "bandpass", from: 1800, to: 1800, q: 0.4 });
    [0, 0.25, 0.5].forEach((d, i) =>
      tone(ac, out, { type: "sine", freq: 440, start: t + d, length: 0.4, peak: 0.12 - 0.035 * i }));
  },

  // 첫 별과 은하: 어둠 속에 하나둘 켜지는 별 → 띄엄띄엄 켜지는 반짝임
  firststars() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    [[1760, 0], [2349, 0.22], [1976, 0.4], [2637, 0.55]].forEach(([f, d]) =>
      tone(ac, out, { type: "triangle", freq: f, start: t + d, length: 0.45, peak: 0.1 }));
    tone(ac, out, { type: "sine", freq: 220, start: t, length: 1.0, peak: 0.06, attack: 0.4 });
  },

  // 팽창하는 우주: 서로 멀어지는 은하 → 두 음이 위아래로 벌어져요
  expansion() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    tone(ac, out, { type: "sine", freq: 440, freqEnd: 880, start: t, length: 0.9, peak: 0.12, attack: 0.05 });
    tone(ac, out, { type: "sine", freq: 440, freqEnd: 220, start: t, length: 0.9, peak: 0.12, attack: 0.05 });
  },

  // 암흑 물질: 보이지 않는 무게 → 아주 낮게 웅웅 깔리는 소리
  darkmatter() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.6);
    wobbleTone(ac, out, { freq: 55, start: t, length: 1.1, peak: 0.35, attack: 0.3, rate: 2, depth: 3 });
    noise(ac, out, { start: t, length: 1.0, peak: 0.12, attack: 0.4, filter: "lowpass", from: 250, to: 150, q: 0.7 });
  },

  // 암흑 에너지: 밀어내는 힘 → 점점 빨라지며 바깥으로 퍼지는 '우웅'
  darkenergy() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    wobbleTone(ac, out, { type: "triangle", freq: 110, start: t, length: 1.0, peak: 0.14, attack: 0.2, rate: 10, depth: 6 });
    noise(ac, out, { start: t, length: 1.0, peak: 0.2, attack: 0.5, from: 300, to: 3000, q: 2 });
  },

  // 우주의 미래: 별이 하나둘 꺼져요 → 점점 느리고 낮게 사라지는 음
  future() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    [[659.3, 0], [523.3, 0.25], [392, 0.55], [261.6, 0.9]].forEach(([f, d], i) =>                // E5 C5 G4 C4
      tone(ac, out, { type: "sine", freq: f, start: t + d, length: 0.5, peak: 0.13 - 0.025 * i }));
  }
});

// ---------- 천체 관측 페이지 효과음 ----------
Object.assign(SFX, {
  // 망원경: 초점을 맞춰요 → '끼릭' 돌리는 소리 + 별빛이 또렷해지는 반짝임
  telescope() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    [0, 0.06, 0.12].forEach(d =>
      noise(ac, out, { start: t + d, length: 0.04, peak: 0.25, attack: 0.005, filter: "highpass", from: 3000, to: 3000, q: 1 }));
    tone(ac, out, { type: "sine", freq: 1400, freqEnd: 1760, start: t + 0.2, length: 0.4, peak: 0.1 });
    tone(ac, out, { type: "triangle", freq: 2637, start: t + 0.45, length: 0.6, peak: 0.1 });
  },

  // 맨눈 관측: 고요한 밤하늘 → 풀벌레처럼 잔잔한 소리 + 반짝 하나
  nakedeye() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.45);
    wobbleTone(ac, out, { freq: 4200, start: t, length: 0.8, peak: 0.03, attack: 0.1, rate: 30, depth: 200 });
    tone(ac, out, { type: "triangle", freq: 1568, start: t + 0.3, length: 0.6, peak: 0.12 });
  },

  // 쌍안경: 두 눈으로 → 똑같은 음 두 개가 '띵띵'
  binoculars() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    tone(ac, out, { type: "triangle", freq: 1046.5, start: t, length: 0.35, peak: 0.13 });
    tone(ac, out, { type: "triangle", freq: 1046.5, start: t + 0.14, length: 0.5, peak: 0.13 });
    tone(ac, out, { type: "sine", freq: 523.3, start: t, length: 0.7, peak: 0.06, attack: 0.1 });
  },

  // 굴절 망원경: 렌즈로 빛을 꺾어요 → 음이 꺾이며 내려갔다 올라가요
  refractor() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    tone(ac, out, { type: "sine", freq: 1200, freqEnd: 700, start: t, length: 0.3, peak: 0.12 });
    tone(ac, out, { type: "sine", freq: 700, freqEnd: 1400, start: t + 0.28, length: 0.45, peak: 0.12 });
  },

  // 반사 망원경: 거울로 빛을 튕겨요 → '팅' 하고 되돌아오는 메아리
  reflector() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    [0, 0.18, 0.36].forEach((d, i) =>
      tone(ac, out, { type: "triangle", freq: 1760, start: t + d, length: 0.3, peak: 0.14 - 0.04 * i }));
  },

  // 북두칠성과 북극성: 별을 이어 길을 찾아요 → 7개 음을 지나 높은 '띵'
  polaris() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.45);
    [523.3, 587.3, 659.3, 784, 880, 987.8, 1046.5].forEach((f, i) =>                              // 북두칠성 7음
      tone(ac, out, { type: "triangle", freq: f, start: t + 0.05 * i, length: 0.2, peak: 0.07 }));
    tone(ac, out, { type: "sine", freq: 2093, start: t + 0.45, length: 0.6, peak: 0.12 });         // 북극성
  },

  // 달의 모양 변화: 차오르고 기울어요 → 음이 커졌다 작아지는 부드러운 소리
  moonphase() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    tone(ac, out, { type: "sine", freq: 392, start: t, length: 1.0, peak: 0.16, attack: 0.5 });
    tone(ac, out, { type: "sine", freq: 587.3, start: t + 0.1, length: 0.9, peak: 0.08, attack: 0.45 });
  },

  // 행성 찾기: 별 사이를 옮겨 다녀요 → 통통 건너뛰는 소리
  planetwatch() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    [659.3, 880, 740, 987.8].forEach((f, i) =>
      tone(ac, out, { type: "sine", freq: f, start: t + 0.12 * i, length: 0.2, peak: 0.13 }));
  },

  // 유성우: 별똥별이 '쉬익' → 위에서 아래로 빠르게 긋는 소리 여러 번
  meteor() {
    const ac = getAudio(), t = ac.currentTime, out = makeMaster(ac, 0.5);
    [0, 0.25, 0.42].forEach((d, i) => {
      noise(ac, out, { start: t + d, length: 0.35, peak: 0.25, attack: 0.02, filter: "bandpass", from: 6000 - 800 * i, to: 800, q: 2 });
      tone(ac, out, { type: "sine", freq: 2400 - 300 * i, freqEnd: 900, start: t + d, length: 0.3, peak: 0.05 });
    });
  }
});

// ---------- 연결 ----------
function playSfx(el) {
  const fn = SFX[el.dataset.sfx];
  if (!fn) return;
  try { fn(); } catch (e) { /* 소리를 못 내는 환경이면 조용히 넘어가요 */ }

  // 빛 연출: 클래스를 뗐다 붙여서 매번 다시 재생
  el.classList.remove("sfx-pulse");
  void el.offsetWidth;
  el.classList.add("sfx-pulse");
}

document.querySelectorAll("[data-sfx]").forEach(el => {
  el.addEventListener("click", () => playSfx(el));
  el.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") playSfx(el);
  });
  el.addEventListener("animationend", e => {
    if (e.animationName.startsWith("sfx") && !e.pseudoElement) el.classList.remove("sfx-pulse");
  });
});
