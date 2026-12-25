// Words of the admin page, in the three languages of the READMEs.
import type { Refusal } from "./admin.ts";

export interface AdminCopy {
  title: string; services: string; fresh: string;
  plan: string; fault: string; work: string; what: string; whatPlan: string; whatFault: string; from: string; long: string; send: string; sendFault: string;
  minutes: string; hours: string; days: string;
  open: string; none: string; closed: string;
  planned: string; running: string; over: string; broken: string; finished: string;
  done: string; doneFault: string; more: string; edit: string; save: string; cancel: string; remove: string; sure: string;
  sent: string; saved: string; notSaved: string; hint: string; hintFault: string; see: string;
  noAccess: string; noToken: string; noStore: string;
  why: Record<Refusal, string>;
}

export const ADMIN_COPY: Record<string, AdminCopy> = {
  zh: {
    title: "公告后台", services: "各服务现在的状态", fresh: "刷新",
    plan: "维护预告", fault: "故障说明", work: "哪个服务", what: "写在公告板上的话", whatPlan: "例如：更换数据库存储", whatFault: "例如：登录暂时用不了，正在抢修", from: "几点开始", long: "大约多久", send: "发布预告", sendFault: "发布故障说明",
    minutes: "{n} 分钟", hours: "{n} 小时", days: "{n} 天",
    open: "进行中和预告的公告", none: "现在没有公告。", closed: "已结束的公告",
    planned: "预告", running: "维护中", over: "已超时", broken: "故障中", finished: "已结束",
    done: "维护完成", doneFault: "故障已恢复", more: "延长 30 分钟", edit: "改文字", save: "保存", cancel: "不改了", remove: "删除", sure: "确定删除",
    sent: "已发布，一分钟左右页面就会变。", saved: "已保存，一分钟左右页面就会变。", notSaved: "没有保存成功，请再试一次。",
    hint: "到时间会自动开工。做完以后要回来点「维护完成」，时间到了不会自己算完成。", hintFault: "马上生效，那栋楼会熄灯。恢复以后回来点「故障已恢复」。", see: "打开状态页",
    noAccess: "后台还没有开启。请先按 README 的说明设置 Cloudflare Access，再把 team 和 aud 写进配置的 platform.access。", noToken: "没有登录，或者登录不是给这个页面用的。请检查 Cloudflare Access 的应用是不是设在这个地址的 /admin 上。", noStore: "还没有绑定 KV。请把 KV 的 id 写进配置的 platform.kv，再部署一次。",
    why: { stale: "列表刚刚有过改动，这次没有保存。请看一下最新的列表，过一会儿再试。", work: "请选一个服务。", text: "请写一句话，最多 200 个字。", time: "开始时间不对。", order: "结束时间已经过去了。", long: "时长不对，5 分钟到 30 天之间都可以。", overlap: "这个服务在那段时间已经有一条预告。", gone: "这条公告已经改过或者不在了，请刷新。", bad: "请求不对，请刷新页面再试。" },
  },
  ja: {
    title: "お知らせの管理", services: "各サービスの状態", fresh: "更新",
    plan: "メンテナンスの予告", fault: "障害の説明", work: "サービス", what: "看板に書く文", whatPlan: "例：データベースの保存領域を交換します", whatFault: "例：ログインできません。復旧作業中です", from: "開始時刻", long: "所要時間の目安", send: "予告を公開", sendFault: "障害の説明を公開",
    minutes: "{n} 分", hours: "{n} 時間", days: "{n} 日",
    open: "進行中と予告のお知らせ", none: "いまお知らせはありません。", closed: "終わったお知らせ",
    planned: "予告", running: "作業中", over: "予定超過", broken: "障害中", finished: "終了",
    done: "作業を完了にする", doneFault: "復旧した", more: "30 分延長", edit: "文を直す", save: "保存", cancel: "やめる", remove: "削除", sure: "本当に削除",
    sent: "公開しました。1 分ほどでページが変わります。", saved: "保存しました。1 分ほどでページが変わります。", notSaved: "保存できませんでした。もう一度お試しください。",
    hint: "時刻になると自動で工事が始まります。終わったら「作業を完了にする」を押してください。時間が来ただけでは完了になりません。", hintFault: "すぐに反映され、その建物の明かりが消えます。直ったら「復旧した」を押してください。", see: "状態ページを開く",
    noAccess: "管理ページはまだ使えません。README のとおりに Cloudflare Access を設定し、team と aud を設定ファイルの platform.access に書いてください。", noToken: "サインインしていないか、このページ用のサインインではありません。Cloudflare Access のアプリケーションがこのアドレスの /admin に設定されているか確認してください。", noStore: "KV がまだ結び付いていません。KV の id を設定ファイルの platform.kv に書いて、もう一度デプロイしてください。",
    why: { stale: "一覧が変わったばかりのため、保存していません。最新の一覧を確認し、少し待ってからもう一度お試しください。", work: "サービスを選んでください。", text: "200 文字以内で一文を書いてください。", time: "開始時刻が正しくありません。", order: "終了時刻を過ぎています。", long: "所要時間は 5 分から 30 日までです。", overlap: "このサービスには、その時間帯の予告がすでにあります。", gone: "このお知らせは変更されたか、もうありません。更新してください。", bad: "正しくない要求です。ページを更新してください。" },
  },
  en: {
    title: "Announcements", services: "How each service is now", fresh: "Refresh",
    plan: "Planned maintenance", fault: "Fault", work: "Service", what: "Text for the notice board", whatPlan: "For example: replacing the database storage", whatFault: "For example: sign-in is not available, we are working on it", from: "Starts at", long: "Takes about", send: "Publish the plan", sendFault: "Publish the fault",
    minutes: "{n} minutes", hours: "{n} hours", days: "{n} days",
    open: "Under way and planned", none: "There are no announcements at the moment.", closed: "Closed",
    planned: "Planned", running: "Under way", over: "Overdue", broken: "Out of order", finished: "Closed",
    done: "Mark as done", doneFault: "It is back", more: "30 minutes longer", edit: "Change the text", save: "Save", cancel: "Keep it as it was", remove: "Delete", sure: "Really delete",
    sent: "Published. The page changes within about a minute.", saved: "Saved. The page changes within about a minute.", notSaved: "It was not saved. Please try again.",
    hint: "Work starts by itself at that time. Come back and press “Mark as done” when it is over: time alone never finishes it.", hintFault: "It shows at once: the lights of that building go out. Press “It is back” when it works again.", see: "Open the status page",
    noAccess: "The admin page is not switched on yet. Set up Cloudflare Access as the README describes, then put team and aud into platform.access in the config.", noToken: "You are not signed in, or the sign-in is not for this page. Check that the Cloudflare Access application is set on /admin of this address.", noStore: "No KV namespace is bound yet. Put its id into platform.kv in the config and deploy again.",
    why: { stale: "The list has just changed, so nothing was saved. Look at the newest list and try again in a moment.", work: "Please choose a service.", text: "Please write a sentence of up to 200 characters.", time: "The start time is not right.", order: "The end is already in the past.", long: "It has to take between 5 minutes and 30 days.", overlap: "This service already has a plan for that time.", gone: "This announcement was changed or is gone. Please refresh.", bad: "That request was not right. Please reload the page." },
  },
};

export function adminLang(explicit: string | null, accept: string, fallback: string): string {
  for (const tag of [explicit || "", ...accept.split(",").map((s) => s.trim().split(";")[0]), fallback]) {
    const base = tag.toLowerCase().split("-")[0];
    if (Object.hasOwn(ADMIN_COPY, base)) return base;
  }
  return "en";
}
