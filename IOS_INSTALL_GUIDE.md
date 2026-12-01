# 《大航海紀元：蒼藍覺醒 v2.0》iPhone / iPad 個人安裝指南

本專案同時支援 **免 Mac 1 分鐘離線 PWA App** 與 **原生 iOS `.ipa`（Capacitor Xcode 工程）**。

---

## 方式 A：1 分鐘免 Mac・永不過期（推薦 — iOS 主畫面離線 App）

1. 確認 **iPhone / iPad 與這台 Windows 電腦連到同一個 Wi-Fi**。
2. 確認遊戲伺服器正在執行（`Play_GrandHorizon_3D.bat` 或目前已在背景執行的 port `4175`）。
3. 在 iPhone 開啟 **Safari**，輸入你的本機區網網址：
   - Wi-Fi：`http://192.168.50.36:4175`
   - （若無法連線，請在 Windows 防火牆允許 TCP Port `4175` 入站）
4. 網頁開啟後，點 Safari 下方中間的 **「分享（↑）」按鈕** → 往下滑點 **「加入主畫面」** → 點右上角 **「新增」**。
5. 回到 iPhone 桌面點開 **《大航海紀元》圖示**：
   - 自動全螢幕隱藏 Safari 網址列
   - 支援單指滑動旋轉 3D 鏡頭、雙指縮放、觸控操舵與按鈕開火
   - Service Worker 已自動快取全部 3D 引擎與貼圖，**離線出門也能玩，且不會有 7 天憑證過期問題！**

---

## 方式 B：免 Mac 產生真正原生 `.ipa`（GitHub Actions + Windows Sideloadly）

1. 將整個 `GrandHorizon/iOS_Capacitor/` 資料夾（或解壓 `Builds/Release_2.0.0/GrandHorizon_2.0.0_iOS_Xcode_Project.zip`）推上你自己的免費 **GitHub 私人或公開儲存庫**。
2. 進入 GitHub 儲存庫的 **Actions** 分頁 → 選擇 **`Build Grand Horizon iOS Unsigned IPA`** → 點 **Run workflow**（約 3–5 分鐘免費自動在雲端 macOS 編譯完成）。
3. 下載產出的 Artifact：**`GrandHorizon_2.0.0_iOS_Unsigned.ipa`**。
4. 在這台 Windows 電腦安裝免費工具 **Sideloadly**（https://sideloadly.io/）或 **AltStore**：
   - 用傳輸線接上你的 iPhone
   - 將 `.ipa` 拖進 Sideloadly、輸入你自己的免費 Apple ID → 點 **Start**
   - 到 iPhone「設定 → 一般 → VPN 與裝置管理」信任自己的 Apple ID，即可開啟原生 App！
   - *註：Apple 規定免費個人帳號側載每 7 天需續簽一次；使用 AltStore 可透過 Wi-Fi 自動續簽。*

---

## 方式 C：若有 Mac（Xcode 直接安裝）

1. 解壓 `GrandHorizon_2.0.0_iOS_Xcode_Project.zip` 到 Mac。
2. 在終端機執行 `npm install && npx cap sync ios`（自動完成 CocoaPods 依賴）。
3. 用 Xcode 開啟 `ios/App/App.xcworkspace`。
4. 在 `Signing & Capabilities` 選自己的免費 Apple ID（Team）→ 插上 iPhone → 按 **▶ Run** 即可直接安裝到手機。
