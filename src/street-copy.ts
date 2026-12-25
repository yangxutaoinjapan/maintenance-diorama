// Words for the square (one building for each service), built in for the
// languages the example config ships. Any of them can be overridden per language
// with copy.<lang>.street in the config; other languages fall back to English.
import type { Model } from "./schedule.ts";

export interface StreetCopy {
  notice: string; // the heading of every notice board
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
  // the words of the status page
  ok: string; // its check answers
  quiet: string; // it has no check: nobody has reported a fault
  down: string; // "{d}": for how long
  downText: string; // a fault nobody has written about yet
  downTitle: string; // "{x}": the service
  downMany: string; // "{n}" services
  downRest: string; // "{n}": the services that are fine
  calmTitle: string;
  calmText: string;
  soonTitle: string; // "{t}": when the next work starts
  soonText: string;
  workTitle: string;
  workText: string; // "{t}": when all of it should be over
  buildTitle: string;
  unknownTitle: string; // the store cannot be read
  unknownText: string;
  fault: string; // the heading of a notice board at a service that is out of order
  outage: string; // "{d}": an outage in the list of past notices
  notices: string; // the list of all notices
  none: string;
  past: string;
  close: string;
  all: string; // back to the whole square
  read: string; // go to the notice board
  zoomIn: string; zoomOut: string;
  table: string; // accessible name of the row of icons
}

export const STREET_COPY: Record<string, StreetCopy> = {
  ja: {
    notice: "工事のお知らせ", working: "{n} 件が工事中", finished: "{n} 件が完了", waiting: "{n} 件が開始前", sep: "、",
    starts: "{t} 開始", left: "残り {d}", over: "{d} 超過", early: "{d} 早く完了", waitsFor: "{x} 待ち", done: "完了", live: "公開中", idle: "開始前",
    step: "{n} 工程中 {k} 番目", day: "{n} 日", hour: "{n} 時間", minute: "{n} 分",
    all: "広場全体を見る", read: "お知らせを読む", zoomIn: "拡大", zoomOut: "縮小", table: "各サービス",
    ok: "正常に動いています", quiet: "障害の報告はありません", down: "停止中（{d}）", downText: "現在つながりません。復旧するとこのページも自動で変わります。", downTitle: "{x}が使えません", downMany: "{n} 件のサービスが使えません", downRest: "ほかの {n} 件は使えます。",
    calmTitle: "すべて正常です", calmText: "予定されているメンテナンスはありません。", soonTitle: "{t} からメンテナンス", soonText: "開始までは通常どおり使えます。", workTitle: "メンテナンス中です", workText: "{t} ごろ、すべて終わる予定です。",
    buildTitle: "建設中です", unknownTitle: "最新の状態を読み込めません", unknownText: "しばらくしてから、もう一度開いてください。",
    fault: "障害のお知らせ", outage: "つながりにくい状態が {d} 続き、復旧しました", notices: "お知らせ一覧", none: "いまお知らせはありません。", past: "これまでのお知らせ", close: "閉じる",
  },
  en: {
    notice: "Notice of works", working: "{n} in progress", finished: "{n} finished", waiting: "{n} not started yet", sep: ", ",
    starts: "Starts {t}", left: "{d} left", over: "{d} over", early: "{d} early", waitsFor: "Waiting for {x}", done: "Finished", live: "Live", idle: "Not started",
    step: "Step {k} of {n}", day: "{n} d", hour: "{n} h", minute: "{n} min",
    all: "Whole square", read: "Read the notice", zoomIn: "Zoom in", zoomOut: "Zoom out", table: "Services",
    ok: "Working", quiet: "No faults reported", down: "Out of order for {d}", downText: "It does not answer at the moment. This page changes by itself once it is back.", downTitle: "{x} is not available", downMany: "{n} services are not available", downRest: "The other {n} are available.",
    calmTitle: "All is well", calmText: "No maintenance is planned.", soonTitle: "Maintenance from {t}", soonText: "Everything works as usual until then.", workTitle: "Under maintenance", workText: "All of it should be over by {t}.",
    buildTitle: "Under construction", unknownTitle: "The latest status cannot be read", unknownText: "Please open this page again in a moment.",
    fault: "Fault notice", outage: "Not reachable for {d}, then back", notices: "All notices", none: "There are no notices at the moment.", past: "Earlier notices", close: "Close",
  },
  zh: {
    notice: "施工公告", working: "{n} 个服务在施工", finished: "{n} 个已完成", waiting: "{n} 个还没开始", sep: "，",
    starts: "{t} 开始", left: "剩 {d}", over: "超时 {d}", early: "提前 {d}", waitsFor: "等{x}", done: "已完成", live: "已上线", idle: "还没开始",
    step: "第 {k} 步，共 {n} 步", day: "{n} 天", hour: "{n} 小时", minute: "{n} 分钟",
    all: "看整个广场", read: "看施工公告", zoomIn: "放大", zoomOut: "缩小", table: "各个服务",
    ok: "运行正常", quiet: "没有故障报告", down: "故障中，已经 {d}", downText: "暂时连不上，恢复后这里会自动更新。", downTitle: "{x}暂时用不了", downMany: "{n} 个服务暂时用不了", downRest: "其他 {n} 个服务可以使用。",
    calmTitle: "一切正常", calmText: "目前没有安排维护。", soonTitle: "{t} 开始维护", soonText: "开始前照常使用。", workTitle: "系统维护中", workText: "预计 {t} 全部结束。",
    buildTitle: "建设中", unknownTitle: "暂时读不到最新状态", unknownText: "请稍后再打开这个页面。",
    fault: "故障公告", outage: "中断了 {d}，已经恢复", notices: "全部公告", none: "目前没有公告。", past: "以前的公告", close: "关闭",
  },
  "zh-TW": {
    notice: "施工公告", working: "{n} 個服務在施工", finished: "{n} 個已完成", waiting: "{n} 個還沒開始", sep: "，",
    starts: "{t} 開始", left: "剩 {d}", over: "超時 {d}", early: "提前 {d}", waitsFor: "等{x}", done: "已完成", live: "已上線", idle: "還沒開始",
    step: "第 {k} 步，共 {n} 步", day: "{n} 天", hour: "{n} 小時", minute: "{n} 分鐘",
    all: "看整個廣場", read: "看施工公告", zoomIn: "放大", zoomOut: "縮小", table: "各個服務",
    ok: "運作正常", quiet: "沒有故障回報", down: "故障中，已經 {d}", downText: "暫時連不上，恢復後這裡會自動更新。", downTitle: "{x}暫時無法使用", downMany: "{n} 個服務暫時無法使用", downRest: "其他 {n} 個服務可以使用。",
    calmTitle: "一切正常", calmText: "目前沒有安排維護。", soonTitle: "{t} 開始維護", soonText: "開始前照常使用。", workTitle: "系統維護中", workText: "預計 {t} 全部結束。",
    buildTitle: "建設中", unknownTitle: "暫時讀不到最新狀態", unknownText: "請稍後再開啟這個頁面。",
    fault: "故障公告", outage: "中斷了 {d}，已經恢復", notices: "全部公告", none: "目前沒有公告。", past: "以前的公告", close: "關閉",
  },
  ko: {
    notice: "공사 안내", working: "{n}개 서비스 공사 중", finished: "{n}개 완료", waiting: "{n}개 시작 전", sep: ", ",
    starts: "{t} 시작", left: "{d} 남음", over: "{d} 초과", early: "{d} 일찍 완료", waitsFor: "{x} 대기 중", done: "완료", live: "공개됨", idle: "시작 전",
    step: "{n}단계 중 {k}단계", day: "{n}일", hour: "{n}시간", minute: "{n}분",
    all: "광장 전체 보기", read: "안내판 읽기", zoomIn: "확대", zoomOut: "축소", table: "서비스",
    ok: "정상 작동 중", quiet: "보고된 장애 없음", down: "장애 중, {d} 경과", downText: "지금은 연결되지 않습니다. 복구되면 이 페이지도 자동으로 바뀝니다.", downTitle: "지금 사용할 수 없음: {x}", downMany: "{n}개 서비스를 사용할 수 없습니다", downRest: "다른 {n}개는 사용할 수 있습니다.",
    calmTitle: "모두 정상입니다", calmText: "예정된 점검이 없습니다.", soonTitle: "{t}부터 점검", soonText: "시작 전까지는 평소처럼 사용할 수 있습니다.", workTitle: "점검 중입니다", workText: "{t}쯤 모두 끝날 예정입니다.",
    buildTitle: "건설 중입니다", unknownTitle: "최신 상태를 읽을 수 없습니다", unknownText: "잠시 후 다시 열어 주세요.",
    fault: "장애 안내", outage: "{d} 동안 연결되지 않다가 복구됨", notices: "전체 공지", none: "지금은 공지가 없습니다.", past: "지난 공지", close: "닫기",
  },
  es: {
    notice: "Aviso de obras", working: "{n} en obras", finished: "{n} terminados", waiting: "{n} sin empezar", sep: ", ",
    starts: "Empieza {t}", left: "Quedan {d}", over: "{d} de retraso", early: "{d} antes", waitsFor: "A la espera de {x}", done: "Terminado", live: "Publicado", idle: "Sin empezar",
    step: "Paso {k} de {n}", day: "{n} d", hour: "{n} h", minute: "{n} min",
    all: "Toda la plaza", read: "Leer el aviso", zoomIn: "Acercar", zoomOut: "Alejar", table: "Servicios",
    ok: "Funciona", quiet: "Sin averías comunicadas", down: "Averiado desde hace {d}", downText: "Ahora mismo no responde. Esta página cambiará sola cuando vuelva.", downTitle: "No disponible: {x}", downMany: "{n} servicios no están disponibles", downRest: "Los otros {n} están disponibles.",
    calmTitle: "Todo en orden", calmText: "No hay mantenimiento previsto.", soonTitle: "Mantenimiento desde: {t}", soonText: "Hasta entonces todo funciona como siempre.", workTitle: "En mantenimiento", workText: "Fin previsto de todo: {t}.",
    buildTitle: "En construcción", unknownTitle: "No se puede leer el estado actual", unknownText: "Vuelve a abrir esta página dentro de un momento.",
    fault: "Aviso de avería", outage: "Sin conexión durante {d}, ya recuperado", notices: "Todos los avisos", none: "No hay avisos en este momento.", past: "Avisos anteriores", close: "Cerrar",
  },
  fr: {
    notice: "Avis de travaux", working: "{n} en travaux", finished: "{n} terminés", waiting: "{n} pas encore commencés", sep: ", ",
    starts: "Début {t}", left: "Reste {d}", over: "{d} de retard", early: "{d} d'avance", waitsFor: "En attente : {x}", done: "Terminé", live: "En ligne", idle: "Pas commencé",
    step: "Étape {k} sur {n}", day: "{n} j", hour: "{n} h", minute: "{n} min",
    all: "Toute la place", read: "Lire l'avis", zoomIn: "Zoom avant", zoomOut: "Zoom arrière", table: "Services",
    ok: "En service", quiet: "Aucune panne signalée", down: "En panne depuis {d}", downText: "Il ne répond pas pour le moment. Cette page changera d'elle-même à son retour.", downTitle: "Indisponible : {x}", downMany: "{n} services sont indisponibles", downRest: "Les {n} autres sont disponibles.",
    calmTitle: "Tout va bien", calmText: "Aucune maintenance n'est prévue.", soonTitle: "Maintenance à partir de {t}", soonText: "D'ici là, tout fonctionne comme d'habitude.", workTitle: "Maintenance en cours", workText: "Fin prévue de l'ensemble : {t}.",
    buildTitle: "En construction", unknownTitle: "Impossible de lire l'état actuel", unknownText: "Rouvrez cette page dans un instant.",
    fault: "Avis de panne", outage: "Injoignable pendant {d}, puis rétabli", notices: "Tous les avis", none: "Aucun avis pour le moment.", past: "Avis précédents", close: "Fermer",
  },
  de: {
    notice: "Bauhinweis", working: "{n} in Arbeit", finished: "{n} fertig", waiting: "{n} noch nicht begonnen", sep: ", ",
    starts: "Beginn {t}", left: "Noch {d}", over: "{d} überzogen", early: "{d} früher", waitsFor: "Wartet auf {x}", done: "Fertig", live: "Online", idle: "Nicht begonnen",
    step: "Schritt {k} von {n}", day: "{n} T.", hour: "{n} Std.", minute: "{n} Min.",
    all: "Ganzer Platz", read: "Hinweis lesen", zoomIn: "Vergrößern", zoomOut: "Verkleinern", table: "Dienste",
    ok: "In Betrieb", quiet: "Keine Störung gemeldet", down: "Gestört seit {d}", downText: "Antwortet zurzeit nicht. Diese Seite ändert sich von selbst, sobald es wieder läuft.", downTitle: "Nicht verfügbar: {x}", downMany: "{n} Dienste sind nicht verfügbar", downRest: "Die übrigen {n} sind verfügbar.",
    calmTitle: "Alles in Ordnung", calmText: "Es ist keine Wartung geplant.", soonTitle: "Wartung ab {t}", soonText: "Bis dahin läuft alles wie gewohnt.", workTitle: "Wartungsarbeiten", workText: "Voraussichtliches Ende: {t}.",
    buildTitle: "Im Bau", unknownTitle: "Der aktuelle Stand ist nicht lesbar", unknownText: "Bitte öffnen Sie diese Seite gleich noch einmal.",
    fault: "Störungshinweis", outage: "{d} nicht erreichbar, dann behoben", notices: "Alle Hinweise", none: "Zurzeit gibt es keine Hinweise.", past: "Frühere Hinweise", close: "Schließen",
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
