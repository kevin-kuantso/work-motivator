# 桌面版

此子專案將根目錄同一套前端來源打包成 Electron 應用程式；不改變 HTML 版的建置流程或預設設定。

```sh
npm --prefix electron install
npm run desktop:start
```

可產生 macOS DMG 或 Windows x64 NSIS：

```sh
npm --prefix electron run package:mac
npm --prefix electron run package:win
```

桌面版的小窗在滑鼠移入時顯示工具列：拖曳把手移動小窗，或使用按鈕顯示主視窗、關閉小窗。可拖曳視窗邊緣調整尺寸；重新開啟時會在螢幕可用工作區內還原位置。主視窗左側會同步小窗的實際尺寸。備份選單只匯出本程式的 `work-motivator-v1` 設定；匯入前會建立 `restore-safety.json` 安全備份。選單的繁簡文字依設定內的地區欄位切換，不讀取系統語言。

首次啟動、尚未開啟小窗時，主視窗會使用主要螢幕的工作區預先量測小窗尺寸。

原生小窗只顯示精簡狀態卡；「懸浮成小窗」按鈕僅顯示在主視窗。

關閉主視窗會將它隱藏，可從系統匣圖示重新開啟；使用選單的「結束」才能退出程式。

macOS 選單列使用單色兔子圖示，會配合系統的明暗外觀；Windows 通知區維持彩色圖示。

「基本設定 → 畫面設定」可在桌面版啟用開機自動啟動並直接開啟小窗。這是系統登入項，不會匯出到備份；系統停用或要求核准時，請在 macOS／Windows 系統設定中處理。實際登入、Windows 安裝升級與解除安裝的登入項清理仍須在兩平台打包版手動驗證。
