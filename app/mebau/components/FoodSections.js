"use client";

import { useRef, useState } from "react";
import styles from "../pregnancy.module.css";
import { getFoodIcon, groupFoods } from "@/lib/pregnancy-content";

export const FOOD_DETAIL_ID = "food-detail";

// Cuộn mượt xuống phần "Thực phẩm nên ăn" (tôn trọng chế độ giảm chuyển động).
export function scrollToFoodDetail() {
  const target = document.getElementById(FOOD_DETAIL_ID);
  if (!target) return;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

// Khung gợi ý dinh dưỡng vuốt ngang.
// - Điện thoại: vuốt tay (cuộn ngang tự nhiên, có scroll-snap).
// - Máy tính: kéo chuột hoặc dùng 2 nút nhỏ.
// - Không tự chạy; nhấn vào khung / "Xem thêm" để cuộn đến phần chi tiết.
export function FoodStrip({ foods, week, hasWeek, ready }) {
  const trackRef = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, startLeft: 0, moved: false });
  const [dragging, setDragging] = useState(false);

  function scrollByPage(direction) {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: "smooth" });
  }

  function onPointerDown(event) {
    if (event.pointerType !== "mouse" || !trackRef.current) return;
    dragRef.current = {
      active: true,
      startX: event.clientX,
      startLeft: trackRef.current.scrollLeft,
      moved: false,
    };
  }

  function onPointerMove(event) {
    const drag = dragRef.current;
    if (!drag.active || !trackRef.current) return;
    const dx = event.clientX - drag.startX;
    if (Math.abs(dx) > 5 && !drag.moved) {
      drag.moved = true;
      setDragging(true);
    }
    if (drag.moved) trackRef.current.scrollLeft = drag.startLeft - dx;
  }

  function endDrag() {
    dragRef.current.active = false;
    setDragging(false);
  }

  // Sau khi kéo, bỏ qua cú click để không bị cuộn xuống nhầm.
  function swallowClickAfterDrag(event) {
    if (dragRef.current.moved) {
      event.stopPropagation();
      event.preventDefault();
      dragRef.current.moved = false;
    }
  }

  let emptyMessage = "";
  if (!hasWeek) emptyMessage = "Nhập thông tin thai kỳ để xem gợi ý dinh dưỡng theo tuần.";
  else if (!ready) emptyMessage = "Mục thực phẩm gợi ý chưa được cài đặt trong cơ sở dữ liệu.";
  else if (!foods.length) emptyMessage = "Chưa có dữ liệu thực phẩm cho tuần thai này.";

  return (
    <section
      className={styles.stripCard}
      aria-label="Gợi ý dinh dưỡng tuần này"
      onClickCapture={swallowClickAfterDrag}
      onClick={emptyMessage ? undefined : scrollToFoodDetail}
      style={emptyMessage ? undefined : { cursor: "pointer" }}
    >
      <div className={styles.stripHead}>
        <div>
          <span className={styles.cardKicker}>DINH DƯỠNG TUẦN {hasWeek ? week : ""}</span>
          <h3>Gợi ý dinh dưỡng tuần này</h3>
        </div>
        {!emptyMessage && (
          <div className={styles.stripControls}>
            <button type="button" className={styles.stripNav} aria-label="Xem mục trước" onClick={(e) => { e.stopPropagation(); scrollByPage(-1); }}>‹</button>
            <button type="button" className={styles.stripNav} aria-label="Xem mục sau" onClick={(e) => { e.stopPropagation(); scrollByPage(1); }}>›</button>
            <button type="button" className={styles.textButton} onClick={(e) => { e.stopPropagation(); scrollToFoodDetail(); }}>Xem thêm</button>
          </div>
        )}
      </div>

      {emptyMessage ? (
        <p className={styles.muted}>{emptyMessage}</p>
      ) : (
        <div
          ref={trackRef}
          className={`${styles.stripTrack} ${dragging ? styles.stripDragging : ""}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
          onPointerCancel={endDrag}
        >
          {foods.map((food) => (
            <div className={styles.stripItem} key={food.id}>
              <span className={styles.stripIcon} aria-hidden="true">{getFoodIcon(food)}</span>
              <strong>{food.name}</strong>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// Phần chi tiết "Thực phẩm nên ăn trong tuần thai này", gom theo nhóm.
export function FoodDetail({ foods, week, hasWeek, ready }) {
  const [openId, setOpenId] = useState(null);
  const groups = groupFoods(foods);

  return (
    <section id={FOOD_DETAIL_ID} className={styles.foodDetail}>
      <div className={styles.sectionHeading}>
        <div>
          <span className={styles.cardKicker}>DINH DƯỠNG THEO TUẦN</span>
          <h2>Thực phẩm nên ăn trong tuần thai này</h2>
          {hasWeek && <p>Tuần thai thứ {week}</p>}
        </div>
      </div>

      {!hasWeek ? (
        <div className={styles.emptyCard}>Mẹ hãy nhập thông tin thai kỳ để xem thực phẩm gợi ý theo tuần.</div>
      ) : !ready ? (
        <div className={styles.emptyCard}>Mục thực phẩm gợi ý chưa được cài đặt trong cơ sở dữ liệu.</div>
      ) : !groups.length ? (
        <div className={styles.emptyCard}>Chưa có dữ liệu thực phẩm cho tuần thai này.</div>
      ) : (
        <>
          {groups.map(({ group, items }) => (
            <div className={styles.foodGroup} key={group}>
              <h3>{group}</h3>
              <div className={styles.foodGrid}>
                {items.map((food) => {
                  const hasMore = Boolean(food.detail || food.source_note);
                  const isOpen = openId === food.id;
                  return (
                    <article className={styles.foodCard} key={food.id}>
                      <span className={styles.foodIcon} aria-hidden="true">{getFoodIcon(food)}</span>
                      <div>
                        <strong>{food.name}</strong>
                        {food.description && <p>{food.description}</p>}
                        {hasMore && (
                          <button
                            type="button"
                            className={styles.textButton}
                            aria-expanded={isOpen}
                            onClick={() => setOpenId(isOpen ? null : food.id)}
                          >
                            {isOpen ? "Thu gọn" : "Xem chi tiết"}
                          </button>
                        )}
                        {isOpen && (
                          <div className={styles.foodMore}>
                            {food.detail && <p>{food.detail}</p>}
                            {food.source_note && <small>{food.source_note}</small>}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
          <p className={styles.disclaimer}>
            Thông tin chỉ mang tính tham khảo chung, không thay thế tư vấn của bác sĩ hoặc chuyên gia dinh dưỡng.
            Mỗi mẹ có thể có nhu cầu và chế độ ăn khác nhau.
          </p>
        </>
      )}
    </section>
  );
}
