"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "../pregnancy.module.css";

export default function LookupModal({ type, onClose }) {
  const isFood = type === "food";
  const title = isFood ? "Tra cứu thực phẩm" : "Tra cứu vitamin & dưỡng chất";
  const description = isFood
    ? "Tìm hiểu thông tin dinh dưỡng của thực phẩm."
    : "Tìm hiểu vai trò và thông tin dinh dưỡng của các vitamin, khoáng chất trong thai kỳ.";
  const [query, setQuery] = useState("");
  const [foods, setFoods] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const timer = useRef(null);
  const requestId = useRef(0);

  const searchFoods = useCallback(async (term) => {
    const id = ++requestId.current;
    setSearching(true);
    setSearchError("");
    try {
      const response = await fetch(`/api/nutrition/search?q=${encodeURIComponent(term)}`, { cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Không thể tìm kiếm thực phẩm lúc này.");
      if (id === requestId.current) setFoods(Array.isArray(result.foods) ? result.foods : []);
    } catch (error) {
      if (id === requestId.current) {
        setFoods([]);
        setSearchError(error.message || "Đã xảy ra lỗi khi tìm kiếm.");
      }
    } finally {
      if (id === requestId.current) setSearching(false);
    }
  }, []);

  useEffect(() => {
    if (!isFood) return;
    const term = query.trim();
    if (term.length < 2) {
      ++requestId.current;
      setFoods([]);
      setSearching(false);
      setSearchError("");
      return;
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => searchFoods(term), 350);
    return () => clearTimeout(timer.current);
  }, [query, isFood, searchFoods]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      clearTimeout(timer.current);
    };
  }, [onClose]);

  async function openFood(food) {
    setSelected(food);
    setDetailLoading(true);
    setDetailError("");
    try {
      const response = await fetch(`/api/nutrition/${encodeURIComponent(food.slug)}?category=${encodeURIComponent(food.foodCategory || "")}`, { cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Không thể tải chi tiết thực phẩm.");
      setSelected(result);
    } catch (error) {
      setDetailError(error.message || "Không thể tải chi tiết thực phẩm.");
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <div className={styles.lookupBackdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={styles.lookupModal} role="dialog" aria-modal="true" aria-labelledby="lookup-title">
        <header className={styles.lookupModalHead}>
          <div>
            <span className={styles.cardKicker}>DAYCON · MẸ BẦU</span>
            <h2 id="lookup-title">{title}</h2>
            <p>{description}</p>
          </div>
          <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Đóng">×</button>
        </header>

        {isFood ? (
          <div className={styles.lookupBody}>
            {selected ? (
              <>
                <button type="button" className={styles.lookupBack} onClick={() => { setSelected(null); setDetailError(""); }}>← Quay lại danh sách</button>
                <div className={styles.lookupDetailHead}>
                  <h3>{selected.description}</h3>
                  <p>{selected.databaseCategory || selected.foodCategory || "Chưa có nhóm thực phẩm"}{selected.dataType ? ` · ${selected.dataType}` : ""}{selected.basis ? ` · ${selected.basis}` : ""}</p>
                </div>
                <section className={`${styles.lookupSafety} ${selected.safetyStatus ? styles[`lookupSafety_${selected.safetyStatus.toLowerCase()}`] : styles.lookupSafety_unknown}`} aria-live="polite">
                  <div className={styles.lookupSafetyHeading}>
                    <strong>{selected.safetyStatus === "SUITABLE" ? "Có thể ăn" : selected.safetyStatus === "CAUTION" ? "Nên hạn chế / cần lưu ý" : selected.safetyStatus === "AVOID" ? "Không nên ăn" : "Chưa có đánh giá an toàn"}</strong>
                    <span>{selected.databaseFoodName ? `Theo dữ liệu Daycon: ${selected.databaseFoodName}` : "Thực phẩm này chưa có trong danh mục đánh giá của Daycon."}</span>
                  </div>
                  {selected.safetyNote && <p><b>Lý do / lưu ý:</b> {selected.safetyNote}</p>}
                  {selected.preparationNote && <p><b>Cách sử dụng:</b> {selected.preparationNote}</p>}
                  {!selected.safetyStatus && <p>Daycon chỉ hiển thị thông tin dinh dưỡng từ nguồn dữ liệu; không tự kết luận thực phẩm an toàn khi chưa có đánh giá trong database.</p>}
                </section>
                {detailLoading ? <div className={styles.lookupStatus}>Đang tải thành phần dinh dưỡng...</div> : detailError ? <div className={styles.lookupError} role="alert">{detailError}</div> : (
                  <>
                    {selected.databaseNutrients?.length > 0 && (
                      <>
                        <h4 className={styles.lookupSubheading}>Dưỡng chất đã lưu trong Daycon</h4>
                        <div className={styles.lookupTableWrap}>
                          <table className={styles.lookupTable}>
                            <thead><tr><th>Chất dinh dưỡng</th><th>Hàm lượng</th><th>Khẩu phần</th></tr></thead>
                            <tbody>{selected.databaseNutrients.map((item, index) => <tr key={`db-${item.name}-${index}`}><td>{item.name}</td><td>{item.amount === null ? "—" : Number(item.amount).toLocaleString("vi-VN", { maximumFractionDigits: 4 })} {item.unit || ""}</td><td>{item.servingSize ? `${Number(item.servingSize).toLocaleString("vi-VN")} ${item.servingUnit || "g"}` : "—"}</td></tr>)}</tbody>
                          </table>
                        </div>
                      </>
                    )}
                    <h4 className={styles.lookupSubheading}>Thành phần dinh dưỡng từ FoodieCrisp</h4>
                    <div className={styles.lookupTableWrap}>
                      <table className={styles.lookupTable}>
                        <thead><tr><th>Chất dinh dưỡng</th><th>Hàm lượng</th><th>Đơn vị</th></tr></thead>
                        <tbody>{(selected.nutrients || []).map((item, index) => <tr key={`${item.name}-${index}`}><td>{item.name}</td><td>{Number(item.amount).toLocaleString("vi-VN", { maximumFractionDigits: 3 })}</td><td>{item.unit || "—"}</td></tr>)}</tbody>
                      </table>
                      {selected.servings?.length > 0 && <p className={styles.lookupSource}>Khẩu phần tham khảo: {selected.servings.map((serving) => `${serving.label} (${serving.grams} g)`).join(" · ")}</p>}
                      {!selected.nutrients?.length && <div className={styles.lookupStatus}>Nguồn dữ liệu này chưa cung cấp thành phần dinh dưỡng chi tiết.</div>}
                    </div>
                  </>
                )}
              </>
            ) : (
              <>
                <label className={styles.lookupSearch}>
                  <span aria-hidden="true">⌕</span>
                  <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nhập tên thực phẩm: chuối, trứng gà, banana..." autoFocus />
                </label>
                <div className={styles.lookupResults} aria-live="polite">
                  {query.trim().length < 2 ? <div className={styles.lookupStatus}>Nhập ít nhất 2 ký tự để bắt đầu tìm kiếm.</div>
                    : searching ? <div className={styles.lookupStatus}>Đang tìm kiếm thực phẩm...</div>
                    : searchError ? <div className={styles.lookupError} role="alert">{searchError}</div>
                    : foods.length === 0 ? <div className={styles.lookupStatus}>Không tìm thấy thực phẩm phù hợp.</div>
                    : foods.map((food) => <button type="button" className={styles.lookupResult} key={food.slug} onClick={() => openFood(food)}><span><strong>{food.description}</strong><small>{[food.foodCategory, food.dataType].filter(Boolean).join(" · ")}</small><small className={`${styles.lookupSafetyBadge} ${food.safetyStatus ? styles[`lookupSafetyBadge_${food.safetyStatus.toLowerCase()}`] : styles.lookupSafetyBadge_unknown}`}>{food.safetyLabel || "Chưa có đánh giá trong Daycon"}</small>{food.safetyNote && <small>{food.safetyNote}</small>}{food.nutrients?.length > 0 && <small className={styles.lookupNutrientPreview}>{food.nutrients.slice(0, 3).map((item) => `${item.name}: ${Number(item.amount).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} ${item.unit || ""}`).join(" · ")}</small>}</span><b>›</b></button>)}
                </div>
                <p className={styles.lookupSource}>Dinh dưỡng: FoodieCrisp / USDA. Đánh giá an toàn: database Daycon (Neon).</p>
              </>
            )}
          </div>
        ) : (
          <div className={styles.lookupBody}>
            <label className={`${styles.lookupSearch} ${styles.lookupSearchDisabled}`}>
              <span aria-hidden="true">⌕</span>
              <input disabled placeholder="Tra cứu sẽ khả dụng khi có nguồn dữ liệu phù hợp..." />
            </label>
            <div className={styles.lookupNotice}>
              <span aria-hidden="true">✿</span>
              <div><strong>Đang chuẩn bị nguồn dữ liệu đáng tin cậy</strong><p>Hiện dự án chưa có nguồn dữ liệu giải thích vai trò, nguồn thực phẩm và hàm lượng vitamin hoặc khoáng chất. Daycon chưa hiển thị kết quả để tránh cung cấp thông tin chưa được xác minh.</p></div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
