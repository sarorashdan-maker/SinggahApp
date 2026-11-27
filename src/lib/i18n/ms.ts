import { Dictionary } from "./en";

export const ms: Dictionary = {
  nav: {
    explore: "Teroka",
    scan: "Imbas",
    passport: "Pasport",
    account: "Akaun",
  },
  map: {
    rainyDayRoute: "Laluan hari hujan",
    indoorOnly: "Pilihan berbumbung",
    allStops: "Semua hentian",
    unlockLandmark: "Buka Mercu Tanda",
    scanAtCounter: "Anda sudah tiba! Imbas QR di kaunter",
    walkCloser: "Dekati dalam {radius}m",
    lureBadge: "{mult}X XP",
    mysteryStop: "Permata tersembunyi berdekatan",
    locationTitle: "Teroka Kuching dengan lokasi anda",
    locationBody:
      "Kami hanya menyemak koordinat semasa daftar masuk dan tidak menyimpan jejak lokasi berterusan (patuh PDPA).",
    allowLocation: "Benarkan Lokasi",
    continueWithoutLocation: "Lihat Senarai & Imbas QR",
  },
  unlock: {
    unlockedTitle: "Lokasi Dibuka!",
    repeatVisit: "Selamat kembali! Bonus lawatan ulangan",
    lureChip: "{mult}× Ganjaran Luar Puncak",
    voucherIssued: "Baucar Rakan Niaga Dikeluarkan",
    showAtCounter: "Tunjukkan di kaunter. Sah sehingga {date}.",
    leaveReview: "Tulis Ulasan Disahkan",
    nextStop: "Kembali ke Laluan",
    viewInSpace: "Lihat dalam ruang anda",
    alreadyVisitedToday:
      "Sudah dilawati hari ini, kembali esok untuk bonus XP.",
  },
  voucher: {
    leftToday: "{n} baki hari ini",
    redeemAtCounter: "Tebus di Kaunter (Imbas QR Staf)",
    staffEnterPin: "Staf Masukkan PIN 4-Digit",
    needsAccount: "Pautkan e-mel anda untuk menebus. Kemajuan anda dikekalkan.",
    linkNow: "Pautkan E-mel / Google",
    usedStamp: "DIGUNAKAN",
    expiredStamp: "TAMAT TEMPOH",
    capReached:
      "Had ganjaran hari ini telah penuh. Baucar anda masih sah sehingga {date}.",
    wrongMerchant: "Baucar ini adalah untuk {venue}.",
    pinLocked: "Terlalu banyak percubaan. Guna skrin kaunter atau tunggu 15 minit.",
    redeemedConfirmed: "Ditebus & Disahkan",
    showToCashier: "Tunjukkan meterai langsung ini kepada staf",
  },
  errors: {
    gpsDenied:
      "Lokasi dimatikan. Aktifkan lokasi dalam tetapan peranti, atau imbas mana-mana QR rakan niaga untuk meneruskan.",
    gpsWeak: "Isyarat GPS lemah di sini. Melangkah ke luar atau imbas QR di premis.",
    cameraDenied:
      "Akses kamera disekat. Benarkan kamera dalam tetapan pelayar atau minta staf masukkan PIN.",
    invalidQr: "Kod ini tidak lagi aktif. Minta kod terkini daripada staf.",
    notOurs: "Ini bukan kod QR kami.",
    offline: "Anda di luar talian. Daftar masuk memerlukan sambungan internet.",
    merchantNotMember: "Akaun ini tidak dipautkan kepada perniagaan. Hubungi ASAI.",
  },
};
