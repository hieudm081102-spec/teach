"use client";

import { useCallback, useEffect, useState } from "react";
import "./vietnamese.css";

const EMPTY_CONFIG = { topics: [], durations: [], levels: [], genres: [], skills: [], questionCounts: [] };

export default function VietnamesePage() {
  const [config, setConfig] = useState(EMPTY_CONFIG);
  const [configLoading, setConfigLoading] = useState(true);
  const [configError, setConfigError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [topicId, setTopicId] = useState("");
  const [durationId, setDurationId] = useState("");
  const [levelId, setLevelId] = useState("");
  const [genreId, setGenreId] = useState("");
  const [skillIds, setSkillIds] = useState([]);
  const [questionCount, setQuestionCount] = useState("");
  const [storyIdea, setStoryIdea] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState("");
  const [storyData, setStoryData] = useState(null);
  const [showQuestions, setShowQuestions] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [fontSize, setFontSize] = useState(19);

  const loadConfig = useCallback(async () => {
    setConfigLoading(true);
    setConfigError("");
    try {
      const response = await fetch("/api/vietnamese/reading-config", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Không thể tải dữ liệu cấu hình.");
      setConfig(data);
      setTopicId((current) => current || data.topics?.[0]?.id || "");
      setDurationId((current) => current || data.durations?.[0]?.id || "");
      setLevelId((current) => current || data.levels?.[0]?.id || "");
      setGenreId((current) => current || data.genres?.[0]?.id || "");
      setQuestionCount((current) => current || String(data.questionCounts?.[0] ?? ""));
    } catch (error) {
      setConfigError(error.message || "Không thể tải cấu hình.");
    } finally {
      setConfigLoading(false);
    }
  }, []);

  useEffect(() => { loadConfig(); }, [loadConfig]);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKeyDown = (event) => { if (event.key === "Escape" && !generating) setModalOpen(false); };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [modalOpen, generating]);

  const toggleSkill = (id) => {
    setSkillIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const canGenerate = Boolean(topicId && durationId && levelId && genreId && skillIds.length && questionCount && !generating);

  async function handleGenerate(event) {
    event.preventDefault();
    if (!canGenerate) return;
    setGenerating(true);
    setGenerateError("");
    try {
      const response = await fetch("/api/vietnamese/generate-story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topicId, durationId, levelId, genreId, skillIds, questionCount: Number(questionCount), storyIdea }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Không thể tạo truyện.");
      const detailResponse = await fetch(`/api/vietnamese/stories/${data.story.id}`, { cache: "no-store" });
      const detail = await detailResponse.json();
      if (!detailResponse.ok) throw new Error(detail.error || "Truyện đã tạo nhưng chưa tải được nội dung đọc.");
      setStoryData(detail);
      setShowQuestions(false);
      setFocusMode(false);
      setModalOpen(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setGenerateError(error.message || "Đã xảy ra lỗi. Vui lòng thử lại.");
    } finally {
      setGenerating(false);
    }
  }

  if (storyData) {
    const { story, questions } = storyData;
    return (
      <main className={`vn-page ${focusMode ? "vn-focus-mode" : ""}`}>
        <div className="vn-reader-topbar">
          <button className="vn-back-button" onClick={() => { setStoryData(null); setShowQuestions(false); }}>← Danh sách chức năng</button>
          <div className="vn-reader-tools">
            <button onClick={() => setFontSize((size) => Math.max(16, size - 1))} aria-label="Giảm cỡ chữ">A−</button>
            <button onClick={() => setFontSize((size) => Math.min(26, size + 1))} aria-label="Tăng cỡ chữ">A+</button>
            <button onClick={() => setFocusMode((value) => !value)}>{focusMode ? "Thoát tập trung" : "Đọc tập trung"}</button>
          </div>
        </div>
        <article className="vn-reader-card">
          <div className="vn-reader-meta"><span>{story.topic}</span><span>{story.level}</span><span>{story.duration}</span><span>{story.genre}</span></div>
          <h1>{story.title}</h1>
          {story.summary ? <p className="vn-story-summary">{story.summary}</p> : null}
          <div className="vn-story-content" style={{ fontSize: `${fontSize}px` }}>
            {story.content.split(/\n{2,}/).map((paragraph, index) => paragraph.trim() ? <p key={index}>{paragraph.trim()}</p> : null)}
          </div>
          <div className="vn-story-footer"><span>Khoảng {story.estimated_minutes} phút đọc</span><span>{story.word_count} từ</span></div>
          <button className="vn-primary-button vn-questions-toggle" onClick={() => setShowQuestions((value) => !value)}>
            {showQuestions ? "Ẩn câu hỏi" : "Đọc hiểu câu chuyện"} <span>↓</span>
          </button>
          {showQuestions && (
            <section className="vn-questions-section">
              <div className="vn-section-heading"><span className="vn-section-icon">✎</span><div><h2>Cùng đọc hiểu nhé!</h2><p>Chọn đáp án mà bé cho là đúng nhất.</p></div></div>
              {questions.map((question, index) => (
                <div className="vn-question-card" key={question.id || index}>
                  <h3><span>{index + 1}</span>{question.question}</h3>
                  <div className="vn-answer-options">
                    {(Array.isArray(question.options) ? question.options : []).map((option, optionIndex) => (
                      <div className="vn-answer-option" key={`${index}-${optionIndex}`}><b>{String.fromCharCode(65 + optionIndex)}</b><span>{option}</span></div>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          )}
        </article>
      </main>
    );
  }

  return (
    <main className="vn-page">
      <section className="vn-hero">
        <div className="vn-hero-copy"><span className="vn-eyebrow">HỌC TẬP · TIẾNG VIỆT</span><h1>Nuôi dưỡng tình yêu<br />với những câu chuyện</h1><p>Mỗi câu chuyện là một chuyến phiêu lưu nhỏ, giúp bé đọc tốt hơn và khám phá nhiều điều hay.</p></div>
        <div className="vn-hero-art" aria-hidden="true"><span>✦</span><span>📖</span><span>☘</span></div>
      </section>

      <div className="vn-section-title"><div><span className="vn-eyebrow">KHÔNG GIAN TIẾNG VIỆT</span><h2>Khám phá hoạt động</h2></div><span className="vn-feature-count">01 hoạt động</span></div>
      {configError ? <div className="vn-error-panel"><p>{configError}</p><button className="vn-secondary-button" onClick={loadConfig}>Thử tải lại</button></div> : null}
      {!configLoading && !configError && !config.topics.length ? (
  <div className="vn-error-panel">
    <p>Database chưa có dữ liệu chủ đề trong bảng reading_topics.</p>
    <button className="vn-secondary-button" onClick={loadConfig}>
      Tải lại
    </button>
  </div>
) : null}
      <section className="vn-feature-grid">
        <button className="vn-feature-card" onClick={() => { setGenerateError(""); setModalOpen(true); }}disabled={configLoading || !config.topics.length}>
          <span className="vn-feature-icon">📖</span><span className="vn-feature-tag">AI SÁNG TÁC</span><strong>Tạo Truyện</strong><span className="vn-feature-description">Tạo câu chuyện phù hợp với trình độ đọc và kỹ năng mà bé muốn rèn luyện.</span><span className="vn-feature-action">{configLoading ? "Đang tải cấu hình…" : "Bắt đầu sáng tác →"}</span>
        </button>
      </section>

      {modalOpen && (
        <div className="vn-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !generating) setModalOpen(false); }}>
          <form className="vn-modal" onSubmit={handleGenerate}>
            <button type="button" className="vn-modal-close" onClick={() => !generating && setModalOpen(false)} aria-label="Đóng">×</button>
            <span className="vn-eyebrow">AI STORY CREATOR</span><h2>Cùng bé tạo một câu chuyện</h2><p className="vn-modal-intro">Chọn những điều bé muốn khám phá. Daycon sẽ sáng tác một câu chuyện riêng.</p>

            <fieldset className="vn-fieldset"><legend><span>01</span> Chủ đề câu chuyện</legend>
              <label className="vn-form-label" htmlFor="vn-topic">Chủ đề chính <em>*</em></label>
              <select id="vn-topic" value={topicId} onChange={(event) => setTopicId(event.target.value)} required><option value="">Chọn chủ đề</option>{config.topics.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
              <label className="vn-form-label vn-optional-label" htmlFor="vn-idea">Ý tưởng thêm <small>(không bắt buộc)</small></label>
              <textarea id="vn-idea" value={storyIdea} onChange={(event) => setStoryIdea(event.target.value)} maxLength={300} rows={2} placeholder="Ví dụ: Một ngày đáng nhớ cùng gia đình…" />
              <span className="vn-character-count">{storyIdea.length}/300</span>
            </fieldset>

            <fieldset className="vn-fieldset"><legend><span>02</span> Độ khó và thời lượng</legend>
              <label className="vn-form-label" htmlFor="vn-duration">Thời lượng đọc <em>*</em></label>
              <select id="vn-duration" value={durationId} onChange={(event) => setDurationId(event.target.value)} required><option value="">Chọn thời lượng</option>{config.durations.map((item) => <option key={item.id} value={item.id}>{item.name} · khoảng {item.minutes} phút</option>)}</select>
              <span className="vn-form-label">Trình độ đọc <em>*</em><small> Chọn một trình độ</small></span>
              <div className="vn-choice-grid vn-level-grid">{config.levels.map((item) => <button type="button" key={item.id} className={`vn-choice-card ${levelId === item.id ? "selected" : ""}`} onClick={() => setLevelId(item.id)}><span>{item.name}</span>{levelId === item.id ? <b>✓</b> : null}</button>)}</div>
            </fieldset>

            <fieldset className="vn-fieldset"><legend><span>03</span> Thể loại và kỹ năng</legend>
              <span className="vn-form-label">Thể loại truyện <em>*</em><small> Chọn một thể loại có sẵn</small></span>
              <div className="vn-choice-grid vn-genre-grid">{config.genres.map((item) => <button type="button" key={item.id} className={`vn-choice-card ${genreId === item.id ? "selected" : ""}`} onClick={() => setGenreId(item.id)}><span>{item.name}</span>{genreId === item.id ? <b>✓</b> : null}</button>)}</div>
              <span className="vn-form-label vn-skill-label">Kỹ năng muốn rèn luyện <em>*</em><small> Có thể chọn nhiều</small></span>
              <div className="vn-choice-grid vn-skill-grid">{config.skills.map((item) => <button type="button" key={item.id} className={`vn-choice-card ${skillIds.includes(item.id) ? "selected" : ""}`} onClick={() => toggleSkill(item.id)}><span>{item.name}</span>{skillIds.includes(item.id) ? <b>✓</b> : null}</button>)}</div>
            </fieldset>

            <fieldset className="vn-fieldset">
  <legend><span>04</span> Câu hỏi sau khi đọc</legend>

  <span className="vn-form-label">
    Số lượng câu hỏi <em>*</em>
  </span>

  {config.questionCounts.length > 0 ? (
    <div className="vn-choice-grid vn-count-grid">
      {config.questionCounts.map((count) => (
        <button
          type="button"
          key={count}
          className={`vn-choice-card ${
            String(count) === questionCount ? "selected" : ""
          }`}
          onClick={() => setQuestionCount(String(count))}
        >
          <span>{count} câu hỏi</span>
          {String(count) === questionCount ? <b>✓</b> : null}
        </button>
      ))}
    </div>
  ) : (
    <div>
      <input
        type="number"
        min="1"
        max="20"
        value={questionCount}
        onChange={(e) => setQuestionCount(e.target.value)}
        placeholder="Nhập số câu hỏi"
        required
      />
      <p className="vn-field-note">
        Bạn có thể tự chọn số lượng câu hỏi từ 1 đến 20.
      </p>
    </div>
  )}
</fieldset>

            {generateError ? <p className="vn-form-error" role="alert">{generateError}</p> : null}
            <div className="vn-modal-actions"><button type="button" className="vn-secondary-button" onClick={() => !generating && setModalOpen(false)} disabled={generating}>Hủy</button><button type="submit" className="vn-primary-button" disabled={!canGenerate}>{generating ? <><span className="vn-spinner" /> Đang sáng tác…</> : "Tạo Truyện ✨"}</button></div>
            {generating ? <p className="vn-generating-note">Daycon đang viết truyện và chuẩn bị câu hỏi đọc hiểu. Vui lòng đợi một chút nhé!</p> : null}
          </form>
        </div>
      )}
    </main>
  );
}
