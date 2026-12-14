import { z } from "zod";
const number = z.number().min(0).max(1000000);
const weight = number.nullable();
const exercise = z.object({
  id: z.string().max(50),
  name: z.string().trim().min(1).max(40),
  kind: z.enum(["load", "body", "time"]),
  icon: z.number().int().min(-1).max(11),
  sets: z.number().int().min(1).max(50),
  amount: number.int().positive(),
  weight,
});
const series = z
  .array(z.object({ w: weight, r: number.int(), done: z.boolean() }))
  .max(50);
const key = z.enum(["leg", "push", "pull"]);
const workout = z.object({
  id: z.string(),
  key,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  start: number.or(z.number().positive()),
  note: z.string().max(500),
  items: z.array(exercise.extend({ rows: series })).max(70),
});
const log = workout.extend({ seconds: number });
export const journal = z.object({
  unit: z.enum(["lb", "kg"]),
  rest: number.int().positive(),
  plans: z
    .array(
      z.object({
        key,
        day: z.number().int().min(1).max(7),
        items: z.array(exercise).max(70),
      }),
    )
    .length(3),
  active: workout.nullable(),
  logs: z.array(log),
});
export type Journal = z.infer<typeof journal>;
export type Workout = z.infer<typeof workout>;
export type Exercise = z.infer<typeof exercise>;
export type Key = z.infer<typeof key>;
export type Log = z.infer<typeof log>;
export const labels = {
  leg: ["LEGS", "腿部训练", "腿部 · 核心", "腿"],
  push: ["PUSH", "推力训练", "胸部 · 肩部 · 肱三头肌", "推"],
  pull: ["PULL", "拉力训练", "背部 · 肩后束 · 肱二头肌", "拉"],
};
const names = [
  "杠铃卧推",
  "器械肩推",
  "哑铃侧平举",
  "蝴蝶机夹胸",
  "绳索三头肌下压",
  "高位下拉",
  "坐姿划船",
  "反向蝴蝶机",
  "哑铃弯举",
  "轻哑铃深蹲",
  "平板支撑",
  "死虫式",
];
export const moves: Exercise[] = names.map((name, icon) => ({
  id: "m" + icon,
  name,
  icon,
  kind: icon === 10 ? "time" : icon === 11 ? "body" : "load",
  sets: 3,
  amount: [8, 10, 12, 12, 12, 10, 10, 12, 10, 10, 30, 10][icon],
  weight: null,
}));
export const initial: Journal = {
  unit: "lb",
  rest: 90,
  plans: [
    { key: "pull", day: 5, items: moves.slice(5, 9) },
    { key: "leg", day: 6, items: moves.slice(9) },
    { key: "push", day: 7, items: moves.slice(0, 5) },
  ],
  active: null,
  logs: [],
};
export const days = [
  "",
  "周一",
  "周二",
  "周三",
  "周四",
  "周五",
  "周六",
  "周日",
];
export const pad = (n: number) => String(n).padStart(2, "0");
export function dateId(d = new Date()) {
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
}
export function shift(d: Date, n: number) {
  const t = new Date(d);
  t.setDate(t.getDate() + n);
  return t;
}
export function show(w: number | null, unit: Journal["unit"]) {
  return w == null
    ? ""
    : String(+(w * (unit === "lb" ? 1 : 0.45359237)).toFixed(2));
}
export function toLb(s: string, unit: Journal["unit"]) {
  return s === "" ? null : +s / (unit === "lb" ? 1 : 0.45359237);
}
export function clock(s: number) {
  return (
    (s >= 3600 ? pad(Math.floor(s / 3600)) + ":" : "") +
    pad(Math.floor(s / 60) % 60) +
    ":" +
    pad(s % 60)
  );
}
export function count(a: Workout) {
  return a.items.reduce((n, e) => n + e.rows.filter((r) => r.done).length, 0);
}
export function volume(a: Workout) {
  return a.items.reduce(
    (n, e) =>
      n +
      e.rows.reduce(
        (v, r) => v + (r.done && e.kind === "load" ? (r.w || 0) * r.r : 0),
        0,
      ),
    0,
  );
}
