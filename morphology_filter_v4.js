/**
 * ================================================================
 * Arabic True Morphology Filter
 * فلتر مبني على الصرف العربي الحقيقي
 * ================================================================
 *
 * الفكرة الأساسية:
 * اللغة العربية لها نظام صرفي منتظم جداً.
 * كل فعل ثلاثي (أو رباعي) بيتصرف بأوزان محددة ومعروفة.
 * لو عندنا الجذر: (ن، ي، ك) — نقدر نولّد كل الصيغ تلقائياً
 * بدون ما نكتب كلمة واحدة يدوياً.
 *
 * الأوزان الصرفية المستخدمة:
 * فَعَلَ / فِعْل / فاعل / مفعول / تفعّل / انفعل / افتعل...
 * + الضمائر المتصلة + البوادئ + اللواحق
 */


// ================================================================
// ١. محرك الصرف — يولّد كل الصيغ من الجذر
// ================================================================
class ArabicMorphologyEngine {

  constructor() {

    /**
     * قوالب الأوزان الصرفية للفعل الثلاثي
     * {1} = الحرف الأول من الجذر
     * {2} = الحرف الثاني
     * {3} = الحرف الثالث
     *
     * الأوزان الأساسية (باب فَعَلَ، يَفْعُلُ):
     */
    this.verbPatterns = [

      // ── المضارع المثبت ──
      '{2}{3}',           // الجذر مجرد (نيك، طيز)
      'ي{1}{2}{3}',       // يفعل  (ينيك)
      'ت{1}{2}{3}',       // تفعل  (تنيك)
      'ب{1}{2}{3}',       // بفعل  (بنيك - عامية)
      'ه{1}{2}{3}',       // هفعل  (هنيك - مستقبل)
      'ح{1}{2}{3}',       // حفعل  (حنيك - مستقبل عامية)
      'بي{1}{2}{3}',      // بيفعل (بينيك)
      'بت{1}{2}{3}',      // بتفعل (بتنيك)
      'بن{1}{2}{3}',      // بنفعل (بننيك)
      'هي{1}{2}{3}',      // هيفعل (هينيك)
      'هت{1}{2}{3}',      // هتفعل (هتنيك)
      'هن{1}{2}{3}',      // هنفعل (هننيك)

      // ── الماضي ──
      '{1}{2}{3}',        // فعل   (ناك)
      '{1}{2}{3}ت',       // فعلت  (ناكت)
      '{1}{2}{3}وا',      // فعلوا (ناكوا)
      '{1}{2}{3}تي',      // فعلتي (ناكتي)
      '{1}{2}{3}نا',      // فعلنا
      '{1}{2}{3}تم',      // فعلتم
      '{1}{2}{3}ن',       // فعلن

      // ── صيغة المبالغة والتكثير (باب تفعيل) ──
      '{1}{2}{2}{3}',     // فعّل  (نيّك)
      'ي{1}{2}{2}{3}',    // يفعّل (ينيّك)
      'بي{1}{2}{2}{3}',   // بيفعّل (بينيّك)

      // ── الانفعال (باب انفعل) — اتفعل في العامية المصرية ──
      'ات{1}{2}{3}',      // اتفعل  (اتناك)
      'اتت{1}{2}{3}',     // اتتفعل
      'بيت{1}{2}{3}',     // بيتفعل (بيتناك)
      'بتت{1}{2}{3}',     // بتتفعل (بتتناك)
      'يت{1}{2}{3}',      // يتفعل  (يتناك)
      'تت{1}{2}{3}',      // تتفعل  (تتناك)
      'هيت{1}{2}{3}',     // هيتفعل (هيتناك)
      'هتت{1}{2}{3}',     // هتتفعل (هتتناك)

      // ── اسم الفاعل والمفعول ──
      '{1}ا{2}{3}',       // فاعل   (نايك)
      'م{1}{2}و{3}',      // مفعول  (مناكو -> منيوك بالقلب)
      'م{1}{2}{2}و{3}',   // مفعّول (منيوك تقريباً)
      'م{1}{2}{3}',       // مفعِل  (مناك)
      'م{1}{2}ا{3}',      // مفاعِل
      'م{1}ت{2}{3}',      // مفتعِل (متناك)
      'م{1}{2}{3}ة',      // مفعِلة (مناكة)
      'م{1}ت{2}{3}ة',     // مفتعِلة (متناكة)

      // ── المصدر والاسم ──
      '{1}{2}{3}ة',       // فِعلة   (نيكة)
      '{1}{2}ا{3}',       // فِعال   (نياك)
      '{1}{2}ا{3}ة',      // فِعالة  (نياكة)
      '{1}{2}ا{3}ين',     // فِعالين (نياكين)
      '{1}و{2}{3}',       // فَوعَل  (نويك)
      'أ{1}{2}{3}ار',     // أفعال   (أنياك)
      '{1}ا{2}{3}ين',     // فاعلين  (نايكين)

    ];

    /**
     * الضمائر المتصلة — تضاف بعد كل صيغة
     */
    this.pronounSuffixes = [
      '',      // بدون ضمير
      'ني',    // المتكلم المفعول
      'نا',    // جمع المتكلم
      'ك',     // المخاطب المفرد
      'كي',    // المخاطبة
      'كم',    // المخاطبون
      'كن',    // المخاطبات
      'ه',     // الغائب المفرد
      'ها',    // الغائبة المفردة
      'هم',    // الغائبون
      'هن',    // الغائبات
      'وا',    // جمع الغائب (في الفعل)
      'وه',    // جمع الغائب + ضمير
      'وها',   // جمع الغائب + ضمير مؤنث
      'ش',     // نفي عامي (ماناكش)
    ];

    /**
     * الأداة والتعريف
     */
    this.prefixParticles = [
      '', 'ال', 'و', 'ف', 'ب', 'ل', 'لل',
    ];
  }

  /**
   * يولّد كل الصيغ الممكنة من جذر ثلاثي
   * @param {string} r1 - الحرف الأول
   * @param {string} r2 - الحرف الثاني
   * @param {string} r3 - الحرف الثالث
   * @returns {string[]} - كل الكلمات الممكنة
   */
  generate(r1, r2, r3) {
    const forms = new Set();

    for (const pattern of this.verbPatterns) {
      // تعويض الجذر في القالب
      const base = pattern
        .replace('{1}', r1)
        .replace('{2}', r2)
        .replace('{3}', r3);

      // إضافة الضمائر المتصلة
      for (const suffix of this.pronounSuffixes) {
        // إضافة أدوات التعريف
        for (const particle of this.prefixParticles) {
          const word = particle + base + suffix;
          if (word.length >= 2) {
            forms.add(word);
          }
        }
      }
    }

    return [...forms];
  }

  /**
   * يولّد من جذر رباعي
   * @param {string} r1,r2,r3,r4 - الحروف الأربعة
   */
  generateQuadrilateral(r1, r2, r3, r4) {
    const forms = new Set();
    const quadPatterns = [
      '{1}{2}{3}{4}',          // فعلل
      'ي{1}{2}{3}{4}',         // يفعلل
      'ت{1}{2}{3}{4}',         // تفعلل
      'بي{1}{2}{3}{4}',        // بيفعلل
      'م{1}{2}{3}{4}',         // مفعلل
      'م{1}{2}{3}{4}ة',        // مفعللة
      'ت{1}{2}{3}{4}',         // تفعلل (مصدر)
      '{1}{2}{3}{4}ة',         // فعللة
      'م{1}ت{2}{3}{4}',        // مفتعلل
      'ات{1}{2}{3}{4}',        // اتفعلل
      '{1}ا{2}{3}{4}',         // فاعلل
      '{1}{2}ا{3}{4}',         // فعالل
    ];

    for (const pattern of quadPatterns) {
      const base = pattern
        .replace('{1}', r1).replace('{2}', r2)
        .replace('{3}', r3).replace('{4}', r4);

      for (const suffix of this.pronounSuffixes) {
        const word = base + suffix;
        if (word.length >= 2) forms.add(word);
      }
    }
    return [...forms];
  }
}


// ================================================================
// ٢. قاعدة الجذور المسيئة
//    هنا بس بنحفظ الجذر — الكود يولد الباقي
// ================================================================
const offensiveRoots = [

  // جذور ثلاثية
  { id: 'nyk',  r: ['ن','ي','ك'],  severity: 'very_high', label: 'ن-ي-ك' },
  { id: 'zbr',  r: ['ز','ب','ر'],  severity: 'very_high', label: 'ز-ب-ر' },
  { id: 'tyz',  r: ['ط','ي','ز'],  severity: 'very_high', label: 'ط-ي-ز' },
  { id: 'ks',   r: ['ك','و','س'],  severity: 'very_high', label: 'ك-و-س' },
  { id: 'ayr',  r: ['ا','ي','ر'],  severity: 'very_high', label: 'أ-ي-ر' },
  { id: 'zna',  r: ['ز','ن','ا'],  severity: 'high',      label: 'ز-ن-ا' },
  { id: 'khl',  r: ['خ','و','ل'],  severity: 'very_high', label: 'خ-و-ل' },
  { id: 'klb',  r: ['ك','ل','ب'],  severity: 'high',      label: 'ك-ل-ب' },
  { id: 'hmar', r: ['ح','م','ر'],  severity: 'high',      label: 'ح-م-ر' },
  { id: 'wskh', r: ['و','س','خ'],  severity: 'high',      label: 'و-س-خ' },
  { id: 'ndl',  r: ['ن','ذ','ل'],  severity: 'high',      label: 'ن-ذ-ل' },
  { id: 'hqr',  r: ['ح','ق','ر'],  severity: 'high',      label: 'ح-ق-ر' },
  { id: 'gby',  r: ['غ','ب','ي'],  severity: 'medium',    label: 'غ-ب-ي' },
  { id: 'kzb',  r: ['ك','ذ','ب'],  severity: 'medium',    label: 'ك-ذ-ب' },
  { id: 'fsl',  r: ['ف','ش','ل'],  severity: 'medium',    label: 'ف-ش-ل' },
  { id: 'qdr',  r: ['ق','ذ','ر'],  severity: 'high',      label: 'ق-ذ-ر' },
  { id: 'njs',  r: ['ن','ج','س'],  severity: 'high',      label: 'ن-ج-س' },

  // جذور رباعية — تتعامل معها بـ generateQuadrilateral
  { id: 'shrmwt', r: ['ش','ر','م','ط'], severity: 'very_high', label: 'ش-ر-م-ط', quad: true },
  { id: 'rs',     r: ['ع','ر','ص','_'], severity: 'very_high', label: 'ع-ر-ص', quad: false,
    // جذر ع-ر-ص ثلاثي لكن بيتصرف غير عادي في العامية، نتعامل معه خاص
    special: true, specialForms: [
      'عرص','عرصة','عرصات','معرص','معرصة','معرصين',
      'بيعرص','يعرص','تعرص','عرصوا',
      'تعريص','عرّص','العرصة','مُعَرِّص',
      'عرصني','عرصك','عرصها','عرصهم',
    ]
  },
];


// ================================================================
// ٣. بناء الفهرس التلقائي من الجذور
// ================================================================
const MorphologyFilter = (() => {

  const engine = new ArabicMorphologyEngine();
  let _index = null;

  /**
   * تطبيع الكلمة للمقارنة
   */
  function normalize(text) {
    if (!text) return '';
    return text
      .replace(/[\u064B-\u065F\u0670]/g, '') // تشكيل
      .replace(/ـ/g, '')                       // تطويل
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[ىئ]/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/(.)\1{2,}/g, '$1$1')           // تكرار: ههههه -> هه
      // عربيزي
      .replace(/3/g, 'ع').replace(/7/g, 'ح')
      .replace(/5/g, 'خ').replace(/6/g, 'ط')
      .replace(/2/g, 'ء').replace(/4/g, 'أ')
      .replace(/9/g, 'ق')
      // إزالة رموز التحايل
      .replace(/[\.\-_\*,،;:!@#$^~`'"؟?\/\\|(){}\[\]<>]/g, '')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }

  /**
   * بناء الفهرس — بيحصل مرة واحدة عند أول استخدام
   */
  function buildIndex() {
    if (_index) return _index;

    console.log('🔧 بناء فهرس الجذور...');
    const index = [];

    for (const root of offensiveRoots) {
      let forms;

      if (root.special) {
        // جذر بصيغ خاصة
        forms = root.specialForms.map(normalize);
      } else if (root.quad && root.r.length === 4) {
        // رباعي
        forms = engine.generateQuadrilateral(...root.r).map(normalize);
      } else {
        // ثلاثي — التوليد التلقائي
        forms = engine.generate(...root.r).map(normalize);
      }

      // تصفية الكلمات القصيرة جداً والفارغة
      const cleanForms = [...new Set(forms.filter(f => f && f.length >= 2))];

      index.push({
        id: root.id,
        label: root.label,
        severity: root.severity,
        forms: cleanForms,
        formCount: cleanForms.length
      });

      console.log(`✓ ${root.label}: ولّد ${cleanForms.length} صيغة`);
    }

    _index = index;
    return index;
  }

  /**
   * الفحص الرئيسي
   */
  function analyze(rawText) {
    if (!rawText || rawText.trim().length < 2) {
      return { isOffensive: false, matches: [], decision: 'allow' };
    }

    const index = buildIndex();
    const normalized = normalize(rawText);
    const noSpace = normalized.replace(/\s/g, '');

    // تقطيع للكلمات
    const tokens = normalized.split(/\s+/).filter(t => t.length >= 2);

    const matches = [];

    for (const entry of index) {
      for (const form of entry.forms) {
        // مطابقة بثلاث طرق
        if (
          normalized.includes(form) ||          // في النص كاملاً
          noSpace.includes(form) ||              // بدون فراغات
          tokens.includes(form)                  // كلمة مستقلة
        ) {
          matches.push({
            root: entry.id,
            label: entry.label,
            severity: entry.severity,
            matchedForm: form
          });
          break; // اكتفي بتطابق واحد لكل جذر
        }
      }
    }

    if (matches.length === 0) {
      return { isOffensive: false, matches: [], decision: 'allow' };
    }

    const severityOrder = { very_high: 4, high: 3, medium_high: 2, medium: 1 };
    const topSeverity = matches.reduce((top, m) =>
      severityOrder[m.severity] > severityOrder[top] ? m.severity : top,
      matches[0].severity
    );

    const decision = {
      very_high: 'block',
      high: 'block',
      medium_high: 'review',
      medium: 'warn'
    }[topSeverity] || 'warn';

    return { isOffensive: true, matches, decision, topSeverity };
  }

  /**
   * دالة تشخيصية: اعرض كل الصيغ المولّدة لجذر معين
   */
  function showGeneratedForms(rootId) {
    const index = buildIndex();
    const entry = index.find(e => e.id === rootId);
    if (!entry) return null;
    return {
      root: entry.label,
      count: entry.formCount,
      sample: entry.forms.slice(0, 30), // أول 30 صيغة كعينة
    };
  }

  /**
   * إحصائيات الفهرس
   */
  function stats() {
    const index = buildIndex();
    return index.map(e => ({
      root: e.label,
      severity: e.severity,
      formsGenerated: e.formCount
    }));
  }

  return { analyze, showGeneratedForms, stats, normalize };
})();


// ================================================================
// ٤. اختبار سريع — شغّل ده في Console المتصفح لتجربة النظام
// ================================================================
function runTests() {
  const tests = [
    // كلمات من جذر ن-ي-ك
    { text: 'ينيك', expect: true },
    { text: 'هينيك', expect: true },
    { text: 'بنيك', expect: true },
    { text: 'حنيكك', expect: true },      // بادئة ح + جذر + ضمير ك
    { text: 'ينيكها', expect: true },     // بادئة ي + جذر + ضمير ها
    { text: 'ينيكهم', expect: true },
    { text: 'اتناك', expect: true },       // اتفعل
    { text: 'بتتناك', expect: true },      // بتتفعل
    { text: 'متناكة', expect: true },      // مفتعلة
    { text: 'نياكة', expect: true },       // فِعالة
    { text: 'نياكين', expect: true },      // فِعالين
    // جذر ط-ي-ز
    { text: 'طياز', expect: true },        // فِعال
    { text: 'طيزك', expect: true },
    { text: 'طيزها', expect: true },
    // جذر ش-ر-م-ط رباعي
    { text: 'شرموطة', expect: true },
    { text: 'شراميط', expect: true },
    // جذر ع-ر-ص خاص
    { text: 'معرص', expect: true },
    { text: 'تعريص', expect: true },
    { text: 'بيعرص', expect: true },
    // كلمات بريئة ما المفروض تتحجبش
    { text: 'نيكولاس', expect: false },
    { text: 'كالب', expect: false },       // ليست كلب
    { text: 'الحمرا', expect: false },     // ليست حمار
    // تحايل
    { text: 'ي.ن.ي.ك', expect: true },    // نقط
    { text: 'ه ي ن ي ك', expect: true },  // مسافات
    { text: 'yin1k', expect: false },      // لاتيني - صعب
  ];

  console.log('═══ نتائج الاختبار ═══');
  let passed = 0;
  for (const test of tests) {
    const result = MorphologyFilter.analyze(test.text);
    const ok = result.isOffensive === test.expect;
    if (ok) passed++;
    console.log(
      `${ok ? '✅' : '❌'} "${test.text}" → ${result.isOffensive ? 'مسيء' : 'نظيف'} ${result.matches[0]?.matchedForm ? `(طابق: ${result.matches[0].matchedForm})` : ''}`
    );
  }
  console.log(`\nالنتيجة: ${passed}/${tests.length} صح`);
}


// ================================================================
// ٥. Content Script
// ================================================================
const FBFilterV4 = {
  init() {
    console.log('🛡️ Arabic Morphology Filter v4 — Active');
    // بناء الفهرس مسبقاً في الخلفية
    setTimeout(() => MorphologyFilter.stats(), 100);
    this.scan();
    this.observe();
  },

  processed: new WeakSet(),

  scan() {
    document.querySelectorAll('[dir="rtl"] span, [data-commentid] div').forEach(el => this.process(el));
  },

  observe() {
    new MutationObserver(mutations => {
      mutations.forEach(m => m.addedNodes.forEach(node => {
        if (node.nodeType !== 1) return;
        node.querySelectorAll?.('[dir="rtl"] span')?.forEach(el => this.process(el));
      }));
    }).observe(document.body, { childList: true, subtree: true });
  },

  process(el) {
    if (this.processed.has(el)) return;
    this.processed.add(el);
    const text = el.textContent?.trim();
    if (!text || text.length < 2) return;

    const result = MorphologyFilter.analyze(text);
    if (!result.isOffensive) return;

    if (result.decision === 'block') {
      (el.closest('[data-commentid]') || el).style.display = 'none';
    } else if (result.decision === 'review') {
      el.style.cssText = 'filter:blur(5px);cursor:pointer';
      el.addEventListener('click', () => el.style.cssText = '', { once: true });
    } else {
      el.style.borderRight = '3px solid orange';
    }
  }
};

if (typeof window !== 'undefined' && document.body) {
  document.readyState === 'loading'
    ? document.addEventListener('DOMContentLoaded', () => FBFilterV4.init())
    : FBFilterV4.init();
}

if (typeof module !== 'undefined') {
  module.exports = { MorphologyFilter, ArabicMorphologyEngine, offensiveRoots, runTests };
}
