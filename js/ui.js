let debugLogEnabled = localStorage.getItem('test_debugLogEnabled') === 'true';

function applyDebugLogVisibility() {
    const displayStyle = debugLogEnabled ? 'block' : 'none';
    const panel = document.getElementById('debug-status-panel');
    const monitor = document.getElementById('debug-monitor');
    if (panel) panel.style.display = displayStyle;
    if (monitor) monitor.style.display = displayStyle;
}

function logDebug(msg) {
    if (!debugLogEnabled) return;
    const monitor = document.getElementById('debug-monitor');
    if (monitor && debugLogEnabled) {
        const timeStr = new Date().toTimeString().split(' ')[0] + '.' + String(new Date().getMilliseconds()).padStart(3, '0');
        monitor.innerHTML += `<div>[${timeStr}] ${msg}</div>`;
        monitor.scrollTop = monitor.scrollHeight;
    }
    console.log(msg);
}

function renderStartProcUI() {
    state.proc = '';
    state.staff = '';
    state.mac = '';
    document.getElementById('slot-staff').innerHTML = '作業者: <strong id="val-staff">---</strong>';
    document.getElementById('slot-mac').innerHTML = '装置名: <strong id="val-mac">---</strong>';
    document.getElementById('slot-mac').style.display = 'block';
    document.getElementById('slot-cut').style.display = 'none';
    document.getElementById('slot-wire').style.display = 'none';
    refreshSlots('proc');

    const list = (masters.device?.config || "").split(',').map(p => p.trim()).filter(Boolean);
    if (list.length === 1) {
        selectProc(list[0]);
    } else {
        document.getElementById('button-title').innerText = "工程選択";
        document.getElementById('button-area').innerHTML = "";
        list.forEach(p => {
            const b = document.createElement('button');
            b.className = "btn-blue";
            b.innerText = p;
            b.onclick = () => selectProc(p);
            document.getElementById('button-area').appendChild(b);
        });
    }
    logDebug("ℹ 工程選択画面を表示");
}

function selectProc(p) {
    state.proc = p;
    refreshSlots('proc');
    logDebug(`👉 工程選択: [${p}]`);
    const pUpper = p.toUpperCase();
    if (pUpper.includes("HT")) {
        renderStartHtUI();
    } else {
        renderStartStaffUI();
    }
}

function renderStartHtUI() {
    document.getElementById('slot-staff').innerHTML = 'HT項目: <strong id="val-staff">---</strong>';
    document.getElementById('slot-mac').style.display = 'none';
    document.getElementById('slot-cut').style.display = 'none';
    document.getElementById('slot-wire').style.display = 'none';
    state.staff = '';
    state.mac = '';
    refreshSlots('staff');

    const list = masters.htList || [];
    document.getElementById('button-area').innerHTML = "";
    document.getElementById('button-title').innerText = "HTリスト選択";
    list.forEach(item => {
        const b = document.createElement('button');
        b.className = "btn-blue";
        b.innerText = item;
        b.onclick = () => {
            state.staff = item;
            state.mac = "";
            refreshSlots('staff');
            logDebug(`👉 HT項目選択: [${item}]`);
            renderFinalConfirm("開始準備完了");
        };
        document.getElementById('button-area').appendChild(b);
    });
    logDebug("ℹ HT項目選択画面を表示");
}

function renderStartStaffUI() {
    document.getElementById('slot-staff').innerHTML = '作業者: <strong id="val-staff">---</strong>';
    document.getElementById('slot-mac').innerHTML = '装置名: <strong id="val-mac">---</strong>';
    document.getElementById('slot-mac').style.display = 'block';
    document.getElementById('slot-cut').style.display = 'none';
    document.getElementById('slot-wire').style.display = 'none';
    state.staff = '';
    state.mac = '';
    refreshSlots('staff');

    const list = masters.staffs.filter(r => String(r[0]).trim() === state.proc).map(r => String(r[1]).split(',')).flat().filter(Boolean);
    if (list.length === 1) {
        selectStaff(list[0]);
    } else {
        document.getElementById('button-area').innerHTML = "";
        document.getElementById('button-title').innerText = "作業者選択";
        list.forEach(s => {
            const b = document.createElement('button');
            b.className = "btn-green";
            b.innerText = s;
            b.onclick = () => selectStaff(s);
            document.getElementById('button-area').appendChild(b);
        });
    }
    logDebug("ℹ 作業者選択画面を表示");
}

function selectStaff(s) {
    state.staff = s;
    refreshSlots('staff');
    logDebug(`👉 作業者選択: [${s}]`);
    renderStartMacUI();
}

function renderStartMacUI() {
    state.mac = '';
    refreshSlots('mac');
    const list = [...new Set(masters.machines.filter(r => String(r[0]).trim() === state.proc && String(r[1]).split(',').includes(state.staff)).map(r => String(r[2]).split(',')).flat())].filter(Boolean);
    document.getElementById('button-area').innerHTML = "";
    document.getElementById('button-title').innerText = "装置選択";
    list.forEach(m => {
        const b = document.createElement('button');
        b.className = "btn-blue";
        b.innerText = m;
        b.onclick = () => {
            state.mac = m;
            refreshSlots('mac');
            logDebug(`👉 装置選択: [${m}]`);
            const pUpper = state.proc.toUpperCase();
            if (pUpper === "WE1" || pUpper === "WE2") {
                renderStartWeCutUI();
            } else {
                renderFinalConfirm("開始準備完了");
            }
        };
        document.getElementById('button-area').appendChild(b);
    });
    logDebug("ℹ 装置選択画面を表示");
}

function renderStartWeCutUI() {
    document.getElementById('slot-cut').style.display = 'block';
    selectedCuts = [];
    targetCutCount = 0;
    state.cut1 = '';
    state.cut2 = '';
    state.cut3 = '';
    refreshSlots('cut');

    const list = masters.weCutList || [];
    document.getElementById('button-area').innerHTML = "";
    document.getElementById('button-title').innerText = "カット回数選択";

    list.forEach(val => {
        const b = document.createElement('button');
        b.className = "btn-blue";
        b.innerText = val;
        b.onclick = () => {
            state.cut1 = val;
            state.cut2 = '';
            state.cut3 = '';
            refreshSlots('cut');
            logDebug(`👉 カット回数選択: [${val}]`);
            renderStartWeWireUI();
        };
        document.getElementById('button-area').appendChild(b);
    });

    logDebug("ℹ カット回数リスト選択画面を表示");
}

function renderStartWeWireUI() {
    document.getElementById('slot-wire').style.display = 'block';
    state.wire = '';
    refreshSlots('wire');
    const list = masters.weWireList || [];
    document.getElementById('button-area').innerHTML = "";
    document.getElementById('button-title').innerText = "線径選択";
    list.forEach(wireVal => {
        const b = document.createElement('button');
        b.className = "btn-green";
        b.innerText = wireVal;
        b.onclick = () => {
            state.wire = wireVal;
            refreshSlots('wire');
            logDebug(`👉 線径選択: [${wireVal}]`);
            renderFinalConfirm("開始準備完了");
        };
        document.getElementById('button-area').appendChild(b);
    });
    logDebug("ℹ 線径選択画面を表示");
}

function restartSelection() {
    logDebug("↺ 選択をやり直します");
    state.mode = "START";
    renderStartProcUI();
}

function refreshSlots(k) {
    const displayCut = [state.cut1, state.cut2, state.cut3].filter(Boolean).join(', ') || "---";
    document.getElementById('val-proc').innerText = state.proc || "---";
    document.getElementById('val-staff').innerText = state.staff || "---";
    document.getElementById('val-mac').innerText = state.mac || "---";
    document.getElementById('val-cut').innerText = displayCut;
    document.getElementById('val-wire').innerText = state.wire || "---";

    ['proc', 'staff', 'mac', 'cut', 'wire'].forEach(id => {
        const slotEl = document.getElementById('slot-' + id);
        if (slotEl) {
            const isSet = (id === 'cut') ? (state.cut1 || state.cut2 || state.cut3) : state[id];
            slotEl.className = 'select-slot ' + (id === k ? 'active-slot' : (!isSet ? 'disabled' : ''));
        }
    });
}

function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    logDebug(`📺 画面切替: [${id}]`);
}

function updateMainStationUI() {
    if (masters.device && masters.device.name && masters.device.config) {
        document.getElementById('currentStation').innerText = `端末: ${masters.device.name}\n工程: ${masters.device.config}`;
        document.getElementById('btnStartScan').style.display = "block";
        logDebug(`✔ 端末UI更新: ${masters.device.name} (${masters.device.config})`);
    } else {
        document.getElementById('currentStation').innerText = "⚠ 端末設定が未登録です\n（管理者設定より登録してください）";
        document.getElementById('btnStartScan').style.display = "none";
        logDebug("⚠ 端末設定が未登録状態です");
    }
}

async function resetToMain() {
    logDebug("🏠 メイン画面へ復帰処理開始");
    state = { tehai: '', proc: '', staff: '', mac: '', cut1: '', cut2: '', cut3: '', wire: '', mode: '' };
    selectedCuts = [];
    targetCutCount = 0;

    try {
        const cachedMasters = localStorage.getItem('cache_masters');
        if (cachedMasters) {
            masters = JSON.parse(cachedMasters);
        }
    } catch (e) {
        logDebug("⚠ resetToMainでのマスター読込エラー");
    }

    updateMainStationUI();
    document.getElementById('statusCache').innerText = "準備完了";

    showScreen('screenMain');
    logDebug("✔ メイン画面へ正常に復帰しました（準備完了）");
}

async function authAdmin() {
    logDebug("🔑 管理者認証画面へ移行");
    showScreen('screenAuth');
}

async function checkPassword() {
    const passwordInput = document.getElementById('adminPwInput');
    const pwValue = passwordInput ? passwordInput.value : "";
    if (!pwValue) { alert("パスワードを入力してください"); return; }

    logDebug("🔑 パスワード認証確認中...");
    document.getElementById('loading-text').innerText = "認証中...";
    document.getElementById('loading-overlay').style.display = 'flex';
    const res = await apiGetAdminPassword();

    if (!masters.processes || masters.processes.length === 0) {
        logDebug("ℹ マスター未取得のため設定画面用に取得します");
        await fetchAndCacheAllMasters();
    }
    document.getElementById('loading-overlay').style.display = 'none';

    if (res && pwValue === String(res.password).trim()) {
        logDebug("✔ 認証成功: 端末詳細設定画面へ移行");
        showScreen('screenConfig');
        if (masters.device && masters.device.name) {
            document.getElementById('inputDeviceName').value = masters.device.name;
        }
        const chkLog = document.getElementById('chkDebugLog');
        if (chkLog) chkLog.checked = debugLogEnabled;
        const cur = (masters.device?.config || "").split(',');
        const list = document.getElementById('configList');
        list.innerHTML = "";
        masters.processes.forEach(p => {
            const b = document.createElement('button');
            b.innerText = p;
            b.className = cur.includes(p) ? "btn-blue" : "btn-gray";
            b.style.margin = "4px";
            b.onclick = () => { b.className = (b.className === "btn-blue") ? "btn-gray" : "btn-blue"; };
            list.appendChild(b);
        });
    } else {
        logDebug("❌ パスワード不一致");
        alert("パスワードが違います");
    }
}

async function saveConfig() {
    logDebug("💾 端末設定の保存を開始...");
    document.getElementById('loading-text').innerText = "端末設定を保存中...";
    document.getElementById('loading-overlay').style.display = 'flex';
    await new Promise(resolve => requestAnimationFrame(resolve));

    const sel = Array.from(document.querySelectorAll('#configList button')).filter(b => b.className === "btn-blue").map(b => b.innerText).join(',');
    const devNameInput = document.getElementById('inputDeviceName').value;

    if (!devNameInput.trim()) {
        document.getElementById('loading-overlay').style.display = 'none';
        alert("端末名を入力してください。");
        logDebug("⚠ 端末名未入力エラー");
        return;
    }

    const chkLog = document.getElementById('chkDebugLog');
    debugLogEnabled = chkLog ? chkLog.checked : false;
    localStorage.setItem('test_debugLogEnabled', String(debugLogEnabled));
    applyDebugLogVisibility();

    await apiSaveDeviceConfig(devNameInput, sel);

    localStorage.removeItem('cache_masters');
    localStorage.removeItem('local_active_records');
    sessionStorage.setItem('showSpinnerOnInit', 'true');

    document.getElementById('loading-overlay').style.display = 'none';
    logDebug("✔ 設定保存完了・ページを再読み込みします");
    location.reload();
}

async function init() {
    const showInitSpinner = sessionStorage.getItem('showSpinnerOnInit') === 'true';
    if (showInitSpinner) {
        sessionStorage.removeItem('showSpinnerOnInit');
        document.getElementById('loading-text').innerText = "初期化中...";
        document.getElementById('loading-overlay').style.display = 'flex';
    }

    applyDebugLogVisibility();
    logDebug("⚡ [init] 初期化開始 (ID: " + deviceId + ")");

    try {
        const cachedMasters = localStorage.getItem('cache_masters');
        if (cachedMasters) masters = JSON.parse(cachedMasters);
    } catch (e) {
        logDebug("⚠ マスターキャッシュ読込エラー");
    }

    const urlParams = new URLSearchParams(window.location.search);
    let scannedNo = urlParams.get('tehaiNo') || urlParams.get('no') || urlParams.get('text') || urlParams.get('data') || urlParams.get('q');
    if (!scannedNo && window.location.search.length > 1) {
        const rawParam = window.location.search.substring(1).split('&')[0];
        if (rawParam) {
            const eqIdx = rawParam.indexOf('=');
            scannedNo = eqIdx === -1 ? decodeURIComponent(rawParam) : decodeURIComponent(rawParam.substring(eqIdx + 1));
        }
    }
    scannedNo = scannedNo ? String(scannedNo).trim() : "";
    document.getElementById('statusTehai').innerText = scannedNo !== "" ? scannedNo : "なし（通常起動）";

    loadActiveCacheFromLocalStorage();

    if (!masters.processes || masters.processes.length === 0) {
        logDebug("ℹ マスター未取得のためサーバー取得開始...");
        await fetchAndCacheAllMasters();
    }

    if (scannedNo !== "") {
        window.history.replaceState({}, document.title, window.location.pathname);

        if (!masters.device || !masters.device.name || !masters.device.config) {
            if (showInitSpinner) document.getElementById('loading-overlay').style.display = 'none';
            alert("【警告】端末設定が未登録です。まず管理者設定を行ってください。");
            logDebug("❌ 端末設定未登録のためメイン画面へフォールバック");
            updateMainStationUI();
            showScreen('screenMain');
            document.getElementById('statusCache').innerText = "設定未登録";
            return;
        }

        if (showInitSpinner) document.getElementById('loading-overlay').style.display = 'none';
        logDebug(`🎯 【スキャン受付】 [${scannedNo}] -> 並行処理・判定フロー開始`);
        onScanSuccessParallel(scannedNo);
        return;
    }

    updateMainStationUI();
    showScreen('screenMain');
    document.getElementById('statusCache').innerText = "準備完了";
    if (showInitSpinner) document.getElementById('loading-overlay').style.display = 'none';
    logDebug("✔ 初期化完了・メイン画面表示");
}

window.onload = init;
