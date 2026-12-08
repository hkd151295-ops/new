import { GIFTS_CATALOG } from "../config.js";
import {
  fetchSiteConfig,
  fetchWishes,
  addWish,
  submitRsvp,
  fetchSentGifts,
  sendGift,
  fetchStats,
  incrementViews,
  incrementLikes
} from "./supabase-client.js";

const state = {
  config: null,
  wishes: [],
  sentGifts: [],
  albumPhotos: [],
  lightboxIndex: 0,
  likes: 4,
  selectedGift: GIFTS_CATALOG[0],
  isPlayingAudio: false,
  isAutoScrolling: true,
  autoScrollRaf: null,
  lastScrollTick: 0,
  submittingRsvp: false,
  submittingWish: false,
  submittingGift: false
};

// ============================================================================
// Helpers
// ============================================================================
function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showToast(msg) {
  const toast = document.getElementById("global-toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function showGiftCelebration(senderName, gift) {
  const banner = document.getElementById("gift-celebration-banner");
  if (!banner) return;
  banner.querySelector("img").src = gift.thumb || gift.thumb_url;
  banner.querySelector("span").textContent = `${senderName} đã tặng ${gift.title}`;
  banner.classList.add("show");
  clearTimeout(showGiftCelebration._timer);
  showGiftCelebration._timer = setTimeout(() => banner.classList.remove("show"), 3800);
}

function formatRelativeTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}

function buildVietQrUrl(acc) {
  if (acc.customQrImage) return acc.customQrImage;
  const bank = encodeURIComponent(acc.bankCode || "MB");
  const no = encodeURIComponent(acc.accountNo || "");
  const name = encodeURIComponent(acc.accountName || "");
  return `https://img.vietqr.io/image/${bank}-${no}-compact2.png?accountName=${name}&addInfo=Mung%20Cuoi`;
}

// ============================================================================
// Calendar Generator (Monday-first 7-column grid matching original)
// ============================================================================
function renderCalendarMarkup(cal) {
  const year = Number(cal.year) || 2026;
  const month = Number(cal.month) || 12; // 1..12
  const highlights = new Set((cal.highlightDays || []).map(Number));

  // JS getDay(): 0=Sun..6=Sat -> convert to Monday-first: 0=Mon..6=Sun
  const firstDay = new Date(year, month - 1, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month, 0).getDate();

  let html = "";
  for (let i = 0; i < startOffset; i++) {
    html += `<div class="empty"><div></div></div>`;
  }
  for (let day = 1; day <= daysInMonth; day++) {
    if (highlights.has(day)) {
      html += `<div>
        <img class="heart-date" alt="Ngày sự kiện" src="assets/decor/calen-heart.png" />
        <div class="colorF">${day}</div>
      </div>`;
    } else {
      html += `<div><div class="calendar-day-text">${day}</div></div>`;
    }
  }
  return html;
}

// ============================================================================
// Canvas Template Builder (All 89 exact positioned nodes across 9 sections)
// ============================================================================
function nodeWrap(id, style, anim, delay, innerHtml) {
  const tDelay = delay ? ` ${delay}s` : " 0s";
  const transition = `transition: transform 1.3s ease-out${tDelay}, opacity 1.3s ease-out${tDelay};`;
  return `
    <div data-node-id="${id}" class="canvas-node" style="${style}">
      <div class="reveal-inner" data-anim="${anim}" style="${transition}">
        ${innerHtml}
      </div>
    </div>
  `;
}

function renderInvitationCanvas(cfg) {
  const container = document.getElementById("root-page-container");
  if (!container) return;

  document.documentElement.style.setProperty("--primary-burgundy", cfg.primaryColor || "#631717");

  const p = cfg.photos;
  const q = cfg.quotes;
  const hero = cfg.hero;
  const inv = cfg.invitation;

  const nodes = [
    // Section 1: Hero & Save The Date
    nodeWrap("KW2IhOcqS-", "top:0px;left:0px;width:414px;height:414px;z-index:0;", "slide-up", 0.2,
      `<div class="shape-rect"></div>`
    ),
    nodeWrap("3G6YWNez3O", "top:76.01px;left:32.33px;width:253.17px;height:396.35px;z-index:1;", "slide-up", 0.2,
      `<div class="photo-component arch-masked"><div class="photo-bg-wrap" style="background-image:url('${escHtml(p.heroArch)}')"></div></div>`
    ),
    nodeWrap("CAu5o1b3sG", "top:35.60px;left:0px;width:127.38px;height:165.6px;z-index:2;", "slide-right", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('assets/decor/i-love-you-arc.png');background-size:contain;"></div></div>`
    ),
    nodeWrap("zEucc0oVwv", "top:192.92px;left:-13.29px;width:106.24px;height:95.08px;z-index:2;", "slide-right", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('assets/decor/flower-bud.png');background-size:contain;"></div></div>`
    ),
    nodeWrap("Fp9fBIyX5r", "top:9.21px;left:9.11px;width:397.44px;z-index:3;", "slide-up", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:18.216px;color:#f0f0f0;text-align:center;letter-spacing:0.5px;">${escHtml(hero.saveTheDate)}</div>`
    ),
    nodeWrap("cGt4xFOjgu", "top:487.73px;left:83.79px;width:266.29px;height:62.58px;z-index:4;", "slide-up", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('assets/decor/wedding-floral.png');background-size:contain;"></div></div>`
    ),
    nodeWrap("Bu2Cj3FLDC", "top:250.66px;left:286px;width:125px;z-index:4;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:12.42px;color:#f0f0f0;text-align:center;border-bottom:1px solid rgba(240,240,240,0.75);padding-bottom:6px;">${escHtml(hero.partyInviteLabel)}</div>`
    ),
    nodeWrap("UNDBwfoZ9q", "top:279.5px;left:279px;width:135px;z-index:4;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:11.592px;color:#f0f0f0;text-align:center;">${escHtml(hero.partyDayOfWeek)}</div>`
    ),
    nodeWrap("ouY-3STznN", "top:301.10px;left:279.7px;width:134.96px;z-index:5;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:11.592px;color:#f0f0f0;text-align:center;border-bottom:1px solid rgba(240,240,240,0.75);padding-bottom:8px;">${escHtml(hero.partyDate)}</div>`
    ),
    nodeWrap("XUI-Mv3JG1", "top:330.3px;left:295.1px;width:119.07px;z-index:5;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:12.42px;color:#f0f0f0;text-align:center;">${escHtml(hero.ceremonyLabel)}</div>`
    ),
    nodeWrap("gkj9O8-v7j", "top:350.66px;left:286.65px;width:127.51px;z-index:5;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:11.592px;color:#f0f0f0;text-align:center;">${escHtml(hero.ceremonyDayOfWeek)}</div>`
    ),
    nodeWrap("IiaejTjvId", "top:372.61px;left:279.2px;width:134.96px;z-index:6;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:11.592px;color:#f0f0f0;text-align:center;">${escHtml(hero.ceremonyDate)}</div>`
    ),

    // Section 2: Parents & Couple Names
    nodeWrap("hs8R-woAED", "top:589.95px;left:54.73px;width:126.6px;z-index:10;", "slide-right", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:21.528px;color:#000;text-align:center;">Nhà Trai</div>`
    ),
    nodeWrap("Wjs48I0L0f", "top:621.40px;left:32.29px;width:148.96px;z-index:11;", "slide-right", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:12.42px;color:#000;text-align:center;line-height:1.5;">${escHtml(cfg.groom.father)}<br/>${escHtml(cfg.groom.mother)}</div>`
    ),
    nodeWrap("FToiG8Jp8_", "top:665.86px;left:16.06px;width:164.77px;z-index:12;", "slide-right", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:9.108px;color:#000;text-align:center;">${escHtml(cfg.groom.address)}</div>`
    ),
    nodeWrap("r6tMAqeHXe", "top:589.95px;left:228.03px;width:126.6px;z-index:11;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:21.528px;color:#000;text-align:center;">Nhà Gái</div>`
    ),
    nodeWrap("djsPVKYw6L", "top:621.41px;left:227.99px;width:148.96px;z-index:12;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:12.42px;color:#000;text-align:center;line-height:1.5;">${escHtml(cfg.bride.father)}<br/>${escHtml(cfg.bride.mother)}</div>`
    ),
    nodeWrap("uBP5vxKsGc", "top:664.39px;left:226.09px;width:180.34px;z-index:13;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:9.936px;color:#000;text-align:center;">${escHtml(cfg.bride.address)}</div>`
    ),
    nodeWrap("parents-divider-v", "top:618px;left:204px;width:1px;height:62px;z-index:14;", "slide-up", 0.1,
      `<div style="width:1px;height:100%;background:#333;opacity:0.75;"></div>`
    ),
    nodeWrap("9gxUV9GoJC", "top:595.17px;left:195.70px;width:17.64px;height:19.37px;z-index:15;", "slide-up", 0.2,
      `<div class="material-component"><img src="assets/decor/champagne.png" alt="champagne" style="width:100%;height:100%;object-fit:contain;"/></div>`
    ),
    nodeWrap("Mfku3HbDcr", "top:686.55px;left:4.80px;width:199.71px;z-index:9;", "slide-right", 0,
      `<div class="text-box-component" style="font-family:'BucThu',cursive;font-size:24.84px;color:var(--primary-burgundy);text-align:center;">${escHtml(cfg.groom.name)}</div>`
    ),
    nodeWrap("bAnNW2uNLr", "top:694.49px;left:191.85px;width:21.45px;height:21.45px;z-index:16;", "slide-up", 0.2,
      `<div class="material-component"><img src="assets/decor/double-happiness.png" alt="song hy" style="width:100%;height:100%;object-fit:contain;"/></div>`
    ),
    nodeWrap("gn0hgVmVaD", "top:686.03px;left:207px;width:204.85px;z-index:8;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'BucThu',cursive;font-size:24.84px;color:var(--primary-burgundy);text-align:center;">${escHtml(cfg.bride.name)}</div>`
    ),
    nodeWrap("couple-divider-h", "top:730px;left:115px;width:184px;height:1px;z-index:16;", "slide-up", 0.1,
      `<div style="width:100%;height:1px;background:#222;opacity:0.8;"></div>`
    ),

    // Section 3: Formal Invitation & Dual Party Boxes
    nodeWrap("QiRHH71_Q0", "top:740.14px;left:120.60px;width:156.91px;z-index:17;", "slide-up", 0,
      `<div class="text-box-component" style="font-family:'HoaTay1',cursive;font-size:28.98px;color:#000;text-align:center;">${escHtml(inv.title)}</div>`
    ),
    nodeWrap("NW-s717Kpr", "top:781.07px;left:38.09px;width:332.86px;z-index:18;", "slide-up", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:9.936px;color:#000;text-align:center;">${escHtml(inv.subtitle)}</div>`
    ),
    nodeWrap("olFHd2OLT7", "top:820.04px;left:41.94px;width:98.16px;height:155.75px;z-index:19;", "slide-right", 0.2,
      `<div class="photo-component" style="border:1px solid rgba(99,23,23,0.45);box-shadow:0 3px 8px rgba(0,0,0,0.22);"><div class="photo-bg-wrap" style="background-image:url('${escHtml(p.trioLeft)}')"></div></div>`
    ),
    nodeWrap("CjkTfeR4dZ", "top:807.71px;left:158.92px;width:97.80px;height:148.81px;z-index:20;", "slide-up", 0.2,
      `<div class="photo-component" style="border:1px solid rgba(99,23,23,0.45);box-shadow:0 3px 8px rgba(0,0,0,0.22);"><div class="photo-bg-wrap" style="background-image:url('${escHtml(p.trioCenter)}')"></div></div>`
    ),
    nodeWrap("G1BUFQfWiz", "top:820.03px;left:277.52px;width:104.47px;height:161.18px;z-index:21;", "slide-left", 0.2,
      `<div class="photo-component" style="border:1px solid rgba(99,23,23,0.45);box-shadow:0 3px 8px rgba(0,0,0,0.22);"><div class="photo-bg-wrap" style="background-image:url('${escHtml(p.trioRight)}')"></div></div>`
    ),
    nodeWrap("MzE5UWxyKO", "top:996.42px;left:40.57px;width:332.86px;z-index:19;", "slide-up", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:9.936px;color:#000;text-align:center;">${escHtml(inv.timePrefix)}</div>`
    ),
    nodeWrap("nMdmbGyxTz", "top:1021.42px;left:67.07px;width:79.49px;z-index:24;", "slide-up", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:19.044px;color:var(--primary-burgundy);text-align:center;">${escHtml(inv.time)}</div>`
    ),
    nodeWrap("time-sep-1", "top:1018px;left:141px;width:1.5px;height:28px;z-index:24;", "slide-up", 0,
      `<div style="width:1.5px;height:100%;background:#111;"></div>`
    ),
    nodeWrap("uEFLMzEjSU", "top:1017.21px;left:140.10px;width:128.34px;z-index:22;", "slide-up", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:23.184px;color:var(--primary-burgundy);text-align:center;">${escHtml(inv.date)}</div>`
    ),
    nodeWrap("time-sep-2", "top:1018px;left:268px;width:1.5px;height:28px;z-index:24;", "slide-up", 0,
      `<div style="width:1.5px;height:100%;background:#111;"></div>`
    ),
    nodeWrap("rHGaHVFmq_", "top:1022.25px;left:273.24px;width:103.75px;z-index:23;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:19.044px;color:var(--primary-burgundy);text-align:center;">${escHtml(inv.dayOfWeek)}</div>`
    ),
    nodeWrap("VXxf_aNUnP", "top:1049.73px;left:49.10px;width:332.86px;z-index:20;", "slide-up", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:12.42px;color:#000;text-align:center;">${escHtml(inv.lunarDate)}</div>`
    ),
    nodeWrap("to5Ehnowhz", "top:1075.49px;left:44.05px;width:332.86px;z-index:20;", "slide-up", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:12.42px;color:#000;text-align:center;">${escHtml(inv.venuePrefix)}</div>`
    ),
    nodeWrap("s9m4AgF7BW", "top:1102.20px;left:44.22px;width:338.16px;z-index:24;", "slide-up", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:22.356px;color:var(--primary-burgundy);text-align:center;">${escHtml(inv.venueName)}</div>`
    ),
    nodeWrap("pBdCMjeIXN", "top:1133.70px;left:44.05px;width:332.86px;z-index:21;", "slide-up", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:12.42px;color:#000;text-align:center;">${escHtml(inv.venueAddress)}</div>`
    ),

    // Dual party ribbons
    nodeWrap("GbIqFjPoez", "top:1221.44px;left:0px;width:165.52px;height:29.44px;z-index:26;", "slide-right", 0.2,
      `<div class="shape-rect shape-shadow"></div>`
    ),
    nodeWrap("XPY6IoRQu9", "top:1225.73px;left:4px;width:158px;z-index:29;", "slide-right", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:14.904px;color:#faf5f5;text-align:center;">${escHtml(cfg.groomParty.title)}</div>`
    ),
    nodeWrap("9dFeiTjtMD", "top:1256.80px;left:12.42px;width:2.16px;height:118.06px;z-index:15;", "slide-right", 0.2,
      `<div class="shape-rect"></div>`
    ),
    nodeWrap("hXVarTM1Kz", "top:1266.01px;left:21.28px;width:174.46px;z-index:22;", "slide-right", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:12.42px;color:#000;text-align:left;">${escHtml(cfg.groomParty.dayTime)}</div>`
    ),
    nodeWrap("UKF4OEf01A", "top:1284.75px;left:21.28px;width:174.46px;z-index:23;", "slide-right", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:12.42px;color:#000;font-weight:700;text-align:left;">${escHtml(cfg.groomParty.date)}</div>`
    ),
    nodeWrap("6jlFtSctDr", "top:1303.49px;left:21.28px;width:174.46px;z-index:24;", "slide-right", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:12.42px;color:#000;text-align:left;">${escHtml(cfg.groomParty.lunar)}</div>`
    ),
    nodeWrap("qkiY-A63ED", "top:1326.61px;left:21.28px;width:174.46px;z-index:23;", "slide-right", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:12.42px;color:#000;text-align:left;">${escHtml(cfg.groomParty.venue)}</div>`
    ),

    nodeWrap("1vZ2mzHSNO", "top:1221.44px;left:248.48px;width:165.52px;height:29.44px;z-index:27;", "slide-left", 0.2,
      `<div class="shape-rect shape-shadow"></div>`
    ),
    nodeWrap("lXREUc2w82", "top:1225.72px;left:250px;width:162px;z-index:30;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:14.904px;color:#faf5f5;text-align:center;">${escHtml(cfg.brideParty.title)}</div>`
    ),
    nodeWrap("3c0HlKcb6Z", "top:1258.45px;left:400.75px;width:2.14px;height:117.23px;z-index:16;", "slide-left", 0.2,
      `<div class="shape-rect"></div>`
    ),
    nodeWrap("eq2LQ8n9PE", "top:1266.03px;left:217.6px;width:174.46px;z-index:23;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:12.42px;color:#000;text-align:right;">${escHtml(cfg.brideParty.dayTime)}</div>`
    ),
    nodeWrap("b_iUjycEZJ", "top:1284.74px;left:217.6px;width:174.46px;z-index:24;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:12.42px;color:#000;font-weight:700;text-align:right;">${escHtml(cfg.brideParty.date)}</div>`
    ),
    nodeWrap("btXbxzLV0G", "top:1304.51px;left:217.6px;width:174.46px;z-index:25;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:12.42px;color:#000;text-align:right;">${escHtml(cfg.brideParty.lunar)}</div>`
    ),
    nodeWrap("Cl2wur6TE1", "top:1326.69px;left:217.6px;width:174.46px;z-index:24;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:12.42px;color:#000;text-align:right;">${escHtml(cfg.brideParty.venue)}</div>`
    ),

    // Section 4: Calendar
    nodeWrap("hQJwiB84FE", "top:1416.99px;left:-0.08px;width:414.75px;height:54.88px;z-index:34;", "slide-up", 0.2,
      `<div class="shape-rect"></div>`
    ),
    nodeWrap("L33O9DJk-D", "top:1430.71px;left:12px;width:160px;z-index:37;", "slide-right", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:21.528px;color:#faf5f5;text-align:left;">${escHtml(cfg.calendar.title)}</div>`
    ),
    nodeWrap("DSWo1uR0t8", "top:1472.77px;left:0.37px;width:413.59px;height:311.47px;z-index:35;", "slide-up", 0.3,
      `<div class="calendar-box-wrap calendar"><div class="template-no-style">${renderCalendarMarkup(cfg.calendar)}</div></div>`
    ),

    // Section 5: Asymmetrical Collage
    nodeWrap("pcK9YyLtN7", "top:1812.51px;left:0.83px;width:412.51px;height:3.66px;z-index:35;", "slide-up", 0.2,
      `<div class="shape-rect shape-shadow"></div>`
    ),
    nodeWrap("50_sY5_2X8", "top:1841.51px;left:181.17px;width:233.5px;height:662px;z-index:35;", "slide-left", 0.2,
      `<div class="shape-rect"></div>`
    ),
    nodeWrap("T5FEIgf-O0", "top:1918.93px;left:1.99px;width:180.84px;height:438.22px;z-index:38;", "slide-right", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('${escHtml(p.collageTallLeft)}')"></div></div>`
    ),
    nodeWrap("_uGMQvV3li", "top:1859.07px;left:204.54px;width:189.2px;height:252.58px;z-index:39;", "slide-left", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('${escHtml(p.collageRightTop)}')"></div></div>`
    ),
    nodeWrap("t1EyxhDgnE", "top:2116.53px;left:175.87px;width:242.94px;z-index:40;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:17.388px;color:#faf5f5;text-align:center;">${escHtml(q.collageTopRight)}</div>`
    ),
    nodeWrap("M0KHwuCBU4", "top:2145.83px;left:205.49px;width:189.28px;height:253.64px;z-index:41;", "slide-left", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('${escHtml(p.collageRightBottom)}')"></div></div>`
    ),
    nodeWrap("3SC9ftK8X7", "top:2384.55px;left:182.82px;width:242.94px;z-index:41;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Chillatos',cursive;font-size:17.388px;color:#faf5f5;text-align:center;">${escHtml(q.collageScript)}</div>`
    ),
    nodeWrap("pNN_xhaj4Z", "top:2450.99px;left:196.94px;width:209.57px;z-index:41;", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:10.764px;color:#faf5f5;text-align:center;line-height:1.45;">${escHtml(q.collageVietnamese)}</div>`
    ),
    nodeWrap("-d3slCBCGr", "top:2422.97px;left:2px;width:176px;z-index:42;", "slide-right", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:13.248px;color:#000;text-align:center;line-height:1.45;">${escHtml(q.collageLeftEnglish)}</div>`
    ),
    nodeWrap("S2k-DRf8t2", "top:2413.91px;left:345.52px;width:82.8px;height:74.11px;z-index:51;", "slide-left", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('assets/decor/flower-bud.png');background-size:contain;"></div></div>`
    ),

    // Section 6: Burgundy Split & 2x2 Photo Grid
    nodeWrap("dR1yjcCqy1", "top:2518.59px;left:-0.49px;width:416.65px;height:3.7px;z-index:36;", "slide-up", 0.2,
      `<div class="shape-rect shape-shadow"></div>`
    ),
    nodeWrap("IVNQdjGNIt", "top:2525.23px;left:0.33px;width:414.33px;height:231.39px;z-index:36;", "slide-up", 0.2,
      `<div class="shape-rect"></div>`
    ),
    nodeWrap("ZQrOOW5tIk", "top:2536.13px;left:39.83px;width:334px;z-index:42;", "slide-up", 0,
      `<div class="text-box-component" style="font-family:'Aquarelle',cursive;font-size:16.56px;color:#faf5f5;text-align:center;line-height:1.62;">${escHtml(q.poemHeader).replace(/\n/g, "<br/>")}</div>`
    ),
    nodeWrap("SukqA63H75", "top:2619.83px;left:29.22px;width:167.75px;height:223.95px;z-index:43;", "slide-right", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('${escHtml(p.gridTopLeft)}')"></div></div>`
    ),
    nodeWrap("Ly1iFKymHC", "top:2618.09px;left:210.48px;width:166.43px;height:223.01px;z-index:44;", "slide-left", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('${escHtml(p.gridTopRight)}')"></div></div>`
    ),
    nodeWrap("lfWj9WmGKb", "top:2855.68px;left:29.23px;width:167.67px;height:223.84px;z-index:45;", "slide-right", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('${escHtml(p.gridBottomLeft)}')"></div></div>`
    ),
    nodeWrap("Zci4devYv-", "top:2855.43px;left:210.45px;width:166.43px;height:224.46px;z-index:46;", "slide-left", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('${escHtml(p.gridBottomRight)}')"></div></div>`
    ),
    nodeWrap("5DxOBeHU9m", "top:3119.08px;left:8.28px;width:397.44px;z-index:47;", "slide-up", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:21.528px;color:var(--primary-burgundy);text-align:center;">${escHtml(q.withYouTitle)}</div>`
    ),
    nodeWrap("vdfC6XE4o9", "top:3162.21px;left:8.28px;width:397.44px;z-index:48;", "slide-up", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:13.248px;color:#000;text-align:center;line-height:1.62;">${escHtml(q.withYouBody)}</div>`
    ),
    nodeWrap("0EJMiEek-0", "top:2857.04px;left:-128.42px;width:273.41px;height:370.47px;z-index:49;transform:rotate(10.5348deg);", "slide-right", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('assets/decor/swirl-ribbon.png');background-size:contain;"></div></div>`
    ),
    nodeWrap("3p58BZBygv", "top:3139.23px;left:301.74px;width:126.02px;height:122.44px;z-index:50;", "slide-left", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('assets/decor/flower-bud.png');background-size:contain;opacity:0.45;"></div></div>`
    ),

    // Section 7: Vertical Burgundy Band & Landscape Photos
    nodeWrap("5W149ucdOf", "top:3258px;left:0.14px;width:414.17px;height:3.68px;z-index:37;", "slide-up", 0.2,
      `<div class="shape-rect shape-shadow"></div>`
    ),
    nodeWrap("CL0ygcp7iH", "top:3278.66px;left:76.51px;width:249.64px;height:620.49px;z-index:37;", "slide-up", 0.2,
      `<div class="shape-rect"></div>`
    ),
    nodeWrap("7D4qmI9d1u", "top:3296.71px;left:4.14px;width:397.44px;z-index:49;", "slide-up", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:12.42px;color:#faf5f5;text-align:center;">${escHtml(q.bandTopQuote)}</div>`
    ),
    nodeWrap("lVC0bxW8Bq", "top:3331.52px;left:16.06px;width:384.85px;height:253.73px;z-index:52;", "slide-up", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('${escHtml(p.landscape1)}')"></div></div>`
    ),
    nodeWrap("833jXhO2rl", "top:3584.11px;left:16.15px;width:384.85px;height:261.68px;z-index:53;", "slide-up", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('${escHtml(p.landscape2)}')"></div></div>`
    ),
    nodeWrap("78rv3M3_ID", "top:3857.16px;left:95.30px;width:212.22px;z-index:54;", "slide-up", 0,
      `<div class="text-box-component" style="font-family:'Quicksand',sans-serif;font-size:12.42px;color:#faf5f5;text-align:center;line-height:1.45;">${escHtml(q.bandBottomQuote)}</div>`
    ),

    // Section 8: Full-Bleed Portrait & Vertical Countdown
    nodeWrap("nFd9fvuhZU", "top:3908.15px;left:1.41px;width:411.68px;height:3.65px;z-index:38;", "slide-up", 0.2,
      `<div class="shape-rect shape-shadow"></div>`
    ),
    nodeWrap("itTEuQdX7r", "top:3915.22px;left:0.33px;width:413.59px;height:547.71px;z-index:55;", "slide-up", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('${escHtml(p.fullBleedCountdown)}')"></div></div>`
    ),
    nodeWrap("xS5uZJ9yBt", "top:4106.57px;left:347.76px;width:57.96px;height:231.84px;z-index:56;", "slide-left", 0.3,
      `<div class="countdown vertical" id="wedding-countdown">
        <div><span id="cd-days">0</span><span>ngày</span></div>
        <div><span id="cd-hours">0</span><span>giờ</span></div>
        <div><span id="cd-mins">0</span><span>phút</span></div>
        <div><span id="cd-secs">0</span><span>giây</span></div>
      </div>`
    ),

    // Section 9: Family Portrait & RSVP Form
    nodeWrap("VxD8KK04wh", "top:4466.86px;left:3.15px;width:410.03px;height:3.64px;z-index:39;", "slide-up", 0.2,
      `<div class="shape-rect shape-shadow"></div>`
    ),
    nodeWrap("22PDlnh2Mo", "top:4475.35px;left:0.29px;width:414.41px;height:222.64px;z-index:38;", "slide-up", 0.2,
      `<div class="shape-rect"></div>`
    ),
    nodeWrap("C0Jpl2jbnA", "top:4507.08px;left:46.34px;width:327.06px;height:372.85px;z-index:57;", "slide-up", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('${escHtml(p.familyPortrait)}')"></div></div>`
    ),
    nodeWrap("paSPjXKJnJ", "top:4559.39px;left:-55.31px;width:153.18px;z-index:58;transform:rotate(90deg);", "slide-right", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:21.528px;color:#fff;text-align:center;">${escHtml(q.frameSideWord)}</div>`
    ),
    nodeWrap("YV1_D_letr", "top:4559.35px;left:316.88px;width:153.18px;z-index:59;transform:rotate(270deg);", "slide-left", 0,
      `<div class="text-box-component" style="font-family:'Scarlet Bradley.regular',serif;font-size:21.528px;color:#fff;text-align:center;">${escHtml(q.frameSideWord)}</div>`
    ),
    nodeWrap("A9Uc5vIiI-", "top:4673.99px;left:-118.41px;width:253.29px;height:343.2px;z-index:61;transform:rotate(12.369deg);", "slide-right", 0.2,
      `<div class="photo-component"><div class="photo-bg-wrap" style="background-image:url('assets/decor/swirl-ribbon.png');background-size:contain;"></div></div>`
    ),
    nodeWrap("fa9OGZN4ZZ", "top:4842.21px;left:82.8px;width:248.4px;height:336.17px;z-index:60;", "slide-up", 0.3,
      `<div class="rsvp-form">
        <h3>Xác nhận tham dự</h3>
        <form id="rsvp-inline-form">
          <div>
            <label class="rsvp-field-label" for="rsvp-name">Họ và tên</label>
            <input id="rsvp-name" name="rsvp-name" type="text" placeholder="Nhập tên của bạn" maxlength="80" required />
          </div>
          <div>
            <label class="rsvp-field-label">Bạn sẽ tham dự chứ?</label>
            <div class="rsvp-radio-group">
              <label class="rsvp-radio-label">
                <input type="radio" name="rsvp-attending" value="yes" checked />
                <span>Có, tôi sẽ tham dự</span>
              </label>
              <label class="rsvp-radio-label">
                <input type="radio" name="rsvp-attending" value="no" />
                <span>Tôi bận, rất tiếc không thể tham dự</span>
              </label>
            </div>
          </div>
          <div id="rsvp-guest-count-wrap">
            <label class="rsvp-field-label" for="rsvp-count">Số lượng người tham dự</label>
            <select id="rsvp-count" name="rsvp-count" aria-label="Số lượng người tham dự">
              ${Array.from({ length: 10 }, (_, idx) => `<option value="${idx + 1}">${idx + 1} người</option>`).join("")}
            </select>
          </div>
          <button type="submit" id="rsvp-submit-btn" class="rsvp-submit-btn">Gửi xác nhận</button>
          <div id="rsvp-feedback" class="rsvp-feedback" style="display:none;"></div>
        </form>
      </div>`
    )
  ];

  container.innerHTML = nodes.join("");
  renderAlbumSection(cfg);
  setupScrollReveal();
  setupRsvpForm();
}

function normalizeAlbumPhotos(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => {
      if (typeof item === "string") return { url: item.trim(), caption: "" };
      if (item && typeof item === "object") {
        return { url: String(item.url || "").trim(), caption: String(item.caption || "").trim() };
      }
      return null;
    })
    .filter((item) => item && item.url !== "");
}

function renderAlbumSection(cfg) {
  const section = document.getElementById("album-gallery-section");
  if (!section) return;

  const photos = normalizeAlbumPhotos(cfg.albumPhotos);
  state.albumPhotos = photos;

  if (photos.length === 0) {
    section.style.display = "none";
    section.innerHTML = "";
    return;
  }

  const title = cfg.album?.title || "Album Ảnh Cưới";
  const subtitle = cfg.album?.subtitle || "";
  const hasOddCount = photos.length % 2 === 1;

  section.style.display = "block";
  section.innerHTML = `
    <div class="album-divider"></div>
    <div class="reveal-inner" data-anim="slide-up" style="transition: transform 1.1s ease-out, opacity 1.1s ease-out;">
      <div class="album-header">
        <h2 class="album-title">${escHtml(title)}</h2>
        ${subtitle ? `<p class="album-subtitle">${escHtml(subtitle)}</p>` : ""}
      </div>
    </div>
    <div class="album-grid">
      ${photos
        .map((photo, idx) => {
          const isWide = hasOddCount && idx === 0;
          const anim = isWide ? "slide-up" : idx % 2 === 0 ? "slide-right" : "slide-left";
          return `<div class="album-card ${isWide ? "is-wide" : ""}" data-album-open="${idx}">
            <div class="reveal-inner" data-anim="${anim}" style="transition: transform 1s ease-out, opacity 1s ease-out;">
              <img class="album-card-img" src="${escHtml(photo.url)}" alt="${escHtml(photo.caption || `Ảnh cưới ${idx + 1}`)}" loading="lazy" />
              ${photo.caption ? `<div class="album-card-caption">${escHtml(photo.caption)}</div>` : ""}
            </div>
          </div>`;
        })
        .join("")}
    </div>
  `;

  section.querySelectorAll("[data-album-open]").forEach((card) => {
    card.addEventListener("click", () => {
      openLightbox(Number(card.dataset.albumOpen) || 0);
    });
  });
}

function openLightbox(index) {
  const box = document.getElementById("photo-lightbox");
  const img = document.getElementById("lightbox-img");
  const cap = document.getElementById("lightbox-caption");
  const prevBtn = document.getElementById("lightbox-prev");
  const nextBtn = document.getElementById("lightbox-next");
  if (!box || !img || !state.albumPhotos.length) return;

  const total = state.albumPhotos.length;
  state.lightboxIndex = ((index % total) + total) % total;
  const item = state.albumPhotos[state.lightboxIndex];

  img.src = item.url;
  img.alt = item.caption || `Ảnh cưới ${state.lightboxIndex + 1}`;
  if (cap) {
    cap.textContent = item.caption || "";
    cap.style.display = item.caption ? "block" : "none";
  }
  const showNav = total > 1;
  if (prevBtn) prevBtn.style.display = showNav ? "grid" : "none";
  if (nextBtn) nextBtn.style.display = showNav ? "grid" : "none";
  box.style.display = "flex";
}

function closeLightbox() {
  const box = document.getElementById("photo-lightbox");
  if (box) box.style.display = "none";
}

function setupLightbox() {
  const box = document.getElementById("photo-lightbox");
  if (!box) return;
  document.getElementById("lightbox-close")?.addEventListener("click", closeLightbox);
  document.getElementById("lightbox-prev")?.addEventListener("click", () => openLightbox(state.lightboxIndex - 1));
  document.getElementById("lightbox-next")?.addEventListener("click", () => openLightbox(state.lightboxIndex + 1));
  box.addEventListener("click", (e) => {
    if (e.target === box) closeLightbox();
  });
  window.addEventListener("keydown", (e) => {
    if (box.style.display === "none") return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") openLightbox(state.lightboxIndex - 1);
    if (e.key === "ArrowRight") openLightbox(state.lightboxIndex + 1);
  });
}

// ============================================================================
// Scroll-Reveal IntersectionObserver
// ============================================================================
function setupScrollReveal() {
  const scrollRoot = document.getElementById("card-scroll-area");
  const targets = document.querySelectorAll(".reveal-inner");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { root: scrollRoot, threshold: 0.05, rootMargin: "40px 0px" }
  );

  targets.forEach((el) => observer.observe(el));
}

// ============================================================================
// Responsive Proportional Scaling for < 414px Mobile Screens
// ============================================================================
function applyCardScale() {
  const card = document.querySelector(".feedLayout_card");
  const shell = document.querySelector(".canvas-scale-shell");
  const root = document.getElementById("root-page-container");
  const album = document.getElementById("album-gallery-section");
  if (!card || !shell) return;

  const baseHeight = (root?.offsetHeight || 5232.13) + (album && album.style.display !== "none" ? album.offsetHeight : 0);
  const w = card.clientWidth;
  if (w > 0 && w < 414) {
    const scale = w / 414;
    shell.style.transform = `scale(${scale})`;
    shell.style.height = `${baseHeight * scale}px`;
  } else {
    shell.style.transform = "none";
    shell.style.height = `${baseHeight}px`;
  }
}

// ============================================================================
// Countdown Timer
// ============================================================================
function startCountdown(targetIso) {
  const targetMs = new Date(targetIso).getTime();
  const dEl = document.getElementById("cd-days");
  const hEl = document.getElementById("cd-hours");
  const mEl = document.getElementById("cd-mins");
  const sEl = document.getElementById("cd-secs");

  const update = () => {
    const diff = Math.max(0, targetMs - Date.now());
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    if (dEl) dEl.textContent = String(days);
    if (hEl) hEl.textContent = String(hours);
    if (mEl) mEl.textContent = String(mins);
    if (sEl) sEl.textContent = String(secs);
  };

  update();
  clearInterval(startCountdown._timer);
  startCountdown._timer = setInterval(update, 1000);
}

// ============================================================================
// Audio Player + Auto-scroll
// ============================================================================
function setupAudio(audioUrl) {
  const audio = document.getElementById("bg-audio");
  const wrapper = document.getElementById("audio-control-wrapper");
  const toggleEl = wrapper?.querySelector(".audio-toggle");
  const cancelEl = wrapper?.querySelector(".icon-cancel");

  if (!audio || !wrapper) return;
  audio.src = audioUrl || "assets/audio/wedding-bgm.mp3";

  const renderAudioState = (playing) => {
    state.isPlayingAudio = playing;
    if (playing) {
      toggleEl.classList.add("mrotate");
      if (cancelEl) cancelEl.style.display = "none";
    } else {
      toggleEl.classList.remove("mrotate");
      if (cancelEl) cancelEl.style.display = "block";
    }
  };

  const tryPlay = () => {
    audio
      .play()
      .then(() => renderAudioState(true))
      .catch(() => renderAudioState(false));
  };

  // Try autoplay on load; if browser blocks, unlock on first pointer click
  tryPlay();
  const unlockOnce = () => {
    if (!state.isPlayingAudio && audio.paused) {
      tryPlay();
    }
    window.removeEventListener("pointerdown", unlockOnce);
  };
  window.addEventListener("pointerdown", unlockOnce, { once: true });

  wrapper.addEventListener("click", (e) => {
    e.stopPropagation();
    if (audio.paused) {
      tryPlay();
    } else {
      audio.pause();
      renderAudioState(false);
    }
  });
}

function setupAutoScroll() {
  const scrollArea = document.getElementById("card-scroll-area");
  const playBtn = document.getElementById("auto-scroll-play");
  const upBtn = document.getElementById("nav-scroll-up");
  const downBtn = document.getElementById("nav-scroll-down");
  if (!scrollArea || !playBtn) return;

  const setAutoScroll = (enabled) => {
    state.isAutoScrolling = enabled;
    playBtn.classList.toggle("is-hidden", enabled);
    if (enabled) {
      state.lastScrollTick = performance.now();
      const step = (now) => {
        if (!state.isAutoScrolling) return;
        const dt = Math.min(64, now - state.lastScrollTick);
        state.lastScrollTick = now;
        const maxScroll = scrollArea.scrollHeight - scrollArea.clientHeight;
        if (scrollArea.scrollTop < maxScroll - 1) {
          scrollArea.scrollTop += (dt / 1000) * 34; // smooth 34px/sec
          state.autoScrollRaf = requestAnimationFrame(step);
        } else {
          setAutoScroll(false);
        }
      };
      state.autoScrollRaf = requestAnimationFrame(step);
    } else if (state.autoScrollRaf) {
      cancelAnimationFrame(state.autoScrollRaf);
      state.autoScrollRaf = null;
    }
  };

  // Pause auto-scroll if user interacts directly
  const pauseOnUser = () => {
    if (state.isAutoScrolling) setAutoScroll(false);
  };
  scrollArea.addEventListener("wheel", pauseOnUser, { passive: true });
  scrollArea.addEventListener("touchstart", pauseOnUser, { passive: true });
  scrollArea.addEventListener("mousedown", pauseOnUser, { passive: true });

  playBtn.addEventListener("click", () => setAutoScroll(true));

  upBtn?.addEventListener("click", () => {
    pauseOnUser();
    scrollArea.scrollBy({ top: -480, behavior: "smooth" });
  });
  downBtn?.addEventListener("click", () => {
    pauseOnUser();
    scrollArea.scrollBy({ top: 480, behavior: "smooth" });
  });

  // Start gentle auto-scroll after short initial pause
  setTimeout(() => setAutoScroll(true), 600);
}

// ============================================================================
// Wishes Rendering (Floating #blessing-box + Desktop Side Panel + Badges)
// ============================================================================
function renderWishes() {
  const wishes = state.wishes;
  const countStr = String(wishes.length);

  // Rail & Panel counts
  const railCount = document.getElementById("rail-wish-count");
  const panelCount = document.getElementById("panel-wish-count");
  if (railCount) railCount.textContent = countStr;
  if (panelCount) panelCount.textContent = `${wishes.length} lời chúc`;

  // Floating blessing bubbles (duplicate track for seamless infinite loop)
  const track = document.getElementById("blessing-track");
  if (track) {
    if (wishes.length === 0) {
      track.innerHTML = "";
      track.removeAttribute("data-running");
    } else {
      const copyMarkup = wishes
        .map(
          (w) =>
            `<div class="blessing-message"><span><strong>${escHtml(w.sender_name)}:</strong> ${escHtml(w.content)}</span></div>`
        )
        .join("");
      track.innerHTML = `<div class="blessing-copy">${copyMarkup}</div><div class="blessing-copy">${copyMarkup}</div>`;
      track.style.animationDuration = `${Math.max(10, wishes.length * 4)}s`;
      track.setAttribute("data-running", "true");
    }
  }

  // Desktop right panel list
  const listEl = document.getElementById("panel-wishes-list");
  if (listEl) {
    if (wishes.length === 0) {
      listEl.innerHTML = `<p class="feedLayout_empty">Chưa có lời chúc nào. Hãy gửi lời chúc đầu tiên cho cô dâu chú rể nhé!</p>`;
    } else {
      listEl.innerHTML = wishes
        .map((w) => {
          const initial = (w.sender_name || "?").trim().charAt(0).toUpperCase();
          return `<li class="feedLayout_wish">
            <div class="feedLayout_wishAvatar">${escHtml(initial)}</div>
            <div class="feedLayout_wishBody">
              <p class="feedLayout_wishName">${escHtml(w.sender_name)}</p>
              <p class="feedLayout_wishText">${escHtml(w.content)}</p>
              <p class="feedLayout_wishTime">${escHtml(formatRelativeTime(w.created_at))}</p>
            </div>
          </li>`;
        })
        .join("");
    }
  }
}

// ============================================================================
// Inline RSVP Form
// ============================================================================
function setupRsvpForm() {
  const form = document.getElementById("rsvp-inline-form");
  const guestWrap = document.getElementById("rsvp-guest-count-wrap");
  const feedback = document.getElementById("rsvp-feedback");
  const submitBtn = document.getElementById("rsvp-submit-btn");
  if (!form) return;

  form.querySelectorAll('input[name="rsvp-attending"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      const attending = form.querySelector('input[name="rsvp-attending"]:checked')?.value === "yes";
      if (guestWrap) guestWrap.style.display = attending ? "block" : "none";
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (state.submittingRsvp) return;

    const nameInput = document.getElementById("rsvp-name");
    const countSelect = document.getElementById("rsvp-count");
    const attending = form.querySelector('input[name="rsvp-attending"]:checked')?.value === "yes";

    state.submittingRsvp = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Đang gửi...";
    feedback.style.display = "none";

    try {
      await submitRsvp(nameInput.value, attending, countSelect?.value || 1);
      feedback.textContent = attending
        ? "Cảm ơn bạn đã xác nhận tham dự!"
        : "Cảm ơn bạn đã phản hồi thông tin!";
      feedback.className = "rsvp-feedback success";
      feedback.style.display = "block";
      nameInput.value = "";
      showToast("Đã gửi xác nhận tham dự!");
    } catch (err) {
      feedback.textContent = err.message || "Có lỗi xảy ra, vui lòng thử lại.";
      feedback.className = "rsvp-feedback error";
      feedback.style.display = "block";
    } finally {
      state.submittingRsvp = false;
      submitBtn.disabled = false;
      submitBtn.textContent = "Gửi xác nhận";
    }
  });
}

// ============================================================================
// Modals (Lời chúc, Quà mừng, Mã QR)
// ============================================================================
function openModal(id) {
  closeAllModals();
  const backdrop = document.getElementById("popup-backdrop");
  const modal = document.getElementById(id);
  if (backdrop) backdrop.classList.add("open");
  if (modal) modal.classList.add("open");
}

function closeAllModals() {
  document.getElementById("popup-backdrop")?.classList.remove("open");
  document.querySelectorAll(".popup-wrapper.open").forEach((m) => m.classList.remove("open"));
}

function renderGiftCatalog() {
  const ul = document.getElementById("gift-ul");
  if (!ul) return;
  ul.innerHTML = GIFTS_CATALOG.map((g, idx) => {
    const active = idx === 0 ? "active" : "";
    return `<li class="gift-li ${active}" data-gift-id="${g.id}">
      <img class="gift-thumb" src="${g.thumb}" alt="${escHtml(g.title)}" loading="lazy" />
      <div class="title" title="${escHtml(g.title)}">${escHtml(g.title)}</div>
      <div class="price"><span>${g.price}</span><img src="assets/icons/coin.svg" alt="coin" /></div>
    </li>`;
  }).join("");

  ul.querySelectorAll(".gift-li").forEach((li) => {
    li.addEventListener("click", () => {
      ul.querySelectorAll(".gift-li").forEach((x) => x.classList.remove("active"));
      li.classList.add("active");
      const found = GIFTS_CATALOG.find((g) => g.id === li.dataset.giftId);
      if (found) state.selectedGift = found;
    });
  });
}

function renderQrAccounts(cfg) {
  const grid = document.getElementById("qr-accounts-grid");
  if (!grid) return;
  const accounts = cfg.qrGift?.accounts || [];
  grid.innerHTML = accounts
    .map(
      (acc) => `<div class="qr-account-card">
        <div class="qr-account-role">${escHtml(acc.role)}</div>
        <img class="qr-account-img" src="${escHtml(buildVietQrUrl(acc))}" alt="QR ${escHtml(acc.role)}" />
        <div class="qr-account-bank">${escHtml(acc.bankName)}</div>
        <div class="qr-account-name">${escHtml(acc.accountName)}</div>
        <div class="qr-account-num">${escHtml(acc.accountNo)}</div>
        <button type="button" class="qr-copy-btn" data-copy="${escHtml(acc.accountNo)}">Sao chép STK</button>
      </div>`
    )
    .join("");

  grid.querySelectorAll(".qr-copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy || "");
        showToast("Đã sao chép số tài khoản");
      } catch {
        showToast(`STK: ${btn.dataset.copy}`);
      }
    });
  });
}

function setupModalsAndActions(cfg) {
  // Backdrop & Close buttons
  document.getElementById("popup-backdrop")?.addEventListener("click", closeAllModals);
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", closeAllModals);
  });

  // Open Lời chúc
  document.querySelectorAll("[data-open-wish]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openModal("modal-wish");
      setTimeout(() => document.getElementById("wish-sender-input")?.focus(), 200);
    });
  });

  // Open Quà mừng
  document.querySelectorAll("[data-open-gift]").forEach((btn) => {
    btn.addEventListener("click", () => openModal("modal-gift"));
  });

  // Open Mã QR
  document.querySelectorAll("[data-open-qr]").forEach((btn) => {
    btn.addEventListener("click", () => openModal("modal-qr"));
  });

  // Share button
  document.querySelectorAll("[data-share-link]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const shareUrl = window.location.href;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast("Đã sao chép link thiệp");
      } catch {
        showToast("Link thiệp: " + shareUrl);
      }
    });
  });

  // Like button
  document.getElementById("cinelove-like-button")?.addEventListener("click", async () => {
    try {
      const newCount = await incrementLikes();
      state.likes = newCount;
      const badge = document.getElementById("cinelove-like-count");
      if (badge) badge.textContent = String(newCount);
    } catch {
      // ignore
    }
  });

  // Submit Wish
  document.getElementById("wish-submit-btn")?.addEventListener("click", async () => {
    if (state.submittingWish) return;
    const nameEl = document.getElementById("wish-sender-input");
    const msgEl = document.getElementById("wish-content-input");
    const btn = document.getElementById("wish-submit-btn");

    if (!nameEl.value.trim() || !msgEl.value.trim()) {
      showToast("Vui lòng nhập tên và lời chúc");
      return;
    }

    state.submittingWish = true;
    btn.disabled = true;
    btn.textContent = "Đang gửi...";
    try {
      const added = await addWish(nameEl.value, msgEl.value);
      state.wishes = [added, ...state.wishes];
      renderWishes();
      nameEl.value = "";
      msgEl.value = "";
      closeAllModals();
      showToast("Đã gửi lời chúc thành công!");
    } catch (err) {
      showToast(err.message || "Không thể gửi lời chúc");
    } finally {
      state.submittingWish = false;
      btn.disabled = false;
      btn.textContent = "Gửi Lời Chúc";
    }
  });

  // Submit Gift
  document.getElementById("gift-submit-btn")?.addEventListener("click", async () => {
    if (state.submittingGift) return;
    const nameEl = document.getElementById("gift-sender-input");
    const btn = document.getElementById("gift-submit-btn");
    const gift = state.selectedGift || GIFTS_CATALOG[0];

    if (!nameEl.value.trim()) {
      showToast("Vui lòng nhập tên của bạn");
      return;
    }

    state.submittingGift = true;
    btn.disabled = true;
    btn.textContent = "Đang gửi...";
    try {
      const sent = await sendGift(nameEl.value, gift);
      state.sentGifts = [sent, ...state.sentGifts];
      nameEl.value = "";
      closeAllModals();
      showGiftCelebration(sent.sender_name, gift);
    } catch (err) {
      showToast(err.message || "Không thể gửi quà");
    } finally {
      state.submittingGift = false;
      btn.disabled = false;
      btn.textContent = "Gửi";
    }
  });

  // Desktop right panel tabs
  const tabWishes = document.getElementById("tab-wishes");
  const tabPhone = document.getElementById("tab-phone");
  const bodyWishes = document.getElementById("panel-body-wishes");
  const bodyPhone = document.getElementById("panel-body-phone");
  const composerBar = document.getElementById("panel-composer");

  tabWishes?.addEventListener("click", () => {
    tabWishes.setAttribute("aria-selected", "true");
    tabPhone.setAttribute("aria-selected", "false");
    bodyWishes.style.display = "block";
    composerBar.style.display = "flex";
    bodyPhone.style.display = "none";
  });

  tabPhone?.addEventListener("click", () => {
    tabPhone.setAttribute("aria-selected", "true");
    tabWishes.setAttribute("aria-selected", "false");
    bodyWishes.style.display = "none";
    composerBar.style.display = "none";
    bodyPhone.style.display = "flex";
  });

  // Phone QR image in desktop panel
  const phoneQrImg = document.getElementById("panel-phone-qr");
  if (phoneQrImg) {
    const encoded = encodeURIComponent(window.location.href);
    phoneQrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encoded}`;
  }

  // Gift tip copy
  const tipEl = document.getElementById("gift-modal-tip");
  if (tipEl && cfg.quotes?.giftModalTip) {
    tipEl.textContent = cfg.quotes.giftModalTip;
  }
}

// ============================================================================
// Hydrate Shell Metadata from Config
// ============================================================================
function hydrateShell(cfg) {
  document.title = cfg.pageTitle || "Lễ Thành Hôn";
  const brandTitle = document.getElementById("shell-brand-name");
  const infoCover = document.getElementById("shell-info-cover");
  const infoTitle = document.getElementById("shell-info-title");
  const infoDesc = document.getElementById("shell-info-desc");
  const railAvatar = document.getElementById("rail-avatar");
  const watermarkLink = document.getElementById("watermark-link");

  if (brandTitle) brandTitle.textContent = cfg.brandName || "Wedding";
  if (infoCover) infoCover.src = cfg.photos.heroArch;
  if (infoTitle) infoTitle.textContent = cfg.pageTitle;
  if (infoDesc) {
    infoDesc.textContent = `Trân trọng kính mời bạn đến chung vui trong ngày trọng đại của ${cfg.groom.name} & ${cfg.bride.name} vào lúc ${cfg.invitation.time} ngày ${cfg.invitation.date} tại ${cfg.invitation.venueName}.`;
  }
  if (railAvatar) railAvatar.src = cfg.photos.avatar || cfg.photos.heroArch;
  if (watermarkLink) {
    watermarkLink.textContent = cfg.watermarkText || "Wedding";
    watermarkLink.href = cfg.watermarkLink || "admin.html";
  }
}

// ============================================================================
// Bootstrap
// ============================================================================
async function init() {
  const cfg = await fetchSiteConfig();
  state.config = cfg;

  hydrateShell(cfg);
  renderInvitationCanvas(cfg);
  applyCardScale();
  window.addEventListener("resize", applyCardScale);

  startCountdown(cfg.invitation.countdownTargetIso);
  setupAudio(cfg.audioUrl);
  setupAutoScroll();
  renderGiftCatalog();
  renderQrAccounts(cfg);
  setupModalsAndActions(cfg);
  setupLightbox();

  window.addEventListener("storage", async (e) => {
    if (e.key === "wedding_clone_config_v1") {
      const updatedCfg = await fetchSiteConfig();
      state.config = updatedCfg;
      hydrateShell(updatedCfg);
      renderInvitationCanvas(updatedCfg);
      applyCardScale();
    }
  });

  const [wishes, gifts, stats] = await Promise.all([
    fetchWishes(),
    fetchSentGifts(),
    fetchStats()
  ]);

  state.wishes = wishes;
  state.sentGifts = gifts;
  state.likes = stats.likes_count ?? 4;

  renderWishes();
  const badge = document.getElementById("cinelove-like-count");
  if (badge) badge.textContent = String(state.likes);

  incrementViews().catch(() => {});
}

init();
