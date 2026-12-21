# VBAってなに？通訳教室（前編）

公開：2026年12月22日（試作版・noindex）、コミット`9098b65`。https://kanae-project.github.io/syomona-games/apps/vba-tsuuyaku/
**一覧・ジミベンのハブには載せていない単体ページ**（ユーザー判断：「一部の人しか見ないので、他ゲームとは別で単体」）。課金・広告・Xシェア・「一覧に戻る」は付けない（案内だけ）。

## 目的
会社でマクロ（VBA）付きのファイルを引き継いで怖がっている事務職の人に、コードを読む前の「VBAは何者か」を「通訳」のたとえで案内する。後編（記録マクロを1行ずつ読む）は前編の反応を見てから。

## 構成（7画面、1ファイル）
0あいさつ／1疑似コマンドプロンプト（dir→copy→わざと間違える）／2年表カード6枚／3マクロの記録＝通訳の議事録（記録→操作3つ→停止→1行ずつ再生）／4通訳の連鎖アニメ（あなた→VBA→Excel→Windows）／5相性（Excel・Word・Outlook・PowerPoint・ファイル・フォルダをタップ、3つ見ると進める）／6○×クイズ4問（ネット由来のマクロ、Web版Excel、Word/Outlookも動かせる、Ctrl+Zで戻せない）

## 事実の裏取り（2026年12月22日、Web検索で確認）
- 1975年Microsoft創業、最初の製品はAltair BASIC：確認済み
- Windows 1.0は1985年11月：確認済み
- Excelは1985年にMac版が先、Windows版は1987年（Excel 2.05）：確認済み（年表に注記）
- ExcelでVBAはExcel 5.0（1993年）：複数の二次資料で一致。**Microsoft一次資料は未確認**
- ネット由来のマクロの既定ブロック：Microsoft公式（learn.microsoft.com「Macros from the internet are blocked by default in Office」）で確認。対象はWindows版のOffice、Mac・モバイル・Webは対象外。2022年から段階展開
- Web版ExcelはVBA非対応：Microsoft公式で確認（ファイルを開くことはでき、マクロは残る）
- 1968年のマウス公開デモ（エンゲルバート）：未検索（確度は高い）
- Ctrl+Zでマクロ実行後に戻せない：「多くの場合」と表現。確度は高いが公式ページは未確認
- コマンドの出力文言（dir・copy・「認識されていません」）：実機との見比べは**ユーザー作業として残り**

## 未対応・次
- 通訳さんの絵（今は🎧の絵文字）。指示文のたたき台は共有ノートの`handover_vba-tsuuyaku.md`。届いたら組み込み→OGP→noindex削除
- iPhone・Android実機での確認
- 後編の案出し（記録マクロの読み方）
- CLAUDE.mdへの掲載・ジミベンのハブへの掲載はしていない（ユーザー確認の上で）
