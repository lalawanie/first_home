// =========================================
// 김요완 과학 탐구실 — 전환 네비게이션 바 (탭, 공통 기능)
// 탭 버튼을 누르면 data-target과 id가 같은 묶음(.tab-panel)만 보여요.
//   <nav class="tab-bar"><button role="tab" data-target="terrestrial">…</button></nav>
//   <section class="tab-panel" id="terrestrial" role="tabpanel">…</section>
// 주소 끝에 #묶음id 를 붙이면 그 탭으로 바로 열려요. (예: solar.html#jovian)
// =========================================

const tabs = document.querySelectorAll(".tab-bar [role='tab']");
const panels = document.querySelectorAll(".tab-panel[role='tabpanel']");

function showPanel(id) {
  tabs.forEach(tab => {
    const on = tab.dataset.target === id;
    tab.classList.toggle("active", on);
    tab.setAttribute("aria-selected", on);
  });
  panels.forEach(panel => {
    panel.hidden = panel.id !== id;
  });
}

tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    showPanel(tab.dataset.target);
    history.replaceState(null, "", "#" + tab.dataset.target);
  });
});

// 첫 화면: 주소의 #id와 맞는 탭, 없으면 첫 번째 탭
if (tabs.length) {
  const fromHash = location.hash.slice(1);
  const valid = [...tabs].some(t => t.dataset.target === fromHash);
  showPanel(valid ? fromHash : tabs[0].dataset.target);
}
