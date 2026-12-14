// ============================================================================
// 翰林國中英語 App｜跨年級教材註冊中心 (Grade Registry)
// ============================================================================
// 【未來擴充新教材的 3 種方式】：
// 方式 1（App 介面直接新增）：在 App 內的「📚 年級與擴充」頁面，可直接點選「➕ 新增年級/學期」
//        或「➕ 新增單元 (Unit)」，或使用 AI 自動生成 / 匯入 JSON 教材包。
// 方式 2（新增獨立教材檔）：在 web/data/ 資料夾新增例如 `grade_7b_full.js`，
//        並在檔案內呼叫 `window.registerHanlinGrade({ id: "g7b", ... })` 即可自動載入或覆蓋。
// 方式 3（本機 JSON 自動同步）：透過桌面版執行時，於介面新增的任何年級與單元會自動同步存檔至
//        `user_curriculum_data.json`，永久保留不遺失。
// ============================================================================

(function () {
  window.HANLIN_GRADES = [];

  window.registerHanlinGrade = function (gradeObj) {
    if (!gradeObj || !gradeObj.id) return;
    const idx = window.HANLIN_GRADES.findIndex(g => g.id === gradeObj.id);
    if (idx >= 0) {
      window.HANLIN_GRADES[idx] = gradeObj;
    } else {
      window.HANLIN_GRADES.push(gradeObj);
    }
  };

  // 1. 註冊核心完整教材：7年級上 (翰林 i 英語 1上 - 產品編號 1020131)
  if (window.GRADE_7A_HANLIN) {
    window.registerHanlinGrade(window.GRADE_7A_HANLIN);
  }

  // 2. 註冊後續年級擴充框架：7年級下 (1下) ~ 9年級下 (3下)
  if (Array.isArray(window.GRADE_FUTURE_TEMPLATES)) {
    window.GRADE_FUTURE_TEMPLATES.forEach(g => window.registerHanlinGrade(g));
  }
})();
