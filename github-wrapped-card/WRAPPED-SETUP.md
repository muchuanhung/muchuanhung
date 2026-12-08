# GitHub Wrapped 卡片：安裝說明

把這包檔案放進 `muchuanhung/muchuanhung` repo 的根目錄，結構如下：

```
.github/workflows/wrapped.yml     每天自動更新卡片
scripts/wrapped/generate.mjs      抓數據＋畫卡片
scripts/wrapped/fonts/            內嵌字型（Archivo Black、JetBrains Mono，OFL 授權）
assets/wrapped.svg                卡片（第一次 Action 跑完會換成你的真實數據）
```

## 步驟

1. 把上面的檔案 commit、push 到 repo。
2. 到 repo 的 **Settings → Actions → General → Workflow permissions**，選 **Read and write permissions**，存檔。
3. 到 **Actions** 分頁，點左邊的 **Update GitHub Wrapped card**，按 **Run workflow** 手動跑第一次。
4. 在 README.md 想放卡片的地方加上：

```html
<p align="center">
  <img src="./assets/wrapped.svg" width="860" alt="My GitHub Wrapped">
</p>
```

之後每天台灣時間凌晨 2:17 會自動更新。

## 可以調整的地方

都在 `scripts/wrapped/generate.mjs` 最上面：

- `RANKS`：「Top x%」標籤的門檻（依全年貢獻數）。
- `POWER_LEVELS`：Power level 的門檻。分數＝貢獻數＋最長連續天數 × 10＋星星數 × 5。
- `C`：配色。

## 數字怎麼算

- **Contributions**：GitHub 貢獻圖上的全年總數（commit、PR、issue、review 都算），跟 git-wrapped 的算法相同。私人 repo 的貢獻，要在 GitHub 個人頁開啟「Private contributions」才會算進去。
- **Streak**：今年最長的連續貢獻天數。
- **Best month／Best day**：貢獻最多的月份和星期幾。
- **Stars**：你自己的 repo 星星總數（最多前 100 個 repo）。
- **Languages**：今年有 commit 的 repo，依程式碼比例、按你在該 repo 的 commit 數加權算出前 5 名。
- **年份**：預設今年；1 月份會顯示前一年的回顧。要指定年份，在 workflow 的 env 加 `WRAPPED_YEAR: 2026`。

## 本機測試（不連網）

```bash
node scripts/wrapped/generate.mjs --stats sample-stats.json
```
