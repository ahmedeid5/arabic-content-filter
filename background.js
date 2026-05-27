// FB-Refiner - Background Service Worker
// Lightweight initialization and settings management

// Google Form ID - Replace with YOUR_FORM_ID
const GOOGLE_FORM_ID = '1FAIpQLScfubN4z9pVsPakee_LYxPV-oyR88V4o4VCt4Kx1uhLig1scw';

// Initialize Context Menus
function setupContextMenus() {
    chrome.contextMenus.create({
        id: 'add-intruder-word',
        title: 'Add to Intruder Words',
        contexts: ['selection']
    });
    
    chrome.contextMenus.create({
        id: 'add-hard-word',
        title: 'Add to Hard List',
        contexts: ['selection']
    });
    
    chrome.contextMenus.create({
        id: 'add-soft-word',
        title: 'Add to Soft List',
        contexts: ['selection']
    });
}

// Initialize default settings on first install
chrome.runtime.onInstalled.addListener(() => {
    setupContextMenus();
    
    chrome.storage.local.get(['rgSettings', 'fbSettings', 'ytSettings'], (result) => {
        // Set defaults if not already set
        if (!result.rgSettings) {
            chrome.storage.local.set({
                rgSettings: {
                    protectPublish: true,
                    hideToxicComments: false,
                    blockAds: true,
                    blockReels: true,
                    searchQuery: "",
                    customIntruderWords: []
                }
            });
        }
        if (!result.fbSettings) {
            chrome.storage.local.set({
                fbSettings: {
                    facebookEnabled: true,
                    fbAds: true,
                    fbReels: true,
                    fbToxic: false,
                    fbSearch: true
                }
            });
        }
        if (!result.ytSettings) {
            chrome.storage.local.set({
                ytSettings: {
                    youtubeEnabled: true,
                    ytSearch: true,
                    ytToxic: false,
                    ytSearchQuery: ""
                }
            });
        }
    });
});

// ⚡ معالج Context Menu Clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
    const selectedText = info.selectionText?.trim();
    
    if (!selectedText) return;
    
    if (info.menuItemId === 'add-intruder-word') {
        addWordToList(selectedText, 'customIntruderWords', 'Intruder');
    } else if (info.menuItemId === 'add-hard-word') {
        addWordToBlacklist(selectedText, 'hard', 'Hard');
    } else if (info.menuItemId === 'add-soft-word') {
        addWordToBlacklist(selectedText, 'soft', 'Soft');
    }
});

// إضافة الكلمة إلى قائمة في Settings
function addWordToList(word, listName, wordType) {
    chrome.storage.local.get(['rgSettings'], (result) => {
        const settings = result.rgSettings || {};
        
        // تجنب التكرار
        if (!settings[listName]) settings[listName] = [];
        if (settings[listName].includes(word)) {
            showNotification(`الكلمة "${word}" موجودة بالفعل ✅`);
            return;
        }
        
        // إضافة محلية
        settings[listName].push(word);
        chrome.storage.local.set({ rgSettings: settings });
        
        // إبلاغ content script للتحديث الفوري
        chrome.tabs.query({}, (tabs) => {
            tabs.forEach(tab => {
                chrome.tabs.sendMessage(tab.id, {
                    action: 'updateWords',
                    listName: listName,
                    words: settings[listName]
                }).catch(() => {});
            });
        });
        
        // إرسال لـ Google Form
        submitToGoogleForm(word, wordType);
        
        // إظهار تأكيد
        showNotification(`✅ تمت إضافة "${word}" لـ ${wordType}!`);
    });
}

// إضافة الكلمة إلى Blacklist (Hard/Soft)
function addWordToBlacklist(word, listType, wordType) {
    chrome.storage.local.get(['rg_blacklist'], (result) => {
        let blacklist = result.rg_blacklist || { manual: [], files: [] };
        if (!blacklist.files) blacklist.files = [];

        let customFile = blacklist.files.find(f => f.name === 'Context Menu' || f.name === 'Context Menu Additions');
        if (!customFile) {
            customFile = { name: 'Context Menu', hard: [], soft: [] };
            blacklist.files.push(customFile);
        }
        if (customFile.name === 'Context Menu Additions') {
            customFile.name = 'Context Menu';
        }

        if (!customFile[listType]) customFile[listType] = [];
        if (customFile[listType].includes(word)) {
            showNotification(`الكلمة "${word}" موجودة بالفعل ✅`);
            return;
        }

        // إضافة محلية
        customFile[listType].push(word);
        chrome.storage.local.set({ rg_blacklist: blacklist });

        // إبلاغ content script للتحديث الفوري
        chrome.tabs.query({}, (tabs) => {
            tabs.forEach(tab => {
                chrome.tabs.sendMessage(tab.id, {
                    action: 'refresh'
                }).catch(() => {});
            });
        });

        // إرسال لـ Google Form
        submitToGoogleForm(word, wordType);

        // إظهار تأكيد
        showNotification(`✅ تمت إضافة "${word}" لـ ${wordType}!`);
    });
}

// ⚡ إرسال الكلمة إلى Google Form
async function submitToGoogleForm(word, wordType) {
    try {
        const data = new URLSearchParams();
        
        // استبدل entry.ID بالقيم من Google Form
        data.append('entry.373721753', word);              // الكلمة
        data.append('entry.311980779', wordType);          // نوع الكلمة (Intruder/Hard/Soft)
        
        const response = await fetch(
            `https://docs.google.com/forms/d/e/${GOOGLE_FORM_ID}/formResponse`,
            {
                method: 'POST',
                body: data,
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
                },
                credentials: 'include'
            }
        );
        
        console.log(`✅ تم إرسال "${word}" (${wordType}) إلى Google Form`);
        console.log('Google Form response status:', response.status);
        if (!response.ok) {
            console.warn('Google Form submission قد تكون فشلت', response.status);
        }
    } catch (error) {
        console.error('خطأ في إرسال النموذج:', error);
    }
}

// عرض Notification
function showNotification(message) {
    chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: '🛡️ FB-Refiner',
        message: message
    });
}

