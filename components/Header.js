"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

// Thêm chủ đề mới: chỉ cần thêm một dòng vào đây, menu tự co giãn cho vừa
const MENU = [
  { href: "/", label: "Trang chủ" },
  { href: "/thethao", label: "Thể Thao" },
  { href: "/chude2", label: "Chủ đề 2" },
  { href: "/chude3", label: "Chủ đề 3" },
  { href: "/chude4", label: "Chủ đề 4" },
  { href: "/chude5", label: "Chủ đề 5" },
];

// Muốn thêm dropdown cho chủ đề khác: thêm một khối giống bên dưới
const DROPDOWN_MENUS = {
  "/thethao": {
    title: "Thể thao",
    items: [
      { label: "Đá bóng", href: "/thethao/bongda" },
      { label: "Bóng chuyền", href: "#" },
      { label: "Cầu lông", href: "#" },
      { label: "Kĩ năng khác", href: "#" },
    ],
  },
};

export default function Header() {
  const pathname = usePathname();

  // Trang con (vd /thethao/bongda) vẫn tính là đang ở mục /thethao
  const activeHref = MENU.find((m) =>
    m.href === "/" ? pathname === "/" : pathname === m.href || pathname.startsWith(m.href + "/")
  )?.href;

  // Vừa bấm là nền xanh đã chạy sang mục mới, không phải chờ trang tải xong
  const [pending, setPending] = useState(null);
  const current = pending ?? activeHref;

  const headerRef = useRef(null);
  const menuRef = useRef(null);
  const dropdownRef = useRef(null);
  const linkRefs = useRef({});
  const closeTimer = useRef(null);
  const slideTimer = useRef(null);
  const lastRect = useRef(null);
  const mounted = useRef(false);
  const currentRef = useRef(current);
  currentRef.current = current;

  const [slide, setSlide] = useState(null); // nền xanh đang trượt (null = không trượt)
  const [dropHref, setDropHref] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [dropLeft, setDropLeft] = useState(12);

  // ===== Nền xanh trượt từ mục cũ sang mục mới =====
  // Bình thường nền xanh là của chính mục đang chọn (luôn hiện đúng chỗ).
  // Chỉ khi đổi mục mới có thêm một nền xanh trượt đi trong khoảng 0,35 giây.
  function measure() {
    const el = linkRefs.current[currentRef.current];
    if (!el) return null;
    return { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight };
  }

  useLayoutEffect(() => {
    const el = linkRefs.current[current];
    const rect = measure();
    const prev = lastRect.current;
    lastRect.current = rect;
    clearTimeout(slideTimer.current);

    // Menu phải cuộn ngang (nhiều chủ đề / màn hình nhỏ): đưa mục đang chọn vào giữa
    const menu = menuRef.current;
    if (menu && el && menu.scrollWidth > menu.clientWidth) {
      const target = el.offsetLeft - (menu.clientWidth - el.offsetWidth) / 2;
      menu.scrollTo({ left: target, behavior: mounted.current ? "smooth" : "auto" });
    }

    const first = !mounted.current;
    mounted.current = true;
    const same = prev && rect && prev.left === rect.left && prev.width === rect.width;
    if (first || !prev || !rect || same) {
      setSlide(null);
      return;
    }

    setSlide({ ...prev, animate: false });                       // bắt đầu ở mục cũ
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setSlide({ ...rect, animate: true })) // trượt sang mục mới
    );
    slideTimer.current = setTimeout(() => setSlide(null), 450);
  }, [current]);

  // Đổi cỡ cửa sổ, font tải xong: ghi nhớ lại vị trí mới
  useEffect(() => {
    const onResize = () => {
      lastRect.current = measure();
    };
    window.addEventListener("resize", onResize);
    if (document.fonts) document.fonts.ready.then(onResize);
    let ro;
    if (menuRef.current && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(onResize);
      ro.observe(menuRef.current);
    }
    return () => {
      window.removeEventListener("resize", onResize);
      if (ro) ro.disconnect();
      clearTimeout(slideTimer.current);
    };
  }, []);

  // Trang đã đổi xong thì bỏ trạng thái "vừa bấm"; phòng khi chuyển trang lỗi thì tự bỏ sau 4 giây
  useEffect(() => {
    setPending(null);
  }, [pathname]);
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => setPending(null), 4000);
    return () => clearTimeout(t);
  }, [pending]);

  // ===== Dropdown =====
  const canHover = () => window.matchMedia("(hover: hover)").matches;

  function openDropdown(href, linkEl) {
    clearTimeout(closeTimer.current);
    setDropHref(href);
    setIsOpen(true);

    const headerRect = headerRef.current.getBoundingClientRect();
    const linkRect = linkEl.getBoundingClientRect();
    const width = dropdownRef.current ? dropdownRef.current.offsetWidth : 420;
    const maxLeft = headerRect.width - width - 12;
    setDropLeft(Math.max(12, Math.min(linkRect.left - headerRect.left, maxLeft)));
  }

  // Đóng sau một chút (để kịp di chuột từ mục xuống bảng)
  function closeDropdown() {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setIsOpen(false), 250);
  }

  // Đóng ngay (khi chuột sang mục khác không có dropdown)
  function closeNow() {
    clearTimeout(closeTimer.current);
    setIsOpen(false);
  }

  useEffect(() => {
    function onClick(e) {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target) &&
        menuRef.current && !menuRef.current.contains(e.target)
      ) {
        closeDropdown();
      }
    }
    document.addEventListener("click", onClick);
    window.addEventListener("resize", closeDropdown);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("resize", closeDropdown);
      clearTimeout(closeTimer.current);
    };
  }, []);

  // Đổi trang thì đóng dropdown
  useEffect(() => {
    clearTimeout(closeTimer.current);
    setIsOpen(false);
  }, [pathname]);

  const config = dropHref ? DROPDOWN_MENUS[dropHref] : null;

  return (
    <header className="site-header" ref={headerRef}>
      <div className="header-inner">
        <Link className="logo" href="/thethao">Daycon</Link>

        {/* Thanh kính chứa các chủ đề, nằm giữa logo và nút bên phải */}
        <nav className="menu" aria-label="Chủ đề">
          <div className={"menu-scroll" + (slide ? " sliding" : "")} ref={menuRef}>
            <span
              className="nav-pill"
              style={{
                left: slide ? slide.left : 0,
                top: slide ? slide.top : 0,
                width: slide ? slide.width : 0,
                height: slide ? slide.height : 0,
                display: slide ? "block" : "none",
                transition: slide && slide.animate ? undefined : "none",
              }}
            />
            {MENU.map((item) => {
              const hasDropdown = Boolean(DROPDOWN_MENUS[item.href]);
              const isActive = item.href === current;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  ref={(el) => {
                    linkRefs.current[item.href] = el;
                  }}
                  aria-current={item.href === activeHref ? "page" : undefined}
                  className={"nav-link" + (isActive ? " active" : "")}
                  onMouseEnter={(e) => {
                    if (!canHover()) return;
                    if (hasDropdown) openDropdown(item.href, e.currentTarget);
                    else closeNow();
                  }}
                  onMouseLeave={() => {
                    if (hasDropdown && canHover()) closeDropdown();
                  }}
                  onClick={(e) => {
                    // Điện thoại: bấm vào link có dropdown thì mở/đóng dropdown
                    if (hasDropdown && !canHover()) {
                      e.preventDefault();
                      if (isOpen && dropHref === item.href) closeDropdown();
                      else openDropdown(item.href, e.currentTarget);
                      return;
                    }
                    const modified = e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;
                    if (!modified && item.href !== current) setPending(item.href);
                  }}
                >
                  {/* data-label giữ sẵn chỗ cho chữ đậm, tránh menu bị giật khi đổi mục */}
                  <span className="nav-label" data-label={item.label}>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="header-actions">
          <button className="search-button" type="button" aria-label="Tìm kiếm">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.5" y2="16.5" />
            </svg>
          </button>
          <Link className="login-link" href="/dangnhap">Đăng nhập</Link>
        </div>
      </div>

      <div
        ref={dropdownRef}
        className={"dropdown" + (isOpen ? " open" : "")}
        style={{ left: dropLeft }}
        onMouseEnter={() => clearTimeout(closeTimer.current)}
        onMouseLeave={() => canHover() && closeDropdown()}
      >
        {config && (
          <>
            <Link className="dropdown-title" href={dropHref}>{config.title}</Link>
            <div className="dropdown-grid">
              {config.items.map((it) => (
                <Link key={it.label} className="dropdown-item" href={it.href}>
                  {it.label}
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </header>
  );
}
