// Words for the square (one building for each service), built in for the
// languages the example config ships. Any of them can be overridden per language
// with copy.<lang>.street in the config; other languages fall back to English.
import type { Model } from "./schedule.ts";

// "|" marks where a line may break in languages without spaces: each piece stays whole.
export interface StreetCopy {
  notice: string; // heading of a notice board: work going on
  headSoon: string; // ... work that is planned
  fault: string; // ... an outage
  headOk: string; // ... nothing to report
  headBack: string; // ... back again
  working: string; // "{n}" services
  finished: string;
  waiting: string;
  sep: string; // between those three, and between names
  starts: string; // "{t}": the time work starts
  left: string; // "{d}": a duration
  over: string;
  early: string;
  waitsFor: string; // "{x}": names of services
  done: string;
  live: string; // done, for a service that was being built
  idle: string; // not started, no time given
  step: string; // "{k}" of "{n}"
  day: string; hour: string; minute: string;
  ok: string; // its check answers
  quiet: string; // it has no check: nobody has reported a fault
  down: string; // "{d}": for how long
  downText: string; // a fault nobody has written about yet
  // one word for each state, beside its mark; the short ones are for the list of all services
  isOk: string; isWait: string; isRun: string; isRunShort: string; isLate: string; isDown: string; isDownShort: string; isBuilt: string;
  // the headline, and the heading of a board: always what is true now
  okAll: string; // "{n}" services
  okOne: string; // "{x}": the service
  calmText: string;
  soonLine: string; // "{t}", "{x}"
  soonOne: string; // "{x}"
  workOne: string;
  workMany: string; // "{n}"
  workEnd: string; // "{t}"
  workLate: string;
  downTitle: string; // "{x}"
  downMany: string; // "{n}"
  downSince: string; // "{t}"
  downRest: string; // "{n}": the services that are fine
  buildTitle: string;
  buildOne: string; // "{x}"
  doneTitle: string; // "{x}": finished, while the platform as a whole is still closed
  backTitle: string; // "{x}"
  backText: string;
  unknownTitle: string; // the store cannot be read
  unknownText: string;
  // the line that rolls along with the logo, and the rows of a board
  ends: string; // "{t}", "{d}"
  window: string; // "{a}", "{b}"
  since: string; // "{t}"
  about: string; // "{t}": a time that is an estimate
  remain: string; // "{d}"
  ago: string; // "{d}"
  rowEnd: string; rowWindow: string; rowSteps: string; rowSince: string; rowState: string;
  repairing: string;
  autoBack: string; // "{x}": for a visitor that service has sent here
  open: string; // "{x}"
  others: string;
  outage: string; // "{d}": an outage in the list of past notices
  notices: string; // the list of all notices
  none: string;
  past: string;
  close: string;
  all: string; // back to the whole square
  every: string; // opens the list of all services
  zoomIn: string; zoomOut: string;
  table: string; // accessible name of that list
}

export const STREET_COPY: Record<string, StreetCopy> = {
  ja: {
    notice: "工事のお知らせ", headSoon: "工事の予告", fault: "障害のお知らせ", headOk: "運転状況", headBack: "再開のお知らせ", working: "{n} 件が工事中", finished: "{n} 件が完了", waiting: "{n} 件が開始前", sep: "、", starts: "{t} 開始",
    left: "残り {d}", over: "{d} 超過", early: "{d} 早く完了", waitsFor: "{x} 待ち", done: "完了", live: "公開中", idle: "開始前", step: "{n} 工程中 {k} 番目", day: "{n} 日", hour: "{n} 時間", minute: "{n} 分",
    ok: "正常に動いています", quiet: "障害の報告はありません", down: "停止中（{d}）", downText: "現在つながりません。復旧するとこのページも自動で変わります。", isOk: "正常", isWait: "予定あり", isRun: "メンテナンス中", isRunShort: "メンテ中", isLate: "延長中",
    isDown: "障害発生中", isDownShort: "障害中", isBuilt: "建設中", okAll: "{n} 件すべて|正常に稼働中です", okOne: "{x} は|正常に稼働中です", calmText: "予定されている|メンテナンスはありません。", soonLine: "{t} から {x} の|メンテナンスを予定しています。",
    soonOne: "{x} の|メンテナンス予定", workOne: "{x} は|メンテナンス中です", workMany: "{n} 件のサービスが|メンテナンス中です", workEnd: "{t} ごろ終わる予定です。", workLate: "予定より長引いています。", downTitle: "{x} に|障害が|発生しています",
    downMany: "{n} 件のサービスに|障害が|発生しています", downSince: "{t} から|つながりにくくなっています。", downRest: "ほかの {n} 件は使えます。", buildTitle: "建設中です", buildOne: "{x} は|建設中です", doneTitle: "{x} の|作業は完了しました",
    backTitle: "{x} は|再開しました", backText: "メンテナンスは終わりました。いつもどおり使えます。", unknownTitle: "最新の状態を読み込めません", unknownText: "しばらくしてから、もう一度開いてください。", ends: "{t} ごろ終了（あと {d}）", window: "{a} から {b} まで",
    since: "{t} から", about: "{t} ごろ", remain: "あと {d}", ago: "{d}経過", rowEnd: "再開予定", rowWindow: "期間", rowSteps: "進み具合", rowSince: "発生", rowState: "状況", repairing: "復旧作業中",
    autoBack: "再開すると、自動で {x} に戻ります。", open: "{x} を開く", others: "ほかのサービスの状態を見る", outage: "つながりにくい状態が {d} 続き、復旧しました", notices: "お知らせ一覧", none: "いまお知らせはありません。", past: "これまでのお知らせ", close: "閉じる",
    all: "広場全体を見る", every: "すべて", zoomIn: "拡大", zoomOut: "縮小", table: "各サービス",
  },
  en: {
    notice: "Notice of works", headSoon: "Planned works", fault: "Fault notice", headOk: "Service status", headBack: "Back in service", working: "{n} in progress", finished: "{n} finished",
    waiting: "{n} not started yet", sep: ", ", starts: "Starts {t}", left: "{d} left", over: "{d} over", early: "{d} early", waitsFor: "Waiting for {x}", done: "Finished", live: "Live",
    idle: "Not started", step: "Step {k} of {n}", day: "{n} d", hour: "{n} h", minute: "{n} min", ok: "Working", quiet: "No faults reported", down: "Out of order for {d}",
    downText: "It does not answer at the moment. This page changes by itself once it is back.", isOk: "Normal", isWait: "Planned", isRun: "Under maintenance", isRunShort: "Maintenance",
    isLate: "Overrunning", isDown: "Out of order", isDownShort: "Outage", isBuilt: "Being built", okAll: "All {n} services are |running normally", okOne: "{x} is |running normally",
    calmText: "No maintenance is planned.", soonLine: "Maintenance of {x} is planned from {t}.", soonOne: "{x}: planned maintenance", workOne: "{x} is |under maintenance",
    workMany: "{n} services are |under maintenance", workEnd: "It should be over by about {t}.", workLate: "It is taking longer than planned.", downTitle: "{x} is |out of order",
    downMany: "{n} services are |out of order", downSince: "Not reachable since {t}.", downRest: "Other services available: {n}.", buildTitle: "Under construction",
    buildOne: "{x} is being built", doneTitle: "The work on {x} is finished", backTitle: "{x} is back", backText: "The maintenance is over. Everything works as usual.",
    unknownTitle: "The latest status cannot be read", unknownText: "Please open this page again in a moment.", ends: "Until about {t} ({d} left)", window: "{a} to {b}", since: "Since {t}",
    about: "about {t}", remain: "{d} left", ago: "{d} so far", rowEnd: "Back at", rowWindow: "Time", rowSteps: "Progress", rowSince: "Since", rowState: "Status", repairing: "Being repaired",
    autoBack: "This page takes you back to {x} once it is available.", open: "Open {x}", others: "See the other services", outage: "Not reachable for {d}, then back", notices: "All notices",
    none: "There are no notices at the moment.", past: "Earlier notices", close: "Close", all: "Whole square", every: "All", zoomIn: "Zoom in", zoomOut: "Zoom out", table: "Services",
  },
  zh: {
    notice: "施工公告", headSoon: "施工预告", fault: "故障公告", headOk: "运行状况", headBack: "恢复公告", working: "{n} 个服务在施工", finished: "{n} 个已完成", waiting: "{n} 个还没开始", sep: "，", starts: "{t} 开始",
    left: "剩 {d}", over: "超时 {d}", early: "提前 {d}", waitsFor: "等{x}", done: "已完成", live: "已上线", idle: "还没开始", step: "第 {k} 步，共 {n} 步", day: "{n} 天", hour: "{n} 小时", minute: "{n} 分钟",
    ok: "运行正常", quiet: "没有故障报告", down: "故障中，已经 {d}", downText: "暂时连不上，恢复后这里会自动更新。", isOk: "正常", isWait: "有计划", isRun: "维护中", isRunShort: "维护中", isLate: "延长中", isDown: "故障中",
    isDownShort: "故障中", isBuilt: "建设中", okAll: "{n} 个服务|全部运行正常", okOne: "{x} |运行正常", calmText: "目前没有安排维护。", soonLine: "{t} 起|计划维护 {x}。", soonOne: "{x} |计划维护", workOne: "{x} |正在维护",
    workMany: "{n} 个服务|正在维护", workEnd: "预计 {t} 左右结束。", workLate: "比计划的时间长。", downTitle: "{x} |出现故障", downMany: "{n} 个服务|出现故障", downSince: "{t} 起|无法正常连接。", downRest: "其他 {n} 个服务可以使用。",
    buildTitle: "建设中", buildOne: "{x} |建设中", doneTitle: "{x} |已完成维护", backTitle: "{x} |已恢复", backText: "维护已经结束，可以照常使用。", unknownTitle: "暂时读不到最新状态", unknownText: "请稍后再打开这个页面。",
    ends: "{t} 左右结束（还有 {d}）", window: "{a} 到 {b}", since: "{t} 起", about: "{t} 左右", remain: "还有 {d}", ago: "已过 {d}", rowEnd: "预计恢复", rowWindow: "时间", rowSteps: "进度", rowSince: "开始",
    rowState: "状况", repairing: "正在抢修", autoBack: "恢复后会自动回到 {x}。", open: "打开 {x}", others: "看其他服务的状态", outage: "中断了 {d}，已经恢复", notices: "全部公告", none: "目前没有公告。", past: "以前的公告", close: "关闭",
    all: "看整个广场", every: "全部", zoomIn: "放大", zoomOut: "缩小", table: "各个服务",
  },
  "zh-TW": {
    notice: "施工公告", headSoon: "施工預告", fault: "故障公告", headOk: "運作狀況", headBack: "恢復公告", working: "{n} 個服務在施工", finished: "{n} 個已完成", waiting: "{n} 個還沒開始", sep: "，", starts: "{t} 開始",
    left: "剩 {d}", over: "超時 {d}", early: "提前 {d}", waitsFor: "等{x}", done: "已完成", live: "已上線", idle: "還沒開始", step: "第 {k} 步，共 {n} 步", day: "{n} 天", hour: "{n} 小時", minute: "{n} 分鐘",
    ok: "運作正常", quiet: "沒有故障回報", down: "故障中，已經 {d}", downText: "暫時連不上，恢復後這裡會自動更新。", isOk: "正常", isWait: "有計畫", isRun: "維護中", isRunShort: "維護中", isLate: "延長中", isDown: "故障中",
    isDownShort: "故障中", isBuilt: "建設中", okAll: "{n} 個服務|全部運作正常", okOne: "{x} |運作正常", calmText: "目前沒有安排維護。", soonLine: "{t} 起|計畫維護 {x}。", soonOne: "{x} |計畫維護", workOne: "{x} |正在維護",
    workMany: "{n} 個服務|正在維護", workEnd: "預計 {t} 左右結束。", workLate: "比預定的時間長。", downTitle: "{x} |發生故障", downMany: "{n} 個服務|發生故障", downSince: "{t} 起|無法正常連線。", downRest: "其他 {n} 個服務可以使用。",
    buildTitle: "建設中", buildOne: "{x} |建設中", doneTitle: "{x} |已完成維護", backTitle: "{x} |已恢復", backText: "維護已經結束，可以照常使用。", unknownTitle: "暫時讀不到最新狀態", unknownText: "請稍後再開啟這個頁面。",
    ends: "{t} 左右結束（還有 {d}）", window: "{a} 到 {b}", since: "{t} 起", about: "{t} 左右", remain: "還有 {d}", ago: "已過 {d}", rowEnd: "預計恢復", rowWindow: "時間", rowSteps: "進度", rowSince: "開始",
    rowState: "狀況", repairing: "正在搶修", autoBack: "恢復後會自動回到 {x}。", open: "開啟 {x}", others: "看其他服務的狀態", outage: "中斷了 {d}，已經恢復", notices: "全部公告", none: "目前沒有公告。", past: "以前的公告", close: "關閉",
    all: "看整個廣場", every: "全部", zoomIn: "放大", zoomOut: "縮小", table: "各個服務",
  },
  ko: {
    notice: "공사 안내", headSoon: "공사 예고", fault: "장애 안내", headOk: "운영 현황", headBack: "재개 안내", working: "{n}개 서비스 공사 중", finished: "{n}개 완료", waiting: "{n}개 시작 전", sep: ", ", starts: "{t} 시작",
    left: "{d} 남음", over: "{d} 초과", early: "{d} 일찍 완료", waitsFor: "{x} 대기 중", done: "완료", live: "공개됨", idle: "시작 전", step: "{n}단계 중 {k}단계", day: "{n}일", hour: "{n}시간", minute: "{n}분",
    ok: "정상 작동 중", quiet: "보고된 장애 없음", down: "장애 중, {d} 경과", downText: "지금은 연결되지 않습니다. 복구되면 이 페이지도 자동으로 바뀝니다.", isOk: "정상", isWait: "예정 있음", isRun: "점검 중", isRunShort: "점검 중",
    isLate: "연장 중", isDown: "장애 발생", isDownShort: "장애", isBuilt: "건설 중", okAll: "{n}개 서비스 |모두 정상입니다", okOne: "{x}: |정상 작동 중", calmText: "예정된 점검이 없습니다.", soonLine: "{t}부터 {x} 점검이 예정되어 있습니다.",
    soonOne: "{x}: 점검 예정", workOne: "{x}: |점검 중입니다", workMany: "{n}개 서비스가 |점검 중입니다", workEnd: "{t}쯤 끝날 예정입니다.", workLate: "예정보다 오래 걸리고 있습니다.", downTitle: "{x}: |장애가 발생했습니다",
    downMany: "{n}개 서비스에 |장애가 발생했습니다", downSince: "{t}부터 연결이 원활하지 않습니다.", downRest: "다른 {n}개는 사용할 수 있습니다.", buildTitle: "건설 중입니다", buildOne: "{x}: 건설 중입니다", doneTitle: "{x}: 작업이 끝났습니다",
    backTitle: "{x}: 다시 열렸습니다", backText: "점검이 끝났습니다. 평소처럼 사용할 수 있습니다.", unknownTitle: "최신 상태를 읽을 수 없습니다", unknownText: "잠시 후 다시 열어 주세요.", ends: "{t}쯤 종료 ({d} 남음)", window: "{a}부터 {b}까지",
    since: "{t}부터", about: "{t}쯤", remain: "{d} 남음", ago: "{d} 경과", rowEnd: "재개 예정", rowWindow: "기간", rowSteps: "진행", rowSince: "발생", rowState: "상황", repairing: "복구 작업 중",
    autoBack: "다시 열리면 자동으로 돌아갑니다: {x}", open: "{x} 열기", others: "다른 서비스 상태 보기", outage: "{d} 동안 연결되지 않다가 복구됨", notices: "전체 공지", none: "지금은 공지가 없습니다.", past: "지난 공지", close: "닫기",
    all: "광장 전체 보기", every: "전체", zoomIn: "확대", zoomOut: "축소", table: "서비스",
  },
  es: {
    notice: "Aviso de obras", headSoon: "Obras previstas", fault: "Aviso de avería", headOk: "Estado del servicio", headBack: "De nuevo en servicio", working: "{n} en obras",
    finished: "{n} terminados", waiting: "{n} sin empezar", sep: ", ", starts: "Empieza {t}", left: "Quedan {d}", over: "{d} de retraso", early: "{d} antes", waitsFor: "A la espera de {x}",
    done: "Terminado", live: "Publicado", idle: "Sin empezar", step: "Paso {k} de {n}", day: "{n} d", hour: "{n} h", minute: "{n} min", ok: "Funciona", quiet: "Sin averías comunicadas",
    down: "Averiado desde hace {d}", downText: "Ahora mismo no responde. Esta página cambiará sola cuando vuelva.", isOk: "Normal", isWait: "Previsto", isRun: "En mantenimiento",
    isRunShort: "En obras", isLate: "Con retraso", isDown: "Averiado", isDownShort: "Avería", isBuilt: "En construcción", okAll: "Los {n} servicios |funcionan con normalidad",
    okOne: "{x} |funciona con normalidad", calmText: "No hay mantenimiento previsto.", soonLine: "Mantenimiento de {x} previsto desde: {t}.", soonOne: "{x}: mantenimiento previsto",
    workOne: "{x} está |en mantenimiento", workMany: "{n} servicios están |en mantenimiento", workEnd: "Fin previsto: {t}, aproximadamente.", workLate: "Está tardando más de lo previsto.",
    downTitle: "{x} tiene |una avería", downMany: "{n} servicios tienen |una avería", downSince: "Sin conexión desde: {t}.", downRest: "Otros servicios disponibles: {n}.",
    buildTitle: "En construcción", buildOne: "{x} está en construcción", doneTitle: "{x}: trabajos terminados", backTitle: "{x} vuelve a funcionar",
    backText: "El mantenimiento ha terminado. Todo funciona como siempre.", unknownTitle: "No se puede leer el estado actual",
    unknownText: "Vuelve a abrir esta página dentro de un momento.", ends: "Hasta las {t} aprox. (quedan {d})", window: "{a} a {b}", since: "Desde: {t}", about: "{t} aprox.",
    remain: "quedan {d}", ago: "{d} hasta ahora", rowEnd: "Vuelve", rowWindow: "Horario", rowSteps: "Progreso", rowSince: "Desde", rowState: "Estado", repairing: "En reparación",
    autoBack: "Volverás automáticamente a {x} cuando esté disponible.", open: "Abrir {x}", others: "Ver los demás servicios", outage: "Sin conexión durante {d}, ya recuperado",
    notices: "Todos los avisos", none: "No hay avisos en este momento.", past: "Avisos anteriores", close: "Cerrar", all: "Toda la plaza", every: "Todos", zoomIn: "Acercar",
    zoomOut: "Alejar", table: "Servicios",
  },
  fr: {
    notice: "Avis de travaux", headSoon: "Travaux prévus", fault: "Avis de panne", headOk: "État du service", headBack: "De retour en service", working: "{n} en travaux",
    finished: "{n} terminés", waiting: "{n} pas encore commencés", sep: ", ", starts: "Début {t}", left: "Reste {d}", over: "{d} de retard", early: "{d} d'avance",
    waitsFor: "En attente : {x}", done: "Terminé", live: "En ligne", idle: "Pas commencé", step: "Étape {k} sur {n}", day: "{n} j", hour: "{n} h", minute: "{n} min", ok: "En service",
    quiet: "Aucune panne signalée", down: "En panne depuis {d}", downText: "Il ne répond pas pour le moment. Cette page changera d'elle-même à son retour.", isOk: "Normal", isWait: "Prévu",
    isRun: "En maintenance", isRunShort: "En travaux", isLate: "En retard", isDown: "En panne", isDownShort: "Panne", isBuilt: "En construction",
    okAll: "Les {n} services |fonctionnent normalement", okOne: "{x} |fonctionne normalement", calmText: "Aucune maintenance n'est prévue.",
    soonLine: "Maintenance prévue pour {x} à partir de {t}.", soonOne: "{x} : maintenance prévue", workOne: "{x} est |en maintenance", workMany: "{n} services sont |en maintenance",
    workEnd: "Fin prévue vers {t}.", workLate: "C'est plus long que prévu.", downTitle: "{x} est |en panne", downMany: "{n} services sont |en panne", downSince: "Injoignable depuis {t}.",
    downRest: "Autres services disponibles : {n}.", buildTitle: "En construction", buildOne: "{x} est en construction", doneTitle: "{x} : travaux terminés", backTitle: "{x} est de retour",
    backText: "La maintenance est terminée. Tout fonctionne comme d'habitude.", unknownTitle: "Impossible de lire l'état actuel", unknownText: "Rouvrez cette page dans un instant.",
    ends: "Jusque vers {t} (reste {d})", window: "{a} à {b}", since: "Depuis {t}", about: "vers {t}", remain: "reste {d}", ago: "depuis {d}", rowEnd: "Retour", rowWindow: "Horaire",
    rowSteps: "Avancement", rowSince: "Depuis", rowState: "État", repairing: "Réparation en cours", autoBack: "Vous retournerez automatiquement à {x} dès son retour.", open: "Ouvrir {x}",
    others: "Voir les autres services", outage: "Injoignable pendant {d}, puis rétabli", notices: "Tous les avis", none: "Aucun avis pour le moment.", past: "Avis précédents",
    close: "Fermer", all: "Toute la place", every: "Tous", zoomIn: "Zoom avant", zoomOut: "Zoom arrière", table: "Services",
  },
  de: {
    notice: "Bauhinweis", headSoon: "Geplante Arbeiten", fault: "Störungshinweis", headOk: "Betriebszustand", headBack: "Wieder in Betrieb", working: "{n} in Arbeit", finished: "{n} fertig",
    waiting: "{n} noch nicht begonnen", sep: ", ", starts: "Beginn {t}", left: "Noch {d}", over: "{d} überzogen", early: "{d} früher", waitsFor: "Wartet auf {x}", done: "Fertig",
    live: "Online", idle: "Nicht begonnen", step: "Schritt {k} von {n}", day: "{n} T.", hour: "{n} Std.", minute: "{n} Min.", ok: "In Betrieb", quiet: "Keine Störung gemeldet",
    down: "Gestört seit {d}", downText: "Antwortet zurzeit nicht. Diese Seite ändert sich von selbst, sobald es wieder läuft.", isOk: "Normal", isWait: "Geplant", isRun: "In Wartung",
    isRunShort: "In Wartung", isLate: "Dauert länger", isDown: "Gestört", isDownShort: "Störung", isBuilt: "Im Bau", okAll: "Alle {n} Dienste |laufen normal", okOne: "{x} |läuft normal",
    calmText: "Es ist keine Wartung geplant.", soonLine: "Wartung von {x} geplant ab {t}.", soonOne: "{x}: geplante Wartung", workOne: "{x} |wird gewartet",
    workMany: "{n} Dienste |werden gewartet", workEnd: "Voraussichtlich fertig gegen {t}.", workLate: "Es dauert länger als geplant.", downTitle: "{x} |ist gestört",
    downMany: "{n} Dienste |sind gestört", downSince: "Nicht erreichbar seit {t}.", downRest: "Weitere verfügbare Dienste: {n}.", buildTitle: "Im Bau", buildOne: "{x} ist im Bau",
    doneTitle: "{x}: Arbeiten beendet", backTitle: "{x} ist wieder da", backText: "Die Wartung ist beendet. Alles läuft wie gewohnt.", unknownTitle: "Der aktuelle Stand ist nicht lesbar",
    unknownText: "Bitte öffnen Sie diese Seite gleich noch einmal.", ends: "Bis etwa {t} (noch {d})", window: "{a} bis {b}", since: "Seit {t}", about: "etwa {t}", remain: "noch {d}",
    ago: "seit {d}", rowEnd: "Zurück", rowWindow: "Zeit", rowSteps: "Fortschritt", rowSince: "Seit", rowState: "Stand", repairing: "Wird behoben",
    autoBack: "Sobald {x} wieder läuft, geht es von selbst dorthin zurück.", open: "{x} öffnen", others: "Andere Dienste ansehen", outage: "{d} nicht erreichbar, dann behoben",
    notices: "Alle Hinweise", none: "Zurzeit gibt es keine Hinweise.", past: "Frühere Hinweise", close: "Schließen", all: "Ganzer Platz", every: "Alle", zoomIn: "Vergrößern",
    zoomOut: "Verkleinern", table: "Dienste",
  },
};

// The six steps of a model, for services whose config names none of its own.
type Steps = Record<Model, { building: string[]; maintenance: string[] }>;
const STEPS: Record<string, Steps> = {
  ja: {
    network: { building: ["位置出しと囲い", "掘削と土留め", "共同溝の構築", "ケーブル敷設", "蓋掛けと埋戻し", "舗装と通電"], maintenance: ["通行止め", "路面の掘削", "旧ケーブル撤去", "新ケーブル敷設", "接続と埋戻し", "路面の復旧"] },
    room: { building: ["地下の掘削", "壁と床の打設", "床と照明", "空調と配線架台", "ラック搬入", "通電と公開"], maintenance: ["停止の準備", "ケーブル切離し", "旧ラック撤去", "新ラック設置", "配線と自己診断", "通電と復旧"] },
    building: { building: ["基礎の掘削", "地下の構築", "鉄骨の建方", "カーテンウォール", "上棟と内装", "点灯と入居"], maintenance: ["停止と囲い", "足場の組立", "旧外壁の撤去", "新外壁の取付", "足場の解体", "点灯と復旧"] },
  },
  en: {
    network: { building: ["Marking out", "Digging and shoring", "Building the tunnel", "Laying cables", "Closing and backfill", "Paving, power on"], maintenance: ["Closing the road", "Opening the road", "Taking out old cables", "Laying new cables", "Connecting, backfill", "Restoring the road"] },
    room: { building: ["Digging out", "Walls and slabs", "Floor and lighting", "Cooling and trays", "Racks moving in", "Power on"], maintenance: ["Preparing to stop", "Disconnecting", "Old racks out", "New racks in", "Wiring, self-test", "Power on"] },
    building: { building: ["Digging the pit", "Basement", "Steel frame", "Curtain wall", "Topping out, interior", "Lights on"], maintenance: ["Closing, fencing", "Scaffold up", "Old facade off", "New facade on", "Scaffold down", "Lights on"] },
  },
  zh: {
    network: { building: ["放线围挡", "开挖支护", "砌筑管廊", "铺设线缆", "盖板回填", "铺路通电"], maintenance: ["断路围挡", "挖开路面", "拆下旧线缆", "换上新线缆", "接通回填", "恢复路面"] },
    room: { building: ["地下开挖", "浇筑墙板", "地板和照明", "冷却和桥架", "机柜进场", "通电上线"], maintenance: ["停机准备", "断开线缆", "撤出旧机柜", "新机柜就位", "接线自检", "通电恢复"] },
    building: { building: ["挖基坑", "筑地下室", "立钢结构", "装玻璃幕墙", "封顶内装", "亮灯入驻"], maintenance: ["停用围挡", "搭脚手架", "拆旧幕墙", "装新幕墙", "撤脚手架", "亮灯恢复"] },
  },
  "zh-TW": {
    network: { building: ["放樣圍籬", "開挖支撐", "砌築管廊", "鋪設線纜", "蓋板回填", "鋪路通電"], maintenance: ["封路圍籬", "挖開路面", "拆下舊線纜", "換上新線纜", "接通回填", "恢復路面"] },
    room: { building: ["地下開挖", "澆築牆板", "地板和照明", "冷卻和線架", "機櫃進場", "通電上線"], maintenance: ["停機準備", "斷開線纜", "撤出舊機櫃", "新機櫃就位", "接線自檢", "通電恢復"] },
    building: { building: ["挖基坑", "築地下室", "立鋼結構", "裝玻璃帷幕", "封頂內裝", "亮燈進駐"], maintenance: ["停用圍籬", "搭鷹架", "拆舊外牆", "裝新外牆", "拆鷹架", "亮燈恢復"] },
  },
  ko: {
    network: { building: ["측량과 가림막", "굴착과 흙막이", "공동구 구축", "케이블 포설", "덮개와 되메우기", "포장과 통전"], maintenance: ["도로 통제", "노면 굴착", "기존 케이블 철거", "새 케이블 포설", "연결과 되메우기", "노면 복구"] },
    room: { building: ["지하 굴착", "벽과 바닥 타설", "바닥과 조명", "냉각과 배선 선반", "랙 반입", "통전과 공개"], maintenance: ["정지 준비", "케이블 분리", "기존 랙 철거", "새 랙 설치", "배선과 자가 점검", "통전과 복구"] },
    building: { building: ["기초 굴착", "지하층 구축", "철골 세우기", "커튼월 설치", "상량과 내장", "점등과 입주"], maintenance: ["중단과 가림막", "비계 설치", "기존 외벽 철거", "새 외벽 설치", "비계 해체", "점등과 복구"] },
  },
  es: {
    network: { building: ["Replanteo", "Excavación", "Galería", "Tendido de cables", "Cierre y relleno", "Pavimento y corriente"], maintenance: ["Corte de la calle", "Apertura del firme", "Retirada de cables", "Cables nuevos", "Conexión y relleno", "Calle repuesta"] },
    room: { building: ["Excavación", "Muros y losas", "Suelo y luz", "Refrigeración", "Entrada de racks", "Puesta en marcha"], maintenance: ["Preparar la parada", "Desconexión", "Salen los racks", "Entran los nuevos", "Cableado y prueba", "Puesta en marcha"] },
    building: { building: ["Excavación", "Sótano", "Estructura", "Muro cortina", "Cubierta e interior", "Luces encendidas"], maintenance: ["Cierre y vallado", "Montaje de andamios", "Fachada vieja fuera", "Fachada nueva", "Andamios fuera", "Luces encendidas"] },
  },
  fr: {
    network: { building: ["Implantation", "Fouille et blindage", "Galerie", "Pose des câbles", "Fermeture, remblai", "Chaussée, mise sous tension"], maintenance: ["Rue barrée", "Ouverture", "Dépose des câbles", "Câbles neufs", "Raccordement, remblai", "Chaussée refaite"] },
    room: { building: ["Terrassement", "Murs et dalles", "Sol et éclairage", "Refroidissement", "Arrivée des baies", "Mise sous tension"], maintenance: ["Préparer l'arrêt", "Débranchement", "Dépose des baies", "Baies neuves", "Câblage et tests", "Mise sous tension"] },
    building: { building: ["Fouille", "Sous-sol", "Charpente acier", "Mur-rideau", "Toit et intérieur", "Lumières allumées"], maintenance: ["Fermeture, clôture", "Échafaudage monté", "Dépose de la façade", "Façade neuve", "Échafaudage démonté", "Lumières allumées"] },
  },
  de: {
    network: { building: ["Abstecken", "Aushub und Verbau", "Leitungstunnel", "Kabel verlegen", "Schließen, Verfüllen", "Straße, Strom an"], maintenance: ["Straßensperrung", "Straße öffnen", "Alte Kabel raus", "Neue Kabel", "Anschluss, Verfüllen", "Straße schließen"] },
    room: { building: ["Aushub", "Wände und Decken", "Boden und Licht", "Kühlung und Trassen", "Racks kommen", "Strom an"], maintenance: ["Abschalten", "Kabel lösen", "Alte Racks raus", "Neue Racks", "Verkabeln, Test", "Strom an"] },
    building: { building: ["Baugrube", "Untergeschoss", "Stahlskelett", "Glasfassade", "Dach und Ausbau", "Licht an"], maintenance: ["Sperren, Bauzaun", "Gerüst aufbauen", "Alte Fassade ab", "Neue Fassade", "Gerüst abbauen", "Licht an"] },
  },
};

const pick = <T>(table: Record<string, T>, lang: string): T => {
  const lower = new Map(Object.keys(table).map((k) => [k.toLowerCase(), k]));
  return table[lower.get(lang.toLowerCase()) ?? lower.get(lang.split("-")[0].toLowerCase()) ?? "en"];
};
export const streetCopy = (lang: string, override?: Partial<StreetCopy>): StreetCopy => ({ ...pick(STREET_COPY, lang), ...(override || {}) });
export const stepNames = (lang: string) => (model: Model, state: "maintenance" | "building") => pick(STEPS, lang)[model][state];
