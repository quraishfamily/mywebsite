// ================== إعدادات التصويت ==================
// 1) الصق هنا إعدادات مشروعك من Firebase:
//    Project settings ← Your apps ← Web app ← firebaseConfig
export const firebaseConfig = {
  apiKey: "AIzaSyCnBDjtZl5lvbQJSoOa4NTz68pJ0m2OYoo",
  authDomain: "ws-poll-87b1d.firebaseapp.com",
  projectId: "ws-poll-87b1d",
  storageBucket: "ws-poll-87b1d.firebasestorage.app",
  messagingSenderId: "603705013593",
  appId: "1:603705013593:web:6657640977d13aa37dc848"
};

// 2) السؤال والخيارات (من خيارين إلى ستة)
export const poll = {
  title: "ورشة أساسيات الإلقاء",
  question: "ما أكثر ما يقلقك حين تقف أمام الجمهور؟",
  options: ["نسيان الكلام", "نظرات الناس", "ارتجاف الصوت", "الخطأ أمام الجميع"],
  // رابط صفحة التصويت كما سيفتحه الحضور (يظهر في رمز QR على شاشة النتائج)
  pollUrl: "https://quraishvoice.me/poll.html"
};
