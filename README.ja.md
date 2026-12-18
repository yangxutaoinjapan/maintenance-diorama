# maintenance-diorama

[English](README.md) · **日本語** · [简体中文](README.zh-CN.md)

Cloudflare Worker で配信する、映画のワンシーンのようなメンテナンスページです。
雨の夜の街区で、メンテナンスの進みに合わせて 40 階建てのオフィスビルが
建ち上がっていく様子をトゥーン調の three.js ジオラマで描き、
ブランド名、現在時刻、終了予定とカウントダウン、そして基盤を支えるサービスの
アイコンを重ねて表示します。

![四季をめぐるジオラマ](docs/seasons.gif)

![ページ全体](docs/screenshot.png)

- **エッジから配信、切り替えは変数ひとつ。** Worker はルートに常駐し、
  `MAINTENANCE=on` のときだけ設定したすべてのホストがメンテナンス表示（HTTP 503
  と `Retry-After`）になります。それ以外はリクエストをそのままオリジンへ通します。
  Cloudflare のダッシュボードから数秒で切り替えられ、オリジンやゲートウェイ、
  トンネルが止まっていても表示されます。
- **設定ファイルひとつ。** ホスト名、ブランド、言語、終了予定、タイムゾーン、
  サービスアイコンはすべて `maintenance.config.json` に書きます。
- **多言語対応。** 日本語、英語、簡体字・繁体字中国語、韓国語、スペイン語、
  フランス語、ドイツ語を同梱。`Accept-Language` で自動選択し、ページ内の
  メニュー（`?lang=`）で切り替えられます。言語は設定で追加できます。
- **待つほど高くなる。** 開始からビルが 1 フロアずつ伸び、終了予定で上棟します。
  延長になると同じ速さで街区の仕上げが進みます。クレーンの解体、ビル前の広場、
  周りの古い家々の公園化、そして外観のライトアップ。
- **静かに動く。** 雨、ビルとともに伸びるタワークレーン、溶接の火花、車と信号、
  そして四季（桜、夏の雨、紅葉、雪）。
  ドラッグで回転、スクロールで拡大。
- **壊れにくい。** 文章は本物の HTML なので、WebGL や JavaScript がなくても
  読めます。`prefers-reduced-motion` に従い、JSON クライアントや GET 以外の
  リクエストには JSON の 503 を返します。

## はじめかた

Node.js 22 以上と、対象ゾーンを持つ Cloudflare アカウントが必要です。

```bash
npm ci
cp maintenance.config.example.json maintenance.config.json   # 編集する
npm run build && npm run preview    # dist/preview.html をブラウザで開く
npx wrangler login
npm run off                         # Worker を設置（トラフィックは素通し）
npm run on                          # 設定したルートすべてでメンテナンス開始
npm run off                         # メンテナンス終了
```

## メンテナンスの開始と終了

切り替えは Worker 変数 `MAINTENANCE` です。`on` でページを表示し、それ以外
（未設定を含む）ではすべてのリクエストをそのまま通します。

- **ダッシュボード：** Workers & Pages → 対象の Worker → Settings → Variables and
  Secrets → `MAINTENANCE` を `on` または `off` に → Deploy。数秒で反映され、
  ターミナルは要りません。
- **CLI：** `npm run on` / `npm run off`。

生成される `wrangler.toml` は `keep_vars = true` なので、設定を編集したあとの
`npm run deploy` でもダッシュボードの状態はそのまま残ります。`npm run remove`
で Worker とルートを削除します。

Worker はルートに常駐するため、メンテナンスが off のときも対象ホストへの
リクエストはすべて Worker を通り、Workers のリクエスト枠（Free プランは 1 日
10 万件）を消費します。素通しの CPU 時間は 1 ミリ秒未満です。枠に近い場合は、
ダッシュボードでルートの失敗時動作を *fail open* にしておくと、上限を超えた
リクエストはオリジンへ直接届きます。

`maintenance.config.json` は Git の管理対象外です。別の場所に置く場合は
`MAINTENANCE_CONFIG` で指定します。

```bash
MAINTENANCE_CONFIG=../ops/maintenance.config.json npm run on
```

`wrangler.toml` は `npm run build` が設定から生成します。生成物ではなく設定を
編集してください。

## 設定項目

| キー | 内容 |
|---|---|
| `worker.name` | Worker のスクリプト名 |
| `routes` | `[{ pattern, zone }]`。切り替えの対象になる Worker ルート |
| `passHosts` | メンテナンス表示を通さないホスト（アクセス制御付きの管理画面など） |
| `from` | 開始時刻（任意、ISO 8601, UTC）。ビルは `from` から `until` にかけて建ちます。省略すると訪問者ごとに初めて開いた時刻から数えます |
| `until` | 終了予定（ISO 8601, UTC）。カウントダウン、`Retry-After`、上棟のタイミングに使います |
| `timeZone` | `{ id, label }`。例：`{ "id": "Asia/Tokyo", "label": "JST" }` |
| `defaultLanguage` | 訪問者の言語が設定にないときの言語 |
| `sites` | `[{ hosts, brand }]`。ホストごとのブランド名（`*.example.com` 可） |
| `copy` | 言語ごとの文言：`label`、`title`、`status`、`eyebrow`、`headline`（`\n` で改行）、`body`、`etaLabel`（`{tz}`）、`soon`、`left`、`services`、`hint` |
| `notice` | ジオラマ内の告示板の文言。`{brand}` と `{end}` が置き換わります。`address` は電柱の住所表示 |
| `services` | `[{ icon, name }]`。`icon` は [Simple Icons](https://simpleicons.org) のスラッグ |

言語を追加するには、BCP 47 のタグ（`pt-BR`、`it` など）をキーにして `copy` に
項目を足します。日付は ja・zh・ko・en は専用の書式、それ以外は
`Intl.DateTimeFormat` で表示します。

ジオラマの告示板は日本の街角なので日本語のままにしています。`notice` を書き換えれば
自由に変えられます。

終了予定は Worker 変数 `MAINTENANCE_UNTIL`、開始時刻は `MAINTENANCE_FROM` でも上書きできます。

## プレビュー

`npm run preview -- <ホスト> <言語>` で、ホストと言語を指定して描画します。
プレビューでも本番でも、`?season=spring|summer|autumn|winter` で季節を、
`?still=1` で自動回転の停止、`?progress=0.5` で工事の段階（0〜1 がビル、1〜2 が延長後の仕上げ）を指定できます。

## クレジット

- [three.js](https://threejs.org)（MIT）
- ブランドアイコンは [Simple Icons](https://simpleicons.org)（CC0）。ロゴは各社の
  商標です。実際に使っているサービスだけを表示してください。

## ライセンス

MIT
