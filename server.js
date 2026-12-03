// =========================================
// 김요완 과학 탐구실 — 내 컴퓨터용 간단 서버
// 브라우저는 보안 때문에 파일을 더블클릭해서 열면 CSV를 읽지 못해요.
// 이 서버로 열면 data 폴더의 CSV 문제 파일을 읽을 수 있어요.
// 실행: 실행.bat 더블클릭 (또는 터미널에서 node server.js --open)
// 끄기: 검은 창을 닫거나 Ctrl + C
// =========================================

const http = require("http");
const fs = require("fs");
const path = require("path");
const { exec } = require("child_process");

const ROOT = __dirname;
const START_PORT = 8000;
const DATA_DIR = path.join(ROOT, "data");

// ---------- CSV → data/quiz-data.js 자동 만들기 ----------
// HTML 파일을 더블클릭해서 열면 브라우저가 CSV를 못 읽어요.
// 그래서 CSV 내용을 그대로 담은 JS 파일을 만들어 두면, 그때도 문제가 떠요.
// 서버가 켜질 때와 CSV가 바뀔 때마다 다시 만들어요.
function buildQuizData() {
  const csvs = {};
  for (const file of fs.readdirSync(DATA_DIR).sort()) {
    const m = file.match(/^quiz-(.+)\.csv$/);
    if (!m) continue;
    csvs[m[1]] = fs.readFileSync(path.join(DATA_DIR, file), "utf8").replace(/^﻿/, "");
  }
  const js =
    "// 자동으로 만든 파일이에요. 직접 고치지 말고 data 폴더의 CSV를 고쳐 주세요.\n" +
    "// (실행.bat을 켜면 CSV 내용으로 다시 만들어져요)\n" +
    "window.QUIZ_CSV = " + JSON.stringify(csvs, null, 2) + ";\n";
  fs.writeFileSync(path.join(DATA_DIR, "quiz-data.js"), js, "utf8");
  return Object.keys(csvs).length;
}

let rebuildTimer = null;
function watchQuizData() {
  try {
    fs.watch(DATA_DIR, (event, file) => {
      if (!file || !/^quiz-.+\.csv$/.test(file)) return;
      clearTimeout(rebuildTimer);
      rebuildTimer = setTimeout(() => {
        try { console.log(`  문제 파일이 바뀌어서 다시 만들었어요 (${buildQuizData()}개)`); }
        catch (e) { console.error("  quiz-data.js 만들기 실패:", e.message); }
      }, 300);
    });
  } catch (e) { /* 감시를 못 해도 서버는 계속 돌아가요 */ }
}

// node server.js --build : 서버는 켜지 않고 quiz-data.js만 만들어요
if (process.argv.includes("--build")) {
  console.log(`quiz-data.js를 만들었어요 (문제 파일 ${buildQuizData()}개)`);
  process.exit(0);
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

const server = http.createServer((req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    res.writeHead(400); return res.end("Bad request");
  }
  if (urlPath.endsWith("/")) urlPath += "index.html";

  // 과학 폴더 밖의 파일은 열지 않아요
  const filePath = path.normalize(path.join(ROOT, urlPath));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403); return res.end("Forbidden");
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("파일을 찾을 수 없어요: " + urlPath);
    }
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    res.end(data);
  });
});

function listen(port) {
  server.once("error", err => {
    if (err.code === "EADDRINUSE" && port < START_PORT + 20) listen(port + 1);
    else { console.error(err); process.exit(1); }
  });
  server.listen(port, "127.0.0.1", () => {
    const url = `http://localhost:${port}/`;
    console.log("");
    console.log("  김요완 과학 탐구실 홈페이지가 열렸어요: " + url);
    console.log("  CSV 문제를 고친 뒤에는 브라우저에서 새로고침(F5)만 하면 돼요.");
    console.log("  끄려면 이 창을 닫거나 Ctrl + C 를 누르세요.");
    console.log("");
    if (process.argv.includes("--open") && process.platform === "win32") {
      exec(`start "" "${url}"`);
    }
  });
}

try { console.log(`  문제 파일 ${buildQuizData()}개를 quiz-data.js로 묶었어요.`); }
catch (e) { console.error("  quiz-data.js 만들기 실패:", e.message); }
watchQuizData();
listen(START_PORT);
