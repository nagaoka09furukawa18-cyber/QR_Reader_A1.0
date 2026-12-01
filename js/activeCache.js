let activeCache = {
    items: new Map(),
    isLoaded: false,
    promise: null
};

function loadActiveCacheFromLocalStorage() {
    try {
        const raw = localStorage.getItem('local_active_records');
        if (raw) {
            activeCache.items = new Map(JSON.parse(raw));
            activeCache.isLoaded = true;
            if (typeof logDebug === 'function') logDebug(`✔ ローカルキャッシュ読込 (${activeCache.items.size}件)`);
        }
    } catch (e) {
        if (typeof logDebug === 'function') logDebug("⚠ ローカルキャッシュ読込エラー");
    }
}

function saveActiveCacheToLocalStorage() {
    try {
        localStorage.setItem('local_active_records', JSON.stringify(Array.from(activeCache.items.entries())));
        if (typeof logDebug === 'function') logDebug("✔ ローカルキャッシュ保存完了");
    } catch (e) {
        if (typeof logDebug === 'function') logDebug("⚠ ローカルキャッシュ保存エラー");
    }
}

function preloadActiveDataInBackground() {
    if (activeCache.promise) return activeCache.promise;
    const configStr = masters.device?.config || "";
    if (!configStr) return Promise.resolve();

    if (typeof logDebug === 'function') logDebug("🔄 [裏ロード開始] バックグラウンドでアクティブデータを取得中...");
    activeCache.promise = callGas(`${GAS_URL}?action=getActiveDataForProcesses&processes=${encodeURIComponent(configStr)}`)
        .then(res => {
            if (res && res.success && Array.isArray(res.data)) {
                res.data.forEach(row => {
                    const tehaiNo = String(row[0]).trim();
                    if (tehaiNo) activeCache.items.set(tehaiNo, row);
                });
                activeCache.isLoaded = true;
                saveActiveCacheToLocalStorage();
                if (typeof logDebug === 'function') logDebug(`✔ [裏ロード完了] メモリDB更新 (件数: ${activeCache.items.size}件)`);
            }
        })
        .catch(e => {
            if (typeof logDebug === 'function') logDebug(`❌ 裏ロードエラー: ${e}`);
        })
        .finally(() => {
            activeCache.promise = null;
        });

    return activeCache.promise;
}
