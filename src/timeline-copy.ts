// Words for the visitor's mode switch and the free-mode timeline. Built in for
// the languages the example config ships; any of them can be overridden per
// language with copy.<lang>.timeline in the config. Other languages fall back
// to English unless the config gives them a timeline of their own.
export interface TimelineCopy {
  clock: string; // switch: build by the maintenance window
  free: string; // switch: drag the timeline yourself
  group: string; // accessible name of the switch
  cue: string; // shown until the visitor first touches the timeline
  track: string; // accessible name of the timeline
  play: string;
  pause: string;
  start: string; // progress 0
  low: string; // floors 1-13
  mid: string; // floors 14-26
  high: string; // floors 27-40
  topped: string; // progress 1, also the mark on the line
  done: string; // progress 2
  amen: string[]; // the six finished places, in build order
}

export const TIMELINE_COPY: Record<string, TimelineCopy> = {
  ja: {
    clock: "時間どおり", free: "自由に見る", group: "建設の進め方", cue: "下の線をドラッグ", track: "建設の進み具合",
    play: "再生", pause: "一時停止", start: "着工", low: "低層階を施工中", mid: "中層階を施工中", high: "高層階を施工中",
    topped: "上棟", done: "すべて完成",
    amen: ["前庭広場", "桜の芝生広場", "児童遊園", "日本庭園", "銀杏並木", "外観ライトアップ"],
  },
  en: {
    clock: "Follow the clock", free: "Explore freely", group: "How the tower is built", cue: "Drag the line below", track: "Build progress",
    play: "Play", pause: "Pause", start: "Groundbreaking", low: "Lower floors", mid: "Middle floors", high: "Upper floors",
    topped: "Topped out", done: "All finished",
    amen: ["Forecourt", "Cherry lawn", "Playground", "Japanese garden", "Ginkgo promenade", "Facade lighting"],
  },
  zh: {
    clock: "跟随时间", free: "自由浏览", group: "大楼怎么盖", cue: "拖动下方细线", track: "施工进度",
    play: "播放", pause: "暂停", start: "着工", low: "低层施工", mid: "中层施工", high: "高层施工",
    topped: "封顶", done: "全部完工",
    amen: ["楼前广场", "樱花草坪", "儿童游乐场", "日式庭园", "银杏步道", "外观照明"],
  },
  "zh-TW": {
    clock: "跟隨時間", free: "自由瀏覽", group: "大樓怎麼蓋", cue: "拖曳下方細線", track: "施工進度",
    play: "播放", pause: "暫停", start: "動工", low: "低樓層施工", mid: "中樓層施工", high: "高樓層施工",
    topped: "封頂", done: "全部完工",
    amen: ["樓前廣場", "櫻花草坪", "兒童遊樂場", "日式庭園", "銀杏步道", "外觀照明"],
  },
  ko: {
    clock: "시간대로", free: "자유롭게 보기", group: "건설 방식", cue: "아래 선을 드래그", track: "공정률",
    play: "재생", pause: "일시정지", start: "착공", low: "저층 공사", mid: "중층 공사", high: "고층 공사",
    topped: "상량", done: "모두 완공",
    amen: ["앞마당 광장", "벚꽃 잔디밭", "어린이 놀이터", "일본식 정원", "은행나무 길", "외관 조명"],
  },
  es: {
    clock: "Seguir el reloj", free: "Explorar libremente", group: "Cómo se construye la torre", cue: "Arrastra la línea de abajo", track: "Avance de la obra",
    play: "Reproducir", pause: "Pausa", start: "Inicio de obra", low: "Plantas bajas", mid: "Plantas medias", high: "Plantas altas",
    topped: "Estructura terminada", done: "Todo terminado",
    amen: ["Plaza de entrada", "Césped de cerezos", "Parque infantil", "Jardín japonés", "Paseo de ginkgos", "Iluminación de fachada"],
  },
  fr: {
    clock: "Suivre l'horloge", free: "Explorer librement", group: "Comment la tour se construit", cue: "Faites glisser la ligne", track: "Avancement du chantier",
    play: "Lecture", pause: "Pause", start: "Premier coup de pioche", low: "Étages bas", mid: "Étages intermédiaires", high: "Étages hauts",
    topped: "Gros œuvre achevé", done: "Tout est terminé",
    amen: ["Parvis", "Pelouse des cerisiers", "Aire de jeux", "Jardin japonais", "Allée des ginkgos", "Éclairage de façade"],
  },
  de: {
    clock: "Nach der Uhr", free: "Frei erkunden", group: "Wie der Turm entsteht", cue: "Linie unten ziehen", track: "Baufortschritt",
    play: "Abspielen", pause: "Pause", start: "Spatenstich", low: "Untere Etagen", mid: "Mittlere Etagen", high: "Obere Etagen",
    topped: "Richtfest", done: "Alles fertig",
    amen: ["Vorplatz", "Kirschwiese", "Spielplatz", "Japanischer Garten", "Ginkgo-Allee", "Fassadenbeleuchtung"],
  },
};

// The built-in words for a language tag ("zh-TW" before "zh", then English),
// with the config's own words on top.
export function timelineCopy(lang: string, override?: Partial<TimelineCopy>): TimelineCopy {
  const lower = new Map(Object.keys(TIMELINE_COPY).map((k) => [k.toLowerCase(), k]));
  const key = lower.get(lang.toLowerCase()) ?? lower.get(lang.split("-")[0].toLowerCase()) ?? "en";
  const base = TIMELINE_COPY[key];
  const out: TimelineCopy = { ...base, ...(override || {}) };
  if (!Array.isArray(out.amen) || out.amen.length !== 6) out.amen = base.amen;
  return out;
}
