# Chromeウェブストア掲載内容

## 商品名

ikiki — 最近のタブに戻る

## 概要

WindowsはAlt+Q、MacはOption+Qで直近5タブをMRU順に切り替えます。

## 詳細説明

ikikiは、現在のChromeウィンドウで最近使った5つのタブを、MRU（最後に使った順）で切り替えるタブスイッチャーです。

WindowsではAlt＋Q、macOSではOption＋Qで一覧を開きます。修飾キーを押したままQを繰り返すと選択が進み、修飾キーを離すとそのタブへ移動します。Shiftを加えると逆方向に選べます。

一覧はChromeのツールバーとサイドバーを除いたページ表示領域の中央に表示します。タブ名とファビコンに加え、閲覧中のページを自動撮影した縮小プレビューを表示します。プレビューは初期状態で有効で、設定からいつでも無効にできます。画像はブラウザ内だけに一時保存し、外部へ送信しません。

- 現在のウィンドウ内の直近5タブを表示
- Alt＋Q / Option＋Qで素早く切り替え
- Shiftで逆順に移動
- キーボードとマウスの両方に対応
- プレビューは初期状態で有効。設定から無効化可能
- データは端末内だけで処理し外部へ送信しない
- シークレットタブの画面は撮影しない

## 単一目的

現在のChromeウィンドウで最近使ったタブをMRU順に表示し、キーボードから素早く切り替えられるようにすることです。

## 権限の理由

### tabs

現在のウィンドウにあるタブの識別子、タイトル、URL、選択状態を取得し、最近使った順番を管理して、選択されたタブを開くために使用します。

### storage

最近使ったタブの順番、プレビューの有効・無効設定、任意の縮小プレビュー画像をChromeの拡張機能専用ストレージに保存するために使用します。

### scripting

拡張機能のインストール前から開かれていた通常のWebページへ、タブスイッチャーの表示処理を追加するために使用します。

### favicon

タブを識別しやすくするため、Chromeが保持する各ページのファビコンを一覧に表示します。

### ホスト権限 `<all_urls>`

最近使ったタブを画面プレビュー付きで切り替える機能に必要です。ユーザーがどのサイトを開いていても、(1)ページ表示領域の中央にタブ一覧を表示し、(2)プレビューが有効な場合（初期状態で有効）に、表示中のタブを縮小撮影します。プレビューは一覧を開く前に、各タブの閲覧中に撮影しておく必要があるため、ユーザー操作の時点でそのタブだけに許可されるactiveTabでは実現できません。対象はユーザーが開く任意のサイトのため、特定のサイトに限定することもできません。画像はブラウザのセッション内だけに一時保存し、外部へは送信しません。プレビューは設定からいつでも無効にできます。

## プライバシー申告

- ウェブ履歴：タブのURLと最近使った順番を、タブ切り替え機能のため端末内で扱う
- ウェブサイトのコンテンツ：プレビューが有効な場合（初期状態で有効）に、表示中ページの画面をプレビュー作成のため端末内で扱う
- 個人を特定できる情報、健康情報、金融情報、認証情報、位置情報：収集しない
- データの販売、広告、第三者提供：行わない
- 外部送信：行わない
- 遠隔コード：使用しない

## 審査担当者向けテスト手順

1. 新規プロフィールに拡張機能をインストールします。初回の許諾画面は開かず、プレビューは最初から有効です。
2. 通常のHTTP/HTTPSページを3つ以上開き、それぞれを一度表示します。
3. WindowsではAlt＋Q、macOSではOption＋Qを押します。
4. ページ表示領域の中央に最近使ったタブが並ぶことを確認します。
5. 修飾キーを押したままQを押し、選択が右へ進むことを確認します。
6. 修飾キーを離し、選択したタブへ移動することを確認します。
7. Shiftを加えたショートカット、または表示中の左矢印キーで逆方向へ進むことを確認します。
8. Chromeの拡張機能詳細画面から「拡張機能のオプション」を開き、プレビューを無効にできることを確認します。
9. `chrome://extensions`など挿入できないページでは、Chrome標準の拡張ポップアップに一覧が表示されます。

## 必要なURL

- プライバシーポリシーURL：https://ikiki.takayaso.com/privacy
- サポートURL：https://ikiki.takayaso.com/support


- サポートメール：`contact@takayaso.com`

## 英語版（English）

商品名と概要は `_locales/en/messages.json` から自動で入ります。英語の画像は `assets/store/en/` にあります。

### Name

ikiki — Back to recent tabs

### Summary

Switch between your five most recently used tabs with previews. Alt+Q on Windows, Option+Q on Mac.

### Description

ikiki is a tab switcher for the five tabs you used most recently in the current Chrome window, listed in order of use.

Press Alt+Q on Windows or Option+Q on macOS to open the list. Keep holding the modifier key and press Q to move through the tabs, then release it to open the selected one. Add Shift to move in reverse.

The list appears in the center of the page, not in a separate window. Each tab shows its title, its favicon, and a small preview captured automatically while you were viewing the page. Previews are on by default, and you can turn them off at any time in the settings. Images are kept only temporarily in your browser and are never sent elsewhere.

- Shows the five most recent tabs in the current window
- Switch quickly with Alt+Q / Option+Q
- Add Shift to move in reverse
- Works with both keyboard and mouse
- Previews are on by default and can be turned off
- All data stays on your device
- Incognito tabs are never captured
