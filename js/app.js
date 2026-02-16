
const $ = id => document.getElementById(id);
const landing = $('landing'), processing = $('processing'), configPanel = $('configPanel'), result = $('result'), tutorial = $('tutorial');
const dropzone = $('dropzone'), fileInput = $('fileInput'), fileListEl = $('fileList'), errorMsg = $('errorMsg');
const generateBtn = $('generateBtn'), buildBtn = $('buildBtn'), backBtn = $('backBtn'), tutorialBtn = $('tutorialBtn'), tutorialBackBtn = $('tutorialBackBtn');
const saveImageBtn = $('saveImageBtn'), resetBtn = $('resetBtn'), customizeBtn = $('customizeBtn');
const pfpInput = $('pfpInput'), pfpName = $('pfpName'), refreshBtn = $('refreshBtn');

generateBtn.disabled = true;

if (history.scrollRestoration) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

let collectedFiles = new Map();
let allMessages = [];
let customPfp = null;

const ALL_SECTIONS = [
    { id: 'overview', label: '📊 Overview Stats' },
    { id: 'senders', label: '👥 Top Senders' },
    { id: 'behavior', label: '🧠 Chat Behavior' },
    { id: 'compatibility', label: '💞 Compatibility' },
    { id: 'effort', label: '✍️ Effort & Enthusiasm' },
    { id: 'msgtypes', label: '📱 Message Types' },
    { id: 'words', label: '🔤 Vocabulary & Emoji' },
    { id: 'bigrams', label: '💬 Top Phrases' },
    { id: 'emojievolution', label: '🔄 Emoji Evolution' },
    { id: 'hours', label: '⏰ Activity Hours' },
    { id: 'senderhours', label: '🕐 Who\'s Active When' },
    { id: 'dayofweek', label: '📅 Day of Week' },
    { id: 'seasonal', label: '🍂 Seasonal Activity' },
    { id: 'timeline', label: '📈 Monthly Timeline' },
    { id: 'emotional', label: '🎭 Emotional Journey' },
    { id: 'milestones', label: '🎯 Milestones' },
    { id: 'records', label: '🏆 Records' },
    { id: 'replystats', label: '⚡ Reply Speed' },
    { id: 'personality', label: '🎨 Personality' },
    { id: 'love', label: '💕 Love Meter' },
    { id: 'language', label: '🗣️ Language Analysis' },
    { id: 'snippets', label: '🎲 Chat Snippets' },
    { id: 'funfacts', label: '🤩 Fun Facts' },
];

const PRESETS = {
    complete: ALL_SECTIONS.map(s => s.id),
    essentials: ['overview', 'senders', 'behavior', 'msgtypes'],
    senders: ['overview', 'senders', 'behavior', 'replystats', 'effort', 'funfacts'],
    language: ['overview', 'words', 'bigrams', 'emojievolution', 'language', 'msgtypes', 'funfacts'],
    vibes: ['overview', 'compatibility', 'personality', 'love', 'emotional', 'effort', 'language', 'snippets', 'funfacts'],
    activity: ['overview', 'hours', 'senderhours', 'dayofweek', 'seasonal', 'timeline', 'records', 'funfacts'],
    fun: ['overview', 'funfacts', 'snippets', 'personality', 'love', 'records', 'milestones'],
    geeky: ['overview', 'replystats', 'effort', 'msgtypes', 'records', 'seasonal', 'milestones'],
    custom: ALL_SECTIONS.map(s => s.id),
};

let activePreset = 'complete', activeSections = new Set(PRESETS.complete), activeRange = 'all';
let timeRangeLabel = 'Lifetime Chat History';

// TUTORIAL NAV
tutorialBtn.addEventListener('click', () => { landing.style.display = 'none'; tutorial.style.display = 'block'; window.scrollTo(0, 0); });
tutorialBackBtn.addEventListener('click', () => { tutorial.style.display = 'none'; landing.style.display = 'block'; });

// FILE HANDLING
async function handleDrop(files) {
    processing.style.display = 'block';
    try {
        for (const f of files) {
            if (f.name.endsWith('.zip')) await processZip(f, collectedFiles);
            else if (f.name.endsWith('.txt')) collectedFiles.set(f.name, await readText(f));
        }
        renderFileList();
        hideError();
        const hasTxt = [...collectedFiles.keys()].some(k => k.endsWith('.txt'));
        generateBtn.disabled = !hasTxt;
        if (!generateBtn.disabled) setTimeout(() => generateBtn.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
    } catch (e) { showError(e.message); } finally { processing.style.display = 'none'; }
}

function esc(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function renderFileList() {
    fileListEl.innerHTML = [...collectedFiles.keys()].map(n => `<div class="file-item"><span class="check">✓</span><span class="fname">${esc(n)}</span><span class="fsize">${(collectedFiles.get(n).length / 1024).toFixed(1)}KB</span></div>`).join('');
}

function showError(m) { errorMsg.textContent = m; errorMsg.style.display = 'block' }
function hideError() { errorMsg.style.display = 'none' }

dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('dragover') });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
dropzone.addEventListener('drop', e => { e.preventDefault(); dropzone.classList.remove('dragover'); handleDrop(e.dataTransfer.files) });
fileInput.addEventListener('change', e => handleDrop(e.target.files));

pfpInput.addEventListener('change', e => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = ev => { customPfp = ev.target.result; };
        reader.readAsDataURL(file);
        pfpName.textContent = file.name;
        pfpName.style.fontStyle = 'normal';
    } else {
        customPfp = null;
        pfpName.textContent = 'No file chosen';
        pfpName.style.fontStyle = 'italic';
    }
});

generateBtn.addEventListener('click', async () => {
    if (generateBtn.disabled) return;
    try {
        landing.style.display = 'none'; processing.style.display = 'block';
        await new Promise(r => setTimeout(r, 100));
        allMessages = parseRawData(collectedFiles);
        if (allMessages.length === 0) throw new Error("No valid messages found.");
        processing.style.display = 'none';
        showConfig();
    } catch (e) {
        processing.style.display = 'none'; landing.style.display = 'block';
        showError('Error: ' + e.message); console.error(e);
    }
});

// CONFIG
function showConfig() { configPanel.style.display = 'block'; buildSectionToggles(); bindPresets(); bindTimeRange(); window.scrollTo(0, 0); }

function buildSectionToggles() {
    const c = $('sectionToggles');
    if (c) {
        c.innerHTML = ALL_SECTIONS.map(s => `<label class="toggle-chip ${activeSections.has(s.id) ? 'on' : ''}" data-sid="${s.id}"><input type="checkbox" ${activeSections.has(s.id) ? 'checked' : ''}><span class="chip-dot"></span>${s.label}</label>`).join('');
        c.querySelectorAll('.toggle-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                const sid = chip.dataset.sid, cb = chip.querySelector('input'); cb.checked = !cb.checked;
                if (cb.checked) { activeSections.add(sid); chip.classList.add('on') } else { activeSections.delete(sid); chip.classList.remove('on') }
            });
        });
    }
}

function bindPresets() {
    document.querySelectorAll('.preset-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active'); activePreset = btn.dataset.preset;
            activeSections = new Set(PRESETS[activePreset]);
            const customSec = $('customSections');
            if (customSec) customSec.style.display = activePreset === 'custom' ? 'block' : 'none';
            buildSectionToggles();
        });
    });
}

function bindTimeRange() {
    document.querySelectorAll('.time-pill').forEach(pill => {
        pill.addEventListener('click', () => {
            document.querySelectorAll('.time-pill').forEach(p => p.classList.remove('active'));
            pill.classList.add('active'); activeRange = pill.dataset.range;
            const labels = { 'all': 'Lifetime Chat History', 'year': 'Last Year', '6mo': 'Last 6 Months', '3mo': 'Last 3 Months', 'month': 'Last Month', 'week': 'Last Week' };
            timeRangeLabel = labels[activeRange] || 'Lifetime Chat History';
        });
    });
}

buildBtn.addEventListener('click', () => {
    configPanel.style.display = 'none'; processing.style.display = 'block';
    setTimeout(() => {
        try {
            const filtered = filterByRange(allMessages, activeRange);
            const data = processData(filtered);
            renderLabel(data, activeSections, activeRange, customPfp);
            processing.style.display = 'none'; result.style.display = 'flex'; window.scrollTo(0, 0);
        } catch (e) {
            processing.style.display = 'none'; configPanel.style.display = 'block';
            showError('Error: ' + e.message); console.error(e);
        }
    }, 50);
});

backBtn.addEventListener('click', () => { configPanel.style.display = 'none'; landing.style.display = 'block' });
customizeBtn.addEventListener('click', () => { result.style.display = 'none'; showConfig() });
resetBtn.addEventListener('click', () => {
    collectedFiles.clear(); fileListEl.innerHTML = ''; generateBtn.disabled = true; fileInput.value = '';
    result.style.display = 'none'; configPanel.style.display = 'none'; landing.style.display = 'block'; allMessages = [];
});
refreshBtn.addEventListener('click', () => { result.style.display = 'none'; buildBtn.click(); });

saveImageBtn.addEventListener('click', async () => {
    const label = document.getElementById('nfLabel');
    try {
        const canvas = await html2canvas(label, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
        const link = document.createElement('a');
        link.download = 'whatsfacts.png'; link.href = canvas.toDataURL('image/png'); link.click();
    } catch (e) { console.error('Save failed', e); alert('Failed to generate image.'); }
});
