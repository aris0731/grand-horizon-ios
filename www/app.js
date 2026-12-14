// ============================================================================
// 翰林 i 英語・國中學習大師｜核心應用程式邏輯 (app.js) - 清新明亮護眼淺色版
// 支援：7年級上冊完整10單元 (290+課本單字與課文逐字原文) + 7下~9下跨年級擴充架構
// ============================================================================

(function () {
  const STORAGE_KEY = "HANLIN_I_ENGLISH_APP_STATE_V1";

  const defaultState = {
    currentGradeId: "g7a",
    currentUnitId: "g7a_u1",
    currentTab: "vocab",       // 'vocab' | 'grammar' | 'dialogue' | 'quiz' | 'manage'
    vocabSubMode: "flashcard", // 'flashcard' | 'list' | 'spelling' | 'abc'
    vocabFilter: "all",        // 'all' | 'unmastered' | 'mastered' | 'starred'
    vocabSearch: "",
    flashcardIndex: 0,
    flashcardFlipped: false,
    speechRate: 0.92,
    hideDialogueZh: false,
    quizMode: "all",           // 'all' | 'unscramble' | 'listening' | 'mistakes'
    quizCount: 10,
    masteredVocab: {},
    starredVocab: {},
    unitScores: {},
    mistakeIds: [],
    customGrades: [],
    customUnits: {},
    customItems: {
      vocab: {},
      grammar: {},
      dialogues: {},
      quizzes: {}
    },
    aiConfig: {
      provider: "gemini",
      apiKey: "",
      model: "gemini-2.5-flash"
    }
  };

  let state = loadState();
  let activeQuiz = null;
  let activeSpelling = null;
  let autoPlayTimer = null;
  let isAutoPlaying = false;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(defaultState));
      const parsed = JSON.parse(raw);
      return Object.assign({}, defaultState, parsed, {
        customItems: Object.assign({}, defaultState.customItems, parsed.customItems || {}),
        aiConfig: Object.assign({}, defaultState.aiConfig, parsed.aiConfig || {})
      });
    } catch (e) {
      return JSON.parse(JSON.stringify(defaultState));
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      fetch("/api/save-user-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customGrades: state.customGrades,
          customUnits: state.customUnits,
          customItems: state.customItems,
          masteredVocab: state.masteredVocab,
          starredVocab: state.starredVocab,
          unitScores: state.unitScores
        })
      }).catch(() => {});
    } catch (e) {
      console.error("Save state error:", e);
    }
  }

  function getAllGrades() {
    const baseGrades = (window.HANLIN_GRADES || []).map(g => {
      const extraUnits = (state.customUnits && state.customUnits[g.id]) || [];
      return Object.assign({}, g, {
        units: [...(g.units || []), ...extraUnits]
      });
    });
    const userGrades = (state.customGrades || []).map(g => {
      const extraUnits = (state.customUnits && state.customUnits[g.id]) || [];
      return Object.assign({}, g, {
        units: [...(g.units || []), ...extraUnits]
      });
    });
    return [...baseGrades, ...userGrades];
  }

  function getCurrentGrade() {
    const grades = getAllGrades();
    let g = grades.find(item => item.id === state.currentGradeId);
    if (!g) {
      g = grades[0];
      if (g) state.currentGradeId = g.id;
    }
    return g;
  }

  function getCurrentUnit() {
    const grade = getCurrentGrade();
    if (!grade || !grade.units || grade.units.length === 0) return null;
    let u = grade.units.find(item => item.id === state.currentUnitId);
    if (!u) {
      u = grade.units[0];
      state.currentUnitId = u.id;
    }
    const uid = u.id;
    const cVocab = (state.customItems.vocab && state.customItems.vocab[uid]) || [];
    const cGrammar = (state.customItems.grammar && state.customItems.grammar[uid]) || [];
    const cDialogues = (state.customItems.dialogues && state.customItems.dialogues[uid]) || [];
    const cQuizzes = (state.customItems.quizzes && state.customItems.quizzes[uid]) || [];
    return Object.assign({}, u, {
      vocab: [...(u.vocab || []), ...cVocab],
      grammar: [...(u.grammar || []), ...cGrammar],
      dialogues: [...(u.dialogues || []), ...cDialogues],
      quizzes: [...(u.quizzes || []), ...cQuizzes]
    });
  }

  // 語音合成 (TTS)
  window.speakText = function (text, rateOverride) {
    if (!("speechSynthesis" in window)) {
      alert("您的瀏覽器不支援語音發音功能。");
      return;
    }
    window.speechSynthesis.cancel();
    let clean = String(text)
      .replace(/（.*?）/g, "")
      .replace(/\(.*?\)/g, "")
      .replace(/\/.*?\//g, "")
      .replace(/______/g, " blank ")
      .trim();

    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = "en-US";
    utter.rate = rateOverride || state.speechRate || 0.92;

    const voices = window.speechSynthesis.getVoices();
    const enVoice =
      voices.find(v => v.lang === "en-US" && (v.name.includes("Natural") || v.name.includes("Google") || v.name.includes("Samantha"))) ||
      voices.find(v => v.lang.toLowerCase().startsWith("en"));
    if (enVoice) utter.voice = enVoice;
    window.speechSynthesis.speak(utter);
  };

  window.stopAutoPlay = function () {
    isAutoPlaying = false;
    if (autoPlayTimer) {
      clearTimeout(autoPlayTimer);
      autoPlayTimer = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  window.toggleSpeechRate = function () {
    state.speechRate = state.speechRate < 0.85 ? 0.95 : 0.72;
    saveState();
    renderBanner();
  };

  window.selectGrade = function (gradeId) {
    window.stopAutoPlay();
    state.currentGradeId = gradeId;
    const g = getCurrentGrade();
    if (g && g.units && g.units.length > 0) {
      state.currentUnitId = g.units[0].id;
    }
    state.flashcardIndex = 0;
    state.flashcardFlipped = false;
    activeQuiz = null;
    activeSpelling = null;
    saveState();
    renderAll();
  };

  window.selectUnit = function (unitId) {
    window.stopAutoPlay();
    state.currentUnitId = unitId;
    state.flashcardIndex = 0;
    state.flashcardFlipped = false;
    activeQuiz = null;
    activeSpelling = null;
    saveState();
    renderAll();
  };

  window.switchTab = function (tab) {
    window.stopAutoPlay();
    state.currentTab = tab;
    saveState();
    renderAll();
  };

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeJsStr(str) {
    return String(str || "")
      .replace(/\\/g, "\\\\")
      .replace(/'/g, "\\'")
      .replace(/"/g, '\\"')
      .replace(/\n/g, " ");
  }

  function renderAll() {
    renderGradeSwitcher();
    renderUnitBar();
    renderBanner();
    renderMainView();
    renderBottomNav();
  }

  function renderGradeSwitcher() {
    const el = document.getElementById("grade-switcher");
    if (!el) return;
    const grades = getAllGrades();
    el.innerHTML =
      grades
        .map(g => {
          const isActive = g.id === state.currentGradeId;
          const unitCount = (g.units || []).length;
          return `<button class="grade-btn ${isActive ? "active" : ""}" onclick="selectGrade('${escapeJsStr(g.id)}')" title="${escapeHtml(g.title)} (${unitCount} 個單元)">
            ${escapeHtml(g.code)}
          </button>`;
        })
        .join("") +
      `<button class="grade-btn add-grade-btn" onclick="switchTab('manage')" title="新增後續年級或擴充新單元">➕ 擴充年級</button>`;
  }

  function renderUnitBar() {
    const el = document.getElementById("unit-bar");
    if (!el) return;
    const grade = getCurrentGrade();
    if (!grade || !grade.units) {
      el.innerHTML = "";
      return;
    }

    el.innerHTML =
      grade.units
        .map(u => {
          const isActive = u.id === state.currentUnitId;
          const cVocab = (state.customItems.vocab && state.customItems.vocab[u.id]) || [];
          const allV = [...(u.vocab || []), ...cVocab];
          const masteredCount = allV.filter(v => state.masteredVocab[v.id]).length;
          const pct = allV.length ? Math.round((masteredCount / allV.length) * 100) : 0;
          return `
            <button class="level-pill ${isActive ? "active" : ""}" onclick="selectUnit('${escapeJsStr(u.id)}')">
              <div class="level-pill-top">
                <span style="color:${u.badgeColor || "#ea580c"};">${escapeHtml(u.code)} (${allV.length}詞)</span>
                <span style="font-size:0.72rem;color:#059669;font-weight:800;">${pct}%</span>
              </div>
              <div class="level-pill-title">${escapeHtml(u.title)}</div>
            </button>
          `;
        })
        .join("") +
      `<button class="level-pill" style="border-style:dashed;min-width:110px;justify-content:center;align-items:center;background:#fff7ed;border-color:#fb923c;" onclick="switchTab('manage')">
        <span style="color:#c2410c;font-weight:800;font-size:0.84rem;">➕ 新增單元</span>
      </button>`;
  }

  function renderBanner() {
    const el = document.getElementById("unit-banner");
    if (!el) return;
    const grade = getCurrentGrade();
    const unit = getCurrentUnit();
    if (!grade || !unit) {
      el.innerHTML = `<div>此年級尚無單元，請前往「📚 年級與擴充」新增單元。</div>`;
      return;
    }

    const totalVocab = unit.vocab.length;
    const masteredCount = unit.vocab.filter(v => state.masteredVocab[v.id]).length;
    const pct = totalVocab ? Math.round((masteredCount / totalVocab) * 100) : 0;
    const scoreRecord = state.unitScores[unit.id];
    const scoreText = scoreRecord
      ? `🏆 最佳測驗：${scoreRecord.bestScore}/${scoreRecord.total} (${Math.round((scoreRecord.bestScore / scoreRecord.total) * 100)}分)`
      : `🏆 尚未進行段考測驗`;
    const speedLabel = state.speechRate < 0.85 ? "🐢 慢速跟讀 (0.72x)" : "🔊 正常語速 (0.95x)";

    el.innerHTML = `
      <div class="banner-top">
        <div>
          <div style="margin-bottom:6px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="badge-tag" style="background:${grade.badgeColor || "#ea580c"};">${escapeHtml(grade.code)}</span>
            <span class="badge-tag" style="background:${unit.badgeColor || "#f97316"};">${escapeHtml(unit.code)}</span>
            <span style="font-size:0.84rem;font-weight:700;color:#475569;">課本單字與片語 ${totalVocab} 詞 ‧ 文法 ${unit.grammar.length} 重點 ‧ 課文對話與閱讀 ${unit.dialogues.length} 篇</span>
          </div>
          <h2 style="font-size:1.32rem;font-weight:900;color:#0f172a;margin-bottom:4px;">${escapeHtml(unit.title)}</h2>
          <p style="font-size:0.88rem;color:#475569;">${escapeHtml(unit.subtitle || "")}</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <button class="icon-btn" onclick="toggleSpeechRate()" title="切換英語發音速度">${speedLabel}</button>
          <span style="font-size:0.84rem;font-weight:800;color:#b45309;background:#fffbeb;padding:6px 12px;border-radius:10px;border:1px solid #fcd34d;">
            ${scoreText}
          </span>
        </div>
      </div>
      <div class="progress-row">
        <span style="font-size:0.84rem;font-weight:800;color:#059669;">本課單字熟記度：${masteredCount} / ${totalVocab} (${pct}%)</span>
        <div class="progress-track">
          <div class="progress-fill" style="width:${pct}%;"></div>
        </div>
        ${state.mistakeIds.length > 0 ? `<button class="icon-btn" style="font-size:0.78rem;color:#b91c1c;background:#fef2f2;border-color:#fca5a5;" onclick="openMistakeQuiz()">📕 錯題本 (${state.mistakeIds.length} 題待複習)</button>` : ""}
      </div>
    `;
  }

  function renderBottomNav() {
    document.querySelectorAll(".nav-tab").forEach(btn => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === state.currentTab);
    });
  }

  function renderMainView() {
    const container = document.getElementById("main-view");
    const unit = getCurrentUnit();
    if (!container) return;
    if (!unit && state.currentTab !== "manage") {
      renderManageView(container, getCurrentGrade(), null);
      return;
    }

    if (state.currentTab === "vocab") {
      renderVocabView(container, unit);
    } else if (state.currentTab === "grammar") {
      renderGrammarView(container, unit);
    } else if (state.currentTab === "dialogue") {
      renderDialogueView(container, unit);
    } else if (state.currentTab === "quiz") {
      renderQuizView(container, unit);
    } else if (state.currentTab === "manage") {
      renderManageView(container, getCurrentGrade(), unit);
    }
  }

  // ==========================================================================
  // 1. 單字與拼字特訓 (Vocab & Spelling & ABC) - 明亮護眼淺色版
  // ==========================================================================
  window.setVocabSubMode = function (mode) {
    window.stopAutoPlay();
    state.vocabSubMode = mode;
    if (mode === "spelling") {
      initSpellingQuestion();
    }
    saveState();
    renderMainView();
  };

  window.setVocabFilter = function (filter) {
    state.vocabFilter = filter;
    state.flashcardIndex = 0;
    state.flashcardFlipped = false;
    saveState();
    renderMainView();
  };

  window.onVocabSearch = function (val) {
    state.vocabSearch = val;
    state.flashcardIndex = 0;
    renderMainView();
  };

  window.toggleMastered = function (vocabId, evt) {
    if (evt) evt.stopPropagation();
    if (state.masteredVocab[vocabId]) {
      delete state.masteredVocab[vocabId];
    } else {
      state.masteredVocab[vocabId] = true;
    }
    saveState();
    renderUnitBar();
    renderBanner();
    renderMainView();
  };

  window.toggleStarred = function (vocabId, evt) {
    if (evt) evt.stopPropagation();
    if (state.starredVocab[vocabId]) {
      delete state.starredVocab[vocabId];
    } else {
      state.starredVocab[vocabId] = true;
    }
    saveState();
    renderMainView();
  };

  function getFilteredVocab(unit) {
    let list = unit.vocab || [];
    if (state.vocabFilter === "unmastered") {
      list = list.filter(v => !state.masteredVocab[v.id]);
    } else if (state.vocabFilter === "mastered") {
      list = list.filter(v => !!state.masteredVocab[v.id]);
    } else if (state.vocabFilter === "starred") {
      list = list.filter(v => !!state.starredVocab[v.id]);
    }
    if (state.vocabSearch && state.vocabSearch.trim()) {
      const q = state.vocabSearch.trim().toLowerCase();
      list = list.filter(
        v =>
          v.word.toLowerCase().includes(q) ||
          v.meaning.toLowerCase().includes(q) ||
          (v.example && v.example.toLowerCase().includes(q))
      );
    }
    return list;
  }

  window.flipFlashcard = function () {
    state.flashcardFlipped = !state.flashcardFlipped;
    renderMainView();
  };

  window.moveFlashcard = function (delta) {
    const unit = getCurrentUnit();
    const list = getFilteredVocab(unit);
    if (!list.length) return;
    state.flashcardIndex = (state.flashcardIndex + delta + list.length) % list.length;
    state.flashcardFlipped = false;
    renderMainView();
    const currentItem = list[state.flashcardIndex];
    if (currentItem) window.speakText(currentItem.word);
  };

  window.startVocabAutoPlay = function () {
    const unit = getCurrentUnit();
    const list = getFilteredVocab(unit);
    if (!list.length) return;
    if (isAutoPlaying) {
      window.stopAutoPlay();
      renderMainView();
      return;
    }
    isAutoPlaying = true;
    let idx = 0;
    renderMainView();

    function playNext() {
      if (!isAutoPlaying || idx >= list.length) {
        isAutoPlaying = false;
        renderMainView();
        return;
      }
      const item = list[idx];
      window.speakText(`${item.word}. ${item.example || ""}`);
      idx++;
      autoPlayTimer = setTimeout(playNext, 4200);
    }
    playNext();
  };

  function renderVocabView(container, unit) {
    const filtered = getFilteredVocab(unit);
    if (state.flashcardIndex >= filtered.length) state.flashcardIndex = 0;

    let bodyHtml = "";
    if (state.vocabSubMode === "flashcard") {
      if (filtered.length === 0) {
        bodyHtml = `<div class="content-card" style="text-align:center;padding:36px;">沒有符合篩選條件的單字，請切換篩選條件或新增單字。</div>`;
      } else {
        const item = filtered[state.flashcardIndex];
        const isMastered = !!state.masteredVocab[item.id];
        const isStarred = !!state.starredVocab[item.id];

        bodyHtml = `
          <div class="flashcard-stage">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:0.86rem;color:#475569;">
              <span>第 <strong>${state.flashcardIndex + 1}</strong> / ${filtered.length} 張字卡（點擊卡片翻面，空白鍵翻面、左右鍵換張）</span>
              <div style="display:flex;gap:8px;">
                <button class="icon-btn" onclick="toggleStarred('${escapeJsStr(item.id)}', event)">
                  ${isStarred ? "⭐ 已加星號" : "☆ 加重點星號"}
                </button>
                <button class="icon-btn" style="${isMastered ? "border-color:#10b981;color:#047857;background:#ecfdf5;" : ""}" onclick="toggleMastered('${escapeJsStr(item.id)}', event)">
                  ${isMastered ? "✅ 已熟記" : "⭕ 標記為已熟記"}
                </button>
              </div>
            </div>

            <div class="flashcard-box" onclick="flipFlashcard()">
              <div class="fc-pos">${escapeHtml(item.pos)}</div>
              <div class="fc-word">${escapeHtml(item.word)}</div>
              <div class="fc-reading">${escapeHtml(item.reading || "")}</div>

              <div style="display:flex;gap:10px;margin:10px 0;" onclick="event.stopPropagation()">
                <button class="btn btn-primary" onclick="speakText('${escapeJsStr(item.word)}', 0.95)">🔊 正常發音</button>
                <button class="btn" onclick="speakText('${escapeJsStr(item.word)}', 0.65)">🐢 慢速自然拼讀</button>
              </div>

              ${
                state.flashcardFlipped
                  ? `
                  <div style="margin-top:12px;width:100%;">
                    <div class="fc-meaning">${escapeHtml(item.meaning)}</div>
                    <div class="fc-example" onclick="event.stopPropagation();speakText('${escapeJsStr(item.example)}')">
                      <div style="font-weight:800;color:#0f172a;margin-bottom:4px;">🔊 ${escapeHtml(item.example)}</div>
                      <div style="font-size:0.9rem;color:#475569;">${escapeHtml(item.exampleMeaning)}</div>
                      ${item.note ? `<div style="margin-top:8px;font-size:0.84rem;font-weight:700;color:#b45309;background:#fffbeb;padding:6px 10px;border-radius:8px;border:1px solid #fcd34d;">💡 ${escapeHtml(item.note)}</div>` : ""}
                    </div>
                  </div>
                `
                  : `<div style="margin-top:18px;font-size:0.86rem;color:#64748b;">👆 點擊卡片查看中文解釋、課本原句與段考重點提示</div>`
              }
            </div>

            <div style="display:flex;justify-content:center;gap:12px;margin-top:16px;">
              <button class="btn" onclick="moveFlashcard(-1)">⬅️ 上一個單字</button>
              <button class="btn btn-primary" onclick="flipFlashcard()">🔄 翻面查看</button>
              <button class="btn" onclick="moveFlashcard(1)">下一個單字 ➡️</button>
            </div>
          </div>
        `;
      }
    } else if (state.vocabSubMode === "list") {
      bodyHtml = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px;">
          <input class="form-input" style="max-width:320px;" placeholder="🔍 搜尋單字、中文或課本例句..." value="${escapeHtml(state.vocabSearch)}" oninput="onVocabSearch(this.value)" />
          <button class="btn ${isAutoPlaying ? "btn-danger" : "btn-primary"}" onclick="startVocabAutoPlay()">
            ${isAutoPlaying ? "⏹️ 停止整課連播" : "🔊 整課單字＋例句自動連播"}
          </button>
        </div>
        <div class="vocab-grid">
          ${filtered
            .map((item, idx) => {
              const isMastered = !!state.masteredVocab[item.id];
              const isStarred = !!state.starredVocab[item.id];
              return `
                <div class="vocab-card ${isMastered ? "mastered" : ""}">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                    <div>
                      <span style="font-size:0.78rem;font-weight:800;color:#64748b;margin-right:4px;">#${idx + 1}</span>
                      <span style="font-size:1.22rem;font-weight:900;color:#0f172a;margin-right:6px;">${escapeHtml(item.word)}</span>
                      <span style="font-size:0.86rem;color:#ea580c;font-weight:600;">${escapeHtml(item.reading || "")}</span>
                      <span class="fc-pos" style="margin-left:6px;margin-bottom:0;padding:2px 7px;font-size:0.74rem;">${escapeHtml(item.pos)}</span>
                    </div>
                    <div style="display:flex;gap:5px;">
                      <button class="icon-btn" style="padding:4px 8px;" onclick="speakText('${escapeJsStr(item.word)}')" title="發音">🔊</button>
                      <button class="icon-btn" style="padding:4px 8px;" onclick="toggleStarred('${escapeJsStr(item.id)}')" title="重點星號">${isStarred ? "⭐" : "☆"}</button>
                      <button class="icon-btn" style="padding:4px 8px;${isMastered ? "color:#047857;border-color:#10b981;background:#ecfdf5;" : ""}" onclick="toggleMastered('${escapeJsStr(item.id)}')" title="標記熟記">${isMastered ? "✅" : "⭕"}</button>
                    </div>
                  </div>
                  <div style="font-size:1.05rem;font-weight:800;color:#059669;margin:6px 0;">${escapeHtml(item.meaning)}</div>
                  <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:9px 12px;border-radius:10px;font-size:0.86rem;cursor:pointer;" onclick="speakText('${escapeJsStr(item.example)}')">
                    <div style="color:#0f172a;font-weight:700;">🔊 ${escapeHtml(item.example)}</div>
                    <div style="color:#475569;margin-top:2px;">${escapeHtml(item.exampleMeaning)}</div>
                  </div>
                  ${item.note ? `<div style="margin-top:8px;font-size:0.8rem;font-weight:700;color:#b45309;">💡 ${escapeHtml(item.note)}</div>` : ""}
                </div>
              `;
            })
            .join("")}
        </div>
      `;
    } else if (state.vocabSubMode === "spelling") {
      bodyHtml = renderSpellingModeHtml(unit);
    } else if (state.vocabSubMode === "abc") {
      bodyHtml = renderAbcAndOrdinalsHtml();
    }

    container.innerHTML = `
      <div class="sub-toolbar">
        <div class="pill-group">
          <button class="sub-pill ${state.vocabSubMode === "flashcard" ? "active" : ""}" onclick="setVocabSubMode('flashcard')">🎴 3D 翻轉字卡</button>
          <button class="sub-pill ${state.vocabSubMode === "list" ? "active" : ""}" onclick="setVocabSubMode('list')">📋 課本完整單字表 (${unit.vocab.length})</button>
          <button class="sub-pill ${state.vocabSubMode === "spelling" ? "active" : ""}" onclick="setVocabSubMode('spelling')">✍️ 段考文意字彙與拼字</button>
          <button class="sub-pill ${state.vocabSubMode === "abc" ? "active" : ""}" onclick="setVocabSubMode('abc')">🔤 字母發音 & 序數速查</button>
        </div>
        ${
          state.vocabSubMode === "flashcard" || state.vocabSubMode === "list"
            ? `
            <div class="pill-group">
              <button class="sub-pill ${state.vocabFilter === "all" ? "active" : ""}" onclick="setVocabFilter('all')">全部 (${unit.vocab.length})</button>
              <button class="sub-pill ${state.vocabFilter === "unmastered" ? "active" : ""}" onclick="setVocabFilter('unmastered')">待熟記</button>
              <button class="sub-pill ${state.vocabFilter === "mastered" ? "active" : ""}" onclick="setVocabFilter('mastered')">已熟記</button>
              <button class="sub-pill ${state.vocabFilter === "starred" ? "active" : ""}" onclick="setVocabFilter('starred')">⭐ 星號重點</button>
            </div>
          `
            : ""
        }
      </div>
      ${bodyHtml}
    `;
  }

  // ✍️ 段考文意字彙與聽寫拼字特訓
  function initSpellingQuestion() {
    const unit = getCurrentUnit();
    if (!unit || !unit.vocab || !unit.vocab.length) return;
    // 優先抽選單一單字或片語（排除含斜線對照如 I / my 的項目）
    const cleanPool = unit.vocab.filter(v => !v.word.includes("/") && !v.word.includes("→"));
    const pool = cleanPool.length > 0 ? cleanPool : unit.vocab;
    const item = pool[Math.floor(Math.random() * pool.length)];
    const w = item.word.trim();
    let masked = w;
    if (w.length > 2) {
      masked = w[0] + "_".repeat(Math.min(6, w.length - 2)) + w[w.length - 1];
    }
    const regex = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    const sentenceWithBlank = item.example ? item.example.replace(regex, ` <strong style="color:#ea580c;">${masked}</strong> `) : `請拼出：${masked}`;

    activeSpelling = {
      item,
      sentenceWithBlank,
      userInput: "",
      checked: false,
      isCorrect: false,
      showHint: false
    };
  }

  window.checkSpellingAnswer = function () {
    const inputEl = document.getElementById("spelling-input");
    if (!inputEl || !activeSpelling) return;
    const val = inputEl.value.trim();
    activeSpelling.userInput = val;
    activeSpelling.checked = true;
    const target = activeSpelling.item.word.trim().toLowerCase().replace(/[.?!]/g, "");
    const userClean = val.toLowerCase().replace(/[.?!]/g, "");
    activeSpelling.isCorrect = userClean === target;
    if (activeSpelling.isCorrect) {
      window.speakText(activeSpelling.item.word);
      state.masteredVocab[activeSpelling.item.id] = true;
      saveState();
      renderUnitBar();
      renderBanner();
    }
    renderMainView();
  };

  window.nextSpellingQuestion = function () {
    initSpellingQuestion();
    renderMainView();
    if (activeSpelling && activeSpelling.item) {
      window.speakText(activeSpelling.item.word);
    }
  };

  window.toggleSpellingHint = function () {
    if (!activeSpelling) return;
    activeSpelling.showHint = !activeSpelling.showHint;
    renderMainView();
  };

  function renderSpellingModeHtml(unit) {
    if (!activeSpelling) initSpellingQuestion();
    if (!activeSpelling || !activeSpelling.item) {
      return `<div class="content-card">本單元尚無單字可供拼字練習。</div>`;
    }
    const { item, sentenceWithBlank, userInput, checked, isCorrect, showHint } = activeSpelling;
    const scrambledLetters = item.word
      .split("")
      .sort(() => Math.random() - 0.5)
      .join(" · ");

    return `
      <div class="content-card" style="max-width:680px;margin:0 auto;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <span class="badge-tag" style="background:#db2777;">✍️ 國中段考「文意字彙與聽寫」特訓</span>
          <div style="display:flex;gap:8px;">
            <button class="icon-btn" onclick="speakText('${escapeJsStr(item.word)}', 0.85)">🔊 聽單字發音</button>
            <button class="icon-btn" onclick="toggleSpellingHint()">💡 字母提示</button>
          </div>
        </div>

        <div style="font-size:1.25rem;font-weight:900;color:#059669;margin-bottom:6px;">
          中文意思：${escapeHtml(item.meaning)} <span style="font-size:0.9rem;color:#ea580c;">(${escapeHtml(item.pos)} ${escapeHtml(item.reading || "")})</span>
        </div>

        <div style="background:#f8fafc;padding:14px 16px;border-radius:12px;margin:12px 0;border:1px solid #cbd5e1;">
          <div style="font-size:1.05rem;font-weight:700;color:#0f172a;margin-bottom:4px;">📝 課文例句：${sentenceWithBlank}</div>
          <div style="font-size:0.9rem;color:#475569;">翻譯：${escapeHtml(item.exampleMeaning)}</div>
        </div>

        ${
          showHint
            ? `<div style="margin-bottom:12px;padding:9px 14px;background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;color:#9a3412;font-size:0.9rem;">
                🔤 字母重組提示（共 ${item.word.length} 個字元）：<strong>${escapeHtml(scrambledLetters)}</strong>
              </div>`
            : ""
        }

        <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;">
          <input id="spelling-input" class="form-input" style="flex:1;font-size:1.1rem;font-weight:700;" placeholder="請輸入完整英文單字（或片語）..." value="${escapeHtml(userInput)}" onkeydown="if(event.key==='Enter') checkSpellingAnswer()" />
          <button class="btn btn-primary" onclick="checkSpellingAnswer()">✅ 送出對答案</button>
          <button class="btn" onclick="nextSpellingQuestion()">➡️ 換下一題</button>
        </div>

        ${
          checked
            ? `<div style="margin-top:16px;padding:14px;border-radius:12px;background:${isCorrect ? "#ecfdf5" : "#fef2f2"};border:1.5px solid ${isCorrect ? "#10b981" : "#ef4444"};">
                <div style="font-weight:800;font-size:1.05rem;color:${isCorrect ? "#047857" : "#b91c1c"};">
                  ${isCorrect ? "🎉 太棒了！拼字完全正確！已自動標記為『已熟記』！" : `❌ 差一點點！正確拼法為：${escapeHtml(item.word)}`}
                </div>
                ${item.note ? `<div style="margin-top:6px;font-size:0.86rem;font-weight:700;color:#92400e;">💡 重點提示：${escapeHtml(item.note)}</div>` : ""}
              </div>`
            : ""
        }
      </div>
    `;
  }

  function renderAbcAndOrdinalsHtml() {
    const ref = window.STARTER_REFERENCE_DATA || { letters: [], ordinals: [] };
    return `
      <div class="section-list">
        <div class="content-card">
          <h3 style="font-size:1.15rem;color:#0f172a;margin-bottom:6px;">🔤 26 個英文字母大小寫、KK 讀音與自然發音表（點擊卡片直接發音）</h3>
          <p style="font-size:0.86rem;color:#475569;margin-bottom:14px;">
            粉紅色底卡片為 <strong>5 個母音字母 (A, E, I, O, U)</strong>，其單數名詞若發母音開頭需搭配冠詞 <code>an</code>（如 an apple, an elephant, an office worker, an oxpecker, an umbrella）。
          </p>
          <div class="abc-grid">
            ${ref.letters
              .map(
                l => `
              <div class="abc-card ${l.isVowel ? "vowel" : ""}" onclick="speakText('${escapeJsStr(l.upper)}. ${escapeJsStr(l.sample.split("(")[0])}')">
                <div style="font-size:1.55rem;font-weight:900;color:${l.isVowel ? "#db2777" : "#0f172a"};">${l.upper} ${l.lower}</div>
                <div style="font-size:0.8rem;color:#ea580c;font-weight:700;margin:3px 0;">讀音 ${l.kk} ‧ 發音 ${l.phonics}</div>
                <div style="font-size:0.82rem;color:#059669;font-weight:800;">🔊 ${escapeHtml(l.sample)}</div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>

        <div class="content-card">
          <h3 style="font-size:1.15rem;color:#0f172a;margin-bottom:6px;">📅 國一必背基數轉序數 (Ordinal Numbers) 有聲速查表（Unit 5 核心考點）</h3>
          <div class="formula-box">
            🎵 滿分記憶口訣：「一二三特殊記 (first, second, third)，八去 t (eighth)、九去 e (ninth)，ve 要用 f 替 (fifth, twelfth)，ty 變成 tie 再加 th (twentieth)，若是遇到幾十幾，只變個位就可以 (twenty-first)！」
          </div>
          <div class="abc-grid" style="margin-top:12px;">
            ${ref.ordinals
              .map(
                o => `
              <div class="abc-card ${o.highlight ? "vowel" : ""}" onclick="speakText('${escapeJsStr(o.cardinal)}, ${escapeJsStr(o.ordinal)}')">
                <div style="font-size:0.85rem;color:#64748b;font-weight:800;">${escapeHtml(o.num)}</div>
                <div style="font-size:0.92rem;color:#334155;margin-top:2px;">基數：${escapeHtml(o.cardinal)}</div>
                <div style="font-size:1.08rem;font-weight:900;color:${o.highlight ? "#db2777" : "#059669"};margin-top:2px;">🔊 ${escapeHtml(o.ordinal)}</div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // 2. 文法與句型實驗室 (Grammar View) - 明亮護眼淺色版
  // ==========================================================================
  function renderGrammarView(container, unit) {
    const list = unit.grammar || [];
    if (!list.length) {
      container.innerHTML = `<div class="content-card">本單元尚無文法條目，可於「📚 年級與擴充」新增。</div>`;
      return;
    }

    container.innerHTML = `
      <div class="section-list">
        ${list
          .map(
            g => `
          <div class="content-card">
            <h3 style="font-size:1.18rem;font-weight:900;color:#0f172a;margin-bottom:8px;">📖 ${escapeHtml(g.title)}</h3>
            ${g.formula ? `<div class="formula-box">📐 核心公式：${escapeHtml(g.formula)}</div>` : ""}
            <p style="font-size:0.95rem;color:#334155;margin-bottom:12px;line-height:1.65;">${escapeHtml(g.explanation)}</p>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${(g.examples || [])
                .map(
                  ex => `
                <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:12px 15px;cursor:pointer;" onclick="speakText('${escapeJsStr(ex.en.split("→")[0].replace(/[✅❌⚠️🔥•🎵]/g, ""))}')">
                  <div style="font-weight:800;color:#0f172a;white-space:pre-line;">🔊 ${escapeHtml(ex.en)}</div>
                  <div style="font-size:0.88rem;font-weight:700;color:#059669;margin-top:4px;white-space:pre-line;">${escapeHtml(ex.zh)}</div>
                </div>
              `
                )
                .join("")}
            </div>
            ${g.tip ? `<div class="tip-box">💡 <strong>段考秒殺秘訣：</strong>${escapeHtml(g.tip)}</div>` : ""}
          </div>
        `
          )
          .join("")}
      </div>
    `;
  }

  // ==========================================================================
  // 3. 課文對話與閱讀理解 (Dialogue & Reading View) - 明亮護眼淺色版
  // ==========================================================================
  window.toggleDialogueZh = function () {
    state.hideDialogueZh = !state.hideDialogueZh;
    renderMainView();
  };

  window.playEntireDialogue = function (dlgIdx) {
    const unit = getCurrentUnit();
    const dlg = unit.dialogues[dlgIdx];
    if (!dlg || !dlg.lines) return;
    window.stopAutoPlay();
    isAutoPlaying = true;
    let i = 0;
    function nextLine() {
      if (!isAutoPlaying || i >= dlg.lines.length) {
        isAutoPlaying = false;
        return;
      }
      window.speakText(dlg.lines[i].en);
      i++;
      autoPlayTimer = setTimeout(nextLine, 4300);
    }
    nextLine();
  };

  function renderDialogueView(container, unit) {
    const list = unit.dialogues || [];
    if (!list.length) {
      container.innerHTML = `<div class="content-card">本單元尚無課文對話，可於「📚 年級與擴充」新增。</div>`;
      return;
    }

    container.innerHTML = `
      <div class="sub-toolbar">
        <div style="font-size:0.9rem;font-weight:600;color:#475569;">💡 完整收錄翰林課本 Dialogue 與 Reading 逐字原文！點擊任一句子即可朗讀發音。</div>
        <button class="btn" onclick="toggleDialogueZh()">
          ${state.hideDialogueZh ? "👁️ 顯示中文翻譯" : "🙈 隱藏中文翻譯（練閱讀聽力）"}
        </button>
      </div>
      <div class="section-list">
        ${list
          .map(
            (d, idx) => `
          <div class="content-card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
              <div>
                <h3 style="font-size:1.15rem;font-weight:900;color:#0f172a;">💬 ${escapeHtml(d.title)}</h3>
                <p style="font-size:0.86rem;font-weight:700;color:#ea580c;margin-top:3px;">情境說明：${escapeHtml(d.context || "")}</p>
              </div>
              <button class="btn btn-primary" onclick="playEntireDialogue(${idx})">🔊 全篇連續朗讀</button>
            </div>
            <div>
              ${(d.lines || [])
                .map(
                  line => `
                <div class="dialogue-line" style="cursor:pointer;" onclick="speakText('${escapeJsStr(line.en)}')">
                  <div class="speaker-badge">${escapeHtml(line.speaker)}</div>
                  <div style="flex:1;">
                    <div style="font-weight:800;font-size:1.02rem;color:#0f172a;">🔊 ${escapeHtml(line.en)}</div>
                    ${
                      state.hideDialogueZh
                        ? `<div style="font-size:0.84rem;color:#94a3b8;margin-top:3px;font-style:italic;">（中文已隱藏，點擊上方按鈕可顯示）</div>`
                        : `<div style="font-size:0.9rem;font-weight:600;color:#059669;margin-top:4px;">${escapeHtml(line.zh)}</div>`
                    }
                  </div>
                </div>
              `
                )
                .join("")}
            </div>
          </div>
        `
          )
          .join("")}
      </div>
    `;
  }

  // ==========================================================================
  // 4. 段考模擬測驗與句型重組 (Quiz & Unscramble & Mistake Notebook)
  // ==========================================================================
  window.setQuizMode = function (mode) {
    state.quizMode = mode;
    activeQuiz = null;
    saveState();
    renderMainView();
  };

  window.openMistakeQuiz = function () {
    state.currentTab = "quiz";
    state.quizMode = "mistakes";
    activeQuiz = null;
    saveState();
    renderAll();
  };

  function buildQuizQuestions(unit, mode) {
    if (mode === "mistakes") {
      return state.mistakeIds.slice(0, 15);
    }

    let pool = [];
    const builtInQuizzes = (unit.quizzes || []).map(q => Object.assign({}, q));

    if (mode === "unscramble") {
      pool = builtInQuizzes.filter(q => q.type === "unscramble");
      (unit.vocab || []).forEach(v => {
        if (
          v.example &&
          !v.example.includes("/") &&
          v.example.split(" ").length >= 4 &&
          v.example.split(" ").length <= 9 &&
          !v.example.includes("A:")
        ) {
          const words = v.example.trim().split(/\s+/);
          pool.push({
            id: `auto_unscr_${v.id}`,
            type: "unscramble",
            question: `請將下方單字積木排列成正確課文句子：「${v.exampleMeaning}」`,
            audioText: v.example,
            words: words,
            answer: v.example.trim(),
            explanation: `核心單字：${v.word} (${v.meaning})。課文原句：${v.example}`
          });
        }
      });
    } else if (mode === "listening") {
      (unit.vocab || []).forEach((v, idx, arr) => {
        const distractors = arr
          .filter(x => x.id !== v.id)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3)
          .map(x => `${x.word} (${x.meaning})`);
        if (distractors.length === 3) {
          pool.push({
            id: `auto_listen_${v.id}`,
            type: "choice",
            question: `🎧【英聽辨義】請點擊右上角播放語音，選出正確對應的單字與解釋：\n（例句中譯提示：${v.exampleMeaning}）`,
            audioText: `${v.word}. ${v.example}`,
            options: [`${v.word} (${v.meaning})`, ...distractors],
            answer: 0,
            explanation: `錄音內容為：「${v.word} (${v.meaning}) — ${v.example}」`
          });
        }
      });
    } else {
      pool = [...builtInQuizzes];
      (unit.vocab || []).forEach((v, idx, arr) => {
        if (v.word.includes("/") || v.word.includes("→")) return;
        const distractors = arr
          .filter(x => x.id !== v.id && !x.word.includes("/") && !x.word.includes("→"))
          .sort(() => Math.random() - 0.5)
          .slice(0, 3)
          .map(x => x.word);
        if (distractors.length === 3 && v.example) {
          const reg = new RegExp(v.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
          const blanked = v.example.replace(reg, "______");
          if (blanked.includes("______")) {
            pool.push({
              id: `auto_vocab_q_${v.id}`,
              type: "choice",
              question: `【課本單字文意】${blanked}\n（中譯：${v.exampleMeaning}）`,
              audioText: v.example,
              options: [v.word, ...distractors],
              answer: 0,
              explanation: `由課文句意「${v.exampleMeaning}」可知空格應填 ${v.word} (${v.pos} ${v.meaning})。`
            });
          }
        }
      });
    }

    const shuffled = pool.sort(() => Math.random() - 0.5).slice(0, state.quizCount || 10);
    return shuffled.map(q => {
      if (q.type === "unscramble") {
        const shuffledWords = [...(q.words || q.answer.split(" "))]
          .map((w, i) => ({ text: w, origIdx: i }))
          .sort(() => Math.random() - 0.5);
        return Object.assign({}, q, {
          shuffledWords,
          selectedIndices: []
        });
      } else {
        const correctOpt = q.options[q.answer || 0];
        const mixedOpts = [...q.options].sort(() => Math.random() - 0.5);
        return Object.assign({}, q, {
          options: mixedOpts,
          answer: mixedOpts.indexOf(correctOpt)
        });
      }
    });
  }

  window.startNewQuiz = function () {
    const unit = getCurrentUnit();
    const questions = buildQuizQuestions(unit, state.quizMode);
    if (!questions.length) {
      alert(state.quizMode === "mistakes" ? "目前錯題本是空的，太棒了！" : "目前沒有足夠題目可供測驗。");
      return;
    }
    activeQuiz = {
      unitId: unit.id,
      questions,
      currentIndex: 0,
      score: 0,
      answered: false,
      selectedOption: null,
      isCorrect: false,
      finished: false
    };
    renderMainView();
    const firstQ = activeQuiz.questions[0];
    if (firstQ && firstQ.audioText && state.quizMode === "listening") {
      window.speakText(firstQ.audioText);
    }
  };

  window.answerChoiceQuiz = function (optIdx) {
    if (!activeQuiz || activeQuiz.answered) return;
    const q = activeQuiz.questions[activeQuiz.currentIndex];
    activeQuiz.answered = true;
    activeQuiz.selectedOption = optIdx;
    activeQuiz.isCorrect = optIdx === q.answer;

    if (activeQuiz.isCorrect) {
      activeQuiz.score++;
      if (state.quizMode === "mistakes") {
        state.mistakeIds = state.mistakeIds.filter(m => m.id !== q.id);
      }
    } else {
      if (!state.mistakeIds.some(m => m.id === q.id)) {
        state.mistakeIds.push({
          id: q.id,
          type: "choice",
          question: q.question,
          audioText: q.audioText,
          options: q.options,
          answer: q.answer,
          explanation: q.explanation
        });
      }
    }
    if (q.audioText) window.speakText(q.audioText);
    saveState();
    renderBanner();
    renderMainView();
  };

  window.toggleUnscrambleWord = function (wordChipIdx) {
    if (!activeQuiz || activeQuiz.answered) return;
    const q = activeQuiz.questions[activeQuiz.currentIndex];
    const pos = q.selectedIndices.indexOf(wordChipIdx);
    if (pos >= 0) {
      q.selectedIndices.splice(pos, 1);
    } else {
      q.selectedIndices.push(wordChipIdx);
    }
    renderMainView();
  };

  window.submitUnscrambleQuiz = function () {
    if (!activeQuiz || activeQuiz.answered) return;
    const q = activeQuiz.questions[activeQuiz.currentIndex];
    const userSentence = q.selectedIndices.map(i => q.shuffledWords[i].text).join(" ").trim();
    activeQuiz.answered = true;
    activeQuiz.isCorrect = userSentence === q.answer.trim();
    if (activeQuiz.isCorrect) {
      activeQuiz.score++;
      if (state.quizMode === "mistakes") {
        state.mistakeIds = state.mistakeIds.filter(m => m.id !== q.id);
      }
    } else {
      if (!state.mistakeIds.some(m => m.id === q.id)) {
        state.mistakeIds.push({
          id: q.id,
          type: "unscramble",
          question: q.question,
          audioText: q.audioText,
          words: q.words,
          answer: q.answer,
          explanation: q.explanation
        });
      }
    }
    if (q.audioText) window.speakText(q.audioText);
    saveState();
    renderBanner();
    renderMainView();
  };

  window.nextQuizQuestion = function () {
    if (!activeQuiz) return;
    if (activeQuiz.currentIndex + 1 < activeQuiz.questions.length) {
      activeQuiz.currentIndex++;
      activeQuiz.answered = false;
      activeQuiz.selectedOption = null;
      activeQuiz.isCorrect = false;
      renderMainView();
      const nextQ = activeQuiz.questions[activeQuiz.currentIndex];
      if (nextQ && nextQ.audioText && state.quizMode === "listening") {
        window.speakText(nextQ.audioText);
      }
    } else {
      activeQuiz.finished = true;
      const uid = activeQuiz.unitId;
      const prev = state.unitScores[uid] || { bestScore: 0, total: activeQuiz.questions.length, attempts: 0 };
      state.unitScores[uid] = {
        bestScore: Math.max(prev.bestScore, activeQuiz.score),
        total: activeQuiz.questions.length,
        attempts: (prev.attempts || 0) + 1
      };
      saveState();
      renderBanner();
      renderMainView();
    }
  };

  function renderQuizView(container, unit) {
    let bodyHtml = "";
    if (!activeQuiz) {
      bodyHtml = `
        <div class="content-card" style="max-width:680px;margin:0 auto;text-align:center;padding:30px 22px;">
          <div style="font-size:2.6rem;margin-bottom:8px;">🏆</div>
          <h3 style="font-size:1.3rem;font-weight:900;color:#0f172a;margin-bottom:8px;">${escapeHtml(unit.code)} - ${escapeHtml(unit.title)} 段考模擬測驗</h3>
          <p style="font-size:0.92rem;color:#475569;margin-bottom:20px;">
            系統會自動整合本課「課文與段考選擇題」、「課本單字文意題」、「國中英聽辨義」與「課文原句重組造句」，幫助國一生徹底掌握學校小考與段考！
          </p>
          <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
            <button class="btn btn-primary" style="font-size:1rem;padding:12px 24px;" onclick="startNewQuiz()">🚀 立即開始測驗 (${state.quizMode === "mistakes" ? `錯題本 ${state.mistakeIds.length} 題` : "隨機抽題"})</button>
          </div>
        </div>
      `;
    } else if (activeQuiz.finished) {
      const pct = Math.round((activeQuiz.score / activeQuiz.questions.length) * 100);
      bodyHtml = `
        <div class="content-card" style="max-width:650px;margin:0 auto;text-align:center;padding:32px 22px;">
          <div style="font-size:3rem;margin-bottom:8px;">${pct >= 80 ? "🎉" : "💪"}</div>
          <h3 style="font-size:1.45rem;font-weight:900;color:#0f172a;margin-bottom:6px;">測驗完成！得分：${pct} 分 (${activeQuiz.score} / ${activeQuiz.questions.length})</h3>
          <p style="color:#475569;margin-bottom:20px;">
            ${pct === 100 ? "太厲害了！全對滿分 A++！" : "答錯的題目已自動收錄至「📕 錯題複習本」，可隨時針對弱點再測驗一次！"}
          </p>
          <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
            <button class="btn btn-primary" onclick="startNewQuiz()">🔄 再測驗一回（重新抽題）</button>
            ${state.mistakeIds.length > 0 ? `<button class="btn btn-warning" onclick="openMistakeQuiz()">📕 前往錯題本複習 (${state.mistakeIds.length} 題)</button>` : ""}
          </div>
        </div>
      `;
    } else {
      const q = activeQuiz.questions[activeQuiz.currentIndex];
      if (q.type === "unscramble") {
        bodyHtml = `
          <div class="content-card" style="max-width:700px;margin:0 auto;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <span class="badge-tag" style="background:#d97706;">🧩 課文句型重組 ‧ 第 ${activeQuiz.currentIndex + 1} / ${activeQuiz.questions.length} 題</span>
              <button class="icon-btn" onclick="speakText('${escapeJsStr(q.audioText || q.answer)}')">🔊 聽英文句子提示</button>
            </div>
            <div style="font-size:1.12rem;font-weight:800;margin-bottom:14px;color:#0f172a;">${escapeHtml(q.question)}</div>

            <div style="font-size:0.84rem;color:#64748b;margin-bottom:6px;">👇 點擊下方單字積木排列成句（點擊已排入的單字可退回）：</div>
            <div class="unscramble-dropzone">
              ${
                q.selectedIndices.length === 0
                  ? `<span style="color:#94a3b8;font-size:0.88rem;">請依序點擊下方單字積木...</span>`
                  : q.selectedIndices
                      .map(
                        chipIdx =>
                          `<span class="word-chip" onclick="toggleUnscrambleWord(${chipIdx})">${escapeHtml(q.shuffledWords[chipIdx].text)}</span>`
                      )
                      .join("")
              }
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;">
              ${q.shuffledWords
                .map((wObj, chipIdx) => {
                  const used = q.selectedIndices.includes(chipIdx);
                  return `<span class="word-chip ${used ? "used" : ""}" onclick="toggleUnscrambleWord(${chipIdx})">${escapeHtml(wObj.text)}</span>`;
                })
                .join("")}
            </div>

            ${
              !activeQuiz.answered
                ? `<button class="btn btn-primary" onclick="submitUnscrambleQuiz()">✅ 送出重組答案</button>`
                : `
                <div style="margin-top:14px;padding:14px;border-radius:12px;background:${activeQuiz.isCorrect ? "#ecfdf5" : "#fef2f2"};border:1.5px solid ${activeQuiz.isCorrect ? "#10b981" : "#ef4444"};">
                  <div style="font-weight:800;color:${activeQuiz.isCorrect ? "#047857" : "#b91c1c"};margin-bottom:4px;">
                    ${activeQuiz.isCorrect ? "✅ 完全正確！" : `❌ 順序有誤！正確句子為：${escapeHtml(q.answer)}`}
                  </div>
                  <div style="font-size:0.88rem;color:#334155;">💡 解析：${escapeHtml(q.explanation || "")}</div>
                  <button class="btn btn-primary" style="margin-top:10px;" onclick="nextQuizQuestion()">➡️ 下一題</button>
                </div>
              `
            }
          </div>
        `;
      } else {
        bodyHtml = `
          <div class="content-card" style="max-width:700px;margin:0 auto;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <span class="badge-tag" style="background:#ea580c;">📝 段考選擇題 ‧ 第 ${activeQuiz.currentIndex + 1} / ${activeQuiz.questions.length} 題</span>
              ${q.audioText ? `<button class="icon-btn" onclick="speakText('${escapeJsStr(q.audioText)}')">🔊 播放題目語音</button>` : ""}
            </div>
            <div style="font-size:1.12rem;font-weight:800;margin-bottom:16px;color:#0f172a;white-space:pre-line;">${escapeHtml(q.question)}</div>

            <div>
              ${q.options
                .map((opt, idx) => {
                  let cls = "quiz-option";
                  if (activeQuiz.answered) {
                    if (idx === q.answer) cls += " correct";
                    else if (idx === activeQuiz.selectedOption) cls += " wrong";
                  }
                  return `<button class="${cls}" ${activeQuiz.answered ? "disabled" : ""} onclick="answerChoiceQuiz(${idx})">
                    (${String.fromCharCode(65 + idx)}) ${escapeHtml(opt)}
                  </button>`;
                })
                .join("")}
            </div>

            ${
              activeQuiz.answered
                ? `
                <div style="margin-top:14px;padding:14px;border-radius:12px;background:${activeQuiz.isCorrect ? "#ecfdf5" : "#fef2f2"};border:1.5px solid ${activeQuiz.isCorrect ? "#10b981" : "#ef4444"};">
                  <div style="font-weight:800;color:${activeQuiz.isCorrect ? "#047857" : "#b91c1c"};margin-bottom:4px;">
                    ${activeQuiz.isCorrect ? "🎉 答對了！" : `❌ 答錯了！正確答案為 (${String.fromCharCode(65 + q.answer)}) ${escapeHtml(q.options[q.answer])}`}
                  </div>
                  <div style="font-size:0.88rem;color:#334155;">💡 詳解：${escapeHtml(q.explanation || "")}</div>
                  <button class="btn btn-primary" style="margin-top:10px;" onclick="nextQuizQuestion()">➡️ 下一題</button>
                </div>
              `
                : ""
            }
          </div>
        `;
      }
    }

    container.innerHTML = `
      <div class="sub-toolbar">
        <div class="pill-group">
          <button class="sub-pill ${state.quizMode === "all" ? "active" : ""}" onclick="setQuizMode('all')">📝 綜合段考模擬</button>
          <button class="sub-pill ${state.quizMode === "unscramble" ? "active" : ""}" onclick="setQuizMode('unscramble')">🧩 句型重組特訓</button>
          <button class="sub-pill ${state.quizMode === "listening" ? "active" : ""}" onclick="setQuizMode('listening')">🎧 國中英聽特訓</button>
          <button class="sub-pill ${state.quizMode === "mistakes" ? "active" : ""}" onclick="setQuizMode('mistakes')">📕 錯題複習本 (${state.mistakeIds.length})</button>
        </div>
      </div>
      ${bodyHtml}
    `;
  }

  // ==========================================================================
  // 5. 年級與課程管理中心 (Grade & Unit Expansion + AI Generator + Backup)
  // ==========================================================================
  window.addNewCustomGrade = function () {
    const code = document.getElementById("ng-code").value.trim();
    const title = document.getElementById("ng-title").value.trim();
    const desc = document.getElementById("ng-desc").value.trim();
    if (!code || !title) {
      alert("請填寫「年級簡稱（如：7年級暑期班 或 8年級上補充）」與「課程完整標題」！");
      return;
    }
    const newGradeId = "custom_g_" + Date.now();
    const newUnitId = newGradeId + "_u1";
    const newGrade = {
      id: newGradeId,
      code,
      title,
      description: desc || "自訂擴充年級課程",
      badgeColor: "#db2777",
      units: [
        {
          id: newUnitId,
          code: "Unit 1",
          title: "第一單元 (請新增單字或用 AI 生成)",
          subtitle: "自訂擴充單元",
          badgeColor: "#ea580c",
          vocab: [],
          grammar: [],
          dialogues: [],
          quizzes: []
        }
      ]
    };
    state.customGrades.push(newGrade);
    state.currentGradeId = newGradeId;
    state.currentUnitId = newUnitId;
    saveState();
    renderAll();
    alert(`✅ 已成功建立新年級冊別「${code} - ${title}」！您現在可以為它新增單元、單字或使用 AI 生成教材。`);
  };

  window.addNewUnitToCurrentGrade = function () {
    const grade = getCurrentGrade();
    if (!grade) return;
    const code = document.getElementById("nu-code").value.trim();
    const title = document.getElementById("nu-title").value.trim();
    const subtitle = document.getElementById("nu-sub").value.trim();
    if (!code || !title) {
      alert("請填寫「單元代號（如 Unit 4 或 Review 1）」與「單元課名標題」！");
      return;
    }
    const newUnitId = `${grade.id}_u_${Date.now()}`;
    if (!state.customUnits[grade.id]) state.customUnits[grade.id] = [];
    state.customUnits[grade.id].push({
      id: newUnitId,
      code,
      title,
      subtitle: subtitle || "自訂擴充單元",
      badgeColor: "#0284c7",
      vocab: [],
      grammar: [],
      dialogues: [],
      quizzes: []
    });
    state.currentUnitId = newUnitId;
    saveState();
    renderAll();
    alert(`✅ 已成功在「${grade.code}」新增單元「${code}: ${title}」！`);
  };

  window.addManualVocabItem = function () {
    const unit = getCurrentUnit();
    if (!unit) return;
    const word = document.getElementById("mv-word").value.trim();
    const reading = document.getElementById("mv-reading").value.trim();
    const pos = document.getElementById("mv-pos").value.trim() || "n.";
    const meaning = document.getElementById("mv-meaning").value.trim();
    const example = document.getElementById("mv-example").value.trim();
    const exampleMeaning = document.getElementById("mv-example-zh").value.trim();
    const note = document.getElementById("mv-note").value.trim();

    if (!word || !meaning) {
      alert("請至少填寫「英文單字」與「中文解釋」！");
      return;
    }
    if (!state.customItems.vocab[unit.id]) state.customItems.vocab[unit.id] = [];
    state.customItems.vocab[unit.id].push({
      id: `cust_v_${Date.now()}`,
      word,
      reading,
      pos,
      meaning,
      example: example || word,
      exampleMeaning: exampleMeaning || meaning,
      note
    });
    saveState();
    renderAll();
    alert(`✅ 已將單字「${word}」加入「${getCurrentGrade().code} - ${unit.code}」！`);
  };

  window.saveAiConfig = function () {
    state.aiConfig.provider = document.getElementById("ai-provider").value;
    state.aiConfig.model = document.getElementById("ai-model").value.trim();
    state.aiConfig.apiKey = document.getElementById("ai-apikey").value.trim();
    saveState();
    alert("✅ AI 設定已儲存於本機！");
  };

  window.generateUnitContentWithAI = async function () {
    const grade = getCurrentGrade();
    const unit = getCurrentUnit();
    const topicInput = document.getElementById("ai-topic");
    const statusEl = document.getElementById("ai-status");
    if (!unit) return;
    const topic = (topicInput && topicInput.value.trim()) || `${unit.code} ${unit.title}`;

    if (!state.aiConfig.apiKey) {
      statusEl.innerHTML = `<span style="color:#b91c1c;font-weight:700;">⚠️ 請先在下方填寫您的 Google Gemini 或 OpenAI API Key 並點擊「儲存 AI 設定」。</span>`;
      return;
    }

    statusEl.innerHTML = `<span style="color:#c2410c;font-weight:700;">⏳ 正在為「${grade.code} - ${unit.code}」自動生成「${escapeHtml(topic)}」的翰林風格單字、文法重點與段考題，請稍候...</span>`;

    const prompt = `你是一位台灣國中英語教師（熟悉翰林版 i 英語 108 課綱教材）。
請針對年級「${grade.code}」、單元「${unit.code} - ${unit.title}」以及指定主題「${topic}」，生成：
1. 5 個核心單字 (vocab)，含 KK 音標、詞性、繁體中文解釋、符合國中程度英文例句、例句中譯、段考考點提示。
2. 1 個核心文法解析 (grammar)，含標題、句型公式、詳細說明、2個中英例句、段考秒殺秘訣。
3. 3 道段考測驗題 (quizzes)，包含 2 題四選一選擇題 (type: "choice") 與 1 題句型重組題 (type: "unscramble")。
請嚴格只回傳純 JSON 物件，結構如下：
{
  "vocab": [
    { "word": "單字", "reading": "/KK音標/", "pos": "n./v./adj.", "meaning": "繁中意思", "example": "英文例句", "exampleMeaning": "例句中譯", "note": "考點提示" }
  ],
  "grammar": [
    { "title": "文法標題", "formula": "核心公式", "explanation": "繁中說明", "examples": [{ "en": "英文例句", "zh": "中文說明" }], "tip": "段考秘訣" }
  ],
  "quizzes": [
    { "type": "choice", "question": "題目", "audioText": "完整英文句子", "options": ["正確答案", "干擾B", "干擾C", "干擾D"], "answer": 0, "explanation": "詳解" },
    { "type": "unscramble", "question": "請重組句子：「中文句意」", "audioText": "正確英文句子.", "words": ["正確", "英文", "句子."], "answer": "正確 英文 句子.", "explanation": "詳解" }
  ]
}`;

    try {
      let replyText = "";
      if (state.aiConfig.provider === "gemini") {
        const model = state.aiConfig.model || "gemini-2.5-flash";
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(state.aiConfig.apiKey)}`;
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" }
          })
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error.message);
        replyText = data.candidates[0].content.parts[0].text;
      } else {
        const model = state.aiConfig.model || "gpt-4o-mini";
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${state.aiConfig.apiKey}`
          },
          body: JSON.stringify({
            model,
            messages: [{ role: "user", content: prompt }],
            response_format: { type: "json_object" }
          })
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error.message);
        replyText = data.choices[0].message.content;
      }

      const parsed = JSON.parse(replyText.replace(/```json|```/g, "").trim());
      const uid = unit.id;
      if (!state.customItems.vocab[uid]) state.customItems.vocab[uid] = [];
      if (!state.customItems.grammar[uid]) state.customItems.grammar[uid] = [];
      if (!state.customItems.quizzes[uid]) state.customItems.quizzes[uid] = [];

      if (Array.isArray(parsed.vocab)) {
        parsed.vocab.forEach((v, i) => {
          v.id = `ai_v_${Date.now()}_${i}`;
          state.customItems.vocab[uid].push(v);
        });
      }
      if (Array.isArray(parsed.grammar)) {
        parsed.grammar.forEach((g, i) => {
          g.id = `ai_g_${Date.now()}_${i}`;
          state.customItems.grammar[uid].push(g);
        });
      }
      if (Array.isArray(parsed.quizzes)) {
        parsed.quizzes.forEach((q, i) => {
          q.id = `ai_q_${Date.now()}_${i}`;
          state.customItems.quizzes[uid].push(q);
        });
      }

      saveState();
      renderUnitBar();
      renderBanner();
      statusEl.innerHTML = `<span style="color:#047857;font-weight:800;">✅ 成功為「${grade.code} - ${unit.code}」新增 ${parsed.vocab ? parsed.vocab.length : 0} 個單字、${parsed.grammar ? parsed.grammar.length : 0} 條文法與 ${parsed.quizzes ? parsed.quizzes.length : 0} 道測驗題！</span>`;
    } catch (err) {
      statusEl.innerHTML = `<span style="color:#b91c1c;font-weight:700;">❌ 生成失敗：${escapeHtml(err.message)}</span>`;
    }
  };

  window.exportAllData = function () {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const a = document.createElement("a");
    a.setAttribute("href", dataStr);
    a.setAttribute("download", `翰林i英語_跨年級教材與進度備份_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  window.importAllData = function (evt) {
    const file = evt.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const imported = JSON.parse(e.target.result);
        if (imported && imported.units && imported.code) {
          const existingIdx = state.customGrades.findIndex(g => g.id === imported.id);
          if (existingIdx >= 0) state.customGrades[existingIdx] = imported;
          else state.customGrades.push(imported);
          state.currentGradeId = imported.id;
          if (imported.units[0]) state.currentUnitId = imported.units[0].id;
          saveState();
          renderAll();
          alert(`✅ 成功匯入新年級教材包：「${imported.code} - ${imported.title}」！`);
        } else {
          state = Object.assign({}, defaultState, imported);
          saveState();
          renderAll();
          alert("✅ 跨年級題庫與學習進度還原成功！");
        }
      } catch (err) {
        alert("❌ 匯入失敗：JSON 檔案格式不正確。");
      }
    };
    reader.readAsText(file);
  };

  function renderManageView(container, grade, unit) {
    container.innerHTML = `
      <div class="section-list">
        <div class="content-card">
          <h3 style="font-size:1.2rem;font-weight:900;color:#0f172a;margin-bottom:6px;">📚 後續年級與新學期資料擴充中心</h3>
          <p style="font-size:0.88rem;color:#475569;margin-bottom:16px;">
            本系統採用<strong>模組化跨年級架構</strong>：除了已完整內建<strong>「7年級上（翰林 i 英語 1上 全部 10 單元、共 293 個單字與片語及課文逐字原文）」</strong>與預載<strong>「7下、8上、8下、9上、9下」</strong>框架外，您可以隨時在下方為任何年級新增新單元，或直接新增新的年級冊別！
          </p>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:18px;">
            <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:14px;padding:16px;">
              <h4 style="color:#059669;margin-bottom:10px;">➕ 在目前年級「${escapeHtml(grade ? grade.code : "")}」新增單元 (Unit)</h4>
              <div class="form-group">
                <label>單元代號 (例如：Unit 4、Unit 5、Review 2)</label>
                <input id="nu-code" class="form-input" placeholder="例如：Unit 4" />
              </div>
              <div class="form-group">
                <label>單元課名標題</label>
                <input id="nu-title" class="form-input" placeholder="例如：Where Were You Yesterday?" />
              </div>
              <div class="form-group">
                <label>核心文法與主題副標題</label>
                <input id="nu-sub" class="form-input" placeholder="例如：過去簡單式 was/were 與過去時間副詞" />
              </div>
              <button class="btn btn-primary" onclick="addNewUnitToCurrentGrade()">➕ 新增單元至「${escapeHtml(grade ? grade.code : "")}」</button>
            </div>

            <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:14px;padding:16px;">
              <h4 style="color:#c2410c;margin-bottom:10px;">🏫 新增全新年級／學期／補充教材冊別</h4>
              <div class="form-group">
                <label>年級冊別名稱 *</label>
                <input id="ng-code" class="form-input" placeholder="例如：7年級暑期銜接 / 全民英檢初級" />
              </div>
              <div class="form-group">
                <label>教材完整標題 *</label>
                <input id="ng-title" class="form-input" placeholder="例如：翰林國一升國二暑期英語特訓" />
              </div>
              <div class="form-group">
                <label>教材說明</label>
                <input id="ng-desc" class="form-input" placeholder="選填：教材範圍與學習目標說明" />
              </div>
              <button class="btn" style="border-color:#f97316;color:#c2410c;background:#fff7ed;" onclick="addNewCustomGrade()">🏫 建立新年級冊別</button>
            </div>
          </div>
        </div>

        <div class="content-card">
          <h3 style="font-size:1.18rem;font-weight:900;color:#0f172a;margin-bottom:6px;">
            🤖 AI 智慧教材與段考題庫擴充（目前目標：${escapeHtml(grade ? grade.code : "")} ‧ ${escapeHtml(unit ? unit.code + " " + unit.title : "")}）
          </h3>
          <p style="font-size:0.88rem;color:#475569;margin-bottom:12px;">
            升上 7年級下、8年級或 9年級時，只需輸入新課本的單元主題或文法名稱，AI 就會自動按照<strong>翰林 i 英語格式</strong>生成單字（含 KK 音標與例句）、文法公式卡、選擇題與句型重組題！
          </p>
          <div class="form-group">
            <label>輸入本單元想擴充的課本主題或文法重點：</label>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <input id="ai-topic" class="form-input" style="flex:1;min-width:240px;" placeholder="例如：翰林國一下 Unit 4 過去簡單式與旅遊日常、餐廳點餐對話..." />
              <button class="btn btn-primary" onclick="generateUnitContentWithAI()">✨ AI 自動生成單字＋文法＋段考題</button>
            </div>
          </div>
          <div id="ai-status" style="margin-top:8px;font-size:0.9rem;"></div>

          <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;" />
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">
            <div class="form-group">
              <label>AI 供應商</label>
              <select id="ai-provider" class="form-select">
                <option value="gemini" ${state.aiConfig.provider === "gemini" ? "selected" : ""}>Google Gemini API</option>
                <option value="openai" ${state.aiConfig.provider === "openai" ? "selected" : ""}>OpenAI API</option>
              </select>
            </div>
            <div class="form-group">
              <label>模型名稱</label>
              <input id="ai-model" class="form-input" value="${escapeHtml(state.aiConfig.model || "gemini-2.5-flash")}" />
            </div>
            <div class="form-group">
              <label>API Key（僅儲存於本機）</label>
              <input id="ai-apikey" type="password" class="form-input" value="${escapeHtml(state.aiConfig.apiKey || "")}" placeholder="貼上 Gemini 或 OpenAI API Key" />
            </div>
          </div>
          <button class="btn" onclick="saveAiConfig()">💾 儲存 AI 設定</button>
        </div>

        <div class="content-card">
          <h3 style="font-size:1.15rem;font-weight:900;color:#0f172a;margin-bottom:10px;">
            ✍️ 手動新增課本或補充單字（加入至：${escapeHtml(grade ? grade.code : "")} - ${escapeHtml(unit ? unit.code : "")}）
          </h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;">
            <div class="form-group">
              <label>英文單字 / 片語 *</label>
              <input id="mv-word" class="form-input" placeholder="例如：badminton" />
            </div>
            <div class="form-group">
              <label>KK 音標</label>
              <input id="mv-reading" class="form-input" placeholder="例如：/ˋbædmɪntən/" />
            </div>
            <div class="form-group">
              <label>詞性</label>
              <input id="mv-pos" class="form-input" placeholder="例如：n. / v. / adj." />
            </div>
            <div class="form-group">
              <label>中文解釋 *</label>
              <input id="mv-meaning" class="form-input" placeholder="例如：羽毛球" />
            </div>
            <div class="form-group">
              <label>英文例句</label>
              <input id="mv-example" class="form-input" placeholder="例如：We play badminton after school." />
            </div>
            <div class="form-group">
              <label>例句中文翻譯</label>
              <input id="mv-example-zh" class="form-input" placeholder="例如：我們放學後打羽毛球。" />
            </div>
            <div class="form-group" style="grid-column:1 / -1;">
              <label>段考考點提示（選填）</label>
              <input id="mv-note" class="form-input" placeholder="例如：球類運動不加冠詞 the。" />
            </div>
          </div>
          <button class="btn btn-primary" onclick="addManualVocabItem()">➕ 新增單字至本單元</button>
        </div>

        <div class="content-card">
          <h3 style="font-size:1.15rem;font-weight:900;color:#0f172a;margin-bottom:8px;">📦 跨年級教材包匯入／匯出 ＆ 開發者檔案擴充說明</h3>
          <p style="font-size:0.88rem;color:#475569;line-height:1.65;margin-bottom:14px;">
            • <strong>JSON 教材包一鍵匯入：</strong>您可以將整個學習進度與自訂年級匯出成 <code>.json</code> 備份，或直接匯入新學期的年級 JSON 教材包。<br/>
            • <strong>程式碼模組擴充：</strong>未來若要新增完整新冊別檔案，只需在 <code>web/data/</code> 資料夾放入新的 JS 教材檔並呼叫 <code>window.registerHanlinGrade(...)</code>，系統即會自動顯示於上方年級切換器！
          </p>
          <div style="display:flex;gap:12px;flex-wrap:wrap;">
            <button class="btn btn-success" onclick="exportAllData()">📤 匯出備份所有年級題庫與進度 (.json)</button>
            <label class="btn" style="cursor:pointer;">
              📥 匯入年級教材包或還原進度 (.json)
              <input type="file" accept=".json" style="display:none;" onchange="importAllData(event)" />
            </label>
          </div>
        </div>
      </div>
    `;
  }

  window.addEventListener("keydown", function (e) {
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
    if (state.currentTab === "vocab" && state.vocabSubMode === "flashcard") {
      if (e.code === "Space") {
        e.preventDefault();
        window.flipFlashcard();
      } else if (e.code === "ArrowRight") {
        window.moveFlashcard(1);
      } else if (e.code === "ArrowLeft") {
        window.moveFlashcard(-1);
      }
    }
  });

  window.addEventListener("DOMContentLoaded", function () {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
    fetch("/api/load-user-data")
      .then(r => (r.ok ? r.json() : null))
      .then(diskData => {
        if (diskData && typeof diskData === "object") {
          if (Array.isArray(diskData.customGrades) && diskData.customGrades.length > 0 && state.customGrades.length === 0) {
            state.customGrades = diskData.customGrades;
          }
          if (diskData.customUnits && Object.keys(state.customUnits).length === 0) {
            state.customUnits = diskData.customUnits;
          }
          if (diskData.customItems) {
            state.customItems = Object.assign({}, state.customItems, diskData.customItems);
          }
          saveState();
        }
        renderAll();
      })
      .catch(() => {
        renderAll();
      });
  });
})();
