# 家用物品管家：電腦＋手機同步設定教學

整體流程共 4 大步，第一次設定約 20～30 分鐘，之後都不用再弄：

1. 建立 Firebase（免費的雲端資料庫，負責同步）
2. 把程式放到 GitHub（讓手機有網址可以打開）
3. 電腦端：貼上 Firebase 設定、註冊登入
4. 手機端：打開網址、登入、加入主畫面

> 備註：Firebase 網站偶爾會改版，按鈕名稱可能與下面略有差異，找意思相同的選項即可。

程式檔案（6 個，要放在同一個資料夾）：
`index.html`、`manifest.json`、`sw.js`、`icon.svg`、`icon-192.png`、`icon-512.png`

---

## 第 1 步：建立 Firebase 專案

### 1-1 建立專案
1. 用 Google 帳號登入 https://console.firebase.google.com
2. 按「建立專案」（Create a project）。
3. 專案名稱輸入英文，例如 `home-inventory`，按繼續。
4. 如果問你要不要啟用 Gemini／Google Analytics，**都關閉**，按「建立專案」。
5. 等約 30 秒，出現「新專案已準備就緒」後按繼續。

### 1-2 啟用 Email／密碼登入
1. 左側選單找到 **Authentication（驗證）**，按「開始使用」（Get started）。
2. 進入「Sign-in method（登入方式）」分頁，選 **Email/Password（電子郵件／密碼）**。
3. 只打開第一個開關「啟用」，**不要**開「電子郵件連結（無密碼）」，按「儲存」。

### 1-3 建立資料庫（Firestore）
1. 左側選單找到 **Firestore Database**，按「建立資料庫」（Create database）。
2. 若出現版本選擇，選 **Standard（標準版）**。
3. 位置選 `asia-east1`（台灣）或 `asia-northeast1`（東京），按下一步。（位置建立後不能改）
4. 安全規則選「**正式版模式**（production mode）」，按建立。
5. 等資料庫建好後，切到上方「**規則**（Rules）」分頁，把裡面的內容**全部刪掉**，貼上下面這段，再按「發布」（Publish）：

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

這段規則的意思：只有登入的人，才能讀寫「自己帳號底下」的資料，別人看不到你的物品。

### 1-4 取得連線設定
1. 左上角「專案總覽」旁邊的 ⚙️ 齒輪 →「專案設定」。
2. 在「一般」分頁往下捲到「**您的應用程式**」，按 `</>`（網頁圖示）。
3. 應用程式暱稱輸入 `inventory`，**不要**勾選 Firebase Hosting，按「註冊應用程式」。
4. 畫面會出現一段程式碼，裡面有 `const firebaseConfig = { ... };`。
5. **把 `const firebaseConfig = {` 到 `};` 整段複製起來**，貼到記事本暫存（第 3 步要用）。
   - 之後找不到時，可以回到「專案設定 → 一般 → 您的應用程式」再看一次。
   - 這段設定不是密碼，可以放心貼在程式裡；真正保護資料的是上面的安全規則和你的登入帳密。

---

## 第 2 步：放到 GitHub（讓手機有網址）

你已經有 GitHub 專案 my-html-game，把這個程式放進去一個新資料夾即可：

1. 開啟 GitHub 上的專案頁面，按 **Add file → Upload files**。
2. 先把這 6 個檔案放進電腦上一個叫 `inventory` 的資料夾，再把**整個資料夾**拖進上傳區（這樣檔案會在 `inventory/` 底下）。
3. 按 **Commit changes**。
4. 網址就是：
   `https://你的GitHub帳號.github.io/my-html-game/inventory/`
   （其他 HTML 程式如果已經能用 `github.io` 網址打開，表示 GitHub Pages 已經開好，不用再設定。）
5. 如果還沒開過 Pages：專案頁面 **Settings → Pages → Build and deployment → Source 選「Deploy from a branch」→ Branch 選 `main`、資料夾 `/ (root)` → Save**，等 1～2 分鐘。
6. 用電腦瀏覽器打開上面的網址，看到「🏠 家用物品管家」就成功了。

> 之後更新程式：重新上傳同名檔案覆蓋（Commit 後約 1 分鐘生效）。若手機畫面沒更新，把 App 完全關掉再開一次。

---

## 第 3 步：電腦端設定同步

1. 用電腦打開第 2 步的網址。
2. 下方選單點「⚙️ 設定」。
3. 在「雲端同步」的大框框貼上第 1-4 步複製的整段 `const firebaseConfig = {...};`，按「儲存設定」，頁面會重新載入。
4. 再進入「設定」，會看到 Email／密碼欄位：
   - 輸入你的 Email 與密碼（至少 6 碼，自己記住；這個帳號只存在你的 Firebase 專案裡）。
   - **第一次**按「註冊」，以後都按「登入」。
5. 登入成功後，右上角會顯示「☁️ 已同步」。
6. 如果這台電腦之前已經輸入過物品，程式會問要不要把「本機資料」上傳到雲端，按「確定」。

若出現錯誤訊息：
- 「尚未在 Firebase 啟用 Email/密碼登入」→ 回第 1-2 步確認有開啟並儲存。
- 「此網址尚未加入 Firebase 的授權網域」→ Firebase 的 Authentication → 設定 → 已授權的網域 → 新增 `你的GitHub帳號.github.io`。
- 儲存時出現權限不足 →回第 1-3 步確認規則有貼對並「發布」。

---

## 第 4 步：手機端設定

1. 手機瀏覽器（iPhone 用 **Safari**，Android 用 **Chrome**）打開同一個網址。
2. 「⚙️ 設定」→ 貼上**同一段** Firebase 設定（可以用 LINE 傳給自己，或 Email 給自己再複製）→ 儲存設定。
3. 輸入**同一組** Email 與密碼，按「登入」（這次不要按註冊）。
4. 看到電腦輸入的物品出現，就表示同步成功。

### 加入主畫面（像 App 一樣）
- **iPhone（Safari）**：點下方的「分享」按鈕 → 往下找「加入主畫面」→ 新增。
- **Android（Chrome）**：右上角「⋮」選單 → 「安裝應用程式」或「加到主畫面」。

### 使用條碼掃描
- 第一次按「📷 掃條碼」時，瀏覽器會問是否允許使用相機，請按「允許」。
- 如果不小心按了拒絕：iPhone 到「設定 → Safari → 相機」改成允許；Android 在網址列左邊的鎖頭圖示 → 權限 → 相機。
- 條碼掃描必須用 `https` 網址（GitHub Pages 本來就是）。直接用電腦打開檔案時不一定能開相機，可改用手動輸入條碼。

---

## 日常使用小提醒
- 離線時也能新增與查看，連上網路後會自動補同步。
- 兩支手機、電腦都用**同一組 Email**登入，資料就一樣。
- 定期到「設定 → 匯出完整備份 JSON」存一份，最安心。
- 忘記密碼：目前程式沒有「忘記密碼」功能，可到 Firebase 的 Authentication → Users 把該帳號的密碼重設，或請我幫你加上這個功能。
- 照片會自動縮小後存進資料裡，所以不需要開 Firebase Storage，也不會有額外費用。
