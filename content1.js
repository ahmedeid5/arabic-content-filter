// --- FB-Refiner: FINAL PROFESSIONAL CORE (V28.8 - Performance Optimized) ---
// BASE: thebest.js Logic | ENGINE: Pro Core v7.1 | TARGET: Facebook Only

// ====== 1. CONSTANTS & DICTIONARIES ======
const DEFAULT_BLACKLIST = ["خول", "عرص", "متناكه", "وسخ", "شرموطه", "عرس", "شرموط", "متناك", "قحب", "منيوك", "منيك", "كس", "طيز", "زبر", "لبوه", "ديوث"];
const SUSPICIOUS_ACTIONS = ["متابعة", "Follow", "انضمام", "Join"];
const SEND_ICON_PATHS = ["M1.32", "M2.01", "M23 12", "M12 2L4.5 20.29", "M22 2L11 13", "M21 3L3 10.5", "M21 3Z"];
const REEL_ICON_PATH = "M1.046 6.5"; 

const innocentWords = new Set(['كسل', 'كسارة', 'كسر', 'كاسر', 'كسوة', 'انكسار', 'عروس', 'عرسة', 'عرس', 'عراس', 'ديكور', 'حديقة', 'بنك', 'بنية', 'كسول', 'يا كسول', 'عم', 'طير', 'حيوان', 'مرة', 'جزمة', 'ايران', 'بحرين', 'طيران']);
// ✅ ترتيب greedy: الحروف الضعيفة أولاً (ة/ه)، ثم النهايات الكاملة (ون/ين)، ثم الملحقات (ها/هم...)
const arabicSuffixes = ['كما', 'ات', 'ة', 'ه', 'ون', 'ين', 'ية', 'ها', 'هم', 'كم', 'كن', 'نا', 'ك', 'ي'];
const arabicPrefixes = ['بالم', 'فالم', 'للم', 'بال', 'فال', 'لال', 'وال', 'عال', 'الم', 'لل', 'ال', 'ب', 'ف', 'ل', 'و', 'ع', 'م'];
const familyContext = ['ام', 'اب', 'اخت', 'اخ', 'اهل', 'عرض', 'شرف', 'زوجة', 'بنت', 'جد', 'تيتة', 'مره', 'نسوان'];
const contextTriggers = ['يا', 'يابن', 'يابنت', 'انت', 'انتي', 'انتم', 'يلعن', 'ابن', 'امك', 'ابوك', 'ياولاد'];
const connectedTriggerPrefixes = ['يا', 'ياب'];
const charMapAr = { 'ا': '[اأإآىئ14@]', 'أ': '[اأإآىئ14@]', 'إ': '[اأإآىئ14@]', 'آ': '[اأإآىئ14@]', 'ب': '[ب8]', 'ت': '[ت7]', 'ح': '[ح7#]', 'خ': '[خx]', 'س': '[س5$]', 'ع': '[ع3e]', 'ق': '[ق9]', 'ل': '[ل1l]', 'ه': '[هة#0o]', 'ة': '[هة#0o]', 'و': '[و0o]', 'ي': '[يىئ1li]', 'ى': '[يىئ1li]', 'ئ': '[يىئ1li]' };
const leetMapEn = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g', '@': 'a', '$': 's', '!': 'i', '#': 'h', '&': 'and' };

// ====== 2. STATE & SETTINGS ======
let settings = { 
    holdYourFinger: true, 
    blockAds: true, 
    blockReels: true, 
    searchQuery: "", 
    customIntruderWords: [], 
    hideToxicComments: false, 
    rg_engine: 'ar', 
    strictArabic: 'off', 
    showSummaryBar: true
};
let blacklist = { hard: [], soft: [], manual: DEFAULT_BLACKLIST };
let hardRegex = null;
let strictAffixSet = new Set();
let softWordsSet = new Map(); // خريطة لتخزين كلمات السوفت وجذورها

const processedElements = new WeakSet();
const textProcessCache = new Map();
const patternCache = new Map();
const maxCacheSize = 80; // ⬇️ تقليل أكثر إلى 80
let debounceTimer = null;
let rafPending = false;
let hiddenBatch = []; // تخزين العناصر المخفية بذكاء
let cleanupTimer = null; // تنظيف دوري
let memoryCheckTimer = null; // مراقبة الذاكرة
const pageStartTime = Date.now();

// ====== 3. CORE UTILITIES ======

function injectToggle(nextVisibleItem, batch) {
    if (!settings.showSummaryBar || !batch || batch.length === 0) return;
    const firstHidden = batch[0];
    if (!firstHidden || !firstHidden.parentNode) return;
    const wrapper = document.createElement('div');
    wrapper.className = 'rg-batch-wrapper';
    firstHidden.parentNode.insertBefore(wrapper, firstHidden);
    const count = batch.length;
    const btn = document.createElement('div');
    btn.className = 'rg-hidden-toggle';
    btn.innerHTML = `🛡️ FB-Refiner: ${count} hidden posts (Ads / Suggested) <span>Show</span>`;
    wrapper.appendChild(btn);
    batch.forEach(el => wrapper.appendChild(el));
    let isShown = false;
    btn.onclick = (e) => {
        e.stopPropagation(); isShown = !isShown;
        batch.forEach(el => { if (el && el.style) { el.style.display = isShown ? 'block' : 'none'; if (isShown) el.style.opacity = '0.8'; } });
        btn.querySelector('span').innerText = isShown ? 'Hide' : 'Show';
        if (isShown) btn.classList.add('rg-sticky'); else btn.classList.remove('rg-sticky');
    };
}

function normalizeArabic(text) {
    if (!text) return "";
    return text.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
}

function createShadowText(text) {
    if (!text) return "";
    return text.replace(/[\u064B-\u0652\u0640]/g, "").replace(/(.)\1+/gu, '$1').replace(/[^\u0600-\u06FF\s]/g, (m) => {
        const map = { '1': 'ا', '3': 'ع', '0': 'ه', '4': 'ع', '@': 'ا' };
        return map[m] || " ";
    }).replace(/\s+/g, " ");
}

function normalizeEnglishEnhanced(text) {
    if (!text) return "";
    let n = text.toLowerCase().trim().replace(/[\u200B-\u200F\uFEFF]/g, '').normalize('NFD').replace(/[\u0300-\u036F]/g, '');
    n = n.replace(/[\s\.\-_*#@~!+^\[\]{}()\/<>\\=&|]/g, '');
    for (const [c, r] of Object.entries(leetMapEn)) n = n.split(c).join(r);
    return n.replace(/(.)\1+/g, '$1').trim();
}

function multiLanguageDetect(text, wordsList) {
    if (!text || !wordsList || wordsList.length === 0) return false;
    const nText = normalizeEnglishEnhanced(text);
    if (!nText) return false;
    for (let word of wordsList) {
        const nWord = normalizeEnglishEnhanced(word);
        if (nWord && nWord.length >= 2 && nText.includes(nWord)) {
            if (nWord.length >= 3 || nText === nWord) return word; 
        }
    }
    return false;
}

function stripArabicAffixes(word) {
    if (!word || word.length <= 2) return word;
    let clean = word;
    // ✅ حذف بادئة واحدة فقط - لكن فقط إذا كانت طويلة أكثر من حرف واحد!
    for (let p of arabicPrefixes) { if (p.length >= 2 && clean.startsWith(p) && (clean.length - p.length) >= 3) { clean = clean.substring(p.length); break; } }
    // ✅ حذف لاحقة واحدة فقط (لواحق مرتبة greedy)
    for (let s of arabicSuffixes) { if (clean.endsWith(s) && (clean.length - s.length) >= 2) { clean = clean.slice(0, -s.length); break; } }
    return clean;
}

function getFinalEgyptianRoot(word) {
    if (!word || word.length < 2) return word;
    let res = normalizeArabic(word);
    
    // ✅ الخطوة 1: حذف البادئات واللواحق (Affix Stripping)
    res = stripArabicAffixes(res);
    
    // ✅ الخطوة 2: تحليل الجذر الحقيقي - حذف أحرف ضعيفة
    if (res.length >= 3) {
        // حذف من البداية: ا، و، ي
        res = res.replace(/^[ايو]/, '');
        // حذف من النهاية: ا، و، ي
        res = res.replace(/[ايو]$/, '');
        // حذف مكررات: يي → ي، وو → و
        res = res.replace(/(.)\1+/g, '$1');
    }
    
    return res.length >= 2 ? res : word;
}



function generateArabicPattern(word) {
    const clean = word.toLowerCase().trim().replace(/[\u064B-\u065F]/g, '');
    if (clean.length < 2) return null;
    let pattern = '';
    const separator = '[\\s\\._\\-\\*\\^\\?\\!\\,،]*';
    for (let i = 0; i < clean.length; i++) { pattern += (charMapAr[clean[i]] || `[${clean[i]}]`) + '+'; if (i < clean.length - 1) pattern += separator; }
    return pattern;
}

function compileRegex() {
    const hardAndManual = [...new Set([...blacklist.manual, ...blacklist.hard])];
    const softWords = [...new Set(blacklist.soft)];
    
    // بناء فهارس الذاكرة لمرة واحدة (O(1) lookup)
    strictAffixSet = new Set();
    softWordsSet = new Map();

    hardAndManual.forEach(w => {
        if (/[\u0600-\u06FF]/.test(w)) {
            const normalized = normalizeArabic(w);
            // ✅ تجريد الكلمة قبل التخزين لتطابق الفحص!
            strictAffixSet.add(stripArabicAffixes(normalized));
        }
    });

    softWords.forEach(w => {
        if (/[\u0600-\u06FF]/.test(w)) {
            const normalized = normalizeArabic(w);
            softWordsSet.set(normalized, w);
        }
    });

    console.log(`🛡️ FB-Refiner: Brain Re-indexed. (CPU Load: Low)`);

    // ✅ hardRegex يبني من الكلمات الأصلية بدون تجريد!
    const trulyHard = hardAndManual.filter(w => w && w.length >= 2);
    if (trulyHard.length > 0) {
        const patterns = trulyHard.map(w => /[\u0600-\u06FF]/.test(w) ? generateArabicPattern(w) : w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).filter(p => p);
        hardRegex = new RegExp(`(${patterns.join('|')})`, 'gi');
    } else {
        hardRegex = null;
    }
}

function checkMatch(text, regex) {
    if (!text || !regex) return false;
    const matches = [...text.matchAll(regex)];
    for (const match of matches) {
        let index = match.index, length = match[0].length;
        
        // ✅ تجاهل البادئات المعروفة عند فحص word boundary
        let beforeIndex = index;
        for (let p of arabicPrefixes) {
            if (index >= p.length && text.substring(index - p.length, index) === p) {
                beforeIndex = index - p.length;
                break;
            }
        }
        
        const beforeOk = beforeIndex === 0 || !/[\u0600-\u06FFa-zA-Z0-9]/.test(text[beforeIndex - 1]);
        const afterOk = index + length === text.length || !/[\u0600-\u06FFa-zA-Z0-9]/.test(text[index + length]);
        if (beforeOk && afterOk) return match[0];
    }
    return false;
}

function isToxic(text) {
    if (!text || text.length < 2) return false;
    if (innocentWords.has(text.toLowerCase().trim())) return false;
    
    // ⚡ استخدام hash بدلاً من النص الكامل (توفير ذاكرة)
    const textHash = text.length + '_' + text.charCodeAt(0) + '_' + text.charCodeAt(text.length - 1); // hash أفضل
    if (textProcessCache.has(textHash)) return textProcessCache.get(textHash);

    // ⚡ فحص سريع أولاً للكلمات الشائعة
    const lowerText = text.toLowerCase();
    if (lowerText.includes('fuck') || lowerText.includes('shit') || lowerText.includes('damn') || lowerText.includes('bitch')) {
        const result = true;
        textProcessCache.set(textHash, result);
        return result;
    }

    const check = () => {
        // ✅ فحص خام مباشر أولاً قبل أي قواعد!
        if (/[\u0600-\u06FF]/.test(text)) {
            const shadow = createShadowText(text);
            const shadowWords = shadow.split(" ");
            const hardWords = [...new Set([...blacklist.manual, ...blacklist.hard])];
            
            for (let word of shadowWords) {
                if (word.length < 2) continue;
                const normalizedWord = normalizeArabic(word);
                for (let hardWord of hardWords) {
                    if (/[\u0600-\u06FF]/.test(hardWord)) {
                        const normalizedHardWord = normalizeArabic(hardWord);
                        if (normalizedWord === normalizedHardWord) return hardWord;
                    }
                }
            }
        }
        
        const engine = settings.rg_engine || 'ar';
        if (engine === 'ar' || (engine === 'auto' && /[\u0600-\u06FF]/.test(text))) {
            if (/[\u0600-\u06FF]/.test(text)) {
                const shadow = createShadowText(text);
                let match = checkMatch(text.toLowerCase(), hardRegex) || checkMatch(shadow, hardRegex);
                if (match) return match;

                const shadowWords = shadow.split(" ");
                if (settings.strictArabic === 'strict') {
                    for (let i = 0; i < shadowWords.length; i++) {
                        const currentWord = shadowWords[i];
                        if (currentWord.length < 2) continue;
                        const normalizedWord = normalizeArabic(currentWord);
                        const hardWords = [...new Set([...blacklist.manual, ...blacklist.hard])];
                        for (let hardWord of hardWords) {
                            if (/[\u0600-\u06FF]/.test(hardWord)) {
                                const normalizedHardWord = normalizeArabic(hardWord);
                                if (normalizedWord === normalizedHardWord) return hardWord;
                            }
                        }
                    }
                    for (let i = 0; i < shadowWords.length; i++) {
                        const currentWord = shadowWords[i];
                        if (currentWord.length < 2) continue;
                        const normalizedWord = normalizeArabic(currentWord);
                        const strippedWord = stripArabicAffixes(normalizedWord);
                        if (strictAffixSet.has(strippedWord)) return currentWord;
                    }
                }
                
                for (let i = 0; i < shadowWords.length; i++) {
                    const currentWord = shadowWords[i];
                    if (currentWord.length < 2) continue;
                    const normalized = normalizeArabic(currentWord);
                    const stem1 = stripArabicAffixes(normalized);
                    const stem2 = stripArabicAffixes(stem1);
                    let foundStem = null;
                    if (softWordsSet.has(normalized)) foundStem = normalized;
                    else if (softWordsSet.has(stem1)) foundStem = stem1;
                    else if (softWordsSet.has(stem2)) foundStem = stem2;
                    
                    if (foundStem) {
                        const contextArea = shadowWords.slice(Math.max(0, i - 3), i);
                        if (contextTriggers.some(t => contextArea.join(" ").includes(t)) || (i > 0 && connectedTriggerPrefixes.some(p => shadowWords[i-1].startsWith(p))) || connectedTriggerPrefixes.some(p => currentWord.startsWith(p))) {
                            return softWordsSet.get(foundStem);
                        }
                    }
                }
                if (engine === 'ar') return false; 
            }
        }
        const allBad = [...new Set([...blacklist.manual, ...blacklist.hard, ...blacklist.soft])];
        return multiLanguageDetect(text, allBad);
    };

    const result = check();
    
    // ⚡ حفظ النتيجة في الكاش بـ hash بدلاً من النص الكامل
    if (textProcessCache.size >= maxCacheSize) {
        const firstKey = textProcessCache.keys().next().value;
        textProcessCache.delete(firstKey);
    }
    textProcessCache.set(textHash, result);
    
    return result;
}

// ====== 4. FB RADAR ======

function isFBHomeFeed() {
    const path = window.location.pathname;
    return path === "/" || path === "/home.php" || window.location.search.includes("sk=");
}

function isIntruder(el) {
    if (!el || !settings.blockAds) return false;
    const tag = el.tagName;
    if (tag === "BODY" || el.id === "facebook" || el.id === "mount_0_0" || el.getAttribute?.('role') === 'complementary') return false;

    const label = (el.getAttribute?.('aria-label') || "").toLowerCase();
    const text = el.textContent || "";
    
    if (label.includes('sponsored') || label.includes('ممول') || label.includes('advertisement') || label.includes('إعلان') || 
        text.includes('مُموَّل') || text.includes('Sponsored')) return true;

    const isArticle = tag === 'ARTICLE' || el.getAttribute?.('role') === 'article';
    if (isArticle) {
        if (settings.customIntruderWords.length > 0) {
            const lowerText = text.toLowerCase();
            if (settings.customIntruderWords.some(word => lowerText.includes(word.toLowerCase()))) return true;
        }
        if (isFBHomeFeed()) {
            if (label.includes('suggested') || text.includes('Suggested for you') || text.includes('مُقترح لك')) return true;
            const headerText = text.substring(0, 450);
            if (!(headerText.includes('Following') || headerText.includes('متابع.') || headerText.includes('متابع ') || headerText.includes('Joined'))) {
                const header = el.querySelector('header, .x1cy8zhl, .x11i5rnm'); 
                if (header) {
                    const buttons = header.querySelectorAll('[role="button"]');
                    for (let btn of buttons) if (SUSPICIOUS_ACTIONS.some(a => btn.textContent?.includes(a))) return true;
                }
            }
        }
    }
    return false;
}

function handleAction(e, targetNode) {
    const interactiveEl = targetNode.closest?.('button, a, [role="button"]');
    const isCommentAction = targetNode.closest?.('[role="comment"], form') || (interactiveEl && (interactiveEl.innerText || "").toLowerCase().match(/تعليق|comment/));
    if (isCommentAction) setTimeout(runRefinery, 150);
    if (!settings.holdYourFinger) return;
    const isPublish = interactiveEl && ((interactiveEl.innerText || interactiveEl.getAttribute('aria-label') || "").toLowerCase().match(/نشر|post|send|إرسال/) || SEND_ICON_PATHS.some(p => interactiveEl.innerHTML.includes(p)));
    const isEnter = e.type === 'keydown' && e.key === 'Enter' && !e.shiftKey && (targetNode.isContentEditable || targetNode.tagName === 'TEXTAREA');
    if (isPublish || isEnter) {
        const editors = document.querySelectorAll('[contenteditable="true"], textarea, input:not([type="hidden"])');
        for (let el of editors) {
            const detectedWord = isToxic(el.innerText || el.value || "");
            if (detectedWord) { e.preventDefault(); e.stopPropagation(); showWarning(detectedWord); el.focus(); return; }
        }
    }
}

document.addEventListener('click', (e) => handleAction(e, e.target), true);
document.addEventListener('keydown', (e) => handleAction(e, e.target), true);

function runRefinery() {
    const execute = () => {
        const query = normalizeArabic(settings.searchQuery);
        const isSearching = query.length >= 2;
        const items = document.querySelectorAll('[role="comment"], .UFIComment, .x1yzt967, .xwib8y2');
        let processed = 0;
        for (let item of items) {
            if (processed > 100) break; // حد أقصى 100 تعليق للمعالجة
            if (item.querySelector('[contenteditable="true"]')) continue;
            const textContent = item.textContent || "";
            if (isSearching) {
                const match = normalizeArabic(textContent).includes(query);
                item.style.display = match ? '' : 'none';
                if (match) item.classList.add('rg-match'); else item.classList.remove('rg-match');
            } else {
                item.classList.remove('rg-match');
                if (settings.hideToxicComments && textContent.length > 0 && processed < 50) { // حد للفحص
                    item.style.display = isToxic(textContent) ? 'none' : '';
                } else {
                    item.style.display = '';
                }
            }
            processed++;
        }
    };
    if (window.requestIdleCallback) window.requestIdleCallback(execute, { timeout: 1000 }); else execute();
}

// ⚡ دالة تنظيف ذكية للعناصر المخفية المحذوفة من الـ DOM
function cleanupHiddenBatch() {
    // إزالة العناصر المحذوفة من الـ DOM
    hiddenBatch = hiddenBatch.filter(el => el && el.parentNode && document.contains(el));
    
    // مسح الكاش إذا كبر
    if (textProcessCache.size > maxCacheSize * 1.2) {
        const toDelete = Math.ceil(textProcessCache.size * 0.4);
        let deleted = 0;
        for (const key of textProcessCache.keys()) {
            if (deleted >= toDelete) break;
            textProcessCache.delete(key);
            deleted++;
        }
    }
    
    // مسح patternCache إذا كبر
    if (patternCache.size > 50) {
        patternCache.clear();
    }
}

// ⚡ مراقبة الذاكرة وتنظيف قسري إذا تجاوزت الحد
function checkMemoryUsage() {
    if (performance.memory) {
        const mem = performance.memory;
        const usedMB = mem.usedJSHeapSize / 1024 / 1024;
        const totalMB = mem.totalJSHeapSize / 1024 / 1024;
        
        // إذا تجاوزت 500 ميجا، تنظيف قسري
        if (usedMB > 500) {
            console.log(`🛡️ FB-Refiner: High memory detected (${usedMB.toFixed(1)}MB), forcing cleanup`);
            textProcessCache.clear();
            patternCache.clear();
            hiddenBatch = hiddenBatch.slice(0, 5); // الاحتفاظ بـ 5 فقط
            if (window.gc) window.gc(); // force garbage collection if available
        }
    }
}

// ⚡ تشغيل التنظيف الدوري كل 2 دقائق
function scheduleCleanup() {
    if (cleanupTimer) clearTimeout(cleanupTimer);
    cleanupTimer = setTimeout(cleanupHiddenBatch, 120000); // 2 دقائق
    
    if (memoryCheckTimer) clearTimeout(memoryCheckTimer);
    memoryCheckTimer = setTimeout(checkMemoryUsage, 60000); // كل دقيقة
}
scheduleCleanup();

function processNode(item, isHome) {
    if (!item || item.nodeType !== 1 || processedElements.has(item) || item.id?.startsWith('rg-')) return;
    processedElements.add(item); 
    const isArticle = item.tagName === 'ARTICLE' || item.getAttribute?.('role') === 'article';
    const isAdCandidate = item.classList?.contains('x1n2onr6') || item.querySelector?.('a[attributionsrc]');
    let hiddenByMe = false;
    if (isArticle || isAdCandidate) {
        if (isIntruder(item)) { 
            item.style.setProperty('display', 'none', 'important'); 
            // ⚡ تخزين ذكي: فقط إذا كانت الذاكرة متاحة والحد لم يتجاوز
            if (isArticle && hiddenBatch.length < 10 && performance.memory && performance.memory.usedJSHeapSize < 400 * 1024 * 1024) { 
                hiddenBatch.push(item);
            }
            hiddenByMe = true; 
        }
    }
    if (!hiddenByMe && settings.blockReels && isHome) {
        if (item.querySelector?.(`path[d*="${REEL_ICON_PATH}"]`) || item.querySelector?.('a[href*="/reels/"]')) {
            const text = item.textContent || "";
            if (!text.includes('متابع.') && !text.includes('Following')) { 
                item.style.setProperty('display', 'none', 'important'); 
                if (hiddenBatch.length < 10 && performance.memory && performance.memory.usedJSHeapSize < 400 * 1024 * 1024) hiddenBatch.push(item); 
                hiddenByMe = true; 
            }
        }
    }
    if (isArticle) { 
        if (!hiddenByMe && hiddenBatch.length > 0) { 
            injectToggle(item, [...hiddenBatch]); 
            hiddenBatch = []; // مسح فوري بعد الاستخدام
        } 
    }
    // ⚡ محاولة التنظيف إذا الذاكرة عالية أو الحد تجاوز
    if (hiddenBatch.length > 8 || (performance.memory && performance.memory.usedJSHeapSize > 450 * 1024 * 1024)) {
        cleanupHiddenBatch();
    }
}

function processNewNodes(mutations) {
    const targets = new Set();
    const isHome = isFBHomeFeed();
    for (let m of mutations) {
        for (let n of m.addedNodes) {
            if (n.nodeType !== 1) continue;
            if (n.tagName === 'ARTICLE' || n.getAttribute?.('role') === 'article' || n.classList?.contains('x1n2onr6')) targets.add(n);
            else if (n.querySelectorAll) {
                const nested = n.querySelectorAll('[role="article"], article, .x1n2onr6');
                for (let i = 0; i < nested.length && i < 10; i++) targets.add(nested[i]); // حد أقصى 10 nested
            }
        }
    }
    if (targets.size > 0 && targets.size < 50) { // حد أقصى 50 عنصر للمعالجة
        if (rafPending) return; // تجنب التشغيل المتكرر
        rafPending = true;
        requestAnimationFrame(() => {
            targets.forEach(node => processNode(node, isHome));
            rafPending = false;
            if (settings.searchQuery.length >= 2) { 
                clearTimeout(debounceTimer); 
                debounceTimer = setTimeout(runRefinery, 300); // زيادة الـ debounce
            }
        });
    }
}

// ====== 5. UI ======

const style = document.createElement('style');
style.innerHTML = `
    .rg-match { background: rgba(46, 204, 113, 0.15) !important; border-left: 4px solid #2ecc71 !important; display: block !important; }
    #rg-floating-icon { position: fixed; top: 15px; left: 5px; z-index: 10000000; cursor: pointer; color: rgba(255, 255, 255, 0.5); font-weight: 900; font-size: 15px; transition: 0.3s; user-select: none; background: none; border: none; font-family: 'Arial Black', sans-serif; }
    #rg-floating-icon:hover { color: white; transform: scale(1.1); }
    #rg-dropdown-menu { position: fixed; top: 55px; left: 15px; z-index: 9999999; background: #121212; color: #e4e6eb; border-radius: 12px; box-shadow: 0 12px 40px rgba(0,0,0,0.6); border: 1px solid #333; width: 260px; padding: 12px; display: none; flex-direction: column; gap: 10px; direction: ltr; text-align: left; font-family: 'Segoe UI', sans-serif; }
    .rg-header-bar { font-weight: 900; color: #1877F2; font-size: 14px; border-bottom: 1px solid #333; padding-bottom: 8px; margin-bottom: 5px; }
    .rg-tool-label { font-weight: 700; color: #2ecc71 !important; font-size: 11px; margin-bottom: 2px; }
    .rg-lbl { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; cursor: pointer; color: #ccc; padding: 4px 0; }
    .rg-btn-edit { color: #1877F2; font-size: 10px; cursor: pointer; text-decoration: underline; background:none; border:none; padding:0; text-align:left; }
    .rg-drawer { display: none; background: #1c1c1c; padding: 8px; border-radius: 8px; border: 1px solid #444; flex-direction: column; gap: 6px; }
    input.rg-input { background: #000; color: #fff; border: 1px solid #444; padding: 8px; border-radius: 20px; width: 100%; font-size: 11px; outline: none; box-sizing: border-box; }
    .rg-tag { background: #333; color: #eee; padding: 2px 6px; border-radius: 4px; font-size: 9px; display: flex; align-items: center; gap: 4px; }
    .rg-tag-x { color: #e74c3c; cursor: pointer; font-weight: bold; }
    .rg-batch-wrapper { position: relative; width: 100%; clear: both; }
    .rg-hidden-toggle { background: rgba(0, 0, 0, 0.05); border: 1px dashed #ccc; color: #666; padding: 8px; margin: 10px 0; border-radius: 8px; text-align: center; font-size: 12px; cursor: pointer; transition: 0.2s; user-select: none; }
    .rg-hidden-toggle:hover { background: rgba(24, 119, 242, 0.05); border-color: #1877F2; color: #1877F2; }
    .rg-hidden-toggle.rg-sticky { position: sticky; top: 60px; z-index: 999; background: #fff; border: 1px solid #1877F2; box-shadow: 0 4px 12px rgba(0,0,0,0.1); color: #1877F2; }
    .rg-hidden-toggle span { font-weight: bold; text-decoration: underline; margin-left: 10px; }
`;
(document.head || document.documentElement).appendChild(style);

function showWarning(word) {
    const old = document.getElementById("rg-modal"); if (old) old.remove();
    const modal = document.createElement("div");
    modal.id = "rg-modal";
    modal.style.cssText = "position:fixed;top:20px;left:50%;transform:translateX(-50%);background:#1a1a1a;color:#fff;padding:15px 25px;border-radius:10px;border-left:8px solid #e74c3c;z-index:1000000;text-align:center;font-family:sans-serif;box-shadow: 0 10px 30px rgba(0,0,0,0.5); border: 1px solid #333;";
    modal.innerHTML = `⚠️ <b>FB-Refiner Protection</b><br>Toxic word detected: <span style="color:#e74c3c; font-weight:bold; border:1px solid #e74c3c; padding:2px 6px; border-radius:4px; margin: 0 5px; display: inline-block;">${word}</span><br><small style="color:#999;">Please review your content before posting.</small>`;
    document.body.appendChild(modal);
    setTimeout(() => { if (modal && modal.parentNode) modal.remove(); }, 6000);
}

function renderTags() {
    const list = document.getElementById("rg-tag-list"); if (!list) return;
    list.innerHTML = "";
    settings.customIntruderWords.forEach((word, idx) => {
        const tag = document.createElement("div"); tag.className = "rg-tag"; tag.textContent = word;
        const del = document.createElement("span"); del.className = "rg-tag-x"; del.innerHTML = "×";
        del.onclick = () => { settings.customIntruderWords.splice(idx, 1); chrome.storage.local.set({rgSettings: settings}, () => { renderTags(); compileRegex(); }); };
        tag.appendChild(del); list.appendChild(tag);
    });
}

function createFacebookUI() {
    if (document.getElementById("rg-floating-icon") || !document.body) return;
    const icon = document.createElement("div"); icon.id = "rg-floating-icon"; icon.innerHTML = "FB";
    const menu = document.createElement("div"); menu.id = "rg-dropdown-menu";
    menu.innerHTML = `
        <div class="rg-header-bar">🛡️ FB-Refiner</div>
        <div class="rg-tool-item"><div class="rg-tool-label">🔍 FB Comments Filter Tool</div><input id="rg-search-input" class="rg-input" placeholder="Search comments..."></div>
        <div style="border-top:1px solid #333; padding-top:8px; display: flex; flex-direction: column; gap: 6px;">
            <div class="rg-tool-item"><div class="rg-tool-label">☝️ Hold Your Finger</div><label class="rg-lbl">Stop toxic posts <input type="checkbox" id="rg-opt-hyf" ${settings.holdYourFinger?'checked':''}></label></div>
            <div class="rg-tool-item"><div class="rg-tool-label">⏳ Clean Feed Tool</div><label class="rg-lbl">Ads & Suggested <input type="checkbox" id="rg-opt-ads" ${settings.blockAds?'checked':''}></label><button id="rg-btn-edit" class="rg-btn-edit">Edit Custom Keywords</button><div id="rg-drawer" class="rg-drawer"><input type="text" id="rg-add-word" class="rg-input" placeholder="New word + Enter..."><div id="rg-tag-list" class="rg-tags" style="display:flex; flex-wrap:wrap; gap:4px; margin-top:5px;"></div></div></div>
            <div class="rg-tool-item"><div class="rg-tool-label">🎬 Media Blocker Tool</div><label class="rg-lbl">Block Reels <input type="checkbox" id="rg-opt-rel" ${settings.blockReels?'checked':''}></label></div>
            <div class="rg-tool-item"><div class="rg-tool-label">☣️ Toxic Comments Tool</div><label class="rg-lbl">Filter Swears <input type="checkbox" id="rg-opt-tox" ${settings.hideToxicComments?'checked':''}></label></div>
        </div>
    `;
    document.body.appendChild(icon); document.body.appendChild(menu); renderTags();
    icon.onclick = (e) => { e.stopPropagation(); menu.style.display = menu.style.display==='flex'?'none':'flex'; };
    document.getElementById("rg-btn-edit").onclick = (e) => { e.stopPropagation(); const d = document.getElementById("rg-drawer"); d.style.display = d.style.display==='flex'?'none':'flex'; };
    const setup = (id, key) => { 
        const el = document.getElementById(id); if(!el) return;
        el.onchange = (e) => { settings[key] = e.target.checked; chrome.storage.local.set({rgSettings: settings}); if(key==='hideToxicComments') runRefinery(); }; 
    };
    setup("rg-opt-hyf", "holdYourFinger"); setup("rg-opt-ads", "blockAds"); setup("rg-opt-rel", "blockReels"); setup("rg-opt-tox", "hideToxicComments");
    document.getElementById("rg-add-word").onkeydown = (e) => { if (e.key === 'Enter' && e.target.value.trim()) { settings.customIntruderWords.push(e.target.value.trim()); chrome.storage.local.set({rgSettings: settings}, () => { renderTags(); compileRegex(); }); e.target.value = ''; } };
    document.getElementById("rg-search-input").oninput = (e) => { settings.searchQuery = e.target.value; runRefinery(); };
}

function syncSettings(callback) {
    chrome.storage.local.get(['rgSettings', 'rg_blacklist'], (res) => {
        if (res.rgSettings) settings = { ...settings, ...res.rgSettings };
        if (res.rg_blacklist) {
            const bl = res.rg_blacklist;
            blacklist.manual = bl.manual || DEFAULT_BLACKLIST;
            blacklist.hard = []; blacklist.soft = [];
            (bl.files || []).forEach(f => { if (f.hard) blacklist.hard.push(...f.hard); if (f.soft) blacklist.soft.push(...f.soft); });
        }
        compileRegex();
        if (callback) callback();
    });
}

function safeInit() {
    if (!document.body) { setTimeout(safeInit, 100); return; }
    syncSettings(() => { 
        createFacebookUI(); 
        new MutationObserver(processNewNodes).observe(document.body, { childList: true, subtree: true }); 
        document.querySelectorAll('[role="article"], article, .x1n2onr6').forEach(processNode); 
    });
}

safeInit();

chrome.storage.onChanged.addListener(() => syncSettings());
chrome.runtime.onMessage.addListener((msg) => { if (msg.action === 'refresh') syncSettings(); });
