// =========================================
// 김요완 과학 탐구실 — 태양계 3D (Three.js r147)
//
// 들어 있는 것
//   - 반짝이는 별 6천 개 + 은하수 띠 + 은은한 성운 배경
//   - 끓어오르는 태양 (셰이더) + 빛 번짐(블룸) 효과
//   - 행성 8개: 그림(텍스처)을 코드로 직접 그려요 (이미지 파일 없음)
//     실제 자전축 기울기, 공전 속도 비율, 지구 구름·대기, 토성·천왕성 고리, 달
//   - 소행성대 (작은 돌 1,800개)
//   - 천체를 누르면 카메라가 날아가 따라가고, 정보 창 + 문제 풀기 + 효과음
//   - 시간 속도·일시정지·궤도/이름 켜고 끄기·전체 보기
//
// 크기와 거리는 보기 좋게 줄였어요 (실제 비율과 달라요).
// =========================================

(function () {
  "use strict";

  const root = document.getElementById("space3d");
  const canvasBox = document.getElementById("space-canvas");
  const labelsBox = document.getElementById("space-labels");
  const loading = document.getElementById("space-loading");

  if (typeof THREE === "undefined" || !THREE.OrbitControls) {
    loading.querySelector("p").textContent =
      "Three.js를 불러오지 못했어요. 인터넷 연결을 확인한 뒤 새로고침해 주세요.";
    loading.classList.add("error");
    return;
  }

  // ---------- 천체 데이터 ----------
  const SUN = {
    key: "sun", quiz: "solar", name: "태양", en: "Sun", order: "STAR",
    radius: 8,
    desc: "태양계의 중심에 있는 별이에요. 태양계 전체 질량의 약 99.8%를 차지하고, 모든 행성이 태양의 중력에 붙잡혀 돌아요.",
    stats: [["지름", "약 139만 km"], ["표면 온도", "약 5,500℃"], ["나이", "약 46억 년"], ["지구와 거리", "약 1억 5천만 km"]],
    color: "#ffb35c"
  };

  const PLANETS = [
    { key: "mercury", name: "수성", en: "Mercury", au: 0.39, period: 88, rot: 1407.6, tilt: 0.03, size: 0.9, color: "#b5aea8",
      desc: "태양에서 가장 가깝고 가장 작은 행성이에요. 대기가 거의 없어 낮과 밤의 온도 차이가 아주 커요.",
      stats: [["지름", "약 4,880 km"], ["태양과 거리", "약 0.39 AU"], ["공전 주기", "약 88일"], ["자전 주기", "약 59일"], ["위성", "없음"]] },
    { key: "venus", name: "금성", en: "Venus", au: 0.72, period: 224.7, rot: 5832.5, tilt: 177.4, size: 1.5, color: "#e3bb76",
      desc: "두꺼운 이산화탄소 대기가 열을 가둬 태양계에서 가장 뜨거운 행성이에요. 다른 행성과 반대로 자전해요.",
      stats: [["지름", "약 12,100 km"], ["태양과 거리", "약 0.72 AU"], ["공전 주기", "약 225일"], ["자전 주기", "약 243일 (거꾸로)"], ["위성", "없음"]] },
    { key: "earth", name: "지구", en: "Earth", au: 1.0, period: 365.25, rot: 23.93, tilt: 23.4, size: 1.6, color: "#3b7fd1",
      desc: "액체 상태의 물과 생명이 있는 것으로 알려진 유일한 행성이에요. 자전축이 기울어 계절이 생겨요.",
      stats: [["지름", "약 12,740 km"], ["태양과 거리", "1 AU"], ["공전 주기", "약 365일"], ["자전 주기", "약 24시간"], ["위성", "1개 (달)"]] },
    { key: "mars", name: "화성", en: "Mars", au: 1.52, period: 687, rot: 24.6, tilt: 25.2, size: 1.1, color: "#d0603a",
      desc: "산화철 흙으로 덮인 붉은 행성이에요. 태양계에서 가장 높은 화산 올림푸스 산이 있어요.",
      stats: [["지름", "약 6,780 km"], ["태양과 거리", "약 1.52 AU"], ["공전 주기", "약 687일"], ["자전 주기", "약 24시간 37분"], ["위성", "2개"]] },
    { key: "jupiter", name: "목성", en: "Jupiter", au: 5.2, period: 4333, rot: 9.93, tilt: 3.1, size: 4.6, color: "#d9b38c",
      desc: "태양계에서 가장 큰 가스 행성이에요. 지구보다 큰 폭풍 '대적점'이 수백 년째 몰아치고 있어요.",
      stats: [["지름", "약 139,800 km"], ["태양과 거리", "약 5.2 AU"], ["공전 주기", "약 11.9년"], ["자전 주기", "약 10시간"], ["위성", "90개 이상"]] },
    { key: "saturn", name: "토성", en: "Saturn", au: 9.5, period: 10759, rot: 10.7, tilt: 26.7, size: 3.9, color: "#e8d3a0",
      desc: "얼음과 암석 조각으로 된 아름다운 고리를 가진 행성이에요. 밀도가 물보다 낮아요.",
      stats: [["지름", "약 116,500 km"], ["태양과 거리", "약 9.5 AU"], ["공전 주기", "약 29.5년"], ["자전 주기", "약 10시간 40분"], ["위성", "100개 이상"]] },
    { key: "uranus", name: "천왕성", en: "Uranus", au: 19.2, period: 30687, rot: 17.2, tilt: 97.8, size: 2.6, color: "#8fd8e0",
      desc: "자전축이 거의 옆으로 누워 있어 굴러가듯 태양을 도는 얼음 행성이에요. 희미한 고리도 있어요.",
      stats: [["지름", "약 50,700 km"], ["태양과 거리", "약 19.2 AU"], ["공전 주기", "약 84년"], ["자전 주기", "약 17시간"], ["위성", "27개 이상"]] },
    { key: "neptune", name: "해왕성", en: "Neptune", au: 30.1, period: 60190, rot: 16.1, tilt: 28.3, size: 2.5, color: "#3c5fd6",
      desc: "태양계 가장 바깥의 푸른 행성이에요. 시속 약 2,000km의 태양계에서 가장 강한 바람이 불어요.",
      stats: [["지름", "약 49,200 km"], ["태양과 거리", "약 30.1 AU"], ["공전 주기", "약 165년"], ["자전 주기", "약 16시간"], ["위성", "14개 이상"]] }
  ];

  // 보기 좋게 줄인 거리: 태양 반지름 8, 해왕성 약 183
  const orbitRadius = au => 14 + Math.pow(au, 0.6) * 22;
  const YEAR_SECONDS = 60;          // 1× 속도에서 지구가 한 바퀴 도는 데 60초
  const DAY_SECONDS = 6;            // 1× 속도에서 지구가 한 번 자전하는 데 6초
  const DEG = Math.PI / 180;

  // ---------- 코드로 그리는 무늬(노이즈) ----------
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeNoise3(seed) {
    const rnd = mulberry32(seed);
    const perm = new Uint8Array(512);
    const base = [];
    for (let i = 0; i < 256; i++) base.push(i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [base[i], base[j]] = [base[j], base[i]]; }
    for (let i = 0; i < 512; i++) perm[i] = base[i & 255];
    const val = new Float32Array(256);
    for (let i = 0; i < 256; i++) val[i] = rnd();
    const h = (x, y, z) => val[perm[perm[perm[x & 255] + (y & 255)] + (z & 255)]];
    const fade = t => t * t * (3 - 2 * t);
    const lerp = (a, b, t) => a + (b - a) * t;

    return function (x, y, z) {
      const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
      const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
      return lerp(
        lerp(lerp(h(xi, yi, zi), h(xi + 1, yi, zi), u), lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
        lerp(lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v),
        w);
    };
  }

  function fbm(n, x, y, z, oct = 5) {
    let s = 0, a = 0.5, f = 1, norm = 0;
    for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f, z * f); norm += a; a *= 0.5; f *= 2; }
    return s / norm;
  }

  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const clamp01 = t => Math.max(0, Math.min(1, t));
  const smooth = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };

  // 구 표면 좌표(sx, sy, sz)로 그려서 이음매 없는 텍스처를 만들어요
  function paintSphere(w, h, fn) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      const v = y / (h - 1);
      const lat = (0.5 - v) * Math.PI;
      const cl = Math.cos(lat), sy = Math.sin(lat);
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const th = u * Math.PI * 2;
        const col = fn(Math.cos(th) * cl, sy, Math.sin(th) * cl, u, v);
        const i = (y * w + x) * 4;
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = col[3] === undefined ? 255 : col[3];
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function toTexture(canvas) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }

  // 행성별 무늬
  const PAINTERS = {
    mercury(n) {
      const n2 = makeNoise3(91);
      return (x, y, z) => {
        const g = fbm(n, x * 4, y * 4, z * 4);
        const crater = fbm(n2, x * 14, y * 14, z * 14, 3);
        let c = mix(hex("#5d5853"), hex("#b9b2ab"), g);
        if (crater > 0.6) c = mix(c, hex("#3e3a37"), smooth(0.6, 0.7, crater) * 0.7);
        return c;
      };
    },
    venus(n) {
      return (x, y, z) => {
        const warp = fbm(n, x * 2, y * 2, z * 2, 3) * 2.2;
        const t = fbm(n, x * 1.5 + warp, y * 6, z * 1.5 + warp, 4);
        return mix(mix(hex("#a87b3e"), hex("#e3bb76"), smooth(0.3, 0.55, t)), hex("#f6e3b4"), smooth(0.55, 0.8, t));
      };
    },
    earth(n) {
      const n2 = makeNoise3(57);
      return (x, y, z) => {
        const e = fbm(n, x * 1.8, y * 1.8, z * 1.8, 6);
        const ay = Math.abs(y);
        let c;
        if (e > 0.52) {
          const t = (e - 0.52) / 0.48;
          const dry = fbm(n2, x * 3, y * 3, z * 3, 3);
          const desert = smooth(0.15, 0.35, ay) * (1 - smooth(0.4, 0.55, ay)) * smooth(0.45, 0.65, dry);
          c = mix(hex("#2f6b33"), hex("#7a6e3e"), clamp01(t * 2.2));
          c = mix(c, hex("#c9b27a"), desert);
          c = mix(c, hex("#d8d2c0"), smooth(0.35, 0.6, t));
        } else {
          c = mix(hex("#071d44"), hex("#1d5aa8"), smooth(0.35, 0.52, e));
        }
        return mix(c, hex("#f2f6fa"), smooth(0.86, 0.93, ay + fbm(n2, x * 6, y * 6, z * 6, 2) * 0.06));
      };
    },
    earthClouds(n) {
      return (x, y, z) => {
        const t = fbm(n, x * 3, y * 3, z * 3, 6);
        const a = smooth(0.5, 0.72, t) * 235;
        return [255, 255, 255, a];
      };
    },
    mars(n) {
      const n2 = makeNoise3(23);
      return (x, y, z) => {
        const t = fbm(n, x * 3, y * 3, z * 3);
        let c = mix(mix(hex("#7a2f17"), hex("#c1572d"), smooth(0.3, 0.55, t)), hex("#e09a64"), smooth(0.6, 0.8, t));
        const dark = fbm(n2, x * 2.2, y * 2.2, z * 2.2, 4);
        c = mix(c, hex("#4e2414"), smooth(0.55, 0.7, dark) * 0.6);
        return mix(c, hex("#f4efe8"), smooth(0.9, 0.95, Math.abs(y)));
      };
    },
    jupiter(n) {
      return (x, y, z, u, v) => {
        const turb = fbm(n, x * 3, y * 3, z * 3, 4);
        const t = y * 10 + turb * 1.6;
        const band = 0.5 + 0.5 * Math.sin(t * Math.PI);
        const band2 = 0.5 + 0.5 * Math.sin(t * 2.3 + 1.0);
        let c = mix(hex("#b8865a"), hex("#f3e2c4"), band);
        c = mix(c, hex("#8a5a3a"), smooth(0.75, 1, band2) * 0.35);
        // 대적점
        let du = u - 0.3; du -= Math.round(du);
        const dv = v - 0.62;
        const d = (du / 0.07) ** 2 + (dv / 0.035) ** 2;
        if (d < 1.4) c = mix(c, hex("#c0533a"), (1 - smooth(0.4, 1.4, d)) * (0.75 + turb * 0.3));
        return c;
      };
    },
    saturn(n) {
      return (x, y, z) => {
        const t = y * 8 + fbm(n, x * 2, y * 2, z * 2, 3) * 0.8;
        const band = 0.5 + 0.5 * Math.sin(t * Math.PI);
        return mix(mix(hex("#c9ad72"), hex("#f2e6c4"), band), hex("#d8bb7c"), 0.25);
      };
    },
    uranus(n) {
      return (x, y, z) => {
        const t = y * 4 + fbm(n, x * 2, y * 2, z * 2, 3) * 0.4;
        return mix(hex("#7cc8d4"), hex("#b6eef2"), 0.5 + 0.5 * Math.sin(t * Math.PI) * 0.5);
      };
    },
    neptune(n) {
      return (x, y, z, u, v) => {
        const t = y * 7 + fbm(n, x * 3, y * 3, z * 3, 4) * 1.2;
        let c = mix(hex("#24399a"), hex("#5f86ec"), 0.5 + 0.5 * Math.sin(t * Math.PI));
        let du = u - 0.6; du -= Math.round(du);
        const d = (du / 0.06) ** 2 + ((v - 0.6) / 0.03) ** 2;
        if (d < 1) c = mix(c, hex("#14205a"), 1 - d);
        return c;
      };
    }
  };

  // 고리 무늬 (가로 한 줄 = 안쪽 → 바깥쪽)
  function ringTexture(kind) {
    const w = 1024, h = 8;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    const n = makeNoise3(kind === "saturn" ? 7 : 13);
    const img = ctx.createImageData(w, h);
    for (let x = 0; x < w; x++) {
      const t = x / (w - 1);
      let a, col;
      if (kind === "saturn") {
        const fine = fbm(n, t * 60, 0.5, 0.5, 4);
        a = 0.25 + 0.65 * fine;
        a *= smooth(0.0, 0.08, t) * (1 - smooth(0.92, 1, t));
        if (t > 0.6 && t < 0.66) a *= 0.08;                 // 카시니 간극
        if (t < 0.2) a *= 0.45;                              // 안쪽 C 고리는 희미하게
        col = mix(hex("#9c8458"), hex("#efe0bb"), fine);
      } else {
        a = 0;
        [0.15, 0.32, 0.5, 0.62, 0.9].forEach(p => { a += Math.exp(-((t - p) ** 2) / 0.00008) * 0.55; });
        col = hex("#c7e6ec");
      }
      for (let y = 0; y < h; y++) {
        const i = (y * w + x) * 4;
        img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2];
        img.data[i + 3] = clamp01(a) * 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  // 부드러운 빛 덩어리 (태양 광채용)
  function glowTexture(inner, outer) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, inner);
    g.addColorStop(0.25, outer);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  // ---------- 셰이더 ----------
  const GLSL_NOISE = `
    float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float vnoise(vec3 x){
      vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
    }
    float fbm(vec3 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++){ v += a * vnoise(p); p *= 2.03; a *= 0.5; } return v; }
  `;

  function sunMaterial() {
    return new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: `
        varying vec3 vPos; varying vec3 vNormal;
        void main(){ vPos = position; vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: GLSL_NOISE + `
        uniform float time; varying vec3 vPos; varying vec3 vNormal;
        void main(){
          vec3 p = normalize(vPos) * 2.2;
          float n1 = fbm(p + vec3(time * 0.04, time * 0.02, 0.0));
          float n2 = fbm(p * 3.5 - vec3(0.0, time * 0.07, time * 0.05));
          float t = clamp(n1 * 0.65 + n2 * 0.45, 0.0, 1.0);
          vec3 col = mix(vec3(0.95, 0.32, 0.03), vec3(1.0, 0.72, 0.22), smoothstep(0.32, 0.55, t));
          col = mix(col, vec3(1.45, 1.25, 0.85), smoothstep(0.58, 0.82, t));
          float rim = pow(1.0 - max(dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0), 2.5);
          col += vec3(1.0, 0.45, 0.1) * rim * 0.8;
          gl_FragColor = vec4(col, 1.0);
        }`
    });
  }

  function atmosphere(radius, color, power, strength) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { glowColor: { value: new THREE.Color(color) }, power: { value: power }, strength: { value: strength } },
      vertexShader: `
        varying vec3 vNormal;
        void main(){ vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 glowColor; uniform float power; uniform float strength; varying vec3 vNormal;
        void main(){ float i = pow(max(0.0, 0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0))), power) * strength;
          gl_FragColor = vec4(glowColor * i, 1.0); }`,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false
    });
    return new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 48), mat);
  }

  function starMaterial() {
    return new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, pixelRatio: { value: renderer.getPixelRatio() } },
      vertexShader: `
        attribute float size; attribute float phase; attribute vec3 starColor;
        uniform float time; uniform float pixelRatio;
        varying vec3 vColor; varying float vTw;
        void main(){
          vColor = starColor;
          vTw = 0.6 + 0.4 * sin(time * (0.6 + phase * 1.8) + phase * 6.2831);
          gl_PointSize = size * pixelRatio;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        varying vec3 vColor; varying float vTw;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float a = pow(smoothstep(0.5, 0.0, d), 1.7);
          gl_FragColor = vec4(vColor * vTw, a * vTw);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
  }

  // ---------- 기본 장면 ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  canvasBox.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 6000);
  const HOME_POS = new THREE.Vector3(0, 115, 245);
  const HOME_TARGET = new THREE.Vector3(0, 0, 0);
  camera.position.copy(HOME_POS);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 2.5;
  controls.maxDistance = 750;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.9;
  controls.target.copy(HOME_TARGET);

  let composer = null, bloom = null;
  if (THREE.EffectComposer && THREE.RenderPass && THREE.UnrealBloomPass) {
    composer = new THREE.EffectComposer(renderer);
    composer.addPass(new THREE.RenderPass(scene, camera));
    bloom = new THREE.UnrealBloomPass(new THREE.Vector2(1, 1), 0.95, 0.55, 0.9);
    composer.addPass(bloom);
  }

  const bodies = [];      // 선택할 수 있는 천체 (태양 + 행성)
  const pickables = [];   // 클릭 판정용 메쉬
  const orbitLines = [];

  function build() {
    // 빛
    scene.add(new THREE.AmbientLight(0x404a66, 0.32));
    const sunLight = new THREE.PointLight(0xfff1dc, 1.35, 0, 0);
    scene.add(sunLight);

    buildBackground();
    buildSun();
    PLANETS.forEach((p, i) => buildPlanet(p, i));
    buildAsteroids();
  }

  // ---------- 배경: 성운 + 은하수 + 별 ----------
  let sky, starMats = [];
  function buildBackground() {
    sky = new THREE.Group();
    scene.add(sky);

    // 성운 (아주 은은하게)
    const n = makeNoise3(4242);
    const n2 = makeNoise3(777);
    const neb = paintSphere(1024, 512, (x, y, z) => {
      const a = fbm(n, x * 2.2, y * 2.2, z * 2.2, 5);
      const b = fbm(n2, x * 3, y * 3, z * 3, 4);
      const band = Math.exp(-((y - x * 0.35) ** 2) / 0.06);   // 은하수 쪽이 조금 더 밝게
      const purple = smooth(0.5, 0.78, a) * 0.55;
      const blue = smooth(0.52, 0.8, b) * 0.45;
      return [
        (40 * purple + 12 * blue + 18 * band * a) ,
        (16 * purple + 22 * blue + 15 * band * a),
        (60 * purple + 55 * blue + 24 * band * a)
      ];
    });
    const nebMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2400, 64, 32),
      new THREE.MeshBasicMaterial({ map: toTexture(neb), side: THREE.BackSide, depthWrite: false })
    );
    nebMesh.renderOrder = -3;
    sky.add(nebMesh);

    // 별 (흩어진 별 + 은하수 띠)
    const rnd = mulberry32(2026);
    const palette = [[1, 1, 1], [0.75, 0.85, 1], [1, 0.92, 0.78], [1, 0.8, 0.65], [0.85, 0.8, 1]];
    function addStars(count, radius, opts) {
      const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
      const size = new Float32Array(count), phase = new Float32Array(count);
      const up = new THREE.Vector3(0.35, 1, 0).normalize();
      const tmp = new THREE.Vector3();
      for (let i = 0; i < count; i++) {
        if (opts.band) {
          // 기울어진 띠 둘레 + 가우스 퍼짐
          const th = rnd() * Math.PI * 2;
          const spread = (rnd() + rnd() + rnd() - 1.5) * 0.22;
          tmp.set(Math.cos(th), spread, Math.sin(th)).normalize();
          tmp.applyAxisAngle(new THREE.Vector3(0, 0, 1), Math.atan2(up.x, up.y) * -1);
        } else {
          const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u);
          tmp.set(s * Math.cos(th), u, s * Math.sin(th));
        }
        const r = radius * (0.85 + rnd() * 0.3);
        pos[i * 3] = tmp.x * r; pos[i * 3 + 1] = tmp.y * r; pos[i * 3 + 2] = tmp.z * r;
        const c = palette[Math.floor(rnd() * palette.length)];
        const bright = opts.band ? 0.35 + rnd() * 0.45 : 0.5 + rnd() * 0.5;
        col[i * 3] = c[0] * bright; col[i * 3 + 1] = c[1] * bright; col[i * 3 + 2] = c[2] * bright;
        const big = rnd() < (opts.band ? 0.01 : 0.04);
        size[i] = big ? 3.2 + rnd() * 2.4 : opts.minSize + rnd() * opts.sizeRange;
        phase[i] = rnd();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("starColor", new THREE.BufferAttribute(col, 3));
      geo.setAttribute("size", new THREE.BufferAttribute(size, 1));
      geo.setAttribute("phase", new THREE.BufferAttribute(phase, 1));
      const mat = starMaterial();
      starMats.push(mat);
      const pts = new THREE.Points(geo, mat);
      pts.renderOrder = -2;
      sky.add(pts);
    }
    addStars(6000, 1600, { minSize: 1.0, sizeRange: 1.6 });
    addStars(9000, 1700, { band: true, minSize: 0.8, sizeRange: 1.2 });
  }

  // ---------- 태양 ----------
  let sunMat, sunGroup;
  function buildSun() {
    sunGroup = new THREE.Group();
    scene.add(sunGroup);
    sunMat = sunMaterial();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(SUN.radius, 96, 96), sunMat);
    sunGroup.add(mesh);

    const glow1 = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture("rgba(255,220,150,0.9)", "rgba(255,140,40,0.35)"),
      blending: THREE.AdditiveBlending, depthWrite: false, transparent: true
    }));
    glow1.scale.set(SUN.radius * 5.2, SUN.radius * 5.2, 1);
    const glow2 = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture("rgba(255,170,80,0.35)", "rgba(255,90,20,0.12)"),
      blending: THREE.AdditiveBlending, depthWrite: false, transparent: true
    }));
    glow2.scale.set(SUN.radius * 12, SUN.radius * 12, 1);
    sunGroup.add(glow1, glow2);

    const body = { ...SUN, group: sunGroup, mesh, radius: SUN.radius };
    mesh.userData.body = body;
    pickables.push(mesh);
    bodies.push(body);
  }

  // ---------- 행성 ----------
  function buildPlanet(p, index) {
    const r = orbitRadius(p.au);
    const orbitGroup = new THREE.Group();        // 공전 위치
    const tiltGroup = new THREE.Group();         // 자전축 기울기
    tiltGroup.rotation.z = p.tilt * DEG;
    orbitGroup.add(tiltGroup);
    scene.add(orbitGroup);

    const big = p.key === "earth" || p.key === "jupiter";
    const tex = toTexture(paintSphere(big ? 1024 : 512, big ? 512 : 256, PAINTERS[p.key](makeNoise3(100 + index * 17))));
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(p.size, 64, 64),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 })
    );
    tiltGroup.add(mesh);

    // 클릭하기 쉽게 보이지 않는 큰 공
    const hit = new THREE.Mesh(new THREE.SphereGeometry(Math.max(p.size * 1.7, 2.4), 12, 12),
      new THREE.MeshBasicMaterial({ visible: false }));
    orbitGroup.add(hit);

    let clouds = null;
    if (p.key === "earth") {
      clouds = new THREE.Mesh(
        new THREE.SphereGeometry(p.size * 1.02, 64, 64),
        new THREE.MeshStandardMaterial({
          map: toTexture(paintSphere(1024, 512, PAINTERS.earthClouds(makeNoise3(321)))),
          transparent: true, depthWrite: false, roughness: 1
        })
      );
      tiltGroup.add(clouds);
      orbitGroup.add(atmosphere(p.size * 1.12, "#5aa0ff", 2.6, 0.75));
      buildMoon(orbitGroup, p.size);
    }
    if (p.key === "venus")   orbitGroup.add(atmosphere(p.size * 1.1, "#ffd28a", 3.0, 0.5));
    if (p.key === "uranus")  orbitGroup.add(atmosphere(p.size * 1.1, "#a8f0ff", 3.0, 0.45));
    if (p.key === "neptune") orbitGroup.add(atmosphere(p.size * 1.1, "#6f95ff", 3.0, 0.5));
    if (p.key === "mars")    orbitGroup.add(atmosphere(p.size * 1.08, "#ff9a6a", 3.4, 0.3));

    if (p.key === "saturn" || p.key === "uranus") {
      const inner = p.size * (p.key === "saturn" ? 1.25 : 1.5);
      const outer = p.size * (p.key === "saturn" ? 2.35 : 2.0);
      const geo = new THREE.RingGeometry(inner, outer, 160, 1);
      const posAttr = geo.attributes.position, uv = geo.attributes.uv, v3 = new THREE.Vector3();
      for (let i = 0; i < posAttr.count; i++) {
        v3.fromBufferAttribute(posAttr, i);
        uv.setXY(i, (v3.length() - inner) / (outer - inner), 0.5);
      }
      const ring = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        map: toTexture(ringTexture(p.key)), transparent: true, side: THREE.DoubleSide,
        depthWrite: false, roughness: 1, metalness: 0
      }));
      ring.rotation.x = -Math.PI / 2;
      tiltGroup.add(ring);
    }

    // 궤도 선
    const pts = [];
    for (let i = 0; i <= 256; i++) {
      const a = (i / 256) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * r, 0, -Math.sin(a) * r));
    }
    const orbit = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x9fb4ff, transparent: true, opacity: 0.16, depthWrite: false })
    );
    scene.add(orbit);
    orbitLines.push(orbit);

    const body = {
      ...p, quiz: p.key, order: `PLANET ${index + 1}`,
      group: orbitGroup, mesh, clouds, orbit, radius: p.size, orbitR: r,
      angle: mulberry32(index + 5)() * Math.PI * 2,
      orbitSpeed: (Math.PI * 2) / ((p.period / 365.25) * YEAR_SECONDS),
      spinSpeed: (Math.PI * 2) / ((p.rot / 24) * DAY_SECONDS)
    };
    mesh.userData.body = body;
    hit.userData.body = body;
    pickables.push(hit);
    bodies.push(body);
  }

  let moon = null;
  function buildMoon(parent, planetSize) {
    const tex = toTexture(paintSphere(256, 128, PAINTERS.mercury(makeNoise3(999))));
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 32),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
    const pivot = new THREE.Group();
    pivot.rotation.z = 5.1 * DEG;
    pivot.add(mesh);
    mesh.position.set(planetSize * 2.3, 0, 0);
    parent.add(pivot);
    moon = { pivot, speed: (Math.PI * 2) / ((27.3 / 365.25) * YEAR_SECONDS) };
  }

  // ---------- 소행성대 ----------
  let belt = null;
  function buildAsteroids() {
    const count = 1800;
    const geo = new THREE.IcosahedronGeometry(0.16, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0x8a7f72, roughness: 1, flatShading: true });
    belt = new THREE.InstancedMesh(geo, mat, count);
    const rnd = mulberry32(88);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3(), e = new THREE.Euler();
    const rIn = orbitRadius(2.15), rOut = orbitRadius(3.3);
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2;
      const r = rIn + (rOut - rIn) * Math.pow(rnd(), 0.8);
      pos.set(Math.cos(a) * r, (rnd() - 0.5) * 1.6, -Math.sin(a) * r);
      e.set(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28);
      q.setFromEuler(e);
      const k = 0.35 + Math.pow(rnd(), 3) * 1.6;
      s.set(k * (0.7 + rnd() * 0.6), k * (0.7 + rnd() * 0.6), k);
      m.compose(pos, q, s);
      belt.setMatrixAt(i, m);
    }
    scene.add(belt);
  }

  // ---------- 이름표 ----------
  const labels = new Map();
  function buildLabels() {
    bodies.forEach(b => {
      const el = document.createElement("button");
      el.className = "planet-label";
      el.type = "button";
      el.innerHTML = `<i style="background:${b.color}"></i><span></span>`;
      el.querySelector("span").textContent = b.name;
      el.addEventListener("click", () => focusOn(b));
      labelsBox.appendChild(el);
      labels.set(b, el);
    });
  }

  // ---------- 바로가기 칩 ----------
  const chips = new Map();
  function buildChips() {
    const box = document.getElementById("space-chips");
    bodies.forEach(b => {
      const el = document.createElement("button");
      el.className = "space-chip";
      el.type = "button";
      el.innerHTML = `<i style="background:${b.color}"></i><span></span>`;
      el.querySelector("span").textContent = b.name;
      el.addEventListener("click", () => focusOn(b));
      box.appendChild(el);
      chips.set(b, el);
    });
  }

  // ---------- 정보 창 ----------
  const panel = document.getElementById("space-panel");
  const quizBtn = document.getElementById("panel-quiz");
  function openPanel(b) {
    document.getElementById("panel-order").textContent = b.order;
    document.getElementById("panel-name").textContent = b.name;
    document.getElementById("panel-en").textContent = b.en;
    document.getElementById("panel-desc").textContent = b.desc;
    const dl = document.getElementById("panel-stats");
    dl.innerHTML = "";
    b.stats.forEach(([k, v]) => {
      const dt = document.createElement("dt"); dt.textContent = k;
      const dd = document.createElement("dd"); dd.textContent = v;
      dl.append(dt, dd);
    });
    quizBtn.dataset.quiz = b.quiz;
    quizBtn.dataset.title = b.key === "sun" ? "태양계 퀴즈" : `${b.name} 퀴즈`;
    quizBtn.textContent = b.key === "sun" ? "🧩 태양계 문제 풀기" : `🧩 ${b.name} 문제 풀기`;
    panel.hidden = false;
    panel.classList.remove("show");
    void panel.offsetWidth;
    panel.classList.add("show");
  }
  function closePanel() { panel.hidden = true; }

  // ---------- 카메라 이동 ----------
  let selected = null;
  let flight = null;               // 날아가는 중인 카메라 정보
  const lastFollow = new THREE.Vector3();
  const tmpV = new THREE.Vector3();

  function worldPos(b, out) { return b.group.getWorldPosition(out); }

  function focusOn(b) {
    selected = b;
    const wp = worldPos(b, new THREE.Vector3());
    const dir = camera.position.clone().sub(controls.target);
    if (dir.lengthSq() < 0.001) dir.set(0, 0.4, 1);
    dir.normalize();
    dir.y = Math.max(dir.y, 0.25);
    dir.normalize();
    const dist = b.key === "sun" ? 38 : b.radius * 5.5 + 5;
    flight = {
      fromPos: camera.position.clone(), fromTarget: controls.target.clone(),
      offset: dir.multiplyScalar(dist), body: b, t: 0, dur: 1.6
    };
    controls.enabled = false;
    orbitLines.forEach(l => (l.material.opacity = 0.16));
    if (b.orbit) b.orbit.material.opacity = 0.55;
    chips.forEach((el, key) => el.classList.toggle("active", key === b));
    labels.forEach((el, key) => el.classList.toggle("active", key === b));
    openPanel(b);
    if (typeof SFX !== "undefined" && SFX[b.key]) { try { SFX[b.key](); } catch (e) { /* 소리 없이 진행 */ } }
  }

  function goHome() {
    selected = null;
    flight = { fromPos: camera.position.clone(), fromTarget: controls.target.clone(), home: true, t: 0, dur: 1.6 };
    controls.enabled = false;
    orbitLines.forEach(l => (l.material.opacity = 0.16));
    chips.forEach(el => el.classList.remove("active"));
    labels.forEach(el => el.classList.remove("active"));
    closePanel();
  }

  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function updateCamera(dt) {
    if (flight) {
      flight.t = Math.min(1, flight.t + dt / flight.dur);
      const k = ease(flight.t);
      let toTarget, toPos;
      if (flight.home) { toTarget = HOME_TARGET; toPos = HOME_POS; }
      else {
        toTarget = worldPos(flight.body, tmpV).clone();
        toPos = toTarget.clone().add(flight.offset);
      }
      controls.target.lerpVectors(flight.fromTarget, toTarget, k);
      camera.position.lerpVectors(flight.fromPos, toPos, k);
      if (flight.t >= 1) {
        if (!flight.home) worldPos(flight.body, lastFollow);
        flight = null;
        controls.enabled = true;
      }
    } else if (selected) {
      // 선택한 천체를 따라가요 (사용자가 돌려 본 각도는 그대로)
      const now = worldPos(selected, tmpV);
      const delta = now.clone().sub(lastFollow);
      camera.position.add(delta);
      controls.target.add(delta);
      lastFollow.copy(now);
    }
  }

  // ---------- 클릭·마우스 올리기 ----------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0, downY = 0, hovered = null;

  function pick(ev) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(pickables, false)[0];
    return hit ? hit.object.userData.body : null;
  }

  renderer.domElement.addEventListener("pointerdown", ev => { downX = ev.clientX; downY = ev.clientY; });
  renderer.domElement.addEventListener("pointerup", ev => {
    if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 5 || ev.button !== 0) return;
    const b = pick(ev);
    if (b) focusOn(b);
  });
  renderer.domElement.addEventListener("pointermove", ev => {
    if (ev.buttons) return;
    const b = pick(ev);
    if (b !== hovered) {
      if (hovered && labels.get(hovered)) labels.get(hovered).classList.remove("hover");
      hovered = b;
      if (b && labels.get(b)) labels.get(b).classList.add("hover");
      renderer.domElement.style.cursor = b ? "pointer" : "";
    }
  });

  // ---------- 아래 조절 막대 ----------
  let paused = false;
  let timeScale = 1;
  let elapsedDays = 0;
  let showLabels = true;

  const btnPlay = document.getElementById("btn-play");
  btnPlay.addEventListener("click", () => {
    paused = !paused;
    btnPlay.textContent = paused ? "▶ 재생" : "⏸ 일시정지";
    btnPlay.setAttribute("aria-pressed", paused);
  });

  const speed = document.getElementById("speed");
  const speedOut = document.getElementById("speed-out");
  speed.addEventListener("input", () => {
    timeScale = Math.pow(10, Number(speed.value));
    speedOut.textContent = (timeScale < 1 ? timeScale.toFixed(1) : timeScale < 10 ? timeScale.toFixed(1) : Math.round(timeScale)) + "×";
  });

  const btnOrbits = document.getElementById("btn-orbits");
  btnOrbits.addEventListener("click", () => {
    const on = !btnOrbits.classList.contains("active");
    btnOrbits.classList.toggle("active", on);
    btnOrbits.setAttribute("aria-pressed", on);
    orbitLines.forEach(l => (l.visible = on));
  });

  const btnLabels = document.getElementById("btn-labels");
  btnLabels.addEventListener("click", () => {
    showLabels = !btnLabels.classList.contains("active");
    btnLabels.classList.toggle("active", showLabels);
    btnLabels.setAttribute("aria-pressed", showLabels);
    labelsBox.hidden = !showLabels;
  });

  document.getElementById("btn-overview").addEventListener("click", goHome);
  document.getElementById("panel-close").addEventListener("click", goHome);

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !document.querySelector("dialog[open]") && selected) goHome();
  });

  const daysEl = document.getElementById("space-days");
  function updateDays() {
    const d = Math.floor(elapsedDays);
    const y = Math.floor(d / 365), r = d % 365;
    daysEl.textContent = "🗓 " + (y ? `${y}년 ${r}일` : `${r}일`) + " 지남";
  }

  // ---------- 크기 맞추기 ----------
  function resize() {
    const w = canvasBox.clientWidth, h = canvasBox.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (composer) {
      composer.setSize(w, h);
      composer.setPixelRatio && composer.setPixelRatio(renderer.getPixelRatio());
    }
    if (bloom) bloom.resolution.set(w, h);
  }
  new ResizeObserver(resize).observe(canvasBox);

  // ---------- 매 장면 그리기 ----------
  const clock = new THREE.Clock();
  let time = 0;
  const proj = new THREE.Vector3();

  function updateLabels() {
    if (!showLabels) return;
    const w = canvasBox.clientWidth, h = canvasBox.clientHeight;
    labels.forEach((el, b) => {
      worldPos(b, proj);
      proj.y += b.radius * 1.25;
      proj.project(camera);
      const visible = proj.z < 1 && proj.z > -1 && Math.abs(proj.x) < 1.1 && Math.abs(proj.y) < 1.1;
      el.style.display = visible ? "" : "none";
      if (visible) {
        el.style.transform = `translate(${(proj.x * 0.5 + 0.5) * w}px, ${(-proj.y * 0.5 + 0.5) * h}px) translate(-50%, -100%)`;
      }
    });
  }

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.1);
    time += dt;
    const sim = paused ? 0 : dt * timeScale;

    sunMat.uniforms.time.value = time;
    starMats.forEach(m => (m.uniforms.time.value = time));
    sunGroup.rotation.y += sim * 0.05;

    bodies.forEach(b => {
      if (b.key === "sun") return;
      b.angle += b.orbitSpeed * sim;
      b.group.position.set(Math.cos(b.angle) * b.orbitR, 0, -Math.sin(b.angle) * b.orbitR);
      b.mesh.rotation.y += b.spinSpeed * sim;
      if (b.clouds) b.clouds.rotation.y += b.spinSpeed * sim * 1.15;
    });
    if (moon) moon.pivot.rotation.y += moon.speed * sim;
    if (belt) belt.rotation.y += ((Math.PI * 2) / (4.6 * YEAR_SECONDS)) * sim;

    elapsedDays += sim * (365.25 / YEAR_SECONDS);

    updateCamera(dt);
    controls.update();
    sky.position.copy(camera.position);   // 별은 언제나 멀리 있어요

    if (composer) composer.render(); else renderer.render(scene, camera);
    updateLabels();
  }

  setInterval(updateDays, 250);

  // ---------- 시작 ----------
  // 텍스처를 그리는 동안 '만드는 중' 글자가 먼저 보이도록 살짝 늦게 시작해요
  setTimeout(() => {
    try {
      build();
      buildLabels();
      buildChips();
      resize();
      animate();
      loading.classList.add("done");
      setTimeout(() => (loading.hidden = true), 700);
    } catch (e) {
      console.error(e);
      loading.querySelector("p").textContent = "3D 장면을 만드는 중에 문제가 생겼어요. 새로고침해 주세요.";
      loading.classList.add("error");
    }
  }, 60);
})();
