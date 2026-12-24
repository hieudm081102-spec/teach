"use client";

import { useMemo, useState } from "react";

const OPS = [
  { id: "ADD", label: "Cộng", symbol: "+", color: "mint" },
  { id: "SUBTRACT", label: "Trừ", symbol: "−", color: "blue" },
  { id: "MULTIPLY", label: "Nhân", symbol: "×", color: "yellow" },
  { id: "DIVIDE", label: "Chia", symbol: "÷", color: "pink" },
];
const COUNT_OPTIONS = [5, 10, 15, 20, 30];
const RANGE_OPTIONS = [20, 100, 1000];

export default function MathGradeTwoPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [grade, setGrade] = useState(2);
  const [type, setType] = useState("");
  const [operations, setOperations] = useState(["ADD"]);
  const [numberRange, setNumberRange] = useState(100);
  const [difficulty, setDifficulty] = useState("EASY");
  const [count, setCount] = useState(10);
  const [theme, setTheme] = useState("RANDOM");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [worksheet, setWorksheet] = useState(null);
  const [answers, setAnswers] = useState({});
  const [hints, setHints] = useState({});
  const [showSolutions, setShowSolutions] = useState({});
  const [checked, setChecked] = useState(false);

  const doneCount = useMemo(() => worksheet?.questions.filter((q) => answers[q.question_number] !== undefined && String(answers[q.question_number]).trim() !== "").length || 0, [worksheet, answers]);
  const correctCount = useMemo(() => worksheet?.questions.filter((q) => String(answers[q.question_number] ?? "").trim() === String(q.answer)).length || 0, [worksheet, answers]);

  function toggleOperation(id) {
    setOperations((old) => old.includes(id) ? old.filter((x) => x !== id) : [...old, id]);
  }

  function openCreator() {
    setError(""); setWorksheet(null); setAnswers({}); setChecked(false);
    setGrade(2); setType(""); setOperations(["ADD"]); setNumberRange(100);
    setDifficulty("EASY"); setCount(10); setTheme("RANDOM"); setModalOpen(true);
  }

  async function createWorksheet(event) {
    event?.preventDefault();
    if (!grade || !type || !operations.length) { setError("Vui lòng chọn lớp, dạng bài và ít nhất một phép tính."); return; }
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/math/ai-generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grade, exerciseType: type, operations, numberRange: Number(numberRange), difficulty, questionCount: Number(count), theme }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Chưa thể tạo bài tập. Vui lòng thử lại.");
      setWorksheet(data); setAnswers({}); setHints({}); setShowSolutions({}); setChecked(false); setModalOpen(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  function resetAnswers() { setAnswers({}); setHints({}); setShowSolutions({}); setChecked(false); }

  if (worksheet) {
    const total = worksheet.questions.length;
    return (
      <main className="math-page">
        <section className="math-work-area">
          <div className="math-work-heading">
            <div><span className="math-eyebrow">BÀI TẬP AI · LỚP {worksheet.grade}</span><h1>{worksheet.exercise_type === "WORD_PROBLEM" ? "TOÁN CÓ LỜI VĂN" : "LUYỆN TẬP PHÉP TÍNH"}</h1><p>{total} câu hỏi · {worksheet.difficulty_label} · Bài tập tạm thời, không lưu vào tài khoản.</p></div>
            <div className="math-progress"><strong>{doneCount}/{total}</strong><span> câu đã trả lời</span><div><i style={{width:`${total ? doneCount / total * 100 : 0}%`}} /></div></div>
          </div>
          {checked && <div className="math-result-summary"><div><strong>{correctCount}/{total}</strong><span>Câu đúng</span></div><div><strong>{total - correctCount}</strong><span>Câu cần xem lại</span></div><div><strong>{Math.round(correctCount / total * 100)}%</strong><span>Kết quả</span></div></div>}
          <div className="math-questions-grid">
            {worksheet.questions.map((q) => {
              const value = String(answers[q.question_number] ?? "").trim();
              const isCorrect = value !== "" && Number(value) === Number(q.answer);
              return <article className={`math-question-card ${checked ? (isCorrect ? "is-correct" : "is-wrong") : ""}`} key={q.question_number}>
                <span className="math-question-number">Câu {q.question_number}</span>
                <strong>{q.question}</strong>
                <div className="math-answer-row"><input type="number" inputMode="numeric" step="1" placeholder="Đáp án" aria-label={`Đáp án câu ${q.question_number}`} value={answers[q.question_number] ?? ""} onChange={(e) => {setAnswers((old) => ({...old, [q.question_number]: e.target.value})); setChecked(false);}} />{q.unit && <span>{q.unit}</span>}</div>
                {q.hint && <button className="math-inline-action" type="button" onClick={() => setHints((old) => ({...old, [q.question_number]: !old[q.question_number]}))}>💡 Gợi ý</button>}
                {hints[q.question_number] && <p className="math-hint">{q.hint}</p>}
                {checked && <p className="math-feedback">{isCorrect ? "✓ Chính xác!" : `Đáp án đúng: ${q.answer}${q.unit ? " " + q.unit : ""}`}</p>}
                {(checked || showSolutions[q.question_number]) && <div className="math-solution"><b>Lời giải</b><ol>{(q.solution || []).map((s,i)=><li key={i}>{s}</li>)}</ol></div>}
                {!checked && <button className="math-inline-action" type="button" onClick={() => setShowSolutions((old)=>({...old,[q.question_number]:!old[q.question_number]}))}>{showSolutions[q.question_number] ? "Ẩn lời giải" : "Xem lời giải"}</button>}
              </article>;
            })}
          </div>
          <div className="math-submit-row">
            <button className="math-secondary-button" onClick={() => {setWorksheet(null); resetAnswers();}}>Thoát bài tập</button>
            {!checked ? <button className="math-primary-button" onClick={() => setChecked(true)}>Kiểm tra bài làm</button> : <><button className="math-secondary-button" onClick={resetAnswers}>Làm lại bài</button><button className="math-primary-button" onClick={openCreator}>Tạo bộ bài mới</button></>}
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="math-page">
      <section className="math-hero"><div className="math-hero-copy"><span className="math-eyebrow">HỌC TẬP · TOÁN HỌC</span><h1>TOÁN HỌC</h1><p>Cùng con khám phá thế giới toán học.</p><span className="math-grade-pill">✏️ Lớp 1 – 5</span></div><div className="math-hero-art" aria-hidden="true"><span>＋</span><span>−</span><span>×</span><span>÷</span></div></section>
      <section className="math-tools-grid" aria-label="Công cụ Toán học">
        <button className="math-tool-card math-tool-primary" onClick={openCreator}><span className="math-tool-icon">✎</span><strong>Tạo bài tập</strong><span>Tạo đề Toán cá nhân hóa bằng Gemini AI</span><span className="math-tool-action">Bắt đầu <b>→</b></span></button>
        {["Luyện tập theo chủ đề", "Thử thách mỗi ngày", "Lịch sử học tập"].map((label,i)=><div className="math-tool-card math-tool-disabled" key={label} aria-disabled="true"><span className="math-tool-icon">{["▦","☆","◷"][i]}</span><strong>{label}</strong><span>Nội dung đang được phát triển</span><span className="math-coming-soon">COMING SOON</span></div>)}
      </section>
      {error && <p className="math-error" role="alert">{error}</p>}
      {modalOpen && <div className="math-modal-backdrop" onMouseDown={(e)=>{if(e.target===e.currentTarget&&!loading)setModalOpen(false);}}>
        <section className="math-modal math-ai-modal" role="dialog" aria-modal="true" aria-labelledby="math-modal-title">
          <button className="math-modal-close" type="button" aria-label="Đóng" onClick={()=>setModalOpen(false)} disabled={loading}>×</button>
          <span className="math-eyebrow">CÁ NHÂN HÓA BÀI HỌC · GEMINI AI</span><h2 id="math-modal-title">TẠO BÀI TẬP TOÁN</h2><p className="math-modal-description">Chọn lần lượt các thông tin, tùy chọn phù hợp sẽ hiện ra bên dưới.</p>
          <form onSubmit={createWorksheet}>
            <fieldset className="math-fieldset"><legend>1. Bé đang học lớp nào?</legend><div className="math-grade-options">{[1,2,3,4,5].map((g)=><button type="button" key={g} className={`math-choice ${grade===g?"selected":""}`} onClick={()=>{setGrade(g);setType("");setOperations(["ADD"]);setNumberRange(g===1?20:100);}}>{grade===g?"✓ ":""}Lớp {g}</button>)}</div></fieldset>
            <fieldset className="math-fieldset"><legend>2. Bé muốn luyện dạng nào?</legend><div className="math-type-options"><button type="button" className={`math-type-card ${type==="ARITHMETIC"?"selected":""}`} onClick={()=>setType("ARITHMETIC")}><b>＋ − × ÷</b><strong>Phép tính</strong><span>Luyện tập cộng, trừ, nhân, chia.</span></button><button type="button" className={`math-type-card ${type==="WORD_PROBLEM"?"selected":""}`} onClick={()=>setType("WORD_PROBLEM")}><b>📖</b><strong>Toán có lời văn</strong><span>Giải quyết tình huống gần gũi.</span></button></div></fieldset>
            {type && <div className="math-config-reveal">
              <fieldset className="math-fieldset"><legend>3. Chọn phép tính <small>(có thể chọn nhiều)</small></legend><div className="math-operation-options">{OPS.filter(op=>grade===1?["ADD","SUBTRACT"].includes(op.id):grade===2?true:true).map(op=><button type="button" key={op.id} className={`math-operation ${op.color} ${operations.includes(op.id)?"selected":""}`} aria-pressed={operations.includes(op.id)} onClick={()=>toggleOperation(op.id)}><b>{op.symbol}</b><span>{op.label}</span><i>{operations.includes(op.id)?"✓":"+"}</i></button>)}</div></fieldset>
              <label className="math-select-label">4. Phạm vi số<select value={numberRange} onChange={(e)=>setNumberRange(Number(e.target.value))}>{RANGE_OPTIONS.filter(n=>grade===1?n===20:n===20||n===100||grade>=3&&n===1000).map(n=><option key={n} value={n}>0 – {n.toLocaleString("vi-VN")}</option>)}</select></label>
              <label className="math-select-label">5. Độ khó<select value={difficulty} onChange={(e)=>setDifficulty(e.target.value)}><option value="EASY">Dễ</option><option value="MEDIUM">Trung bình</option><option value="HARD">Khó</option></select></label>
              <label className="math-select-label">6. Số lượng câu<select value={count} onChange={(e)=>setCount(Number(e.target.value))}>{COUNT_OPTIONS.map(n=><option key={n} value={n}>{n} câu</option>)}</select></label>
              {type==="WORD_PROBLEM" && <label className="math-select-label">7. Chủ đề tình huống<select value={theme} onChange={(e)=>setTheme(e.target.value)}>{[["RANDOM","Ngẫu nhiên"],["SCHOOL","Trường học"],["FAMILY","Gia đình"],["SHOPPING","Mua sắm"],["ANIMALS","Động vật"],["FRUITS","Hoa quả"],["SPORTS","Thể thao"],["DAILY_LIFE","Đời sống hằng ngày"]].map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label>}
            </div>}
            {error && <p className="math-error" role="alert">{error}</p>}
            {loading && <p className="math-loading-note"><span className="math-spinner" /> Đang chuẩn bị những bài toán thú vị cho bé...</p>}
            <button className="math-primary-button math-create-button" type="submit" disabled={loading||!type||!operations.length}>{loading?"ĐANG TẠO BÀI...":"HOÀN THÀNH – TẠO BÀI TẬP"}</button>
          </form>
        </section>
      </div>}
    </main>
  );
}
