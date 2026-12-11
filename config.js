/**
 * Wedding Invitation Configuration
 * ---------------------------------------------------------------------------
 * Edit this file directly (or customize live from /admin.html via Supabase)
 * to create your own wedding invitation website!
 */
export const DEFAULT_CONFIG = {
  // 1. Supabase connection (optional here if set in Vercel Environment Variables)
  supabaseUrl: "https://bpbqjvoylvteotlacdah.supabase.co",
  supabaseAnonKey: "sb_publishable_LjfaNIfKlifprEnS014hew_AMfrYMPj",

  // 2. Page Meta & Branding
  pageTitle: "Lễ Thành Hôn: Kim Đồng - Hải Yến",
  brandName: "Wedding Invitation",
  watermarkText: "Made with Love",
  watermarkLink: "admin.html",
  primaryColor: "#631717",

  // 3. Couple & Parents Info
  groom: {
    name: "Kim Đồng",
    father: "Ông : Hoàng Văn Thực",
    mother: "Bà : Hoàng Thị Cẩm",
    address: "Bản Vẽ - Khuôn Lùng - Tuyên Quang",
    mapUrl: ""
  },
  bride: {
    name: "Hải Yến",
    father: "Ông : Phan Thế Đông",
    mother: "Bà : Trần Thị Bướm",
    address: "Tam Đồng - Lập Thạch - Phú Thọ",
    mapUrl: ""
  },

  // 4. Ceremony & Party Dates
  hero: {
    saveTheDate: "SAVE THE DATE",
    partyInviteLabel: "THƯ MỜI TIỆC CƯỚI",
    partyDayOfWeek: "CHỦ NHẬT",
    partyDate: "20.12.2026",
    ceremonyLabel: "LỄ THÀNH HÔN",
    ceremonyDayOfWeek: "CHỦ NHẬT",
    ceremonyDate: "20.12.2026"
  },
  invitation: {
    title: "Thư Mời",
    subtitle: "Tham dự lễ THÀNH HÔN của CHÚNG MÌNH",
    timePrefix: "Vào Lúc",
    time: "10:30",
    date: "20.12.2026",
    dayOfWeek: "Chủ Nhật",
    lunarDate: "Tức ngày 12 tháng 11 năm Bính Ngọ",
    venuePrefix: "Tại",
    venueName: "Tư Gia Nhà Trai",
    venueAddress: "Bản Vẽ - Khuôn Lùng - Tuyên Quang",
    mapUrl: "",
    countdownTargetIso: "2026-12-20T10:30:00+07:00"
  },
  groomParty: {
    title: "Tiệc Mời Cưới Nhà Trai",
    dayTime: "Chủ Nhật",
    date: "20 . 12 . 2026",
    lunar: "12/11 âm lịch",
    venue: "Tại tư Gia Nhà Trai"
  },
  brideParty: {
    title: "Tiệc Mời Cưới Nhà Gái",
    dayTime: "17:00 - Thứ bảy",
    date: "19 . 12 . 2026",
    lunar: "11/11 âm lịch",
    venue: "Tại Tư Gia Nhà Gái"
  },

  // 5. Calendar Section
  calendar: {
    title: "Tháng 12",
    year: 2026,
    month: 12, // 1-12
    highlightDays: [19, 20]
  },

  // 6. Quotes & Editorial Copy
  quotes: {
    collageTopRight: "I love you all I can",
    collageScript: "With You",
    collageVietnamese: "Khoảnh khắc gặp được em, anh đã quyết định sẽ cùng em đi đến hết cuộc đời.",
    collageLeftEnglish: "If I know what love is, it is because of you.",
    poemHeader: "Hôn nhân là chuyện cả đời\nYêu người vừa ý, Cưới người Mình thương",
    withYouTitle: "WITH YOU",
    withYouBody: "Every moment of each day, loving and missing you dominates every inch of my brain.",
    bandTopQuote: "You make me want to be a better man.",
    bandBottomQuote: "Em khiến anh muốn trở thành phiên bản tốt nhất của chính mình",
    frameSideWord: "LOVE",
    giftModalTip: "Hãy để những món quà xinh đẹp này mang niềm vui bất ngờ đến với cô dâu chú rể nha"
  },

  // 7. Media Assets (Mirrored locally under /assets)
  audioUrl: "assets/audio/wedding-bgm.mp3",
  photos: {
    heroArch: "assets/photos/photo-01-hero.jpg",
    avatar: "assets/photos/photo-01-hero.jpg",
    trioLeft: "assets/photos/photo-02-trio-left.jpg",
    trioCenter: "assets/photos/photo-03-trio-center.jpg",
    trioRight: "assets/photos/photo-04-trio-right.jpg",
    collageTallLeft: "assets/photos/photo-05-collage-tall.jpg",
    collageRightTop: "assets/photos/photo-06-collage-top.jpg",
    collageRightBottom: "assets/photos/photo-07-collage-bottom.jpg",
    gridTopLeft: "assets/photos/photo-08-grid-1.jpg",
    gridTopRight: "assets/photos/photo-05-collage-tall.jpg",
    gridBottomLeft: "assets/photos/photo-09-grid-3.jpg",
    gridBottomRight: "assets/photos/photo-10-grid-4.jpg",
    landscape1: "assets/photos/photo-11-landscape-1.jpg",
    landscape2: "assets/photos/photo-12-landscape-2.jpg",
    fullBleedCountdown: "assets/photos/photo-02-trio-left.jpg",
    familyPortrait: "assets/photos/photo-13-family.jpg"
  },
  album: {
    title: "Album Ảnh Cưới",
    subtitle: "Lưu giữ những khoảnh khắc hạnh phúc của chúng mình"
  },
  albumPhotos: [],

  // 8. Bank Transfer / VietQR Info (Shown in Mã QR modal)
  qrGift: {
    enabled: true,
    title: "Mừng cưới Online",
    subtitle: "Quét mã QR hoặc sao chép số tài khoản bên dưới",
    accounts: [
      {
        role: "Chú Rể",
        bankCode: "MB", // VietQR bank code e.g. MB, VCB, TCB, ACB, BIDV, VTB, TPB
        bankName: "MB Bank",
        accountNo: "0123456789",
        accountName: "HOANG KIM DONG",
        customQrImage: "" // Optional: paste your own QR image URL here
      },
      {
        role: "Cô Dâu",
        bankCode: "VCB",
        bankName: "Vietcombank",
        accountNo: "9876543210",
        accountName: "PHAN HAI YEN",
        customQrImage: ""
      }
    ]
  },

  // 9. Seeded initial wishes (fallback when Supabase is not yet configured)
  initialWishes: [
    {
      id: "seed-1",
      sender_name: "Bắc",
      content: "Bao giờ mới đến lượt anh đây hic hic hic <3",
      created_at: "2026-12-05T07:10:51.110Z"
    },
    {
      id: "seed-2",
      sender_name: "Trung Giang",
      content: "Chúc mừng hạnh phúc 228386",
      created_at: "2026-12-05T07:09:58.624Z"
    },
    {
      id: "seed-3",
      sender_name: "Khiển",
      content: "Chúc mừng hai đứa, sang năm khoẻ thêm đứa nữa nha ! ^^",
      created_at: "2026-12-01T11:28:31.901Z"
    }
  ]
};

// Complete 24 animated gift catalog cloned from the original site
export const GIFTS_CATALOG = [
  { id: "0e916cc4-b6a1-49fe-a781-02578a51b5b5", title: "Bắn tim", price: 520, thumb: "assets/gifts/biubiu.png" },
  { id: "aa455097-6dbb-4c08-be66-137edada7aee", title: "Hoa anh đào", price: 1180, thumb: "assets/gifts/petal.png" },
  { id: "84ff19b7-a579-4286-9a17-a815e92ec096", title: "Khoá tình yêu", price: 1314, thumb: "assets/gifts/two-hearts-locked.png" },
  { id: "e11c21f9-2bb5-4060-9a6a-5e6dc91e8dff", title: "Bánh ngọt", price: 1580, thumb: "assets/gifts/sweet-cake.png" },
  { id: "a5be988a-d18e-44fb-bf7c-ca382e579645", title: "Trái tim", price: 1580, thumb: "assets/gifts/two-hearts.png" },
  { id: "2661b32f-b1ec-4b95-9d48-984967311339", title: "Pháo mừng", price: 1980, thumb: "assets/gifts/cannon.png" },
  { id: "7a1d2f42-85f0-4132-8011-c7567061c4e7", title: "Pháo hoa mừng", price: 1980, thumb: "assets/gifts/fireworks.png" },
  { id: "4159da40-118d-48b3-a619-1c0243a5dda8", title: "Hoa gấu bông", price: 2020, thumb: "assets/gifts/rabbit-flower.png" },
  { id: "aa1b5107-6536-4cac-b3cf-aafd2fea4ae8", title: "Rượu mừng", price: 2222, thumb: "assets/gifts/happy-wine.png" },
  { id: "9d648967-2882-40a4-a4b1-4d59515ccab7", title: "Lì xì", price: 2345, thumb: "assets/gifts/lixi.png" },
  { id: "44891d53-a360-45bf-83e9-4b2a3a3ed4f6", title: "Bình sữa tình yêu", price: 2600, thumb: "assets/gifts/milk-bottle.png" },
  { id: "b0ff0fa4-a426-47b7-ae9f-1b1c5689a2e7", title: "Em bé vàng", price: 2899, thumb: "assets/gifts/baby-gold.png" },
  { id: "b630a673-347d-4f74-a566-c864be51f11d", title: "Bó hoa", price: 2950, thumb: "assets/gifts/bouquet.png" },
  { id: "1983efb2-011b-43d1-981d-73c222d2419b", title: "Máy ảnh", price: 2980, thumb: "assets/gifts/instax.png" },
  { id: "7201f81f-447e-49be-8e84-1b6581318239", title: "Bồ câu uyên ương", price: 3636, thumb: "assets/gifts/couple-birds.png" },
  { id: "09b81321-e36f-4a91-b695-56871db886d6", title: "Hộp kỳ lân", price: 3980, thumb: "assets/gifts/unicorn.png" },
  { id: "21875131-6c40-4457-a1f3-ec0019305bb5", title: "Nhẫn cầu hôn", price: 3980, thumb: "assets/gifts/proposal-ring.png" },
  { id: "ebf4af2f-cdb5-49aa-a473-9b2ba2116dd6", title: "Gậy phép thuật", price: 5980, thumb: "assets/gifts/magic-stick.png" },
  { id: "bf82abff-0769-4b3b-90d9-dfd337ceca4f", title: "Đôi thiên nga", price: 6980, thumb: "assets/gifts/swan.png" },
  { id: "a10a9093-b0f2-4bc2-9c77-1a681c412623", title: "Khinh khí cầu", price: 8099, thumb: "assets/gifts/air-balloon.png" },
  { id: "406c5985-21c6-4da7-b6d5-e7b352617b9d", title: "Máy bay hạnh phúc", price: 9998, thumb: "assets/gifts/love-airplane.png" },
  { id: "9a1a21df-56e5-4712-b1a5-4a31e6a655cc", title: "Vòng quay phép thuật", price: 11200, thumb: "assets/gifts/magic-wheel.png" },
  { id: "e55d717d-5b16-4fb5-8735-51e308af6c6c", title: "Lâu đài tình ái", price: 12400, thumb: "assets/gifts/happy-castle.png" },
  { id: "a8b0c622-3557-4b68-8720-113c0efcaf69", title: "Xe hoa", price: 13900, thumb: "assets/gifts/supper-flower-car.png" }
];
