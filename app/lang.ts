import { createContext, useContext } from "react";
import { moves, type Exercise } from "./model";
export type Lang = "zh" | "en" | "ja";
export const Language = createContext<Lang>("zh");
const copy: Record<string, string[]> = Object.fromEntries(
  `训练|Workout|トレーニング
训练计划|Plan|メニュー
历史记录|History|履歴
胸部|Chest|胸
肩部|Shoulders|肩
肱三头肌|Triceps|上腕三頭筋
背部|Back|背中
肩后束|Rear delts|三角筋後部
肱二头肌|Biceps|上腕二頭筋
腿部|Legs|脚
核心|Core|体幹
腿部训练|Leg day|脚の日
推力训练|Push day|プッシュ
拉力训练|Pull day|プル
腿部 · 核心|Legs · Core|脚・体幹
胸部 · 肩部 · 肱三头肌|Chest · Shoulders · Triceps|胸・肩・上腕三頭筋
背部 · 肩后束 · 肱二头肌|Back · Rear delts · Biceps|背中・三角筋後部・上腕二頭筋
腿|Legs|脚
推|Push|プッシュ
拉|Pull|プル
杠铃卧推|Barbell bench press|バーベルベンチプレス
器械肩推|Machine shoulder press|マシンショルダープレス
哑铃侧平举|Dumbbell lateral raise|ダンベルサイドレイズ
蝴蝶机夹胸|Pec deck fly|ペックフライ
绳索三头肌下压|Rope triceps pushdown|ローププレスダウン
高位下拉|Lat pulldown|ラットプルダウン
坐姿划船|Seated row|シーテッドロー
反向蝴蝶机|Reverse pec deck|リバースペックデック
哑铃弯举|Dumbbell curl|ダンベルカール
轻哑铃深蹲|Light dumbbell squat|軽めのダンベルスクワット
平板支撑|Plank|プランク
死虫式|Dead bug|デッドバグ
关闭|Close|閉じる
组间休息|Rest timer|セット間の休憩
重置计时|Reset timer|タイマーをリセット
时间到|Done|終了
暂停|Pause|停止
开始计时|Start timer|開始
删除动作？|Remove exercise?|種目を削除しますか？
移除「|Remove “|「
」及本次对应的组数。已保存的历史记录会保留。|” and its sets? Saved workouts will stay in your history.|」とそのセットを削除します。保存済みの履歴は残ります。
确认删除|Remove|削除する
编辑动作|Edit exercise|種目を編集
添加动作|Add exercise|種目を追加
动作名称|Exercise name|種目名
输入动作名称|Enter a name|種目名を入力
记录方式|Tracking mode|記録方法
负重|Weighted|ウエイト
自重|Bodyweight|自重
计时|Timed|時間
组数|Sets|セット数
每组秒数|Sec per set|秒数
每组次数|Reps per set|回数
每组目标|Target per set|セット目標
重量 (|Weight (|重量 (
重量|Weight|重量
最多 50 组|Up to 50 sets|最大50セット
动作顺序|Order|順番
上移|Up|上へ
下移|Down|下へ
删除|Delete|削除
保存修改|Save changes|変更を保存
今日训练|Today|今日
下次训练|Up next|次回
计划训练|Scheduled|予定
训练日期|Workout date|実施日
设置|Settings|設定
正在读取训练计划…|Loading your plan…|メニューを読み込み中…
无法读取训练计划，请检查浏览器存储权限。|Couldn’t load your plan. Check browser storage permissions.|メニューを読み込めません。ブラウザのストレージ設定をご確認ください。
重新加载|Reload|再読み込み
更改尚未保存|Changes not saved|変更は未保存です
重试|Retry|再試行
记录已满，请先导出备份并清理旧记录。|Storage full. Export a backup before removing older entries.|容量が不足しています。バックアップを取ってから古い履歴を削除してください。
导出|Export|書き出す
训练中|In progress|実施中
个动作|exercises|種目
组|sets|セット
结束训练|Finish workout|終了する
放弃训练|Discard workout|中止
开始训练|Start workout|トレーニング開始
调整训练日|Edit days|曜日を変更
已完成|Completed|完了
训练动作|Exercises|種目
还没有动作，点击「添加动作」开始。|Tap “Add exercise” to get started.|「種目を追加」から始めましょう。
自定义|Custom|カスタム
秒|sec|秒
次|reps|回
目标|Target|目標
编辑|Edit|編集
上次|Last|前回
方式|Mode|方法
秒数|Sec|秒数
次数|Reps|回数
完成|Done|完了
第|Set|第
组重量|weight|セットの重量
组数量|amount|セットの回数
组完成|complete|セット完了
请填写实际|Enter a value for |入力してください：
加一组|Add set|セットを追加
每周计划|Weekly plan|週間メニュー
编辑训练日|Edit training days|トレーニング日を編集
今天|Today|今日
计划概览|Plan overview|メニュー概要
每周|Weekly schedule|週
天，共|days,|日、合計
个动作。|exercises.|種目。
点击动作可修改组数、次数和顺序。调整计划后，已开始的训练保持不变。|Tap an exercise to change sets, reps or order. Plan edits won’t affect a workout in progress.|種目をタップしてセット数・回数・順番を変更できます。進行中のトレーニングには影響しません。
导出数据|Export|書き出す
全部|All|すべて
暂无记录|No workouts yet|まだ記録がありません
完成训练后，可以在这里回看每组重量和次数。|After a workout, review each set’s weight and reps here.|終了後、セットごとの重量と回数をここで確認できます。
继续训练|Resume workout|再開する
去训练|Go to workout|トレーニングへ
训练设置|Workout settings|トレーニング設定
重量单位|Weight unit|重量単位
默认组间休息|Default rest time|標準の休憩時間
导出全部数据 (JSON)|Export all data (JSON)|すべてのデータを書き出す (JSON)
已保存在本浏览器|Saved in this browser|このブラウザに保存済み
正在保存…|Saving…|保存中…
暂未保存|Not saved yet|未保存
选择已有训练的日期，会自动交换两个训练日。|Choosing an occupied day swaps the two workouts.|他の種目がある曜日を選ぶと、両日のメニューが入れ替わります。
保存计划|Save plan|メニューを保存
将记录已勾选的|Checked sets to save|保存するセット数
组，未勾选的组不会计入。|. Unchecked sets will be skipped.|セット。未チェックのセットは保存されません。
训练备注|Workout notes|メモ
记录今天的感受（选填）|How did it go? (optional)|今日の感想など（任意）
下次沿用每个动作最后完成的重量|Use the last weight logged for each exercise next time|次回は各種目で最後に記録した重量を使う
保存训练|Save workout|記録を保存
还没有完成的组。请先勾选实际完成的组。|Check off the sets you finished before saving.|完了したセットにチェックを入れてください。
放弃本次训练|Discard workout|トレーニングを破棄
放弃本次训练？|Discard this workout?|記録を破棄しますか？
这次未结束的训练数据会被删除，原计划保持不变。|This session will be deleted. Your plan will stay the same.|今回の記録を削除します。メニューは変更されません。
确认放弃|Discard|破棄する
· 训练记录|· Workout log|· 記録
负重训练总量|Total volume|総負荷量
未填重量|No weight|重量未入力
删除记录|Delete log|記録を削除
修改记录|Edit log|記録を編集
删除这条记录？|Delete this workout?|この記録を削除しますか？
此操作无法撤销。|This can’t be undone.|この操作は取り消せません。
取消|Cancel|キャンセル
其他页面已更新记录|Your log changed elsewhere|別の画面で記録が更新されました
为避免覆盖新数据，请先导出当前副本，再读取浏览器中保存的版本。读取后本页未保存的更改会被替换。|Export a copy first. Loading the latest version replaces unsaved changes on this page.|現在のデータを書き出してから最新版を読み込んでください。未保存の変更は置き換えられます。
导出本页副本|Export current copy|現在のデータを書き出す
读取浏览器中保存的版本|Load latest version|最新版を読み込む
每组重量 (|Weight per set (|セット重量 (
每组重量|Weight per set|セット重量
清空|Clear|クリア
保存重量|Save weight|重量を保存
修改训练记录|Edit workout|トレーニング記録を編集
动作|Exercise|種目
数量|Amount|回数
修改仅适用于这次记录，不会改变训练计划。|Changes apply only to this workout. Your plan stays the same.|今回の記録のみ変更します。メニューには影響しません。
语言|Language|言語`
    .split("\n")
    .map((line) => {
      const [key, ...values] = line.split("|");
      return [key, values];
    }),
);
export function useText() {
  const lang = useContext(Language);
  function t(key: string) {
    return lang === "zh" ? key : (copy[key]?.[lang === "en" ? 0 : 1] ?? key);
  }
  function nameOf(e: Exercise) {
    return moves[e.icon]?.name === e.name ? t(e.name) : e.name;
  }
  function identify(name: string) {
    return moves.find((m) => name === m.name || name === t(m.name));
  }
  function sets(n: number) {
    return n + " " + (lang === "en" && n === 1 ? "set" : t("组"));
  }
  function exercises(n: number) {
    return n + " " + (lang === "en" && n === 1 ? "exercise" : t("个动作"));
  }
  function setNo(n: number) {
    return lang === "en"
      ? "Set " + n
      : lang === "ja"
        ? n + "セット目"
        : "第 " + n + " 组";
  }
  return { lang, t, nameOf, identify, sets, exercises, setNo };
}
