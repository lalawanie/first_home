// =========================================
// 김요완 과학 탐구실 — 가운데 팝업 (공통 기능)
// 사용법: 누를 요소에 data-modal="팝업 id"를 붙이면 그 팝업이 열려요.
//         팝업 안에서 data-close가 붙은 버튼을 누르면 닫혀요.
// 바깥(어두운 배경)을 누르거나 Esc 키를 눌러도 닫혀요.
// =========================================

document.querySelectorAll("[data-modal]").forEach(trigger => {
  const modal = document.getElementById(trigger.dataset.modal);
  if (!modal) return;

  const show = () => {
    if (modal.open) return;
    // 카드의 data-title이 있으면 팝업 제목으로 써요
    const title = modal.querySelector(".modal-head .section-title");
    if (title && trigger.dataset.title) title.textContent = trigger.dataset.title;
    modal.showModal();

    // 퀴즈 팝업이면 카드의 data-quiz 이름으로 CSV 문제를 읽어 처음부터 그려요
    // (예: data-quiz="venus" → data/quiz-venus.csv)
    if (modal.querySelector("#quiz-list") && trigger.dataset.quiz && typeof openQuiz === "function") {
      openQuiz(trigger.dataset.quiz);
    }
  };

  // 효과음(data-sfx)이 있는 카드는 빛 연출이 보이도록 잠깐(0.45초) 기다렸다가 열어요
  let pending = false;
  const open = () => {
    if (!trigger.dataset.sfx) return show();
    if (pending) return;
    pending = true;
    setTimeout(() => { pending = false; show(); }, 450);
  };

  trigger.addEventListener("click", open);
  trigger.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    }
  });
});

document.querySelectorAll("dialog.modal").forEach(modal => {
  modal.querySelectorAll("[data-close]").forEach(btn => {
    btn.addEventListener("click", () => modal.close());
  });
  // 어두운 배경(팝업 바깥)을 누르면 닫기
  modal.addEventListener("click", e => {
    if (e.target === modal) modal.close();
  });
});
