(function () {
  const STORAGE_KEY = "travelgo_favorites_v1";
  const POS_KEY = "travelgo_floating_star_pos_v1";

  function getFavoriteIds() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (err) {
      return [];
    }
  }

  function setFavoriteIds(ids) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    refreshFloatingFavBadge(true);
    window.dispatchEvent(new CustomEvent("travelgo:favorites-updated", { detail: { ids } }));
  }

  function isFavoritePlace(placeId) {
    return getFavoriteIds().includes(placeId);
  }

  function toggleFavoriteById(placeId) {
    const ids = getFavoriteIds();
    const idx = ids.indexOf(placeId);
    if (idx > -1) {
      ids.splice(idx, 1);
    } else {
      ids.push(placeId);
    }
    setFavoriteIds(ids);
    return ids;
  }

  function injectStyles() {
    if (document.getElementById("tg-floating-fav-style")) return;
    const style = document.createElement("style");
    style.id = "tg-floating-fav-style";
    style.textContent = `
      .tg-floating-wrap {
        position: fixed;
        right: 22px;
        bottom: 28px;
        z-index: 9999;
        touch-action: none;
        user-select: none;
        font-family: 'Prompt', sans-serif;
      }
      .tg-floating-btn {
        position: relative;
        width: 62px;
        height: 62px;
        border-radius: 50%;
        border: 2px solid #ffe07d;
        background: linear-gradient(135deg, #f8be24 0%, #e3930b 100%);
        color: #ffffff;
        font-size: 28px;
        line-height: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: grab;
        box-shadow: 0 10px 24px rgba(31, 61, 43, 0.25), 0 0 0 4px rgba(248, 190, 36, 0.18);
        transition: transform 0.15s ease, box-shadow 0.2s ease;
      }
      .tg-floating-btn:active {
        cursor: grabbing;
        transform: scale(0.96);
      }
      .tg-floating-btn.tg-pop {
        animation: tgBadgePop 0.35s ease;
      }
      @keyframes tgBadgePop {
        0% { transform: scale(1); }
        45% { transform: scale(1.18); }
        100% { transform: scale(1); }
      }
      .tg-fav-badge {
        position: absolute;
        top: -4px;
        right: -4px;
        min-width: 24px;
        height: 24px;
        padding: 0 6px;
        border-radius: 999px;
        background: #e53935;
        color: #ffffff;
        border: 2px solid #ffffff;
        font-size: 12px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 3px 8px rgba(0, 0, 0, 0.22);
      }
      .tg-confirm-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(14, 36, 24, 0.42);
        backdrop-filter: blur(2px);
        z-index: 10000;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 18px;
        font-family: 'Prompt', sans-serif;
      }
      .tg-confirm-backdrop.show {
        display: flex;
      }
      .tg-confirm-box {
        width: min(360px, 100%);
        background: #ffffff;
        border: 1px solid #cce3d1;
        border-radius: 20px;
        padding: 24px 22px;
        text-align: center;
        box-shadow: 0 18px 40px rgba(16, 43, 28, 0.25);
        color: #1f3d2b;
      }
      .tg-confirm-icon {
        width: 52px;
        height: 52px;
        margin: 0 auto 12px;
        border-radius: 50%;
        background: linear-gradient(135deg, #ffe27a 0%, #f5ae1c 100%);
        color: #ffffff;
        font-size: 26px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 6px 16px rgba(229, 158, 16, 0.25);
      }
      .tg-confirm-title {
        font-size: 19px;
        font-weight: 700;
        margin: 0 0 6px;
        color: #18472d;
      }
      .tg-confirm-desc {
        font-size: 14px;
        color: #587262;
        margin: 0 0 20px;
      }
      .tg-confirm-actions {
        display: flex;
        gap: 10px;
        justify-content: center;
      }
      .tg-btn-choice {
        flex: 1;
        padding: 11px 16px;
        border-radius: 12px;
        font-family: inherit;
        font-size: 14.5px;
        font-weight: 600;
        cursor: pointer;
        border: none;
        transition: 0.2s;
      }
      .tg-btn-yes {
        background: linear-gradient(135deg, #246b45 0%, #3c915b 100%);
        color: #ffffff;
        box-shadow: 0 4px 12px rgba(36, 107, 69, 0.2);
      }
      .tg-btn-yes:hover {
        background: linear-gradient(135deg, #184e31 0%, #2d7948 100%);
      }
      .tg-btn-no {
        background: #eef4f0;
        color: #355241;
        border: 1px solid #c9dcd0;
      }
      .tg-btn-no:hover {
        background: #e1ebe4;
      }
      @media (max-width: 600px) {
        .tg-floating-btn {
          width: 56px;
          height: 56px;
          font-size: 25px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function goToFavoritesSection() {
    const localFav = document.getElementById("favorites");
    const isIndexPage = window.location.pathname.endsWith("index.html") || window.location.pathname === "/";
    if (isIndexPage && localFav) {
      localFav.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    window.location.href = "index.html#favorites";
  }

  function injectDOM() {
    if (!document.getElementById("tgFloatingFavWrap")) {
      const wrap = document.createElement("div");
      wrap.className = "tg-floating-wrap";
      wrap.id = "tgFloatingFavWrap";
      wrap.innerHTML = `
        <button
          type="button"
          class="tg-floating-btn"
          id="tgFloatingFavBtn"
          aria-label="รายการโปรด"
          title="ลากย้ายตำแหน่ง หรือกดเพื่อเปิดดูรายการโปรด"
        >★<span class="tg-fav-badge" id="tgFavBadge">0</span></button>
      `;
      document.body.appendChild(wrap);
    }

    if (!document.getElementById("tgConfirmModal")) {
      const modal = document.createElement("div");
      modal.className = "tg-confirm-backdrop";
      modal.id = "tgConfirmModal";
      modal.innerHTML = `
        <div class="tg-confirm-box" role="dialog" aria-modal="true" aria-labelledby="tgConfirmTitle">
          <div class="tg-confirm-icon">★</div>
          <h3 class="tg-confirm-title" id="tgConfirmTitle">ดูรายการโปรดหรือไม่?</h3>
          <p class="tg-confirm-desc" id="tgConfirmDesc"></p>
          <div class="tg-confirm-actions">
            <button type="button" class="tg-btn-choice tg-btn-yes" id="tgBtnYes">ใช่</button>
            <button type="button" class="tg-btn-choice tg-btn-no" id="tgBtnNo">ไม่</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      modal.addEventListener("click", function (e) {
        if (e.target.id === "tgConfirmModal") {
          closeConfirmModal();
        }
      });
      document.getElementById("tgBtnYes").addEventListener("click", function () {
        closeConfirmModal();
        goToFavoritesSection();
      });
      document.getElementById("tgBtnNo").addEventListener("click", function () {
        closeConfirmModal();
      });
    }
  }

  function openConfirmModal() {
    const count = getFavoriteIds().length;
    const desc = document.getElementById("tgConfirmDesc");
    if (desc) {
      desc.textContent = `คุณบันทึกรายการโปรดไว้ ${count} รายการ ต้องการดูรายการโปรดใช่ไหม`;
    }
    const modal = document.getElementById("tgConfirmModal");
    if (modal) modal.classList.add("show");
  }

  function closeConfirmModal() {
    const modal = document.getElementById("tgConfirmModal");
    if (modal) modal.classList.remove("show");
  }

  function refreshFloatingFavBadge(animate) {
    const badge = document.getElementById("tgFavBadge");
    const btn = document.getElementById("tgFloatingFavBtn");
    const count = getFavoriteIds().length;
    if (badge) badge.textContent = String(count);
    if (animate && btn) {
      btn.classList.remove("tg-pop");
      void btn.offsetWidth;
      btn.classList.add("tg-pop");
    }
  }

  function clampPosition(left, top, wrap) {
    const maxX = Math.max(8, window.innerWidth - wrap.offsetWidth - 8);
    const maxY = Math.max(8, window.innerHeight - wrap.offsetHeight - 8);
    return {
      left: Math.min(maxX, Math.max(8, left)),
      top: Math.min(maxY, Math.max(8, top))
    };
  }

  function restoreSavedPosition(wrap) {
    try {
      const saved = JSON.parse(localStorage.getItem(POS_KEY) || "null");
      if (saved && typeof saved.left === "number" && typeof saved.top === "number") {
        const pos = clampPosition(saved.left, saved.top, wrap);
        wrap.style.left = pos.left + "px";
        wrap.style.top = pos.top + "px";
        wrap.style.right = "auto";
        wrap.style.bottom = "auto";
      }
    } catch (err) {
      // ใช้ตำแหน่งเริ่มต้นมุมขวาล่าง
    }
  }

  function bindDragAndClick() {
    const wrap = document.getElementById("tgFloatingFavWrap");
    const btn = document.getElementById("tgFloatingFavBtn");
    if (!wrap || !btn) return;

    restoreSavedPosition(wrap);

    let isPointerDown = false;
    let hasMoved = false;
    let startX = 0;
    let startY = 0;
    let originLeft = 0;
    let originTop = 0;

    btn.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      isPointerDown = true;
      hasMoved = false;
      const rect = wrap.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      originLeft = rect.left;
      originTop = rect.top;
      wrap.style.left = rect.left + "px";
      wrap.style.top = rect.top + "px";
      wrap.style.right = "auto";
      wrap.style.bottom = "auto";
      btn.setPointerCapture(e.pointerId);
    });

    btn.addEventListener("pointermove", function (e) {
      if (!isPointerDown) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 6) {
        hasMoved = true;
      }
      if (!hasMoved) return;
      const pos = clampPosition(originLeft + dx, originTop + dy, wrap);
      wrap.style.left = pos.left + "px";
      wrap.style.top = pos.top + "px";
    });

    btn.addEventListener("pointerup", function (e) {
      if (!isPointerDown) return;
      isPointerDown = false;
      if (btn.hasPointerCapture(e.pointerId)) {
        btn.releasePointerCapture(e.pointerId);
      }
      if (hasMoved) {
        const rect = wrap.getBoundingClientRect();
        localStorage.setItem(POS_KEY, JSON.stringify({ left: rect.left, top: rect.top }));
      } else {
        openConfirmModal();
      }
    });

    window.addEventListener("resize", function () {
      if (wrap.style.left && wrap.style.top) {
        const pos = clampPosition(parseFloat(wrap.style.left), parseFloat(wrap.style.top), wrap);
        wrap.style.left = pos.left + "px";
        wrap.style.top = pos.top + "px";
      }
    });

    window.addEventListener("storage", function (e) {
      if (e.key === STORAGE_KEY) {
        refreshFloatingFavBadge(true);
        window.dispatchEvent(new CustomEvent("travelgo:favorites-updated", { detail: { ids: getFavoriteIds() } }));
      }
    });
  }

  function init() {
    injectStyles();
    injectDOM();
    bindDragAndClick();
    refreshFloatingFavBadge(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.TravelGoFav = {
    getIds: getFavoriteIds,
    setIds: setFavoriteIds,
    has: isFavoritePlace,
    toggle: toggleFavoriteById,
    refreshBadge: refreshFloatingFavBadge,
    openModal: openConfirmModal
  };
})();