/**
 * Arabic Profanity Filter - Chrome Extension Module
 * فلتر الكلمات المسيئة العربية - موديول إضافة كروم
 * =========================================================
 * الإصدار: 1.0.0
 * الاستخدام: فلترة تعليقات فيسبوك والمحتوى العربي
 */

const ArabicProfanityFilter = (() => {

  // ========================================
  // قاعدة البيانات الشاملة
  // ========================================
  const database = {

    // 1. ألفاظ جنسية صريحة - شدة عالية جداً
    sexual_explicit: {
      severity: "very_high",
      words: [
        "زب","زبر","أير","ايير","طيز","كس","كوس","نيك","ينيك","تنتاك",
        "متناك","متنيك","انتاك","انيك","بنيك","هنيك","يتناك","اتناك",
        "نيكت","نيكني","شرموط","شرموطة","عاهر","عاهرة","قحبة","قحب",
        "متناكة","بتتناك","بتتناكي","لوطي","خول","خوله","مخنث",
        "بزاز","مص","بمص","تمصي","امصي","بنتاك","يتناك",
        "سكس","بورن","إباحي","فاحشة","الفاحشة",
        "أيور","أزبار","كساس","طياز","طوز",
        "زبي","زبك","زبه","زبها","طيزي","طيزك","طيزه","طيزها",
        "كسك","كسها","كسي","كسه","ايرك","ايري","ايره","ايرها",
        "أير","شرمطة","الشرموطة","قحبة","عاهرات"
      ]
    },

    // 2. إهانات شخصية مباشرة - شدة عالية
    personal_insults: {
      severity: "high",
      words: [
        "كلب","كلبة","ابن كلب","يا كلب","حمار","حمارة","يا حمار",
        "خنزير","خنزيرة","يا خنزير","قرد","قردة","يا قرد",
        "وسخ","وسخة","يا وسخ","قذر","قذرة","نجس","نجسة",
        "حقير","حقيرة","تافه","تافهة","ذليل","ذليلة",
        "زبالة","يا زبالة","قمامة","يا قمامة",
        "خسيس","خسيسة","لئيم","لئيمة","دنيء","دنيئة",
        "مقرف","مقرفة","يا مقرف","عبيط","عبيطة","يا أهبل",
        "غبي","غبية","يا غبي","أهبل","هبلة","يا هبلة",
        "بليد","بليدة","متخلف","متخلفة","أبله","بلهاء",
        "جاهل","جاهلة","فاشل","فاشلة","خائن","خائنة",
        "جبان","جبانة","كذاب","كذابة","نصاب","نصابة",
        "حرامي","حرامية","غشاش","غشاشة","منافق","منافقة",
        "نذل","نذلة","حقير","مجرم","فاجر","فاجرة",
        // عامية مصرية
        "يا أهبل","يا هبيل","قليل الأدب","قليل التربية",
        "يا مسخ","يا واطي","واطي","واطية",
        "يا مسخرة","يا بهوات","يا زفت","زفت","يا عكة",
        "يا رخيص","يا رخيصة","يا سخيف","يا نذل",
        "دم تقيل","يا تقيل الدم","مصيبة","يا مصيبة",
        "يا بلوة","يا دابة","يا بهيمة","يا سبع بهائم",
        "يا نص قرش","نص قرش","يا حبة دواء",
        "يا زبالة متمشية","يا كومة زبالة","يا فضلة",
        "يا هجين","يا مكسوف","أنجس واحد","أحط واحد",
        "يا عبط","يا قليل الحيا","مالكش حيا","يا بلا حيا",
        "يا بلا خلق","يا عديم الخلق","ما فيكش فايدة",
        "يا كثيف","يا معرص","يا معرصة","يا ديوث","يا قواد",
        "ديوث","قواد","منيوك","منيوكة"
      ]
    },

    // 3. إهانات الأم والعائلة - شدة عالية جداً
    family_insults: {
      severity: "very_high",
      words: [
        "أمك","في أمك","ابن الشرموطة","ابن القحبة","ابن العاهرة",
        "ابن الكلبة","ابن الحرام","أمه شرموطة","أمه قحبة",
        "أمه كلبة","يلعن أمك","يلعن أبوك","يلعن دينك",
        "يلعن أبو أمك","لعن الله أمك","أخت الشرموطة",
        "أخته شرموطة","في أمك وأبوك","في أهلك",
        "يخرب بيتك","يخرب عيلتك","ابن الوسخة","ابن القذرة",
        "ابن المتناكة","ابن الفاجرة","أمك نايمة عالقهوة",
        "أبوك مجهول","مجهول النسب",
        "يلعن أبو اللي خلفك","ابن الزبالة","ابن الشوارع",
        "يا ولد الشارع","يا بنت الشارع"
      ]
    },

    // 4. تجديف ديني - شدة عالية جداً
    religious_blasphemy: {
      severity: "very_high",
      words: [
        "يلعن دينك","يلعن ربك","يلعن دينه","يلعن الدين",
        "العن ربك","الله وسخ","ربنا كذاب",
        "يخرب دينك","في دينك","دينك إيه",
        "يلعن دين أمك","لعنة على دينك",
        "الدين وسخ","دين أمك","في الدين",
        "يلعن محمد","يسب الرسول","القرآن وسخ","القرآن كذب",
        "يلعن الصليب","اللي عبد الصليب"
      ]
    },

    // 5. تمييز وكراهية - شدة عالية
    hate_speech: {
      severity: "high",
      words: [
        "عبد","زنجي","صعيدي متخلف","صعايدة حيوانات",
        "يهودي خائن","يهود خنازير","نصراني كلب",
        "مسلم إرهابي","عربي وسخ","سوداني عبد","أفريقي وسخ",
        "فلاح جاهل","فلاحين جهلاء","امرأة ناقصة عقل",
        "المرأة جاهلة","بنت مش محترمة","بت وسخة"
      ]
    },

    // 6. تهديدات وعنف - شدة عالية جداً
    threats: {
      severity: "very_high",
      words: [
        "هقتلك","هذبحك","هفتك","هكسر ضلوعك",
        "هضرب رقبتك","هدمر حياتك","هموتك","سأقتلك","سأذبحك",
        "اتنيل","روح اتنيل","روح انيك نفسك",
        "أقتل نفسك","اشنق نفسك","انتحر","روح مت","كن ميت",
        "متمنيلك الموت","يا ريتك متت","مش هتعيش"
      ]
    },

    // 7. تنمر إلكتروني - شدة عالية
    cyberbullying: {
      severity: "high",
      words: [
        "روح مت","كن ميت","ما فيش أحد يحبك","كلهم كارهينك",
        "مش مستاهل تعيش","حياتك مش لازمة",
        "روح اشنق نفسك","أتمنى تموت","يا ريتك ما اتولدتش",
        "عيلتك بتندم عليك","خسارة على الهواء اللي بتتنفسه",
        "ما بتساوش الأكل اللي بتاكله",
        "لو اختفيت ما حدش هيحس",
        "كلهم بيضحكوا عليك","حياتك فشل","مولود للفشل"
      ]
    }
  };

  // ========================================
  // دوال المساعدة
  // ========================================

  /**
   * تنظيف النص من التشكيل والرموز الزائدة
   */
  function normalizeText(text) {
    return text
      // إزالة التشكيل العربي
      .replace(/[\u064B-\u065F]/g, '')
      // إزالة التطويل
      .replace(/ـ/g, '')
      // توحيد الهمزات
      .replace(/[أإآا]/g, 'ا')
      .replace(/[ىي]/g, 'ي')
      .replace(/ة/g, 'ه')
      // إزالة التكرار الزائد (ههههه -> ه)
      .replace(/(.)\1{2,}/g, '$1$1')
      // إزالة الرموز الفاصلة الشائعة للتحايل
      .replace(/[\s\.\-_\*,،;:\/\\|!@#$%^&~`'"(){}\[\]<>]+/g, ' ')
      .trim()
      .toLowerCase();
  }

  /**
   * بناء النص بدون فراغات للفحص المتشدد
   */
  function removeSpaces(text) {
    return text.replace(/\s+/g, '');
  }

  /**
   * فحص نص واحد ضد قاعدة البيانات
   */
  function checkText(text) {
    const results = [];
    const normalized = normalizeText(text);
    const noSpaces = removeSpaces(normalized);
    const originalLower = text.toLowerCase();

    for (const [category, data] of Object.entries(database)) {
      for (const word of data.words) {
        const normalizedWord = normalizeText(word);
        const wordNoSpaces = removeSpaces(normalizedWord);

        // فحص مباشر
        if (
          normalized.includes(normalizedWord) ||
          noSpaces.includes(wordNoSpaces) ||
          originalLower.includes(word.toLowerCase())
        ) {
          results.push({
            word: word,
            category: category,
            severity: data.severity,
            found_in: text
          });
          break; // اكتفاء بأول تطابق في الكتيجوري
        }
      }
    }

    return results;
  }

  /**
   * الدالة الرئيسية: هل النص مسيء؟
   */
  function isOffensive(text) {
    if (!text || typeof text !== 'string') return false;
    return checkText(text).length > 0;
  }

  /**
   * الحصول على تفاصيل الكلمات المسيئة
   */
  function getOffensiveDetails(text) {
    if (!text || typeof text !== 'string') return { isOffensive: false, matches: [], severity: null };
    
    const matches = checkText(text);
    const isOff = matches.length > 0;
    
    let severity = null;
    if (isOff) {
      const severityOrder = { 'very_high': 4, 'high': 3, 'medium_high': 2, 'medium': 1 };
      severity = matches.reduce((max, m) => {
        return (severityOrder[m.severity] || 0) > (severityOrder[max] || 0) ? m.severity : max;
      }, matches[0].severity);
    }

    return { isOffensive: isOff, matches, severity };
  }

  /**
   * استبدال الكلمات المسيئة بنجوم
   */
  function censorText(text, replacement = '***') {
    if (!text) return text;
    let censored = text;
    const normalized = normalizeText(text);

    for (const [, data] of Object.entries(database)) {
      for (const word of data.words) {
        const regex = new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        censored = censored.replace(regex, replacement);
      }
    }
    return censored;
  }

  /**
   * تحليل تعليق كامل
   */
  function analyzeComment(commentText) {
    const details = getOffensiveDetails(commentText);
    
    return {
      original: commentText,
      isOffensive: details.isOffensive,
      severity: details.severity,
      matches: details.matches,
      censored: details.isOffensive ? censorText(commentText) : commentText,
      recommendation: getRecommendation(details.severity)
    };
  }

  function getRecommendation(severity) {
    const actions = {
      'very_high': 'hide_immediately',   // إخفاء فوري
      'high': 'hide_and_report',          // إخفاء وإبلاغ
      'medium_high': 'blur_with_warning', // تمويه مع تحذير
      'medium': 'warn_only',              // تحذير فقط
      null: 'allow'                       // سماح
    };
    return actions[severity] || 'allow';
  }

  // ========================================
  // الواجهة العامة للموديول
  // ========================================
  return {
    isOffensive,
    getOffensiveDetails,
    censorText,
    analyzeComment,
    database
  };

})();

// ========================================
// كود الـ Content Script لفيسبوك
// ========================================
const FacebookCommentFilter = {
  
  /**
   * مراقبة التعليقات الجديدة
   */
  init() {
    console.log('🛡️ Arabic Profanity Filter - تم التفعيل');
    this.filterExistingComments();
    this.observeNewComments();
  },

  /**
   * فلترة التعليقات الموجودة
   */
  filterExistingComments() {
    const selectors = [
      '[data-testid="UFI2Comment/body"]',
      '.x1lliihq span',
      '[dir="rtl"] span',
      '.comment-body',
      '[data-commentid] span'
    ];

    selectors.forEach(selector => {
      document.querySelectorAll(selector).forEach(el => {
        this.processElement(el);
      });
    });
  },

  /**
   * مراقبة التعليقات الجديدة بـ MutationObserver
   */
  observeNewComments() {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach(mutation => {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === 1) {
            const spans = node.querySelectorAll ? 
              node.querySelectorAll('span, div') : [];
            spans.forEach(el => this.processElement(el));
            this.processElement(node);
          }
        });
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  },

  /**
   * معالجة عنصر واحد
   */
  processElement(element) {
    if (!element.textContent) return;
    const text = element.textContent.trim();
    if (!text || text.length < 2) return;

    // تجنب إعادة المعالجة
    if (element.dataset.filtered) return;
    element.dataset.filtered = 'true';

    const analysis = ArabicProfanityFilter.analyzeComment(text);
    
    if (analysis.isOffensive) {
      this.applyAction(element, analysis);
    }
  },

  /**
   * تطبيق الإجراء المناسب
   */
  applyAction(element, analysis) {
    const action = analysis.recommendation;

    switch(action) {
      case 'hide_immediately':
        element.closest('[data-commentid]')?.style.setProperty('display', 'none');
        break;
        
      case 'hide_and_report':
        const parent = element.closest('[data-commentid]');
        if (parent) {
          parent.style.opacity = '0.3';
          parent.style.filter = 'blur(4px)';
          parent.title = '⚠️ تم إخفاء هذا التعليق - يحتوي على محتوى مسيء';
        }
        break;
        
      case 'blur_with_warning':
        element.style.filter = 'blur(5px)';
        element.style.cursor = 'pointer';
        element.title = 'انقر لإظهار التعليق - قد يحتوي على محتوى غير لائق';
        element.onclick = () => {
          element.style.filter = 'none';
          element.onclick = null;
        };
        break;
        
      case 'warn_only':
        element.style.borderLeft = '3px solid orange';
        element.title = '⚠️ هذا التعليق قد يحتوي على محتوى غير لائق';
        break;
    }
  }
};

// ========================================
// بدء التشغيل عند تحميل الصفحة
// ========================================
if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => FacebookCommentFilter.init());
  } else {
    FacebookCommentFilter.init();
  }
}

// تصدير الموديول (للاختبار أو الاستخدام في Node.js)
if (typeof module !== 'undefined') {
  module.exports = { ArabicProfanityFilter, FacebookCommentFilter };
}
