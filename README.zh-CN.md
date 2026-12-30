# maintenance-diorama

[English](README.md) · [日本語](README.ja.md) · **简体中文**

一个由 Cloudflare Worker 提供的电影感维护页。页面主体是一座卡通渲染的 three.js
微缩模型：雨夜里的一片商务区，一栋 40 层写字楼随着维护时间一层层盖起来。四周像电影画面一样叠加品牌名、实时时钟、
预计恢复时间与倒计时，以及支撑你平台的服务图标。

![从空地到街区完工、四季轮转中盖起来的大楼](docs/tower.gif)

![施工中的完整页面](docs/screenshot.png)

- **从边缘提供，一个变量切换。** Worker 常驻在路由上：`MAINTENANCE=on` 时配置里的
  所有域名都显示维护页（HTTP 503 并带 `Retry-After`），否则请求原样转发到源站。
  在 Cloudflare 面板上几秒即可切换。源站、网关或隧道宕机时页面照常显示。
- **一个配置文件。** 域名、品牌、语言、结束时间、时区和服务图标都写在
  `maintenance.config.json` 里。
- **多语言。** 内置日语、英语、简体中文、繁体中文、韩语、西班牙语、法语、德语；
  按 `Accept-Language` 自动选择，页面内可切换（`?lang=`），也可在配置里自行添加。
- **等得越久，盖得越高。** 从维护开始一层层往上盖，到预计结束时封顶。如果超时，
  就按同样的速度继续完善街区：拆塔吊、铺楼前广场、把其余工地一块块
  变成公园和银杏大道、写字楼首层的餐厅开门、点亮整片街区的灯光。每完成一处就有人来用：进出大堂的上班族、人行道上的行人、
  游乐场里的孩子，下雨下雪时撑起伞。
- **也可以自己盖。** 右上角的切换按钮让访客在「跟随时间」和「自由浏览」之间选择。
  自由浏览时，页脚上方的细线变成时间轴：拖动它或按播放，从空地一路看到封顶，再到街区完工。
- **也可以每个服务一栋楼。** 在配置里用 `works` 列出你的服务，页面就从一栋大楼变成一个广场：
  每个服务是广场边的一栋办公楼，有自己的维护内容、时长和步骤，共用的网络和机房在地下施工。
  还在开发中的服务也能用。见[每个服务一栋楼](#每个服务一栋楼)。
- **还可以当随时能看的状态页。** 给广场配一个自己的网址，它就会每分钟检查一次各个服务通不通，
  也显示你在后台页发的公告。见[状态页](#状态页)。
- **有动感但不喧闹。** 雨、随楼爬升的塔吊、焊接火花、车流和红绿灯，以及四季轮转
  （樱花、夏雨、红叶、雪）。拖动旋转，滚轮缩放。
- **可降级。** 文字是真正的 HTML，没有 WebGL 或 JavaScript 也能阅读；遵循
  `prefers-reduced-motion`；JSON 客户端和非 GET 请求收到 JSON 格式的 503。

## 快速开始

需要 Node.js 22+，以及托管目标域名的 Cloudflare 账号。

```bash
npm ci
cp maintenance.config.example.json maintenance.config.json   # 然后编辑
npm run build && npm run preview    # 用浏览器打开 dist/preview.html
npx wrangler login
npm run off                         # 安装 Worker，流量原样放行
npm run on                          # 所有配置的路由进入维护
npm run off                         # 结束维护
```

## 开启和结束维护

开关是 Worker 变量 `MAINTENANCE`：`on` 显示维护页，其他值（包括未设置）一律原样
放行。

- **面板：** Workers & Pages → 你的 Worker → Settings → Variables and Secrets →
  把 `MAINTENANCE` 设为 `on` 或 `off` → Deploy。几秒内生效，不需要终端。
- **命令行：** `npm run on` / `npm run off`。

生成的 `wrangler.toml` 带有 `keep_vars = true`，所以改完配置后执行
`npm run deploy` 也会保留面板上的开关状态。`npm run remove` 会删除 Worker 及其路由。

Worker 常驻在路由上，所以即使维护关闭，发往这些域名的每个请求也都会经过它，占用
Workers 的请求额度（免费版每天 10 万次）。放行时的 CPU 耗时不到 1 毫秒。如果接近
额度，在面板上把路由的失败模式设为 *fail open*，超额的请求就会直接到达源站。

`maintenance.config.json` 不纳入 Git。想放在别处，用 `MAINTENANCE_CONFIG` 指定：

```bash
MAINTENANCE_CONFIG=../ops/maintenance.config.json npm run on
```

`wrangler.toml` 由 `npm run build` 根据配置生成，请修改配置而不是生成的文件。

## 配置项

| 键 | 含义 |
|---|---|
| `worker.name` | Worker 脚本名 |
| `routes` | `[{ pattern, zone }]`，开关覆盖的 Worker 路由 |
| `passHosts` | 不显示维护页、直接放行的域名（例如受访问控制保护的管理后台） |
| `from` | 可选的开始时间（ISO 8601，UTC），大楼从 `from` 盖到 `until`。不填时，每位访客从第一次打开页面开始算，但最晚从 `until` 前 1 小时算起，所以临近结束才打开的访客会看到盖到一半的楼 |
| `until` | 预计结束时间（ISO 8601，UTC），用于倒计时、`Retry-After` 和封顶时间 |
| `timeZone` | `{ id, label }`，例如 `{ "id": "Asia/Tokyo", "label": "JST" }` |
| `defaultLanguage` | 访客语言不在配置中时使用的语言 |
| `sites` | `[{ hosts, brand }]`，每个域名显示的品牌（支持 `*.example.com`） |
| `copy` | 每种语言的文案：`label`、`title`、`status`、`eyebrow`、`headline`（`\n` 换行）、`body`、`etaLabel`（`{tz}`）、`soon`、`left`、`services`、`hint`。可选的 `timeline` 用来改切换按钮和时间轴上的文字（`clock`、`free`、`cue`、`start`、`low`、`mid`、`high`、`topped`、`done`、`amen`（6 个名称）等，见 `src/timeline-copy.ts`）；上面 8 种语言已内置 |
| `notice` | 街角告示牌的文字：`title`、`subject`、`lines`、`eta`、`etaUnknown`、`owner`、`site`，`{brand}` 和 `{end}` 会被替换。`address` 是 1.x 电线杆上的地址牌，2.0 不再显示（保留着也没关系） |
| `services` | `[{ icon, name }]`，`icon` 是 [Simple Icons](https://simpleicons.org) 的 slug |
| `scene` | 可选。`mode`：访客打开时的模式，`"clock"`（默认，按维护时间盖）或 `"free"`（访客自己拖时间轴）。`switch`：是否在右上角显示切换按钮（默认 `true`；`false` 则所有人固定在 `mode`） |
| `works` | 可选。每个服务一项，填了以后页面变成一个广场，见[下文](#每个服务一栋楼) |
| `platform` | 可选，要和 `works` 一起用。给广场配一个随时能看的网址，见[状态页](#状态页) |

添加语言：在 `copy` 里以 BCP 47 标签（如 `pt-BR`、`it`）为键新增一项即可。日期对
ja、zh、ko、en 使用内置格式，其他语言使用 `Intl.DateTimeFormat`。

模型是日本商务区里的一处工地，所以告示牌默认保持日文；修改 `notice` 即可换成你自己的内容。

预计结束时间也可以通过 Worker 变量 `MAINTENANCE_UNTIL` 覆盖，开始时间用 `MAINTENANCE_FROM`。

## 跟随时间和自由浏览

访客用右上角的按钮自己选模式；配置只决定打开时是哪一种（`scene.mode`），以及要不要显示按钮（`scene.switch`）。
访客的选择在这次浏览里会记住，页面每 5 分钟自动刷新也不会丢。

- **跟随时间：** 按维护时间盖楼，和上面描述的一样。
- **自由浏览：** 页脚上方的细线变成时间轴，左端是着工，中间的标记是封顶，右端是全部完工；右下角用大字显示现在几层，或正在完成哪一处配套。可以拖动、用方向键（盖楼时一次一层，封顶后一次一处），或按播放用大约 1 分钟看完整个过程。切换过来时从按时间算出的位置开始，楼不会突然变样。访客第一次碰它之前，播放头会轻轻晃动，线上有一道光扫过，提示这里可以拖。

时钟、预计恢复时间、倒计时和告示牌在两种模式下都按真实时间显示。不支持 WebGL 时不显示切换按钮和时间轴。

## 每个服务一栋楼

![广场页面：五栋办公楼和一座商场围着喷泉，地下是管廊和两间机房，左边用文字写明所有服务的状态](docs/street.png)

配置里有 `works` 时，页面显示一个有喷泉的广场：每个服务是一栋办公楼，按自己的步骤施工，页面最下面一行里也有它。
这一行一次显示一个服务的 LOGO、状态和时间，点「全部」展开所有服务；旁边是 `services` 里的 LOGO，一个接一个亮起。点楼、点列表或点公告板，镜头都会走过去，公告板放大弹出。

大标题总是写当前的真实状态：全部正常、哪个服务在维护和到几点、哪个服务出了故障。画面也一样：广场是一座放在深色摄影棚里的建筑模型，主灯亮着表示没有问题；
维护或故障时主灯调暗，模型上下雨。施工的楼有黄黑条纹、警示灯、路锥和标志牌，故障的楼整栋熄灯，拉起红白警戒带。

没有服务的位置是商场。喷泉暖白表示一切正常，橙色表示在施工，红色表示超时或故障。
`maintenance.street.example.json` 是一份完整的例子，里面有 8 个虚构的服务：

```bash
MAINTENANCE_CONFIG=maintenance.street.example.json npm run build && npm run preview
```

```json
"works": [
  { "id": "network", "model": "network", "name": "网络", "content": "更换主干线缆",
    "from": "2026-10-01T00:45:00+09:00", "until": "2026-10-01T03:00:00+09:00" },
  { "id": "db", "model": "room", "name": "数据库", "content": "升级存储版本" },
  { "id": "orders", "name": { "zh": "订单支付", "en": "Orders" }, "content": "切换到新的支付通道",
    "uses": ["db"], "steps": [{ "name": "暂停下单", "minutes": 15 }, { "name": "切换通道", "minutes": 60 }] },
  { "id": "support", "state": "building", "name": "后台客服", "content": "第一版开发中", "step": 3 }
]
```

| 键 | 含义 |
|---|---|
| `id` | 必填。字母、数字、`-` 和 `_` |
| `name`、`content` | 服务名和施工内容，也就是公告板上的两行字。可以写一段文字，也可以每种语言各写一段。`name` 必填 |
| `model` | `"building"`（默认，广场边的楼，最多 10 栋）、`"room"`（地下机房，适合数据库和计算，最多 3 间）或 `"network"`（大家共用的地下管廊，1 条） |
| `state` | `"maintenance"`（默认，维护中）或 `"building"`（还在开发中） |
| `from`、`until` | 这个服务自己的起止时间（ISO 8601）。维护中的服务不填时，用页面的 `from` 和 `until` |
| `steps` | 2 到 8 个 `{ name, minutes }`，按顺序排列；`minutes` 是每一步占多少时间。不填时用模型自带的 6 步，名称跟随访客的语言 |
| `step`、`percent` | 直接指定现在是第几步（从 1 开始）、这一步做了百分之几，不再按时间算。没有日期的服务靠它显示进度 |
| `done` | `true`，或者完成的时间 |
| `uses` | 这栋楼用到的机房的 `id`（默认全部）。楼完工以后，要等网络和这些机房也完工才会亮灯 |
| `links` | 和它有关联的其他楼的 `id`。有关联又挨着的两栋楼之间会有一座玻璃桥，两边都正常时亮灯。楼按配置里的顺序排列 |
| `logo` | 服务的 LOGO：放在配置文件旁边的图片，例如 `"logos/login.svg"`（`.svg`、`.png`、`.webp` 或 `.jpg`，最大 100 KB）。它直接放在深色画面上，透明底的 SVG 最好看；带底色的图片会自动羽化边缘。图片打包在 Worker 里，平台停机时也能显示 |
| `ground` | LOGO 印在浅色公告板上时的底色，`#rrggbb`（默认 `#243b6b`） |
| `icon` | 没有 `logo` 时用：[Simple Icons](https://simpleicons.org) 的 slug，或者 `network`、`database`、`compute`。两个都不填时，地下的服务用 N、D、C，楼用名字的首字母 |
| `url` | 服务自己的网址。从这个服务[转过来的访客](#把访客转到这个页面)恢复后会回到这里 |
| `check` | 每分钟访问一次的检查地址，见[状态页](#状态页) |
| `look`、`color` | 用 7 种办公楼造型里的哪一种（0 到 6，默认按顺序），以及楼脚下那圈光的颜色（`#rrggbb`，默认所有楼都是同一种暖色） |

- **时间到了不会自动算完成。** 到了预计结束时间，楼会停在熄灯的状态，页面开始显示超时，直到你把它标为完成。
- **维护当天改进度不用重新部署。** 在面板上设置 Worker 变量 `MAINTENANCE_WORKS`，例如 `login=done, db+30m, cpu=4`：
  `login` 完成，`db` 的结束时间推后 30 分钟，`cpu` 到第 4 步。已经打开的页面 5 分钟内会更新。维护结束后请清空这个变量，
  否则下次维护还会生效。
- **开发中的服务。** 所有服务都是 `"building"` 时，没有东西停机，所以页面以 HTTP 200 返回，也不带 `Retry-After`。
  API 和 JSON 请求仍然收到 503。
- **公告板。** 模型上只有每处工地旁边的公告板有字，大小按现实比例。右上角的「全部公告」用文字列出所有内容。
- **配置里的标题**（`copy.<语言>.headline`）只在维护已开启、但这一刻没有任何服务在施工时显示。
- **这个页面用不到的配置：** `notice`、`scene`，以及 `copy` 里的 `status`、`eyebrow`、`etaLabel`、`soon`、`left`、`hint`、`timeline`。
  它自己的文字已内置 8 种语言，可以用 `copy.<语言>.street` 修改（键见 `src/street-copy.ts`）。

预览时，`?progress=` 从 0 到 1.2，对应整段计划时间；`?season=` 和 `?still=1` 的用法和下面一样。

## 状态页

写了 `platform` 以后，同一个 Worker 还会在一个独立的网址上随时提供这个页面。它跑在 Cloudflare 上，不在你的平台里面，
所以平台整个停了它还在。其他域名上的维护开关和以前一样用，打开时也会显示同样的公告。

```json
"platform": {
  "host": "status.example.com",
  "kv": "0f2ac74b498b48028cb68387c421e279",
  "access": { "team": "your-team", "aud": "Audience 标签的 64 个字符" }
},
"works": [
  { "id": "login", "name": "登录", "check": "https://login.example.com/healthz", "links": ["orders"] },
  { "id": "orders", "name": "订单支付", "check": "https://api.example.com/healthz" }
]
```

| 键 | 含义 |
|---|---|
| `platform.host` | 网址。它所在的域名要在你的 Cloudflare 账号里。部署时会自动建好 DNS 记录和证书；如果这个名字已经有 CNAME 记录，要先删掉 |
| `platform.kv` | 存公告和检查结果的 KV 命名空间的 id。不填时页面只知道配置里写的内容 |
| `platform.redirect` | `true`：维护开启时，把其他域名的访客转到这个网址，见[下文](#把访客转到这个页面)（默认在原地显示页面） |
| `platform.access` | 挡在后台页前面的 Cloudflare Access，`team` 是 `.cloudflareaccess.com` 前面那一段。不填时 `/admin` 谁都进不去 |

**只需要设置一次：**

1. 运行 `npx wrangler kv namespace create STATUS`，把它显示的 id 填进 `platform.kv`。
2. 在 Cloudflare 面板打开 Zero Trust > Access controls > Applications，添加一个 self-hosted 应用，域名填状态页的网址，
   路径填 `admin`，再加一条只允许你自己邮箱的策略。
3. 编辑这个应用，把 Additional settings 下面的 Application Audience (AUD) 标签填进 `platform.access.aud`，团队名填进 `platform.access.team`。
4. 运行 `npm run off` 或 `npm run on`，现在是哪个状态就用哪个。

**检查。** 定时任务每分钟访问一次每个 `check` 地址，10 秒内返回 200 到 399 就算正常。连续三次不通，那栋楼熄灯，
页面写明从什么时候开始；通一次就恢复。服务正在维护，或者维护开关打开时，不通不算故障。没写 `check` 的服务显示「没有故障报告」，
不显示「运行正常」。KV 的改动最多要一分钟才能到处生效，所以实际可能再晚一两分钟。

**公告。** 打开状态页网址下的 `/admin`。维护预告会马上写上公告板，到时间自动开工。做完以后回来点「维护完成」，时间到了不会自己算完成。
故障说明一发布就熄灯，直到你点「故障已恢复」。文字按你写的原样显示，只有一种语言。结束的公告保留 60 天。
用了 `platform` 以后，`from`、`until` 和 `MAINTENANCE_WORKS` 只在维护开关打开时生效。

**给平台自己的页面用。** 任何网站都可以读 `GET https://<网址>/__maintenance/status.json`，用 `?lang=` 选语言：

```json
{ "platform": "Example Cloud", "status": "maintenance", "updated": "2026-10-01T01:30:00.000Z",
  "services": [
    { "id": "login", "name": "Sign-in", "status": "ok", "checked": true },
    { "id": "orders", "name": "Orders", "status": "maintenance", "checked": true, "text": "Moving to a new payment channel",
      "from": "2026-10-01T01:00:00.000Z", "until": "2026-10-01T03:00:00.000Z", "overdue": false,
      "step": { "name": "Scaffold up", "number": 2, "of": 6 } } ] }
```

服务的 `status` 是 `ok`、`planned`、`maintenance`、`building` 或 `down`；平台的是 `ok`、`maintenance`、`building`、`down`，
读不到存储时是 `unknown`。

**免费额度。** 检查每天运行 1,440 次，KV 只在有变化时写，另外每半小时写一次。KV 免费版每天可以写 1,000 次、读 100,000 次。

### 把访客转到这个页面

所有公告可以集中在一个网址。`https://<host>/?from=login` 会直接走到 `login` 那栋楼，弹出它的公告板。服务恢复后，页面过 6 秒带访客回到
它的 `url`。只有页面亲眼看到服务停过又恢复才会这样做，5 分钟内最多一次，而且回去的网址只取配置，不从链接里读。`from` 认不出来时显示整个广场。

- **由这个 Worker 转：** 把 `platform.redirect` 设为 `true`，并给每个服务填 `url`。维护开启时，打开 `login.example.com` 的访客会收到 302，转到
  `/?from=login`。接口和 JSON 请求仍然收到 503 和 `Retry-After`，程序不会误以为服务正常。
- **由别处转：** 让服务自己的维护开关对页面访问返回同样的 302。

`npm run preview -- <platform.host> <语言>` 可以预览它平时的样子。后面加 `soon`、`work` 或 `down`，可以看有预告、维护中、出故障的样子
（内容是假的，写到 `dist/preview-<day>.html`）。

## 预览

`npm run preview -- <域名> <语言>` 按指定域名和语言渲染。在预览或线上页面加
`?season=spring|summer|autumn|winter` 指定季节，加 `?mode=clock|free` 指定打开时的模式，加 `?still=1` 停止自动旋转，加 `?progress=0.5`
查看某个施工阶段（0 到 1 是盖楼，1 到 2 是超时后的配套）。预览本身按“2 小时 18 分钟前开始的
8 小时维护”来画，所以不加 `?progress` 时大楼盖到不到三分之一。

| `progress` | 看到的内容 |
|---|---|
| `0` | 开工：整个街区和楼前那块地都是围挡里的工地，有挖掘机、打桩机、两台塔吊和工地办公室；马路对面是写字楼 |
| `0.5` | 20 层：顶部是安全网里的钢结构，下面是装好玻璃幕墙、亮起灯的楼层；场地里堆着钢材、钢筋和幕墙单元 |
| `1` | 封顶：玻璃灯笼般的楼顶、航空障碍灯、“祝 上棟”横幅和塔吊上的旗子 |
| `1` 到 `1.17` | 人行道上开始有人走动；塔吊、正面围挡和工地办公室拆除，铺好带水池、雨棚和名牌石的楼前广场，上班族进出大堂；大楼首层其他几面的餐厅开门，地下通道亮灯 |
| `1.17` 到 `1.83` | 其余工地一块一块交接：樱花草坪、儿童游乐场、日式庭园、银杏步道，每处都有人来逛。最后一处完成时，楼前那块地变成带车站出入口的 4 列银杏大道，左侧街道改成步行街，两边写字楼首层的餐厅开门 |
| `2` | 全部完工，整片街区的灯光亮起 |

## 目录结构

```
scene/diorama.js     入口：根据维护时间算出施工进度，启动场景
scene/tower.js       three.js 场景本体：街区、大楼、超时后的配套、四季
scene/district.js    大楼周围的商务区和地下车站
scene/works.js       工地：堆场、机械、围挡、道路施工
scene/dining.js      开在写字楼首层的餐厅和便利店
scene/timeline.js    自由浏览的时间轴
scene/street.js      广场页面：底部小条、公告板、缩放、转过来的访客、每分钟取一次新状态
scene/street/        广场的 three.js 场景：办公楼、商场、连接桥、机房、管廊、公告板、四周的摄影棚
scene/rail.js        广场页面底部那一排 `services` 的 LOGO
scene/overlay.js     服务图标条、时钟、倒计时、胶片颗粒
src/page.html        页面模板
src/render.ts        渲染页面（Worker 和预览共用）
src/timeline-copy.ts 切换按钮和时间轴的各语言文字
src/schedule.ts      每个服务的时间、步骤和状态
src/street.html      广场页面模板（文字在 src/street-copy.ts，标题、小条、公告板和公告在 src/street-view.ts）
src/status.ts        状态接口返回的内容
src/checks.ts        每分钟一次的检查
src/store.ts         存在 KV 里的公告和检查结果
src/admin.ts、.html  后台页（文字在 src/admin-copy.ts，登录校验在 src/access.ts）
src/index.ts         Worker
test/                以上部分的测试，用 `npm test` 运行
scripts/configure.mjs  配置 -> dist/config.json 和 wrangler.toml
scripts/logos.mjs      每个服务的 LOGO
scripts/fonts.mjs      广场页面的字体
scripts/preview.mjs    单文件预览
scripts/capture.mjs    渲染 README 图片（由 .github/workflows/capture.yml 运行）
```

## 3.2 的变化

- 广场看起来像一座真的建筑模型：石材、金属、玻璃和涂料各自按真实的方式受光，光只有一个方向，阴影柔和，抛光台面映出模型。卡通上色和黑色描边去掉了。
- 模型背后的城市和云换成了深色摄影棚。
- `services` 的 LOGO 回到页面底部，一个接一个亮起。
- 页面底部不再有底板和按钮的样子：只有一条细线，文字和 LOGO 直接落在画面上。
- 用自己的字体 LINE Seed JP。它作为静态文件和 Worker 一起部署，不向其他网站请求；浏览器只下载用得到的部分，这些请求不占 Workers 的免费额度。中文和韩文页面只用它的字母和数字。生成的 `wrangler.toml` 多了一段 `[assets]`，依赖里多了 `@fontsource/line-seed-jp`。
- 楼不再各有各的颜色，颜色只留给需要注意的事。仍然可以用 `color` 指定。
- 3.1 的配置不用改。大楼页面没有变化。
- 场景更重了：手机大小的画面，每帧时间多约六成（没有显卡时测得）。跟不上的设备和以前一样自动降低清晰度。

## 3.1 的变化

- 广场的首屏一眼就能看清状态：标题跟着真实状态变，每种状态有自己的标记，没事是晴天，有事下雨。
- 一排图标换成一条低矮的小条，一次显示一个服务，点开才展开全部。服务用自己的 `logo`；3.0 的线条图标去掉了，旧名字仍可以填（显示首字母）。
- 公告板从模型里放大弹出来看。
- 施工的楼和故障的楼各有一套警示设施。
- 模型背后换成夜里的城市和流动的云，不再是单调的渐变。
- 新的键：服务的 `logo`、`ground`、`url`，`platform.redirect`，以及 `?from=<id>`。
- 3.0 的配置不用改。`copy.<语言>.street` 有新的键；`read`、`calmTitle`、`soonTitle`、`soonText`、`workTitle`、`workText` 不再使用。

## 3.0 的变化

- 2.5 的街变成了广场：7 种造型的办公楼围着喷泉，楼后面是连着的后楼和过道，没有服务的位置是商场，有关联的服务之间有连接桥，
  材质、灯光和湿路面也细致了很多。
- 一排轮流跳动的图标代替了时间表。楼和图标都能选中服务，公告收在「全部公告」里。
- 新增可选配置 `platform`：独立网址的状态页、每分钟一次的检查、发公告的后台页和状态接口。
- 服务新增 `links`、`icon`、`check` 三个键，楼最多 10 栋。
- 2.x 的配置不用改。不写 `works` 时还是那栋大楼。`copy.<语言>.street` 里的 `hint` 不再使用。

## 2.5 的变化

- 新增可选配置 `works`：每个服务一栋楼，排在同一条街上，网络管廊和机房在地下。每个服务有自己的内容、时长、步骤、公告板和时间表里的一行。开发中的服务也能用。
- 新增 Worker 变量 `MAINTENANCE_WORKS`，不用部署就能把单个服务标为完成、改结束时间或改步骤。
- 不写 `works` 时，页面还是 2.4 的大楼，没有变化。
- `npm test` 运行新增的测试，不需要安装任何依赖。

## 2.4 的变化

- 盖楼期间，四条马路围着的整个街区和楼前那块地都是工地：先挖土打桩，再堆钢材、钢筋和幕墙单元，最后换成石材和待种的树。周围不再有低矮建筑。封顶以后周围才一块一块变样，没完成的部分仍用围挡围着。
- 49 家低矮小店去掉了，改为 35 家餐饮和 4 家便利店，封顶后开在大楼和周边写字楼的首层。
- 红砖美术馆换成现代美术馆，工地办公室也更像工地办公室。
- 超时后仍然是 6 步，时间轴、文字和已有配置都不用改。负担和 2.3 差不多：绘制次数多 2% 到 4%，三角面最多多 8%。

## 2.3 的变化

- 街区扩展成参考丸之内的商务区：完整的路网、7 栋退在统一 31 米裙楼后面的高楼、音乐厅、红砖美术馆，以及从模型切面能看到的地下车站。新大楼仍是最高的一栋。转动视角时，挡在工地前面的高楼会降到裙楼高度。
- 旧房子换成 49 家餐厅、咖啡店和便利店，改成公园之前一直在营业。招牌不使用真实品牌。
- 超时后还会打开车站出入口、银杏大道和步行街，最后点亮整片街区。仍然是 6 步，时间轴、文字和已有配置都不用改。
- 场景更重了：绘制次数多约两成，三角面多八到九成。

## 2.2 的变化

- 新增自由浏览模式：访客在右上角切换「跟随时间」和「自由浏览」，拖动时间轴（或按播放）自己把大楼和街区盖起来。
- 新增可选配置 `scene`（`mode`、`switch`）和预览参数 `?mode=clock|free`。2.1 的配置照常可用，默认是跟随时间。

## 2.1 的变化

- 大楼从大堂往上整体换成玻璃幕墙：通透的玻璃、深色层间玻璃、细竖框和竖向装饰条，整面楼身连成一片的天空倒影会随视角滑动。
- 超过预计结束时间后，完工的街区和每座新开的公园里会陆续出现走动的人。

## 2.0 的变化

- 1.x 的雨夜街角换成了整个街区，以及一栋随维护时间盖起来的 40 层大楼；超时后继续完善周边。
- 新增可选的开始时间：配置里的 `from`，或 Worker 变量 `MAINTENANCE_FROM`。不填时，每位访客从第一次打开页面开始算（最晚从 `until` 前 1 小时算起）。
- 预览新增 `?progress=0..2`。
- 不再显示 `notice.address`，1.x 的配置照常可用。

## 致谢

- [three.js](https://threejs.org)（MIT）
- 品牌图标来自 [Simple Icons](https://simpleicons.org)（CC0）。各标志为其所有者的
  商标，请只展示你实际使用的服务。
- 字体 [LINE Seed JP](https://seed.line.me/index_jp.html)（SIL Open Font License 1.1），来自 [Fontsource](https://fontsource.org)

## 许可证

MIT
