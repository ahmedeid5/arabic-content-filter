// ═══════════════════════════════════════════════════════════════════
// FB-REFINER TOXICITY DEBUGGING SCRIPT 🔍
// ═══════════════════════════════════════════════════════════════════
// انسخ والصق هذا في Console على Facebook مع تفعيل الإضافة

window.__DEBUG_TOXICITY = {
    
    testComment: "والله اول مره افرح في كويتى يسحب منه الجنسيه",
    
    debugToxic: async function() {
        console.clear();
        console.log('═══════════════════════════════════════════════════════════════════');
        console.log('🔍 TOXICITY DEBUGGING');
        console.log('═══════════════════════════════════════════════════════════════════\n');
        
        const comment = this.testComment;
        console.log(`🔹 التعليق: "${comment}"\n`);
        
        // 1. اختبر isToxic
        const result = isToxic(comment);
        console.log(`✅ isToxic() النتيجة: ${result ? '✓ محظور' : '✗ مسموح'}`);
        if (result) {
            console.log(`   الكلمة المكتشفة: "${result}"\n`);
        } else {
            console.log(`   لم تُكتشف كلمات محظورة\n`);
        }
        
        // 2. اختبر createShadowText
        const shadow = createShadowText(comment);
        console.log(`📝 Shadow Text: "${shadow}"\n`);
        
        // 3. اختبر checkMatch على النص الأصلي
        console.log('🔎 checkMatch على النص الأصلي:');
        const match1 = checkMatch(comment.toLowerCase(), hardRegex);
        console.log(`   النتيجة: ${match1 ? `"${match1}"` : 'لا توجد'}\n`);
        
        // 4. اختبر checkMatch على ShadowText
        console.log('🔎 checkMatch على ShadowText:');
        const match2 = checkMatch(shadow, hardRegex);
        console.log(`   النتيجة: ${match2 ? `"${match2}"` : 'لا توجد'}\n`);
        
        // 5. اختبر shadowWords بـ Morphemic
        console.log('🔬 اختبار Morphemic على كل كلمة:');
        const shadowWords = shadow.split(" ");
        let foundMorphemic = false;
        shadowWords.forEach((word, idx) => {
            if (word.length >= 2) {
                const root = getFinalEgyptianRoot(word);
                const inMorphemic = morphemicRootSet.has(root);
                console.log(`   [${idx}] "${word}" → جذر="${root}" → محظور=${inMorphemic}`);
                if (inMorphemic) {
                    foundMorphemic = true;
                    console.log(`   ⚠️  FOUND! "${word}" جذره محظور!`);
                }
            }
        });
        if (!foundMorphemic) {
            console.log('   ✗ لا توجد جذور محظورة');
        }
        console.log();
        
        // 6. اختبر Strict
        console.log('🔬 اختبار Strict على كل كلمة:');
        let foundStrict = false;
        shadowWords.forEach((word, idx) => {
            if (word.length >= 2) {
                const stem = stripArabicAffixes(word);
                const inStrict = strictAffixSet.has(stem);
                console.log(`   [${idx}] "${word}" → stem="${stem}" → محظور=${inStrict}`);
                if (inStrict) {
                    foundStrict = true;
                    console.log(`   ⚠️  FOUND! "${word}" stem محظور!`);
                }
            }
        });
        if (!foundStrict) {
            console.log('   ✗ لا توجد stems محظورة');
        }
        console.log();
        
        // 7. اعرض الإعدادات الحالية
        console.log('⚙️  الإعدادات الحالية:');
        console.log(`   rg_engine: "${settings.rg_engine}"`);
        console.log(`   strictArabic: "${settings.strictArabic}"`);
        console.log(`   hideToxicComments: ${settings.hideToxicComments}\n`);
        
        console.log('═══════════════════════════════════════════════════════════════════\n');
    },
    
    // أداة لاختبار كلمة محددة
    testWord: function(word) {
        console.clear();
        console.log(`\n🔍 اختبار الكلمة: "${word}"\n`);
        
        const root = getFinalEgyptianRoot(word);
        const stem = stripArabicAffixes(word);
        
        console.log(`الكلمة الأصلية: "${word}"`);
        console.log(`الجذر (Morphemic): "${root}"`);
        console.log(`الجذع (Strict): "${stem}"`);
        console.log(`طول الكلمة: ${word.length}\n`);
        
        console.log(`في morphemicRootSet: ${morphemicRootSet.has(root)}`);
        console.log(`في strictAffixSet: ${strictAffixSet.has(stem)}`);
        console.log(`في softWordsSet: ${softWordsSet.has(stem)}\n`);
        
        // اعرض جميع الجذور/stems المحظورة القريبة
        if (!morphemicRootSet.has(root)) {
            console.log('🔍 جذور محظورة مشابهة:');
            Array.from(morphemicRootSet).forEach(r => {
                if (r.includes(root.substring(0, 2)) || root.substring(0, 2).includes(r.substring(0, 2))) {
                    console.log(`   - "${r}"`);
                }
            });
        }
    },
    
    // اعرض جميع الكلمات المحظورة
    showBlacklist: function() {
        console.clear();
        console.log('📋 BLACKLIST ANALYSIS\n');
        
        console.log('🔴 HARD + DEFAULT (للـ Morphemic/Strict):');
        const hardAndManual = [...new Set([...blacklist.manual, ...blacklist.hard])];
        hardAndManual.forEach(w => {
            console.log(`   "${w}"`);
        });
        
        console.log(`\n📊 الإحصائيات:`);
        console.log(`   Hard+Manual: ${hardAndManual.length}`);
        console.log(`   morphemicRootSet size: ${morphemicRootSet.size}`);
        console.log(`   strictAffixSet size: ${strictAffixSet.size}`);
    }
};

console.log('✅ Debugging script loaded!");
console.log('استخدم:');
console.log('  window.__DEBUG_TOXICITY.debugToxic()      - تحليل التعليق');
console.log('  window.__DEBUG_TOXICITY.testWord("كلمة")  - اختبر كلمة');
console.log('  window.__DEBUG_TOXICITY.showBlacklist()   - اعرض القائمة السوداء');
