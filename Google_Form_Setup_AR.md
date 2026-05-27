# 🔧 إعداد Google Form للكلمات المخصصة

## الخطوات:

### 1️⃣ أنشئ Google Form جديد:
- اذهب إلى [Google Forms](https://forms.google.com)
- اضغط `+ Blank Form` (نموذج فارغ)

### 1.1️⃣ خيارات السياق المتاحة بعد التثبيت:
- `📰 أضف لـ Intruder Words` (حجب البوستات)
- `🔴 أضف لـ Hard List` (كلمات بذيئة مؤكدة)
- `🟡 أضف لـ Soft List` (كلمات سياقية)

### 2️⃣ أضف 2 أسئلة فقط للنموذج:

| رقم | نوع السؤال | الوصف | مثال الإجابة |
|-----|----------|-------|------------|
| 1️⃣ | Short Answer | الكلمة | خول |
| 2️⃣ | Short Answer | نوع القائمة | Intruder أو Hard أو Soft |

### 3️⃣ احصل على Google Form ID:
```
معرّف النموذج موجود في الرابط:
https://docs.google.com/forms/d/e/YOUR_GOOGLE_FORM_ID/viewform

نسخ الجزء: YOUR_GOOGLE_FORM_ID
```

### 4️⃣ احصل على Entry Field IDs:
#### الطريقة الأسهل (Debugging):
```javascript
1. فتح النموذج في المتصفح
2. اضغط F12 (Developer Tools)
3. ادخل في Console واكتب:
   Array.from(document.querySelectorAll('input[name^="entry"]')).forEach(el => {
       console.log(el.getAttribute('name'), el.getAttribute('aria-label'));
   });

4. الـ Output سيكون مثل:
   entry.1234567890 "الكلمة المخصصة"
   entry.0987654321 "نوع الإجراء"
   entry.1111111111 "التاريخ"
   entry.2222222222 "اللغة"
```

#### الطريقة اليدوية:
```
1. فتح النموذج
2. اضغط كليك يمين على حقل الإدخال الأول > Inspect
3. ابحث عن: name="entry.XXXXXXXXX"
4. انسخ الـ X الموجودة
```

### 5️⃣ حدّث background.js:

افتح `background.js` وابحث عن:
```javascript
// Google Form ID - Replace with YOUR_FORM_ID
const GOOGLE_FORM_ID = 'YOUR_GOOGLE_FORM_ID';
```

استبدل `YOUR_GOOGLE_FORM_ID` بالـ ID الحقيقي:
```javascript
const GOOGLE_FORM_ID = '1ABC2DEF3ghi4jkL5mno6pqr7stu8vwx9yz';
```

ثم ابحث عن هذا الجزء:
```javascript
data.append('entry.373721753', word);              // الكلمة
data.append('entry.311980779', wordType);          // نوع القائمة (Intruder/Hard/Soft)
```

بما أن لديك الـ entry IDs بالفعل:
- `entry.373721753` = الكلمة
- `entry.311980779` = نوع الكلمة

فغالباً الكود جاهز ولن تحتاج لتغيير شيء!

---

## ✅ التحقق من النجاح:

1. **حمّل الإضافة**: 
   - اذهب إلى `chrome://extensions`
   - اضغط `Load Unpacked`
   - اختر مجلد الإضافة

2. **اختبر الميزة**:
   - افتح Facebook
   - اختر أي كلمة على الصفحة
   - اضغط كليك يمين > `📌 أضف كلمة للقائمة السوداء`
   - يجب أن تظهر notification تأكيد
   - الكلمة ستظهر في قائمة "Custom Swear Words" بالشريط الجانبي

3. **تحقق من Google Form**:
   - افتح Google Form الخاص بك
   - اذهب لـ `Responses` (الإجابات)
   - اضغط على الرمز الأخضر 📊 لإنشاء Spreadsheet جديد أو ربط واحد موجود
   - تأكد من أن الـ Sheet مرتبط بالنموذج
   - شوف الكلمات وصلت بنجاح ✅

---

## 🐛 استكشاف الأخطاء:

### الكلمة ما تُضاف:
- تأكد أن `chrome://extensions` تظهر الإضافة enabled
- افتح Console (F12) وشوف الأخطاء

### Google Form ما يستقبل البيانات:
- تأكد من الـ Form ID
- تأكد من Entry Field IDs

### الـ Notification ما تظهر:
- تأكد من أن `notifications` موجودة في `manifest.json` permissions
- تأكد من وجود `icons/icon128.png`

## 📊 مثال كامل لـ Entry IDs:

```txt
Form URL: https://docs.google.com/forms/d/e/1ABC2DEF3ghi4jkL5mno6pqr7stu8vwx9yz/viewform

Entry Field IDs:
- الكلمة:     entry.373721753
- النوع:      entry.311980779

في background.js:
const GOOGLE_FORM_ID = '1ABC2DEF3ghi4jkL5mno6pqr7stu8vwx9yz';

ملاحظة: الـ IDs الخاصة بك موجودة بالفعل في الكود!
```

---

✨ **بعد هذه الخطوات، الميزة ستعمل بكامل كفاءتها!**
