"use client";

import styles from "../pregnancy.module.css";
import { scrollToFoodDetail } from "./FoodSections";

// 3 icon 2D cùng một phong cách: nền hồng nhạt, nét hồng đậm.
const iconProps = { viewBox: "0 0 40 40", fill: "none", "aria-hidden": "true", className: styles.lookupSvg };
const stroke = { stroke: "#CB7087", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" };

function FoodIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="20" cy="23" r="11" fill="#FFD6DC" {...stroke} />
      <path d="M20 12c0-3 1.5-5.5 4-6.5" {...stroke} />
      <path d="M20 12c-3-3-7-2.5-8 0 3 1 6 .8 8 0Z" fill="#EDBECA" {...stroke} />
    </svg>
  );
}

function VitaminIcon() {
  return (
    <svg {...iconProps}>
      <rect x="6" y="15" width="28" height="12" rx="6" transform="rotate(-35 20 21)" fill="#FFD6DC" {...stroke} />
      <path d="M17 14l9 12" {...stroke} />
    </svg>
  );
}

function BasketIcon() {
  return (
    <svg {...iconProps}>
      <path d="M7 17h26l-3 15a2 2 0 0 1-2 1.6H12a2 2 0 0 1-2-1.6L7 17Z" fill="#FFD6DC" {...stroke} />
      <path d="M13 17c0-5 3-9 7-9s7 4 7 9" {...stroke} />
      <path d="M15 23v6M20 23v6M25 23v6" {...stroke} />
    </svg>
  );
}

// Ba card tra cứu: 2 card dẫn tới trang riêng, 1 card cuộn xuống phần thực phẩm.
export default function LookupCards({ onOpenFood, onOpenVitamins }) {
  return (
    <div className={styles.lookupGrid}>
      <button type="button" className={styles.lookupCard} onClick={onOpenFood}>
        <span className={styles.lookupIcon}><FoodIcon /></span>
        <strong>Tra cứu thực phẩm</strong>
        <p>Tìm hiểu những thực phẩm mẹ bầu có thể sử dụng.</p>
      </button>

      <button type="button" className={styles.lookupCard} onClick={onOpenVitamins}>
        <span className={styles.lookupIcon}><VitaminIcon /></span>
        <strong>Tra cứu vitamin &amp; dưỡng chất</strong>
        <p>Tìm hiểu vai trò của các vitamin và dưỡng chất trong thai kỳ.</p>
      </button>

      <button type="button" className={styles.lookupCard} onClick={scrollToFoodDetail}>
        <span className={styles.lookupIcon}><BasketIcon /></span>
        <strong>Thực phẩm nên ăn</strong>
        <p>Khám phá gợi ý thực phẩm theo từng tuần thai.</p>
      </button>
    </div>
  );
}
