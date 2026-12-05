# pron-trainer-ng

英文發音練習工具的 **Angular 版本**。原始版本（vanilla ES modules + Cloudflare
Worker）在 [jawayang/pron-trainer](https://github.com/jawayang/pron-trainer)。

這個 repo 的目的是把同一套邏輯搬到 Angular 的結構上：standalone components、
signals、`inject()`、`HttpClient`，測試用 **Karma + Jasmine + TestBed**。

## 這個版本做了什麼

| 原版 | 這個版本 |
|---|---|
| `public/phonology.js`（純函式） | `src/app/core/phonology.ts`，加上型別 |
| `public/dictionary.js` | `src/app/core/dictionary.ts` |
| `app.js` 裡的 `fetch` + 全域變數 | `DictService`、`SpeechService`、`MarkedStore`（signals） |
| 手寫 DOM 操作與 `innerHTML` | `WordChip`、`WordDetail`、`MarkedList`、`Analyzer` 四個元件 |
| `node --test`（Node 原生測試） | `ng test`：41 個 spec，含 `HttpTestingController` |

純邏輯（音素轉換、音節切分、難點規則、斷詞、句子切割）一樣不碰 DOM、
不依賴 Angular，所以同一批測試案例可以直接沿用。

## 跑起來

```bash
npm install

# 字典資料不進版控（12MB），從原始專案複製進來
# Windows:  copy G:\pron-trainer\public\cmudict.txt public\
#           copy G:\pron-trainer\public\ecdict.txt  public\
cp ../pron-trainer/public/cmudict.txt public/
cp ../pron-trainer/public/ecdict.txt  public/

npm start          # http://localhost:4200
npm test           # Karma + Jasmine
npm run build
```

單元測試**不需要**字典檔：`src/app/core/testing/dict.fixture.ts` 裡有一份 19 筆
的子集，照抄出貨資料的原始音素字串。

### 語音

頁面打同網域的 `/tts`，由 `worker/index.js` 代理 Azure Speech。`npm start`
沒有 Worker，會自動退回瀏覽器內建的 Web Speech API。要在本機試 Azure：

```bash
cp .dev.vars.example .dev.vars   # 填入 Azure key 和 token
npm run preview                  # build 後用 wrangler dev，http://localhost:8787
```

有設 `TOKEN` 的話，在畫面右上「設定」把網址改成 `/tts?t=<TOKEN>`。
Azure 的 key 只存在 Worker 的環境變數裡，不會經過頁面。

## 部署

推到 `main` 後，GitHub Actions 依序 build、測試、部署到 Cloudflare Workers
（`pron-ng`），最後用真的請求確認 `/tts` 回的是 MP3。需要的 repo secrets：

| Secret | 內容 |
|---|---|
| `CLOUDFLARE_API_TOKEN` | API Token（Edit Cloudflare Workers 範本） |
| `CLOUDFLARE_ACCOUNT_ID` | Workers 總覽頁的 Account ID |
| `CLOUDFLARE_SUBDOMAIN` | workers.dev 子網域（煙霧測試用） |
| `AZURE_KEY` | Azure Speech 的 KEY 1 |
| `TTS_TOKEN` | 自己產生的隨機字串 |

## 幾個刻意的決定

- **`loadCmudict()` 不放在 constructor。** 服務一被注入就發請求很難測，也讓
  TestBed 的每個 spec 都得先處理一個不相干的請求。改由畫面觸發之後，
  `DictService` 的七個 spec 都能自己決定什麼時候 flush。
- **ECDICT（8.7MB）延後載入。** 第一次 `define()` 回 `null` 並觸發載入，
  載好之後 signal 變動讓畫面自己更新。`shareReplay` 擋掉重複請求。
- **字典用 `Object.create(null)`。** 字典裡若出現 `__proto__` 或 `constructor`
  這類字，一般物件查詢會拿到原型鏈上的東西而不是 `undefined`。
- **難點說明用 `[innerHTML]`。** 內容是程式自己產生的（`<code>`、`<b>`），
  Angular 預設會做 sanitize，不需要 `bypassSecurityTrust*`。
- **Karma 而不是 Vitest。** Angular 22 已把 `--test-runner karma` 標為
  deprecated，新專案預設是 Vitest。這裡選 Karma 是為了對齊現有專案的測試
  環境；要遷移的話，TestBed 的部分不用改，動的是 runner 設定與 spy API。

## 授權

延續上游：BSD-2-Clause。CMUdict 來自 Carnegie Mellon，ECDICT 子集來自
[skywind3000/ECDICT](https://github.com/skywind3000/ECDICT)。
