# 賽博駭客網路（CyberNet Idle）原生版設計

## 執行方式

遊戲採用原生 HTML、CSS、JavaScript，不使用 npm、框架、外部套件、CDN、字型或音訊檔。保留 `index.html`、`styles.css`、`game.js` 三個執行檔案；存檔在瀏覽器 `localStorage`。下載/複製整個資料夾後，直接雙擊 `index.html` 即可遊玩。

## 檔案結構

```text
.
├── DESIGN.md
├── index.html       # 文件、語意結構、載入本地 CSS/JS
├── styles.css       # 賽博終端機視覺與響應式樣式
├── game.js          # 遊戲資料、純數值引擎、存檔、音效、DOM UI
└── opencode.jsonc   # 工作區既有設定，不由遊戲使用
```

## State Schema（Save v1）

```js
{
  saveVersion: 1,
  hash, runHash, lifetimeHash,
  zeroDays, totalZeroDaysClaimed,
  generators: { [generatorId]: ownedCount },
  purchasedUpgrades: [upgradeId],
  purchasedTalents: { [talentId]: rank },
  achievements: [achievementId],
  stats: { totalClicks, totalPlaySeconds, totalPrestiges,
           bestRunHashPerSecond, runStartedAt },
  settings: { buyMode, autoBuyerEnabled, timeMultiplier, muted, volume },
  lastSavedTimestamp
}
```

載入存檔時先做版本遷移與欄位驗證；無效欄位回退安全預設值，未知未來版本拒絕覆蓋。每 15 秒、分頁隱藏與關閉前存檔。離線產能最多結算 24 小時；基礎效率 50%，天賦最多提升到 100%。

## 核心公式

- 單價：`floor(baseCost * growthRate^owned)`；八種節點成長率介於 1.12–1.18。
- 批次成本：`floor(firstCost * (growthRate^q - 1) / (growthRate - 1))`；Max 由對數反解數量，僅做常數次邊界修正。
- Hash/s：`Σ(owned × baseProduction × nodeUpgradeMultiplier) × globalMultiplier`。
- 全域倍率：`(1 + unspentZeroDays × 0.1 + unlockedAchievements × 0.02) × purchasedGlobalUpgrades`。
- 手動駭入：`baseClick × manualUpgradeMultiplier × globalMultiplier × criticalMultiplier`；暴擊由永久天賦解鎖。
- 轉生：`totalPotential=floor(sqrt(max(0,lifetimeHash)/1e6))`；`pending=max(0,totalPotential-totalZeroDaysClaimed)`。轉生必須達本輪 1e6 Hash 且有未領點數；僅領取 pending，重置本輪資產並保留跨輪資料。
- 離線：`min(24h,max(0,(now-lastSavedTimestamp)/1000)) × HashPerSecond × offlineEfficiency`。
- 遊戲引擎以 100ms 間隔取得真實 delta time；測試倍率只套用於模擬產能，不改變真實遊玩時間。

## UI 與音訊

桌面採資源頂欄、導覽/統計側欄、主內容與終端日誌；窄螢幕改單欄。純 DOM 更新不依賴框架。所有動態數字採等寬字體與 `tabular-nums`。程式合成 Web Audio 使用延遲喚醒、Dynamics Compressor、Master Gain、ADSR、點擊 45ms 節流與背景分頁平滑靜音；設定寫入存檔。
