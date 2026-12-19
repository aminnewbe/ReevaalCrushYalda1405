const CFG={
 version:"0.7.7", maxAttempts:3, replayCountdownMs:1000,
 scoring:{match:[10,20,30,40],bomb:25,rainbow:50,maxCombo:4},
 hint:{enabled:true,delayMs:5000,max:2,glow:14,motion:85},
 replayLabels:["یه دور دیگه، اولین انارت!","بریم برای انار دوم!","فقط یه انار دیگه!","رکوردتو بشکن!"], countdownMs:1000, urgency:10, juice:8, clearMs:240,fallMs:230,backMs:280,dragStart:4,dragGap:5,queueMove:true,minMoveMs:320,grid:7,dur:90,key:'reevaal_yalda_v075_test' /* stable test storage schema; retain attempts and prizes across builds */,
 // نگاشت موقت نمادها (فنجان→قوری، سیب→آلبالو) تا تحویل SVG اختصاصی
 items:['watermelon', 'cherry', 'leaf', 'hafez', 'candle', 'tea'],
 miles:[{min:0,spins:0,name:"شروع"},{min:10,spins:1,name:'پایه'},{min:200,spins:2,name:'عالی'},{min:600,spins:3,name:'فوق‌العاده'}],
 // وزن‌های متعادل‌شده v0.4 (جمع = ۱۰۰) — در نسخه عملیاتی به سرور منتقل می‌شود
 // v0.4.1: برچسب کوتاه گردونه واحد پول دارد (قبلاً «۵۰۰ تومن» بود که ۵۰۰ تومان خوانده می‌شد)
 segs:[
  {id:'disc50', label:'کد تخفیف ۵۰٪ خدمات روال', short:'تخفیف ۵۰٪', w:7, color:'#FF6600', tc:'#fff', type:'discount', code:'DEMO50'},
  {id:'cash500', label:'ورود آزمایشی به قرعه‌کشی ۵۰۰ هزار تومانی', short:'۵۰۰ هزار تومان|آزمایشی', w:1, color:'#D4AF37', tc:'#221F1F', type:'draw', cap:2, fb:'disc200'},
  {id:'respin', label:'شانس چرخش مجدد (+۱)', short:'شانس مجدد +۱', w:5, color:'#588157', tc:'#fff', type:'respin'},
  {id:'disc200', label:'کد تخفیف ۲۰۰ هزار تومانی روال', short:'تخفیف ۲۰۰ هزار', w:7, color:'#132D6B', tc:'#fff', type:'discount', code:'DEMO200K'},
  {id:'empty', label:'یلدا مبارک — ایشالا دفعه بعد خوش‌شانس باشی!', short:'یلدا مبارک', w:77, color:'#221F1F', tc:'#fff', type:'empty'},
  {id:'cash100', label:'ورود آزمایشی به قرعه‌کشی ۱۰۰ هزار تومانی', short:'۱۰۰ هزار تومان|آزمایشی', w:3, color:'#9E1B32', tc:'#fff', type:'draw', cap:5, fb:'disc200'}
 ],
 // چیدمان ۱۰ اسلایس ۳۶ درجه‌ای (تعداد هر جایزه طبق سند؛ ترتیب برای تناوب رنگی)
 sliceOrder:['disc50','respin','disc200','empty','cash100','disc50','cash500','disc200','empty','cash100']
};
