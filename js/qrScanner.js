let state = { tehai: '', proc: '', staff: '', mac: '', cut1: '', cut2: '', cut3: '', wire: '', mode: '' };
let selectedCuts = [];
let targetCutCount = 0;

function startScan() {
    if (!masters.device || !masters.device.name || !masters.device.config) {
        alert("エラー: 端末設定が未登録のためスキャンを開始できません。管理者設定を行ってください。");
        return;
    }
    logDebug("▶ [startScan] ショートカット呼び出し開始");
    const currentBaseUrl = window.location.origin + window.location.pathname;
    const shortcutName = encodeURIComponent("進捗管理QRスキャン");
    window.location.href = `shortcuts://run-shortcut?name=${shortcutName}&input=text&text=${encodeURIComponent(currentBaseUrl)}`;
}

function onScanSuccessParallel(no) {
    logDebug(`▶ [onScanSuccessParallel] 開始: [${no}]`);
    state = { tehai: String(no).trim(), proc: '', staff: '', mac: '', cut1: '', cut2: '', cut3: '', wire: '', mode: '' };

    document.getElementById('tehaiDisplay').innerHTML = `手配No：<span>${state.tehai}</span>`;
    showScreen('screenDetail');

    let foundData = activeCache.items.get(state.tehai);

    if (foundData) {
        logDebug(`⚡ 【キャッシュヒット】即時ENDモードへ`);
        applyEndMode(foundData);
        return;
    }

    preloadActiveDataInBackground();

    logDebug(`ℹ キャッシュなし → 作業者の選択操作を許可しつつ、裏ロードと連動します`);
    state.mode = "START";
    renderStartProcUI();
}

function applyEndMode(workData) {
    state.mode = "END";
    state.proc = workData[1];
    state.staff = workData[2] || '';
    state.mac = workData[3] || '';
    const startTimeStr = workData[4] || '';
    state.cut1 = workData[8] || '';
    state.cut2 = workData[9] || '';
    state.cut3 = workData[10] || '';
    state.wire = workData[11] || '';

    let formattedStartTime = "不明";
    if (startTimeStr) {
        try {
            const d = new Date(startTimeStr);
            if (!isNaN(d.getTime())) {
                const month = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                const hours = String(d.getHours()).padStart(2, '0');
                const mins = String(d.getMinutes()).padStart(2, '0');
                formattedStartTime = `${month}/${day} ${hours}:${mins}`;
            } else {
                formattedStartTime = startTimeStr;
            }
        } catch (e) {
            formattedStartTime = startTimeStr;
        }
    }

    document.getElementById('tehaiDisplay').innerHTML =
        `手配No：<span>${state.tehai}</span>` +
        `<div style="font-size: 13px; color: #d9534f; margin-top: 5px; font-weight: normal;">` +
        `⚠️ 開始日時: ${formattedStartTime} (※終了忘れ注意)` +
        `</div>`;

    const pUpper = state.proc.toUpperCase();
    if (pUpper.includes("HT")) {
        document.getElementById('slot-staff').innerHTML = 'HT項目: <strong id="val-staff">---</strong>';
        document.getElementById('slot-mac').style.display = 'none';
        document.getElementById('slot-cut').style.display = 'none';
        document.getElementById('slot-wire').style.display = 'none';
    } else if (pUpper === "WE1" || pUpper === "WE2") {
        document.getElementById('slot-staff').innerHTML = '作業者: <strong id="val-staff">---</strong>';
        document.getElementById('slot-mac').innerHTML = '装置名: <strong id="val-mac">---</strong>';
        document.getElementById('slot-mac').style.display = 'block';
        document.getElementById('slot-cut').style.display = 'block';
        document.getElementById('slot-wire').style.display = 'block';
    } else {
        document.getElementById('slot-staff').innerHTML = '作業者: <strong id="val-staff">---</strong>';
        document.getElementById('slot-mac').innerHTML = '装置名: <strong id="val-mac">---</strong>';
        document.getElementById('slot-mac').style.display = 'block';
        document.getElementById('slot-cut').style.display = 'none';
        document.getElementById('slot-wire').style.display = 'none';
    }

    refreshSlots();
    renderFinalConfirm("完了報告を送信しますか？");
}

async function renderFinalConfirm(msg) {
    document.getElementById('button-area').innerHTML = "";
    document.getElementById('button-title').innerText = "判定確認中...";
    logDebug("⏳ 判定確認中...");

    if (activeCache.promise) {
        logDebug("⏳ 選択完了：裏ロードの完了を待って最終判定を行います...");
        await activeCache.promise;
    }

    const existingData = activeCache.items.get(state.tehai);

    if (existingData && state.mode === "START") {
        logDebug(`⚠ 【自動切替】DB上に未了データを発見したため、自動的にENDモードへ切り替えます`);
        applyEndMode(existingData);
        return;
    }

    document.getElementById('button-title').innerText = msg;
    const b = document.createElement('button');
    b.className = "btn-main " + (state.mode === 'END' ? "btn-blue" : "btn-green");
    b.innerText = state.mode === 'END' ? "作業終了を実行" : "作業開始を実行";
    b.onclick = () => { finalizeAction(); };
    document.getElementById('button-area').appendChild(b);
    logDebug(`✔ 確定ボタン表示完了 (${state.mode === 'END' ? '終了モード' : '開始モード'})`);
}
