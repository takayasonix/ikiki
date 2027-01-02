# ikiki

**[Chromeウェブストアからインストール](https://chromewebstore.google.com/detail/hfpgmhfmfilgojnlbchjinoahcomgadb)** ・ [公式サイト](https://ikiki.takayaso.com)

WindowsはAlt＋Q / Alt＋Shift＋Q、MacはOption＋Q / Option＋Shift＋Qで、現在のウィンドウの直近5タブを切り替えるビルド不要のChrome拡張（Manifest V3）です。Chrome 127以降に対応します。Chromeのサイドバーやトップバーを除いたページ表示領域の中央に、白い角丸パネルを枠なしで重ねます。画面プレビューとfavicon付きのタブを横並びにし、選択中のカードを淡い青緑で表示します。別のOSウィンドウは作りません。

## インストール

1. [Chromeウェブストアのikikiのページ](https://chromewebstore.google.com/detail/hfpgmhfmfilgojnlbchjinoahcomgadb)を開き、「Chromeに追加」を押す。
2. すでに開いているタブも含め、通常のWebページでAlt＋Q（Windows）/ Option＋Q（Mac）を押すと一覧が開きます。

ショートカットが反応しない場合は、`chrome://extensions/shortcuts` で「最近のタブへ進む」の割り当てを確認してください。

### ソースから読み込む（開発者向け）

1. Chromeで `chrome://extensions` を開く。
2. 右上の「デベロッパーモード」を有効にする。
3. 「パッケージ化されていない拡張機能を読み込む」で、このフォルダを選ぶ。
4. `chrome://extensions/shortcuts` で「最近のタブへ進む」がWindowsでは `Alt+Q`、Macでは `Option+Q` になっていることを確認する。逆順はそれぞれShiftを加えます。

### 以前のバージョンからの更新

ストア版はChromeが自動で更新します。ソースから読み込んだ場合は、`chrome://extensions` のikikiカードで再読み込みを押してください。中央表示とプレビュー撮影のため、サイトへのアクセス権限が追加されています。権限の確認が表示された場合は内容を確認して有効にしてください。すでに開いている通常のWebページにも、最初のショートカット操作時に表示処理を追加します。ページを再読み込みすると修飾キー（WindowsはAlt、MacはOption）の早いキー解放も事前に検知できます。

ショートカットが未設定と表示される場合は、`chrome://extensions/shortcuts` で「最近のタブへ進む」に上記のキーを割り当ててください。Chromeは他の拡張やOSとの競合時に、マニフェストの推奨キーを空欄にすることがあります。逆方向だけが空欄の場合は基本操作を未設定扱いにせず、表示中の左矢印キーを使える旨を案内します。

## 操作

| キー | 動作 |
| --- | --- |
| Alt＋Q（Windows） / Option＋Q（Mac） | 一覧を開いて前回のタブを選択。修飾キーを押したままQを繰り返すとMRU順に進む |
| 上記＋Shift | 逆順に選択する |
| AltまたはOptionを離す / Enter | 選択したタブを開く |
| ← / → / ↑ / ↓ | 一覧内を移動する |
| Esc / 一覧の外をクリック | 切り替えずに閉じる |
| カード上でマウスを動かす | そのカードを選択。修飾キーを離すと開く |
| カードをクリック | そのタブを開く |

拡張アイコンからも同じ中央表示を開けます。現在のタブを含む最大5件が対象です。選択中は順序を固定し、修飾キーを離すまで実際のタブは変更しません。確定時にMRUを更新します。閉じたタブや別ウィンドウのタブは対象外。履歴はブラウザのセッション内で保存し、サービスワーカーの停止後も維持します。初回はChromeの `lastAccessed` で補います。

## プレビュー

画面プレビューは初期状態で有効です。初回の許諾画面は表示しません。すでに無効を選択している場合はその設定を維持します。有効な場合、タブを閲覧した後や読み込み完了後に、そのタブの表示領域を縮小撮影します。表示する画像は最後に保存したスナップショットで、ライブ映像ではありません。初回や未撮影のタブ、撮影できないページはfaviconとドメインで補います。プレビューを作るためにバックグラウンドのタブを順番に開くことはありません。

画像は幅448px以下・JPEG品質65%に縮小して、ブラウザのセッション保存領域に最大24枚・約2MBまで保持します。ブラウザ終了時に消え、タブを閉じたりURLが変わった場合も該当画像を取り除きます。プレビューを無効にすると保存済み画像を削除します。シークレットタブは撮影しません。設定変更前に保存された画像は、各タブを再表示して撮影されると新しいサイズに置き換わります。プレビューは拡張専用のiframe内に表示し、表示元のWebサイトから他のタブの画像やタイトルを読み取れない構成にしています。

## Chrome上の制約

- 中央表示は通常のHTTP/HTTPSページの表示領域内に重ねます。`chrome://`、Chromeウェブストア、組み込みPDFビューアなどスクリプト挿入ができないページでは標準ポップアップに切り替えます。これらのページも切替先としては選択できます。
- すでに表示処理が読み込まれたページでは、UI読込前の修飾キー（WindowsはAlt、MacはOption）解放を検知して確定できます。初回のスクリプト挿入中、アドレスバーにフォーカスがある場合、フォールバックのポップアップでは解放を拾えないことがあるため、その場合はEnterかクリックで確定してください。
- macOSや他アプリがAlt＋Q（Windows）/ Option＋Q（Mac）を使用している場合は、そちらの設定で競合を解消してください。別の拡張と競合して未割り当てになった場合は、Chromeのショートカット設定で指定し直してください。
- アドレスバーや別ウィンドウへフォーカスを移した場合はキャンセルします。狭い画面ではカードを横スクロールでき、キーボードで選んだカードが表示領域に入ります。

権限は `tabs`（タブ情報）、`storage`（MRU・プレビュー設定・画像キャッシュ）、`scripting`（中央UIの挿入）、`favicon`（Chromeのfavicon取得）、`<all_urls>`（各サイトでの中央表示とプレビュー有効時の閲覧中タブ撮影）を使います。スクリーンショットには閲覧中ページの表示内容が含まれます。画像・タブ情報の外部送信、アクセス解析、外部ライブラリはありません。

## リポジトリ構成

このリポジトリではChrome拡張機能のソース、テスト、開発手順、ストア掲載用素材を管理します。

| パス | 内容 |
| --- | --- |
| ルートの `manifest.json`・JS・HTML・CSS | Chrome拡張機能本体 |
| `tests/`・`dev/` | テストとローカル表示確認 |
| `assets/` | アイコンとストア掲載用画像 |
| `scripts/package.mjs` | 本番ファイルだけを含む提出ZIPの生成 |
| `docs/privacy.html` | 公開用プライバシーポリシー |

公式サイトのソースはローカルの `website/` に置き、Git管理から除外します。このリポジトリと提出ZIPには含めません。

依存関係・ビルド結果・提出ZIP・環境変数ファイルはGit管理から除外します。`package-lock.json` は管理対象です。秘密情報を設定する場合は除外済みの `.env.local` や `.dev.vars` を使い、ソースに埋め込まないでください。

## 表示言語

拡張機能の文言は `_locales/ja` と `_locales/en` で管理します。Chromeの表示言語が日本語なら日本語、それ以外は英語です。文言を足すときは両方に同じキーを追加してください。`npm run preview` では `?lang=en` で英語表示を確認できます。

## 開発・検証

```sh
npm test
npm run check
npm run preview
```

`http://127.0.0.1:4173` では実際と同じUIをサンプルデータで確認できます。`/dev/preview.html?missing=1` は未撮影カード、`?count=1` は1タブ、`?popup=1` はフォールバックの表示確認用です。実タブの切替やChromeショートカットの発火は拡張を読み込んだChromeで確認します。

`/dev/frame.html` ではトップバー・サイドバーを模した領域を除いて中央に出ることと、サイドバー開閉後の追従を確認できます。ページ内UIはブラウザの表示領域に重ねるため、Webサイト自身がHTMLで作っているサイドバーやヘッダーは除外対象ではありません。

Chrome実機での確認項目：

1. 6タブ以上を開き、任意の順に閲覧してからAlt＋Q（Windows）/ Option＋Q（Mac）で直近5件の順序を確認。
2. 修飾キー（WindowsはAlt、MacはOption）を保持してQを複数回押し、⇧で逆方向、修飾キー（WindowsはAlt、MacはOption）解放で確定。
3. 再度Alt＋Q（Windows）/ Option＋Q（Mac）を押し、先ほどのタブが選択されることを確認。
4. Escでキャンセルし、元のタブとMRU順が維持されることを確認。
5. 2つのウィンドウ、タブの削除・移動、`chrome://extensions`、入力欄にフォーカスした状態から確認。
6. 拡張のサービスワーカーが停止した後もMRU順が維持されることを確認。
7. 通常ページで横並びのパネルが中央に出ることを確認し、修飾キー（WindowsはAlt、MacはOption）を素早く離した場合も試す。
8. 新規インストールで許諾画面が開かず、プレビューが最初から有効であることを確認します。各タブを1秒程度閲覧して、次回の一覧に実際の画面プレビューが出ることを確認。
9. URL変更後に古いページのプレビューが出ないこと、シークレットタブが撮影されないことを確認。

仕様の参照：[Commands API](https://developer.chrome.com/docs/extensions/reference/api/commands)、[Action API](https://developer.chrome.com/docs/extensions/reference/api/action)、[Tabs API](https://developer.chrome.com/docs/extensions/reference/api/tabs)、[favicon](https://developer.chrome.com/docs/extensions/how-to/ui/favicons)。

## ストア提出物

`npm run package` で `dist/ikiki-1.0.1.zip` を生成します。提出にはこのZIPを使ってください。

- 掲載文・権限理由・審査手順：`STORE_LISTING.md`
- 公開用プライバシーポリシー：`docs/privacy.html`
- スクリーンショット（1280×800）：`assets/store/screenshot-1280x800.png`
- プロモーション タイル（小・440×280）：`assets/store/small-promo-440x280.png`
- マーキー プロモーション タイル（1400×560・任意）：`assets/store/marquee-promo-1400x560.png`
- ストア用アイコン：`assets/icons/icon-128.png`

英語版の画像は `assets/store/en/` に同じファイル名であります。

掲載用画像は `npm run store-images` で作り直せます。`assets/store/src/` のページをヘッドレスChromeで撮影します。スクリーンショットのタブ一覧は実際の `popup.css` と `switcher-view.js` で描画し、タブの中身は架空のサンプルです。

公式サイトは https://ikiki.takayaso.com 、問い合わせ先は `contact@takayaso.com` です。プライバシーポリシーとサポートの公開URLは掲載文に反映済みです。新規Chromeプロフィールで実機確認してからアップロードしてください。

## ライセンス

[MIT License](LICENSE)
