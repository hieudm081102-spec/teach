"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const OP_OPTIONS = [
  { id: "ADD", label: "Cộng", symbol: "+", color: "mint" },
  { id: "SUBTRACT", label: "Trừ", symbol: "−", color: "blue" },
  { id: "MULTIPLY", label: "Nhân", symbol: "×", color: "yellow" },
  { id: "DIVIDE", label: "Chia", symbol: "÷", color: "pink" },
];

export default function MathGradeTwoPage() {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [operations, setOperations] = useState(["ADD"]);
  const [numberRange, setNumberRange] = useState("100");
  const [questionCount, setQuestionCount] = useState("10");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [worksheet, setWorksheet] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [startedAt, setStartedAt] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const answeredCount = useMemo(
    () => questions.filter((q) => String(answers[q.id] ?? "").trim() !== "").length,
    [questions, answers]
  );

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Escape" && modalOpen && !loading) setModalOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, loading]);

  function toggleOperation(id) {
    setOperations((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  async function createWorksheet(event) {
    event?.preventDefault();
    if (!operations.length) {
      setError("Vui lòng chọn ít nhất một phép tính.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/math/worksheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operations,
          numberRange: Number(numberRange),
          questionCount: Number(questionCount),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Không thể tạo bài tập.");
      setWorksheet(data.worksheet);
      setQuestions(data.questions.map((q) => ({ ...q, id: q.id || q.question_number })));
      setAnswers({});
      setResult(null);
      setStartedAt(Date.now());
      setModalOpen(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function finishWorksheet() {
    if (answeredCount < questions.length &&
        !window.confirm(`Bé còn ${questions.length - answeredCount} câu chưa trả lời. Bạn vẫn muốn nộp bài chứ?`)) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(`/api/math/worksheets/${worksheet.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: questions.map((q) => ({
            questionId: q.id,
            answer: String(answers[q.id] ?? "").trim(),
          })),
          durationSeconds: Math.floor((Date.now() - startedAt) / 1000),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Không thể nộp bài.");
      setResult(data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function resetToNew() {
    setWorksheet(null);
    setQuestions([]);
    setAnswers({});
    setResult(null);
    setModalOpen(true);
  }

  return (
    <main className="math-page">
      {!worksheet ? (
        <>
          <section className="math-hero">
            <div className="math-hero-copy">
              <span className="math-eyebrow">HỌC TẬP · LỚP 2</span>
              <h1>TOÁN HỌC</h1>
              <p>Cùng con khám phá thế giới toán học.</p>
              <span className="math-grade-pill">✏️ Đang học: Lớp 2</span>
            </div>
            <div className="math-hero-art" aria-hidden="true">
              <span>＋</span><span>−</span><span>×</span><span>÷</span>
            </div>
          </section>

          <section className="math-tools-grid" aria-label="Công cụ Toán học">
            <button className="math-tool-card math-tool-primary" onClick={() => { setError(""); setModalOpen(true); }}>
              <span className="math-tool-icon">✎</span>
              <strong>Tạo bài tập</strong>
              <span>Tự tạo đề Toán theo lựa chọn của bé</span>
              <span className="math-tool-action">Bắt đầu <b>→</b></span>
            </button>
            {["Luyện tập theo chủ đề", "Thử thách mỗi ngày", "Lịch sử học tập"].map((label, i) => (
              <div className="math-tool-card math-tool-disabled" key={label} aria-disabled="true">
                <span className="math-tool-icon">{["▦", "☆", "◷"][i]}</span>
                <strong>{label}</strong>
                <span>Nội dung đang được phát triển</span>
                <span className="math-coming-soon">COMING SOON</span>
              </div>
            ))}
          </section>
        </>
      ) : (
        <section className="math-work-area">
          <div className="math-work-heading">
            <div>
              <span className="math-eyebrow">TOÁN HỌC · LỚP 2</span>
              <h1>{result ? "BÉ ĐÃ HOÀN THÀNH BÀI TẬP!" : worksheet.title}</h1>
              <p>{worksheet.question_count} câu hỏi · Hãy làm thật bình tĩnh nhé!</p>
            </div>
            {!result && <div className="math-progress"><strong>{answeredCount}/{questions.length}</strong><span> câu đã trả lời</span><div><i style={{ width: `${questions.length ? answeredCount / questions.length * 100 : 0}%` }} /></div></div>}
          </div>

          {result ? (
            <>
              <div className="math-result-summary">
                <div><strong>{result.summary.score}/10</strong><span>Điểm số</span></div>
                <div><strong>{result.summary.correct}</strong><span>Câu đúng</span></div>
                <div><strong>{result.summary.wrong}</strong><span>Câu sai</span></div>
                <div><strong>{result.summary.unanswered}</strong><span>Chưa trả lời</span></div>
                <div><strong>{result.summary.completionRate}%</strong><span>Hoàn thành</span></div>
              </div>
              <div className="math-review-grid">
                {result.review.map((item) => (
                  <article className={`math-question-card ${item.isCorrect ? "is-correct" : item.userAnswer ? "is-wrong" : "is-empty"}`} key={item.questionId}>
                    <span className="math-question-number">Câu {item.questionNumber}</span>
                    <h3>{item.questionText.replace("?", item.correctAnswer)}</h3>
                    <p>Bé trả lời: <b>{item.userAnswer || "Chưa trả lời"}</b></p>
                    <p>Đáp án: <b>{item.correctAnswer}</b></p>
                    {item.solutionSteps?.length > 0 && <ol>{item.solutionSteps.map((step, index) => <li key={index}>{step}</li>)}</ol>}
                  </article>
                ))}
              </div>
              <div className="math-result-actions">
                <button className="math-secondary-button" onClick={() => { setWorksheet(null); setResult(null); }}>Về trang Toán học</button>
                <button className="math-primary-button" onClick={resetToNew}>Làm bài mới</button>
              </div>
            </>
          ) : (
            <>
              <div className="math-questions-grid">
                {questions.map((q, index) => (
                  <label className="math-question-card" key={q.id}>
                    <span className="math-question-number">Câu {index + 1}</span>
                    <strong>{q.question_text.replace("?", "")}</strong>
                    <input
                      type="number"
                      inputMode="numeric"
                      step="1"
                      min="0"
                      placeholder="?"
                      aria-label={`Đáp án câu ${index + 1}`}
                      value={answers[q.id] ?? ""}
                      onChange={(event) => {
                        const value = event.target.value;
                        if (value === "" || /^\d+$/.test(value)) setAnswers((current) => ({ ...current, [q.id]: value }));
                      }}
                    />
                  </label>
                ))}
              </div>
              {error && <p className="math-error" role="alert">{error}</p>}
              <div className="math-submit-row">
                <button className="math-secondary-button" onClick={() => { if (window.confirm("Bạn muốn rời bài tập hiện tại? Tiến độ chưa nộp sẽ không được lưu.")) { setWorksheet(null); setQuestions([]); } }}>Thoát bài tập</button>
                <button className="math-primary-button" onClick={finishWorksheet} disabled={submitting}>
                  {submitting ? "Đang chấm bài..." : "Hoàn thành bài tập"}
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {error && !worksheet && <p className="math-error" role="alert">{error}</p>}

      {modalOpen && (
        <div className="math-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !loading) setModalOpen(false); }}>
          <section className="math-modal" role="dialog" aria-modal="true" aria-labelledby="math-modal-title">
            <button className="math-modal-close" type="button" aria-label="Đóng" onClick={() => setModalOpen(false)} disabled={loading}>×</button>
            <span className="math-eyebrow">CÁ NHÂN HÓA BÀI HỌC</span>
            <h2 id="math-modal-title">TẠO BÀI TẬP TOÁN</h2>
            <p className="math-modal-description">Chọn nội dung phù hợp để bé bắt đầu luyện tập.</p>
            <form onSubmit={createWorksheet}>
              <fieldset className="math-fieldset">
                <legend>1. Chọn phép tính <small>(có thể chọn nhiều)</small></legend>
                <div className="math-operation-options">
                  {OP_OPTIONS.map((op) => (
                    <button type="button" key={op.id} className={`math-operation ${op.color} ${operations.includes(op.id) ? "selected" : ""}`} aria-pressed={operations.includes(op.id)} onClick={() => toggleOperation(op.id)}>
                      <b>{op.symbol}</b><span>{op.label}</span><i>{operations.includes(op.id) ? "✓" : "+"}</i>
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="math-select-label">2. Phạm vi số
                <select value={numberRange} onChange={(e) => setNumberRange(e.target.value)}>
                  <option value="20">Trong phạm vi 20</option>
                  <option value="100">Trong phạm vi 100</option>
                  <option value="1000">Trong phạm vi 1000</option>
                </select>
              </label>
              <label className="math-select-label">3. Số lượng câu
                <select value={questionCount} onChange={(e) => setQuestionCount(e.target.value)}>
                  {[10, 20, 30, 40, 50].map((n) => <option key={n} value={n}>{n} câu</option>)}
                </select>
              </label>
              {error && <p className="math-error" role="alert">{error}</p>}
              <button className="math-primary-button math-create-button" type="submit" disabled={loading || !operations.length}>
                {loading ? <><span className="math-spinner" /> Đang tạo đề...</> : "TẠO BÀI TẬP"}
              </button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
