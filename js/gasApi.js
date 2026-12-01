const GAS_URL = "https://script.google.com/macros/s/AKfycbxE0RtYUO36VNEX3XhwNhffFuXZG21poznxhp5yYVN67mtYkXQKUIaZoKvTa-trHsCUQg/exec";

let deviceId = localStorage.getItem('test_deviceId') || 'TEST-ID-' + Math.random().toString(36).substring(2, 8).toUpperCase();
localStorage.setItem('test_deviceId', deviceId);

let masters = { processes: [], staffs: [], machines: [], htList: [], weCutList: [], weWireList: [], device: null };

async function callGas(url) {
    try {
        const resp = await fetch(url);
        return await resp.json();
    } catch (e) {
        if (typeof logDebug === 'function') logDebug("❌ 通信エラー: " + e.message);
        return { success: false, message: "通信エラー" };
    }
}

async function fetchAndCacheAllMasters() {
    const res = await callGas(GAS_URL + "?action=getAllMasters&deviceId=" + deviceId);
    if (res && res.success && Array.isArray(res.processes)) {
        masters = res;
        localStorage.setItem('cache_masters', JSON.stringify(masters));
        if (typeof logDebug === 'function') logDebug("✔ マスター取得・保存完了");
    } else {
        if (typeof logDebug === 'function') logDebug("❌ マスター取得失敗");
    }
}

async function apiGetAdminPassword() {
    return await callGas(GAS_URL + "?action=getAdminPassword");
}

async function apiSaveDeviceConfig(devName, processListStr) {
    return await callGas(
        `${GAS_URL}?action=saveDeviceConfig&deviceId=${deviceId}&deviceName=${encodeURIComponent(devName)}&processList=${encodeURIComponent(processListStr)}`
    );
}

async function finalizeAction() {
    if (typeof logDebug === 'function') logDebug(`▶ [finalizeAction] データ保存処理開始 (${state.mode})`);
    document.getElementById('loading-text').innerText = "データ保存中...";
    document.getElementById('loading-overlay').style.display = 'flex';
    const devName = masters.device ? masters.device.name : "不明";

    const url = `${GAS_URL}?action=executeAction&tehaiNo=${encodeURIComponent(state.tehai)}` +
                `&process=${encodeURIComponent(state.proc)}` +
                `&staff=${encodeURIComponent(state.staff)}` +
                `&machine=${encodeURIComponent(state.mac)}` +
                `&cut1=${encodeURIComponent(state.cut1)}` +
                `&cut2=${encodeURIComponent(state.cut2)}` +
                `&cut3=${encodeURIComponent(state.cut3)}` +
                `&wire=${encodeURIComponent(state.wire)}` +
                `&deviceName=${encodeURIComponent(devName)}` +
                `&type=${state.mode === 'END' ? 'end' : 'start'}` +
                `&deviceId=${deviceId}`;

    if (typeof logDebug === 'function') logDebug("📡 GASへ通信中...");
    const res = await callGas(url);
    document.getElementById('loading-overlay').style.display = 'none';

    if (res && res.success) {
        if (typeof logDebug === 'function') logDebug("✔ データ保存成功");
        if (state.mode === 'START') {
            const newRow = [state.tehai, state.proc, state.staff, state.mac, new Date().toISOString(), "", devName, deviceId, state.cut1, state.cut2, state.cut3, state.wire];
            activeCache.items.set(state.tehai, newRow);
            saveActiveCacheToLocalStorage();
            if (typeof logDebug === 'function') logDebug("✔ キャッシュに新規データを追加しました");
        } else if (state.mode === 'END') {
            activeCache.items.delete(state.tehai);
            saveActiveCacheToLocalStorage();
            if (typeof logDebug === 'function') logDebug("✔ キャッシュからデータを削除しました");
        }
        alert("成功しました");
        resetToMain();
    } else {
        if (typeof logDebug === 'function') logDebug("❌ データ保存失敗: " + (res?.message || "不明なエラー"));
        alert("失敗: " + (res?.message || "不明なエラー"));
    }
}
