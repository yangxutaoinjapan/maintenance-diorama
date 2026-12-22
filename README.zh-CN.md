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
- **也可以每个服务一栋楼。** 在配置里用 `works` 列出你的服务，页面就从一栋大楼变成一条街：
  每个服务是一处单独的工地，有自己的维护内容、时长和步骤，共用的网络和机房在地下施工。
  还在开发中的服务也能用。见[每个服务一栋楼](#每个服务一栋楼)。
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
| `works` | 可选。每个服务一项，填了以后页面变成一条街，见[下文](#每个服务一栋楼) |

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

![施工街页面：五栋楼、共用的地下管廊和两间机房，下面是时间表](docs/street.png)

配置里有 `works` 时，页面显示一条街：每个服务是一处单独的工地，按自己的步骤施工，模型下方的时间表列出所有服务。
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
| `model` | `"building"`（默认，街上的楼，最多 7 栋）、`"room"`（地下机房，适合数据库和计算，最多 3 间）或 `"network"`（大家共用的地下管廊，1 条） |
| `state` | `"maintenance"`（默认，维护中）或 `"building"`（还在开发中） |
| `from`、`until` | 这个服务自己的起止时间（ISO 8601）。维护中的服务不填时，用页面的 `from` 和 `until` |
| `steps` | 2 到 8 个 `{ name, minutes }`，按顺序排列；`minutes` 是每一步占多少时间。不填时用模型自带的 6 步，名称跟随访客的语言 |
| `step`、`percent` | 直接指定现在是第几步（从 1 开始）、这一步做了百分之几，不再按时间算。没有日期的服务靠它显示进度 |
| `done` | `true`，或者完成的时间 |
| `uses` | 这栋楼用到的机房的 `id`（默认全部）。楼完工以后，要等网络和这些机房也完工才会亮灯 |
| `look`、`color` | 用 7 种楼里的哪一种（0 到 6）和颜色（`#rrggbb`），默认都按顺序分配 |

- **时间到了不会自动算完成。** 到了预计结束时间，楼会停在熄灯的状态，时间表开始显示超时，直到你把它标为完成。
- **维护当天改进度不用重新部署。** 在面板上设置 Worker 变量 `MAINTENANCE_WORKS`，例如 `login=done, db+30m, cpu=4`：
  `login` 完成，`db` 的结束时间推后 30 分钟，`cpu` 到第 4 步。已经打开的页面 5 分钟内会更新。维护结束后请清空这个变量，
  否则下次维护还会生效。
- **开发中的服务。** 所有服务都是 `"building"` 时，没有东西停机，所以页面以 HTTP 200 返回，也不带 `Retry-After`。
  API 和 JSON 请求仍然收到 503。
- **公告板。** 模型上只有每处工地旁边的公告板有字，大小按现实比例。想看清楚，可以点一下楼，按住 Ctrl 滚动、
  双指捏合，或者用 + 和 − 按钮放大。时间表只显示进度，不能拖动。
- **这个页面用不到的配置：** `notice`、`scene`，以及 `copy` 里的 `status`、`eyebrow`、`etaLabel`、`soon`、`left`、`hint`、`timeline`。
  它自己的文字已内置 8 种语言，可以用 `copy.<语言>.street` 修改（键见 `src/street-copy.ts`）。

预览时，`?progress=` 从 0 到 1.2，对应整张时间表；`?season=` 和 `?still=1` 的用法和下面一样。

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
scene/street.js      施工街页面：时间表、缩放、公告板
scene/street/        施工街的 three.js 场景：楼、机房、管廊、公告板
scene/overlay.js     服务图标条、时钟、倒计时、胶片颗粒
src/page.html        页面模板
src/render.ts        渲染页面（Worker 和预览共用）
src/timeline-copy.ts 切换按钮和时间轴的各语言文字
src/schedule.ts      每个服务的时间、步骤和状态
src/street.html      施工街页面模板（文字在 src/street-copy.ts，时间表在 src/street-view.ts）
src/index.ts         Worker
test/                以上部分的测试，用 `npm test` 运行
scripts/configure.mjs  配置 -> dist/config.json 和 wrangler.toml
scripts/preview.mjs    单文件预览
scripts/capture.mjs    渲染 README 图片（由 .github/workflows/capture.yml 运行）
```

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

## 许可证

MIT
