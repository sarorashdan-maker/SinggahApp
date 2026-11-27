export const en = {
  nav: {
    explore: "Explore",
    scan: "Scan",
    passport: "Passport",
    account: "Account",
  },
  map: {
    rainyDayRoute: "Rainy day route",
    indoorOnly: "Indoor picks",
    allStops: "All stops",
    unlockLandmark: "Unlock Landmark",
    scanAtCounter: "You're here! Scan the QR at the counter",
    walkCloser: "Get within {radius}m",
    lureBadge: "{mult}X XP",
    mysteryStop: "Hidden gem nearby",
    locationTitle: "Explore Kuching with your location",
    locationBody:
      "We only check your coordinates to show nearby stops and verify landmark visits. We never store continuous location tracks (PDPA compliant).",
    allowLocation: "Allow Location",
    continueWithoutLocation: "Browse List & Scan QR",
  },
  unlock: {
    unlockedTitle: "Spot Unlocked!",
    repeatVisit: "Welcome back! Repeat visit bonus",
    lureChip: "{mult}× Off-Peak Lure",
    voucherIssued: "Partner Voucher Issued",
    showAtCounter: "Show at the counter. Valid until {date}.",
    leaveReview: "Leave a Verified Review",
    nextStop: "Back to Trail",
    viewInSpace: "View in your space",
    alreadyVisitedToday:
      "Already visited today, come back tomorrow for bonus XP.",
  },
  voucher: {
    leftToday: "{n} left today",
    redeemAtCounter: "Redeem at Counter (Scan Staff QR)",
    staffEnterPin: "Staff Enter 4-Digit PIN",
    needsAccount: "Link your email to redeem. Your progress is kept.",
    linkNow: "Link Email / Google",
    usedStamp: "USED",
    expiredStamp: "EXPIRED",
    capReached:
      "Today's perks are all claimed. Your voucher is still valid until {date}.",
    wrongMerchant: "This voucher is for {venue}.",
    pinLocked: "Too many tries. Use the counter screen or wait 15 minutes.",
    redeemedConfirmed: "Redeemed & Verified",
    showToCashier: "Show this live seal to staff",
  },
  errors: {
    gpsDenied:
      "Location is turned off. Enable location in iOS/Android settings, or browse stops below and scan any partner QR to continue.",
    gpsWeak: "Your signal is weak here. Step outside or scan the QR at the venue.",
    cameraDenied:
      "Camera permission is blocked. Enable camera access in browser settings, or ask staff to enter the PIN instead.",
    invalidQr: "This code is no longer active. Ask staff for the current one.",
    notOurs: "This isn't one of ours.",
    offline: "You're offline. Progress will sync when you're back. Check-ins require network.",
    merchantNotMember: "This account isn't linked to a business. Contact ASAI.",
  },
} as const;

export type Dictionary = {
  nav: { [K in keyof typeof en.nav]: string };
  map: { [K in keyof typeof en.map]: string };
  unlock: { [K in keyof typeof en.unlock]: string };
  voucher: { [K in keyof typeof en.voucher]: string };
  errors: { [K in keyof typeof en.errors]: string };
};
