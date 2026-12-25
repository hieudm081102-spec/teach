
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { endPomodoroBeforeLogout } from "@/components/pomodoro/store";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

// =====================================
// MENU CHỦ ĐỀ
// =====================================

const MENU = [
  { href: "/", label: "Trang chủ" },
  { href: "/thethao", label: "Thể Thao" },
  { href: "/hoctap", label: "Học Tập" },
  { href: "/chude3", label: "Chủ đề 3" },
  { href: "/chude4", label: "Chủ đề 4" },
  { href: "/mebau", label: "Mẹ Bầu" },
];

// =====================================
// DROPDOWN CHỦ ĐỀ
// =====================================

const DROPDOWN_MENUS = {
  "/hoctap": {
    title: "Học Tập",
    items: [
      { label: "Toán học", href: "/hoctap/toan-hoc" },
      { label: "Tiếng Việt", href: "/hoctap/tieng-viet" },
      { label: "Tiếng Anh", href: "/hoctap/tieng-anh" },
    ],
  },

  "/thethao": {
    title: "Thể thao",
    items: [
      { label: "Đá bóng", href: "/thethao/bongda" },
    ],
  },
};

export default function Header() {
  const pathname = usePathname();

  // =====================================
  // KIỂM TRA ĐĂNG NHẬP
  // =====================================

  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const accountMenuRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function checkLogin() {
      try {
        const res = await fetch("/api/auth/me", {
          cache: "no-store",
        });
        const data = await res.json();

        if (!cancelled) {
          setUser(res.ok && data.loggedIn ? data.user : null);
        }
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setAuthChecked(true);
      }
    }

    checkLogin();

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  // ĐĂNG XUẤT

  async function handleLogout() {
    try {
      await endPomodoroBeforeLogout();
      const res = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (res.ok) {
        setUser(null);
        setAccountOpen(false);
        window.location.href = "/";
      }
    } catch (error) {
      console.error("Lỗi đăng xuất:", error);
    }
  }

  // Đóng menu tài khoản khi nhấn bên ngoài

  useEffect(() => {
    function handleClickOutside(e) {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target)
      ) {
        setAccountOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);

  // Đóng menu tài khoản khi chuyển trang

  useEffect(() => {
    setAccountOpen(false);
  }, [pathname]);

  // =====================================
  // MENU ĐIỀU HƯỚNG
  // =====================================

  const activeHref = MENU.find((m) =>
    m.href === "/"
      ? pathname === "/"
      : pathname === m.href ||
        pathname.startsWith(m.href + "/")
  )?.href;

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

  const [slide, setSlide] = useState(null);
  const [dropHref, setDropHref] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [dropLeft, setDropLeft] = useState(12);

  // =====================================
  // NỀN XANH TRƯỢT
  // =====================================

  function measure() {
    const el = linkRefs.current[currentRef.current];

    if (!el) return null;

    return {
      left: el.offsetLeft,
      top: el.offsetTop,
      width: el.offsetWidth,
      height: el.offsetHeight,
    };
  }

  useLayoutEffect(() => {
    const el = linkRefs.current[current];
    const rect = measure();
    const prev = lastRect.current;

    lastRect.current = rect;
    clearTimeout(slideTimer.current);

    const menu = menuRef.current;

    if (menu && el && menu.scrollWidth > menu.clientWidth) {
      const target =
        el.offsetLeft -
        (menu.clientWidth - el.offsetWidth) / 2;

      menu.scrollTo({
        left: target,
        behavior: mounted.current ? "smooth" : "auto",
      });
    }

    const first = !mounted.current;
    mounted.current = true;

    const same =
      prev &&
      rect &&
      prev.left === rect.left &&
      prev.width === rect.width;

    if (first || !prev || !rect || same) {
      setSlide(null);
      return;
    }

    setSlide({ ...prev, animate: false });

    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        setSlide({ ...rect, animate: true })
      )
    );

    slideTimer.current = setTimeout(
      () => setSlide(null),
      450
    );
  }, [current]);

  // =====================================
  // THAY ĐỔI KÍCH THƯỚC CỬA SỔ
  // =====================================

  useEffect(() => {
    const onResize = () => {
      lastRect.current = measure();
    };

    window.addEventListener("resize", onResize);

    if (document.fonts) {
      document.fonts.ready.then(onResize);
    }

    let ro;

    if (
      menuRef.current &&
      typeof ResizeObserver !== "undefined"
    ) {
      ro = new ResizeObserver(onResize);
      ro.observe(menuRef.current);
    }

    return () => {
      window.removeEventListener("resize", onResize);

      if (ro) ro.disconnect();

      clearTimeout(slideTimer.current);
    };
  }, []);

  // =====================================
  // XỬ LÝ CHUYỂN TRANG
  // =====================================

  useEffect(() => {
    setPending(null);
  }, [pathname]);

  useEffect(() => {
    if (!pending) return;

    const t = setTimeout(
      () => setPending(null),
      4000
    );

    return () => clearTimeout(t);
  }, [pending]);

  // =====================================
  // DROPDOWN CHỦ ĐỀ
  // =====================================

  const canHover = () =>
    window.matchMedia("(hover: hover)").matches;

  function openDropdown(href, linkEl) {
    clearTimeout(closeTimer.current);

    setDropHref(href);
    setIsOpen(true);

    const headerRect =
      headerRef.current.getBoundingClientRect();

    const linkRect = linkEl.getBoundingClientRect();

    const width = dropdownRef.current
      ? dropdownRef.current.offsetWidth
      : 420;

    const maxLeft = headerRect.width - width - 12;

    setDropLeft(
      Math.max(
        12,
        Math.min(
          linkRect.left - headerRect.left,
          maxLeft
        )
      )
    );
  }

  function closeDropdown() {
    clearTimeout(closeTimer.current);

    closeTimer.current = setTimeout(
      () => setIsOpen(false),
      250
    );
  }

  function closeNow() {
    clearTimeout(closeTimer.current);
    setIsOpen(false);
  }

  useEffect(() => {
    function onClick(e) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target) &&
        menuRef.current &&
        !menuRef.current.contains(e.target)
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

  useEffect(() => {
    clearTimeout(closeTimer.current);
    setIsOpen(false);
  }, [pathname]);

  const config = dropHref
    ? DROPDOWN_MENUS[dropHref]
    : null;

  // =====================================
  // GIAO DIỆN HEADER
  // =====================================

  return (
    <header className="site-header" ref={headerRef}>
      <div className="header-inner">

        {/* LOGO */}

        <Link className="logo" href="/">
          Daycon
        </Link>

        {/* MENU CHỦ ĐỀ */}

        <nav className="menu" aria-label="Chủ đề">
          <div
            className={
              "menu-scroll" + (slide ? " sliding" : "")
            }
            ref={menuRef}
          >
            <span
              className="nav-pill"
              style={{
                left: slide ? slide.left : 0,
                top: slide ? slide.top : 0,
                width: slide ? slide.width : 0,
                height: slide ? slide.height : 0,
                display: slide ? "block" : "none",
                transition:
                  slide && slide.animate
                    ? undefined
                    : "none",
              }}
            />

            {MENU.map((item) => {
              const hasDropdown = Boolean(
                DROPDOWN_MENUS[item.href]
              );

              const isActive = item.href === current;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  ref={(el) => {
                    linkRefs.current[item.href] = el;
                  }}
                  aria-current={
                    item.href === activeHref
                      ? "page"
                      : undefined
                  }
                  className={
                    "nav-link" +
                    (isActive ? " active" : "")
                  }
                  onMouseEnter={(e) => {
                    if (!canHover()) return;

                    if (hasDropdown) {
                      openDropdown(
                        item.href,
                        e.currentTarget
                      );
                    } else {
                      closeNow();
                    }
                  }}
                  onMouseLeave={() => {
                    if (hasDropdown && canHover()) {
                      closeDropdown();
                    }
                  }}
                  onClick={(e) => {
                    if (hasDropdown && !canHover()) {
                      e.preventDefault();

                      if (
                        isOpen &&
                        dropHref === item.href
                      ) {
                        closeDropdown();
                      } else {
                        openDropdown(
                          item.href,
                          e.currentTarget
                        );
                      }

                      return;
                    }

                    const modified =
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0;

                    if (
                      !modified &&
                      item.href !== current
                    ) {
                      setPending(item.href);
                    }
                  }}
                >
                  <span
                    className="nav-label"
                    data-label={item.label}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* =================================
             KHU VỰC BÊN PHẢI
        ================================= */}

        <div className="header-actions">

          {/* NÚT TÌM KIẾM */}

          <button
            className="search-button"
            type="button"
            aria-label="Tìm kiếm"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="7" />
              <line
                x1="21"
                y1="21"
                x2="16.5"
                y2="16.5"
              />
            </svg>
          </button>

          {/* AVATAR TÀI KHOẢN */}

          {authChecked && (
            <div
              className={
                "account-menu" +
                (accountOpen ? " account-menu-open" : "")
              }
              ref={accountMenuRef}
            >
              <button
                type="button"
                className="account-avatar"
                aria-label="Tài khoản"
                aria-expanded={accountOpen}
                onClick={() =>
                  setAccountOpen((prev) => !prev)
                }
              >
                <svg
                  width="25"
                  height="25"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="8" r="4" />
                  <path d="M5 21c0-3.9 3.1-7 7-7s7 3.1 7 7" />
                </svg>
              </button>

              {/* MENU TÀI KHOẢN */}

              <div className="account-dropdown">

                {user ? (
                  <>
                    <div className="account-user-info">
                      <span className="account-user-label">
                        Tài khoản của bạn
                      </span>

                      <strong>
                        {user.username}
                      </strong>
                    </div>

                    <button
                      type="button"
                      className="account-dropdown-item logout-item"
                      onClick={handleLogout}
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <path d="M16 17l5-5-5-5" />
                        <path d="M21 12H9" />
                      </svg>

                      Đăng xuất
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      className="account-dropdown-item"
                      onClick={() =>
                        setAccountOpen(false)
                      }
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                        <path d="M10 17l5-5-5-5" />
                        <path d="M15 12H3" />
                      </svg>

                      Đăng nhập
                    </Link>

                    <Link
                      href="/register"
                      className="account-dropdown-item"
                      onClick={() =>
                        setAccountOpen(false)
                      }
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="9" cy="8" r="4" />
                        <path d="M3 21v-2a6 6 0 0 1 12 0v2" />
                        <path d="M19 8v6" />
                        <path d="M16 11h6" />
                      </svg>

                      Đăng ký
                    </Link>
                  </>
                )}

              </div>
            </div>
          )}

        </div>
      </div>

      {/* =================================
           DROPDOWN THỂ THAO
      ================================= */}

      <div
        ref={dropdownRef}
        className={
          "dropdown" + (isOpen ? " open" : "")
        }
        style={{ left: dropLeft }}
        onMouseEnter={() =>
          clearTimeout(closeTimer.current)
        }
        onMouseLeave={() =>
          canHover() && closeDropdown()
        }
      >
        {config && (
          <>
            <Link
              className="dropdown-title"
              href={dropHref}
            >
              {config.title}
            </Link>

            <div className="dropdown-grid">
              {config.items.map((it) => (
                <Link
                  key={it.label}
                  className="dropdown-item"
                  href={it.href}
                >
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
