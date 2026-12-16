/**
 * Central Monetization, Domain & Email Capture Configuration for SarkariFormat.
 * Toggle features or plug in your live Google Apps Script / AdSense IDs here.
 */

export const MONETIZATION_CONFIG = {
  SITE_URL: "https://sarkariformat.com",
  EMAIL_WEBHOOK_URL:
    "https://script.google.com/macros/s/AKfycbxDma6i4OY-lVdfiqptiGykVEu0Lo3acnVjoG6IJHQODhpQ0YPktPII-JyRsu47lJZD/exec",
  ENABLE_ADSENSE: false,
  ADSENSE_CLIENT_ID: "",
  ENABLE_SPONSOR_BANNER: false,
  SPONSOR: {
    badge: "Partner",
    text: "Free Mock Tests & PYQ PDFs for SSC, UPSC & BPSC",
    cta: "Explore →",
    url: "#",
  },
};

export const {
  SITE_URL,
  EMAIL_WEBHOOK_URL,
  ENABLE_ADSENSE,
  ADSENSE_CLIENT_ID,
  ENABLE_SPONSOR_BANNER,
  SPONSOR,
} = MONETIZATION_CONFIG;

export const MOCK_TEST_CONFIG = {
  enabled: false,
  badge: "Free Practice",
  title: "Free Mock Tests & PYQ Question Banks",
  description:
    "Practice official exam-pattern full tests and previous year questions (PYQs) with instant all-India rank analysis for SSC CGL, UPSC, BPSC, RRB & Banking.",
  ctaText: "Attempt Free Mock Test →",
  url: "https://your-mocktest-site.com", // Replace with your actual domain when ready
  examTags: [
    "SSC CGL / CHSL",
    "UPSC Prelims",
    "BPSC CCE",
    "RRB NTPC",
    "IBPS PO",
    "UP Police",
  ],
};
