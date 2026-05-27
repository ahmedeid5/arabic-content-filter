// FB-Refiner: Popup Controller v28.6

const els = {
    btnHelp: document.getElementById('btn-help'),
    showSummary: document.getElementById('opt-show-summary'),
    engine: document.getElementById('opt-engine'),
    strict: document.getElementById('opt-strict'),
    strictContainer: document.getElementById('strict-option-container'),
    dictUpload: document.getElementById('dict-upload'),
    status: document.getElementById('globalStatus'),
    summary: document.getElementById('wordsSummary'),
    fileList: document.getElementById('fileList')
};

function showStatus(msg, type) {
    els.status.textContent = msg;
    els.status.className = 'status-' + type;
    els.status.style.display = 'block';
    setTimeout(() => { els.status.style.display = 'none'; }, 3000);
}

function toggleStrictVisibility(engineMode) {
    // يظهر خيار الصرامة فقط عند اختيار المحرك العربي
    if (engineMode === 'ar') {
        els.strictContainer.style.display = 'flex';
    } else {
        els.strictContainer.style.display = 'none';
    }
}

function loadSettings() {
    chrome.storage.local.get(['rgSettings', 'rg_blacklist'], (res) => {
        const s = res.rgSettings || { 
            showSummaryBar: true,
            rg_engine: 'ar',
            strictArabic: 'off' 
        };
        
        els.showSummary.checked = s.showSummaryBar !== false;
        els.engine.value = s.rg_engine || 'ar';
        els.strict.value = s.strictArabic || 'off';
        
        toggleStrictVisibility(els.engine.value);
        renderFiles(res.rg_blacklist);
    });
}

function renderFiles(blacklist) {
    els.fileList.innerHTML = "";
    let total = (blacklist?.manual || []).length;
    const files = blacklist?.files || [];
    files.forEach((file, index) => {
        const count = (file.hard?.length || 0) + (file.soft?.length || 0);
        total += count;
        const item = document.createElement("div");
        item.className = "file-item";
        item.innerHTML = `<span class="file-name">📄 ${file.name} (${count})</span><span class="file-download" title="Download">⬇️</span><span class="file-remove" title="Remove">×</span>`;
        item.querySelector('.file-download').onclick = () => downloadFile(file);
        item.querySelector('.file-remove').onclick = () => deleteFile(index);
        els.fileList.appendChild(item);
    });
    els.summary.textContent = `Shielding Active: ${total} patterns.`;
}

function deleteFile(index) {
    chrome.storage.local.get(['rg_blacklist'], (res) => {
        const bl = res.rg_blacklist;
        bl.files.splice(index, 1);
        chrome.storage.local.set({ rg_blacklist: bl }, () => {
            renderFiles(bl);
            syncWithTab();
        });
    });
}

function downloadFile(file) {
    let content = '';
    if (file.hard && file.hard.length > 0) {
        content += '[HARD]\n';
        content += file.hard.join('\n') + '\n\n';
    }
    if (file.soft && file.soft.length > 0) {
        content += '[SOFT]\n';
        content += file.soft.join('\n') + '\n';
    }
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${file.name}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

const updateSettings = (key, value) => {
    chrome.storage.local.get(['rgSettings'], (res) => {
        const s = res.rgSettings || {};
        s[key] = value;
        chrome.storage.local.set({ rgSettings: s }, () => {
            syncWithTab();
        });
    });
};

function syncWithTab() {
    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
        if (tabs[0] && tabs[0].url?.includes('facebook.com')) {
            chrome.tabs.sendMessage(tabs[0].id, {action: 'refresh'}, () => {
                if (chrome.runtime.lastError) { /* ignore */ }
            });
        }
    });
}

// Event Listeners
if (els.btnHelp) {
    els.btnHelp.onclick = () => {
        chrome.tabs.create({ url: 'help.html' });
    };
}

els.showSummary.onchange = (e) => updateSettings('showSummaryBar', e.target.checked);
els.engine.onchange = (e) => {
    const mode = e.target.value;
    updateSettings('rg_engine', mode);
    toggleStrictVisibility(mode);
};
els.strict.onchange = (e) => updateSettings('strictArabic', e.target.value);

els.dictUpload.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
        const content = event.target.result;
        const hardMatch = content.match(/\[HARD\]([\s\S]*?)(?:\[SOFT\]|$)/);
        const softMatch = content.match(/\[SOFT\]([\s\S]*?)$/);
        let hard = [], soft = [];
        const clean = (txt) => txt.split(/[\n\r]+/).map(w => w.trim()).filter(w => w.length > 1 && !w.startsWith('#'));
        if (hardMatch) { hard = clean(hardMatch[1]); if (softMatch) soft = clean(softMatch[1]); } else { hard = clean(content); }
        chrome.storage.local.get(['rg_blacklist'], (res) => {
            const bl = res.rg_blacklist || { manual: [], files: [] };
            bl.files.push({ name: file.name, hard, soft });
            chrome.storage.local.set({ rg_blacklist: bl }, () => { renderFiles(bl); e.target.value = ''; showStatus("Dictionary Added", "success"); syncWithTab(); });
        });
    };
    reader.readAsText(file);
};

loadSettings();
