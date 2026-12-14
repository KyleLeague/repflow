"use client";
import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  Dumbbell,
  History,
  CalendarDays,
  Settings,
  Play,
  Pause,
  Timer,
  RotateCcw,
  Check,
  ChevronRight,
  Plus,
  X,
  Ellipsis,
  Pencil,
  Trash2,
  Layers3,
  Clock3,
  CloudCheck,
  ClipboardList,
  CalendarRange,
  Download,
  ChevronUp,
  ChevronDown,
  Save,
} from "lucide-react";
import {
  type Journal,
  type Exercise,
  type Key,
  type Workout,
  type Log,
  labels as baseLabels,
  days as baseDays,
  dateId,
  shift,
  clock,
  show,
  toLb,
  count,
  volume,
  moves,
} from "./model";
import { useJournal } from "./sync";
const tabs = ["训练", "训练计划", "历史记录"];
const groups = [
  "胸部",
  "肩部",
  "肩部",
  "胸部",
  "肱三头肌",
  "背部",
  "背部",
  "肩后束",
  "肱二头肌",
  "腿部",
  "核心",
  "核心",
];
const fromDate = (d: string) => new Date(d + "T12:00:00");
const weekDay = (d: Date) => d.getDay() || 7;

const uid = () => crypto.randomUUID();
function thumb(e: Exercise) {
  return e.icon < 0 ? (
    <span className="pic custom">
      <Dumbbell />
    </span>
  ) : (
    <span
      aria-hidden
      className="pic"
      style={{
        backgroundPosition:
          ((e.icon % 4) * 100) / 3 + "% " + Math.floor(e.icon / 4) * 50 + "%",
      }}
    />
  );
}
function makeItem(e: Exercise) {
  return {
    ...e,
    rows: Array.from({ length: e.sets }, () => ({
      w: e.weight,
      r: e.amount,
      done: false,
    })),
  };
}
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const { t, lang, nameOf, identify, setNo } = useText();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      aria-label={title}
    >
      <div className="inside">
        <div className="between modalTitle">
          <h2>{title}</h2>
          <button className="ic" aria-label={t("关闭")} onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Unit({
  unit,
  change,
}: {
  unit: Journal["unit"];
  change: (v: Journal["unit"]) => void;
}) {
  return (
    <div className="switch">
      {(["kg", "lb"] as const).map((u) => (
        <button
          key={u}
          className={unit === u ? "chosen" : ""}
          aria-pressed={unit === u}
          onClick={() => change(u)}
        >
          {u}
        </button>
      ))}
    </div>
  );
}
function Rest({ length }: { length: number }) {
  const { t, lang, nameOf, identify, setNo } = useText();
  const [left, set] = useState(length),
    [end, run] = useState(0);
  useEffect(() => {
    if (!end) return;
    function tick() {
      const t = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      set(t);
      if (!t) {
        run(0);
        navigator.vibrate?.(300);
      }
    }
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [end]);
  function adjust(n: number) {
    const l = Math.min(3600, Math.max(5, left + n));
    set(l);
    if (end) run(end + (l - left) * 1000);
  }
  return (
    <section className="panel rest">
      <div className="between">
        <h3>
          <Timer />
          {t("组间休息")}
        </h3>
        <button
          className="ic"
          aria-label={t("重置计时")}
          onClick={() => {
            run(0);
            set(length);
          }}
        >
          <RotateCcw size={18} />
        </button>
      </div>
      <div className="restLine">
        <button className="adjust" onClick={() => adjust(-15)}>
          −15s
        </button>
        <strong className={!left ? "red" : ""}>
          {left ? clock(left) : t("时间到")}
        </strong>
        <button className="adjust" onClick={() => adjust(15)}>
          +15s
        </button>
      </div>
      <button
        className="soft wide"
        onClick={() => {
          if (end) run(0);
          else {
            set(left || length);
            run(Date.now() + (left || length) * 1000);
          }
        }}
      >
        {end ? (
          <Pause size={16} fill="currentColor" />
        ) : (
          <Play size={16} fill="currentColor" />
        )}
        {end ? t("暂停") : t("开始计时")}
      </button>
    </section>
  );
}
function Field({
  value,
  weight = false,
  label,
  change,
  disabled = false,
}: {
  value: string;
  weight?: boolean;
  label: string;
  change: (n: string) => void;
  disabled?: boolean;
}) {
  const [draft, set] = useState<string | null>(null);
  return (
    <input
      aria-label={label}
      inputMode={weight ? "decimal" : "numeric"}
      value={draft ?? value}
      placeholder="—"
      disabled={disabled}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        const n = e.target.value.replace(",", ".");
        if ((weight ? /^\d{0,5}(\.\d{0,2})?$/ : /^\d{0,5}$/).test(n)) {
          set(n);
          if (n !== ".") change(n);
        }
      }}
      onBlur={() => set(null)}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
}
function Editor({
  initial,
  unit,
  submit,
  remove,
  move,
  close,
  index,
  total,
}: {
  initial?: Exercise;
  unit: Journal["unit"];
  submit: (e: Exercise) => void;
  remove: () => void;
  move: (n: number) => void;
  close: () => void;
  index: number;
  total: number;
}) {
  const { t, lang, nameOf, identify, setNo } = useText();
  const [e, set] = useState<Exercise>(
    initial || {
      id: uid(),
      name: "",
      icon: -1,
      kind: "load",
      amount: 10,
      weight: null,
      sets: 3,
    },
  );
  const [deleting, ask] = useState(false);
  const valid = e.name.trim() && e.amount > 0 && e.sets > 0 && e.sets <= 50;
  if (deleting)
    return (
      <Modal title={t("删除动作？")} close={close}>
        <p>
          {t("移除「")}
          {nameOf(e)}
          {t("」及本次对应的组数。已保存的历史记录会保留。")}
        </p>
        <button className="primary wide" onClick={remove}>
          {t("确认删除")}
        </button>
      </Modal>
    );
  return (
    <Modal title={initial ? t("编辑动作") : t("添加动作")} close={close}>
      <label>
        {t("动作名称")}
        <input
          value={nameOf(e)}
          placeholder={t("输入动作名称")}
          maxLength={40}
          onChange={(v) => {
            const name = v.target.value;
            const hit = identify(name);
            set({ ...e, name: hit?.name ?? name, icon: hit?.icon ?? -1 });
          }}
        />
      </label>
      {!initial && (
        <div className="library">
          {moves.map((m) => (
            <button key={m.id} onClick={() => set({ ...m, id: e.id })}>
              {nameOf(m)}
            </button>
          ))}
        </div>
      )}
      <label>{t("记录方式")}</label>
      <div className="choices">
        {(["load", "body", "time"] as const).map((kind, i) => (
          <button
            key={kind}
            className={e.kind === kind ? "selected" : ""}
            onClick={() =>
              set({ ...e, kind, weight: kind === "load" ? e.weight : null })
            }
          >
            {[t("负重"), t("自重"), t("计时")][i]}
          </button>
        ))}
      </div>
      <div className="fields">
        <label>
          {t("组数")}
          <Field
            value={String(e.sets || "")}
            label={t("组数")}
            change={(s) => set({ ...e, sets: +s })}
          />
        </label>
        <label>
          {e.kind === "time" ? t("每组秒数") : t("每组次数")}
          <Field
            value={String(e.amount || "")}
            label={t("每组目标")}
            change={(s) => set({ ...e, amount: +s })}
          />
        </label>
        {e.kind === "load" && (
          <label>
            {t("重量 (")}
            {unit})
            <Field
              value={show(e.weight, unit)}
              weight
              label={t("重量")}
              change={(s) => set({ ...e, weight: toLb(s, unit) })}
            />
          </label>
        )}
      </div>
      {e.sets > 50 && <p>{t("最多 50 组")}</p>}
      {initial && (
        <div className="order between">
          <span>{t("动作顺序")}</span>
          <div className="flex">
            <button
              disabled={index === 0}
              className="soft"
              onClick={() => move(-1)}
            >
              <ChevronUp />
              {t("上移")}
            </button>
            <button
              className="soft"
              disabled={index === total - 1}
              onClick={() => move(1)}
            >
              <ChevronDown />
              {t("下移")}
            </button>
          </div>
        </div>
      )}
      <div className="footer">
        {initial && (
          <button className="danger" onClick={() => ask(true)}>
            <Trash2 size={17} />
            {t("删除")}
          </button>
        )}
        <button
          className="primary grow"
          disabled={!valid}
          onClick={() => submit({ ...e, name: e.name.trim() })}
        >
          {initial ? t("保存修改") : t("添加动作")}
        </button>
      </div>
    </Modal>
  );
}
type Dialog =
  | "settings"
  | "days"
  | "exercise"
  | "finish"
  | "abandon"
  | "detail"
  | "delete"
  | "weight"
  | "correct"
  | null;
function App({ change }: { change: (v: Lang) => void }) {
  const { t, lang, nameOf, sets, exercises, setNo } = useText();
  const days =
    lang === "zh"
      ? baseDays
      : lang === "en"
        ? ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        : [
            "",
            t("月曜"),
            t("火曜"),
            t("水曜"),
            t("木曜"),
            t("金曜"),
            t("土曜"),
            t("日曜"),
          ];
  const labels = Object.fromEntries(
    Object.entries(baseLabels).map(([k, v]) => [k, v.map(t)]),
  ) as typeof baseLabels;
  const pretty = (date: Date) =>
    date.toLocaleDateString(
      lang === "zh" ? "zh-CN" : lang === "ja" ? "ja-JP" : "en-CA",
      {
        year: "numeric",
        month: lang === "en" ? "short" : "long",
        day: "numeric",
      },
    );

  const { data: d, status, save, send, load } = useJournal();
  const { plans, unit, active: a, logs } = d;
  const [tab, go] = useState(0),
    [selected, pick] = useState<Key | null>(null),
    [modal, open] = useState<Dialog>(null),
    [index, at] = useState(-1),
    [now, time] = useState(0),
    [detail, view] = useState<Log | null>(null),
    [remember, rememberWeight] = useState(true),
    [filter, choose] = useState("all");
  const [notice, tell] = useState("");
  const [dayDraft, daysSet] = useState(plans);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function toast(s: string) {
    tell(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => tell(""), 2400);
  }
  useEffect(() => {
    time(Date.now());
    const t = setInterval(() => time(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const today = new Date(now),
    wd = weekDay(today),
    sorted = plans.slice().sort((x, y) => x.day - y.day);
  const next = sorted.find((p) => p.day >= wd) || sorted[0];
  const live = !!a && tab === 0;
  const plan =
    (live
      ? plans.find((p) => p.key === a.key)
      : plans.find((p) => p.key === selected)) || next;
  const key = plan.key,
    meta = labels[key],
    items = live ? a.items : plan.items;
  const todayId = dateId(today),
    sessionDate = live
      ? fromDate(a.date)
      : shift(today, (plan.day - wd + 7) % 7);
  const total = items.reduce((n, e) => n + e.sets, 0);
  const elapsed = a ? Math.max(0, Math.floor((now - a.start) / 1000)) : 0;
  const done = a ? count(a) : 0;
  const edited = items[index];
  function close() {
    open(null);
  }
  function changeUnit(u: Journal["unit"]) {
    save({ ...d, unit: u });
  }
  function openDays() {
    daysSet(plans);
    open("days");
  }
  function edit(i: number) {
    at(i);
    open("exercise");
  }
  function updateActive(x: Partial<Workout>) {
    if (a) save({ ...d, active: { ...a, ...x } });
  }
  function updateItems(newItems: Exercise[]) {
    if (live) {
      updateActive({
        items: newItems.map((e) => {
          const old = a.items.find((m) => m.id === e.id);
          if (!old || old.kind !== e.kind) return makeItem(e);
          return {
            ...e,
            rows: makeItem(e).rows.map((r, i) => {
              const prev = old.rows[i];
              if (!prev) return r;
              if (prev.done) return prev;
              return {
                ...prev,
                ...(old.amount !== e.amount ? { r: e.amount } : {}),
                ...(old.weight !== e.weight ? { w: e.weight } : {}),
              };
            }),
          };
        }),
      });
    } else
      save({
        ...d,
        plans: plans.map((p) =>
          p.key === key ? { ...p, items: newItems } : p,
        ),
      });
    close();
  }
  function replaceItem(e: Exercise) {
    updateItems(
      index === -1 ? [...items, e] : items.map((m, i) => (i === index ? e : m)),
    );
  }
  function move(n: number) {
    const list = items.slice();
    list.splice(index, 1);
    list.splice(index + n, 0, items[index]);
    updateItems(list);
  }
  function start() {
    save({
      ...d,
      active: {
        id: uid(),
        key,
        date: todayId,
        start: Date.now(),
        note: "",
        items: items.map(makeItem),
      },
    });
    go(0);
    pick(key);
    window.scrollTo(0, 0);
  }
  function row(
    i: number,
    j: number,
    changes: Partial<Workout["items"][0]["rows"][0]>,
  ) {
    if (!a) return;
    updateActive({
      items: a.items.map((e, k) =>
        k !== i
          ? e
          : {
              ...e,
              rows: e.rows.map((r, h) => (j !== h ? r : { ...r, ...changes })),
            },
      ),
    });
  }
  function finish() {
    if (!a || !done) return;
    const log: Log = {
      ...a,
      seconds: elapsed,
      items: a.items
        .map((e) => ({ ...e, rows: e.rows.filter((r) => r.done) }))
        .filter((e) => e.rows.length),
    };
    const updated = plans.map((p) =>
      p.key !== a.key || !remember
        ? p
        : {
            ...p,
            items: p.items.map((e) => {
              const entry = log.items.find(
                (x) => x.id === e.id && x.kind === e.kind && x.name === e.name,
              );
              const last = entry?.rows.filter((r) => r.w != null).at(-1)?.w;
              return last != null ? { ...e, weight: last } : e;
            }),
          },
    );
    save({ ...d, plans: updated, logs: [log, ...logs], active: null });
    close();
    view(log);
    open("detail");
    pick(a.key);
    window.scrollTo(0, 0);
  }
  function exportFile() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "repflow-" + todayId + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  function nav(i: number) {
    go(i);
    if (i === 0 && a) pick(a.key);
    window.scrollTo(0, 0);
  }
  function topNav() {
    return tabs.map((tabName, i) => {
      const Icon = [Dumbbell, CalendarDays, History][i];
      return (
        <button
          key={tabName}
          aria-pressed={tab === i}
          className={tab === i ? "on" : ""}
          onClick={() => nav(i)}
        >
          <Icon size={19} />
          {t(tabName)}
          {i === 0 && a && <span className="dot" />}
        </button>
      );
    });
  }
  const dayLabel =
    plan.day === wd
      ? t("今日训练")
      : next.key === key
        ? t("下次训练")
        : t("计划训练");
  const visible = logs
    .filter((l) => filter === "all" || filter === l.key)
    .sort((x, y) => y.date.localeCompare(x.date) || y.start - x.start);
  const dateInput = live && (
    <input
      type="date"
      aria-label={t("训练日期")}
      value={a.date}
      max={todayId}
      onChange={(e) => {
        if (e.target.value && e.target.value <= todayId)
          updateActive({ date: e.target.value });
      }}
    />
  );
  return (
    <>
      <header>
        <div className="wrap bar">
          <button className="brand" onClick={() => nav(0)}>
            <img src="./repflow.svg" alt="" />
            REPFLOW
          </button>
          <nav>{topNav()}</nav>
          <div className="tools">
            <div
              className="switch languages"
              role="group"
              aria-label={t("语言")}
            >
              {(["zh", "en", "ja"] as const).map((v, i) => (
                <button
                  key={v}
                  aria-label={["简体中文", "English", "日本語"][i]}
                  lang={v}
                  className={v === lang ? "chosen" : ""}
                  aria-pressed={v === lang}
                  onClick={() => change(v)}
                >
                  {["中", "EN", "日"][i]}
                </button>
              ))}
            </div>
            <Unit unit={unit} change={changeUnit} />
            <i />
            <button
              className="ic"
              aria-label={t("设置")}
              onClick={() => open("settings")}
            >
              <Settings size={22} />
            </button>
          </div>
        </div>
      </header>
      <nav className="bottom">{topNav()}</nav>
      {status === "loading" || !now ? (
        <div className="loading">{t("正在读取训练计划…")}</div>
      ) : status === "error" ? (
        <div className="loading">
          {t("无法读取训练计划，请检查浏览器存储权限。")}
          <button className="soft" onClick={() => load()}>
            {t("重新加载")}
          </button>
        </div>
      ) : (
        <main className="wrap">
          {status === "failed" && (
            <div className="alert">
              {t("更改尚未保存") + " "}
              <button onClick={send}>{t("重试")}</button>
            </div>
          )}
          {status === "full" && (
            <div className="alert">
              {t("记录已满，请先导出备份并清理旧记录。")}
              <button onClick={exportFile}>{t("导出")}</button>
            </div>
          )}
          {tab === 0 && (
            <section className="hero">
              <div className="heroContent">
                <div className="date">
                  <CalendarDays size={17} />
                  {pretty(sessionDate)}
                  <span>{days[weekDay(sessionDate)]}</span>
                  <b>{live ? t("训练中") : dayLabel}</b>
                </div>
                <h1>
                  <em>{meta[0]}</em>
                  {lang === "en" ? "" : meta[1]}
                </h1>
                <div className={live ? "stats ongoing" : "stats"}>
                  <span>
                    <Dumbbell />
                    {exercises(items.length)}
                  </span>
                  <i />
                  <span>
                    <Layers3 />
                    {live ? done + " / " : ""}
                    {sets(total)}
                  </span>
                  <i />
                  <span>
                    {live ? (
                      <>
                        <Clock3 />
                        {clock(elapsed)}
                      </>
                    ) : (
                      meta[2]
                    )}
                  </span>
                </div>
                <div className="flex heroAction">
                  {live ? (
                    <>
                      <button
                        className="primary"
                        onClick={() => open("finish")}
                      >
                        <Check />
                        {t("结束训练")}
                      </button>
                      <button
                        className="ic"
                        aria-label={t("放弃训练")}
                        onClick={() => open("abandon")}
                      >
                        <X />
                      </button>
                    </>
                  ) : (
                    <button
                      className="primary"
                      disabled={!total}
                      onClick={start}
                    >
                      <Play size={17} fill="currentColor" />
                      {t("开始训练")}
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}
          {tab === 1 && (
            <div className="pageTitle between">
              <h2>{t("训练计划")}</h2>
              <button className="soft" onClick={openDays}>
                <CalendarRange size={18} />
                {t("调整训练日")}
              </button>
            </div>
          )}
          {tab !== 2 ? (
            <div className={"columns " + (live ? "active" : "")}>
              <div className="maincol">
                {live && (
                  <section className="panel progress">
                    <div className="between">
                      <strong>
                        {t("已完成") + " "}
                        {done} / {sets(total)}
                      </strong>
                      {dateInput}
                    </div>
                    <div className="track">
                      <div
                        style={{
                          width: (total ? (done / total) * 100 : 0) + "%",
                        }}
                      />
                    </div>
                  </section>
                )}
                <section className={"panel list " + (live ? "inSession" : "")}>
                  <div className="between panelHead">
                    <h2>
                      {tab === 1 ? meta[0] + " · " : ""}
                      {t("训练动作") + " "}
                      <small>{items.length}</small>
                    </h2>
                    <button
                      className="add"
                      disabled={items.length >= 70}
                      onClick={() => edit(-1)}
                    >
                      <Plus size={18} />
                      {t("添加动作")}
                    </button>
                  </div>
                  {items.length === 0 && (
                    <div className="empty">
                      {t("还没有动作，点击「添加动作」开始。")}
                    </div>
                  )}
                  {!live
                    ? items.map((e, i) => (
                        <div key={e.id} className="exercise">
                          <button className="name" onClick={() => edit(i)}>
                            {thumb(e)}
                            <div>
                              <strong>{nameOf(e)}</strong>
                              <span>
                                {t(groups[e.icon] || "") || t("自定义")}
                              </span>
                            </div>
                          </button>
                          <button className="targets" onClick={() => edit(i)}>
                            {sets(e.sets)} <span>×</span> {e.amount}{" "}
                            {e.kind === "time" ? t("秒") : t("次")}
                          </button>
                          <button
                            className={
                              "weight " + (e.kind === "load" ? "" : "plain")
                            }
                            aria-label={
                              nameOf(e) +
                              " " +
                              (e.kind === "load" ? t("重量") : t("目标"))
                            }
                            onClick={() => {
                              at(i);
                              open(e.kind === "load" ? "weight" : "exercise");
                            }}
                          >
                            {e.kind === "load" ? (
                              <>
                                {show(e.weight, unit) || "—"}{" "}
                                <span>{unit}</span>
                              </>
                            ) : e.kind === "body" ? (
                              t("自重")
                            ) : (
                              t("计时")
                            )}
                          </button>
                          <button
                            className="ic more"
                            aria-label={t("编辑") + " " + nameOf(e)}
                            onClick={() => edit(i)}
                          >
                            <Ellipsis />
                          </button>
                        </div>
                      ))
                    : a.items.map((e, i) => {
                        const prev = logs
                          .filter((l) => l.date <= a.date)
                          .sort((x, y) => y.date.localeCompare(x.date))
                          .flatMap((l) => l.items)
                          .find((x) => x.name === e.name && x.kind === e.kind);
                        return (
                          <div className="sessionItem" key={e.id}>
                            <div className="between">
                              <button className="name" onClick={() => edit(i)}>
                                {thumb(e)}
                                <div>
                                  <strong>{nameOf(e)}</strong>
                                  <span>
                                    {e.rows.filter((r) => r.done).length} /{" "}
                                    {sets(e.sets)}
                                  </span>
                                </div>
                              </button>
                              <button
                                className="ic"
                                onClick={() => edit(i)}
                                aria-label={t("编辑") + " " + nameOf(e)}
                              >
                                <Ellipsis />
                              </button>
                            </div>
                            <div className="setGrid heads">
                              <span>{lang === "en" ? "Set" : t("组")}</span>
                              <span>
                                {t("上次")}
                                {e.kind === "load" ? " (" + unit + ")" : ""}
                              </span>
                              <span>
                                {e.kind === "load"
                                  ? t("重量 (") + unit + ")"
                                  : t("方式")}
                              </span>
                              <span>
                                {e.kind === "time" ? t("秒数") : t("次数")}
                              </span>
                              <span>{t("完成")}</span>
                            </div>
                            {e.rows.map((r, j) => {
                              const last = prev?.rows[j];
                              return (
                                <div
                                  className={
                                    "setGrid " + (r.done ? "ticked" : "")
                                  }
                                  key={j}
                                >
                                  <b>{j + 1}</b>
                                  <span>
                                    {last
                                      ? (e.kind === "load"
                                          ? (show(last.w, unit) || "—") + " × "
                                          : "") +
                                        last.r +
                                        (e.kind === "time" ? "s" : "")
                                      : "—"}
                                  </span>
                                  {e.kind === "load" ? (
                                    <Field
                                      label={
                                        nameOf(e) +
                                        " " +
                                        setNo(j + 1) +
                                        " " +
                                        t("重量")
                                      }
                                      weight
                                      value={show(r.w, unit)}
                                      change={(s) =>
                                        row(i, j, { w: toLb(s, unit) })
                                      }
                                    />
                                  ) : (
                                    <span>
                                      {e.kind === "time"
                                        ? t("计时")
                                        : t("自重")}
                                    </span>
                                  )}
                                  <Field
                                    label={
                                      nameOf(e) +
                                      " " +
                                      setNo(j + 1) +
                                      " " +
                                      t("数量")
                                    }
                                    value={String(r.r || "")}
                                    change={(s) =>
                                      row(i, j, {
                                        r: +s,
                                        ...(!+s ? { done: false } : {}),
                                      })
                                    }
                                  />
                                  <button
                                    aria-label={
                                      nameOf(e) +
                                      " " +
                                      setNo(j + 1) +
                                      " " +
                                      t("完成")
                                    }
                                    aria-pressed={r.done}
                                    className="box"
                                    onClick={() => {
                                      if (!r.r)
                                        return toast(
                                          t("请填写实际") +
                                            (e.kind === "time"
                                              ? t("秒数")
                                              : t("次数")),
                                        );
                                      row(i, j, { done: !r.done });
                                    }}
                                  >
                                    <Check />
                                  </button>
                                </div>
                              );
                            })}
                            <button
                              className="soft wide"
                              disabled={e.sets >= 50}
                              onClick={() =>
                                updateActive({
                                  items: a.items.map((x, k) =>
                                    k === i
                                      ? {
                                          ...x,
                                          sets: x.sets + 1,
                                          rows: [
                                            ...x.rows,
                                            {
                                              ...x.rows[x.rows.length - 1],
                                              done: false,
                                            },
                                          ],
                                        }
                                      : x,
                                  ),
                                })
                              }
                            >
                              <Plus size={16} />
                              {t("加一组")}
                            </button>
                          </div>
                        );
                      })}
                </section>
                {live && (
                  <button
                    className="primary wide end"
                    onClick={() => open("finish")}
                  >
                    <Check />
                    {t("结束训练")}
                  </button>
                )}
              </div>
              <aside>
                {!live && (
                  <section className="panel week">
                    <div className="between">
                      <h3>
                        <CalendarDays />
                        {t("每周计划")}
                      </h3>
                      <button
                        aria-label={t("编辑训练日")}
                        className="ic"
                        onClick={openDays}
                      >
                        <Pencil size={17} />
                      </button>
                    </div>
                    <div className="dayList">
                      {sorted.map((p) => {
                        const selected = key === p.key;
                        const checked = logs.some(
                          (l) =>
                            l.key === p.key &&
                            l.date >= dateId(shift(today, 1 - wd)) &&
                            l.date <= todayId,
                        );
                        return (
                          <button
                            className={"day " + (selected ? "current" : "")}
                            key={p.key}
                            onClick={() => pick(p.key)}
                            aria-pressed={selected}
                          >
                            <span>{days[p.day]}</span>
                            <b>{labels[p.key][0]}</b>
                            {lang !== "en" && <span>{labels[p.key][3]}</span>}
                            {checked ? (
                              <Check size={18} />
                            ) : p.day === wd ? (
                              <small>{t("今天")}</small>
                            ) : null}
                            <ChevronRight className="chev" size={17} />
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}
                {tab === 0 ? (
                  <Rest key={d.rest} length={d.rest} />
                ) : (
                  <section className="panel instructions">
                    <h3>
                      <ClipboardList />
                      {t("计划概览")}
                    </h3>
                    <p>
                      {t("每周") + " "}
                      {plans.length}
                      {" " + t("天，共") + " "}
                      {plans.reduce((n, p) => n + p.items.length, 0)}
                      {" " + t("个动作。")}
                    </p>
                    <p>
                      {t(
                        "点击动作可修改组数、次数和顺序。调整计划后，已开始的训练保持不变。",
                      )}
                    </p>
                  </section>
                )}
              </aside>
            </div>
          ) : (
            <>
              <div className="pageTitle between">
                <h2>{t("历史记录")}</h2>
                <button className="soft" onClick={exportFile}>
                  <Download size={18} />
                  {t("导出数据")}
                </button>
              </div>
              <div className="choices filters">
                {["all", "leg", "push", "pull"].map((f, i) => (
                  <button
                    key={f}
                    onClick={() => choose(f)}
                    className={filter === f ? "selected" : ""}
                  >
                    {[t("全部"), "LEGS", "PUSH", "PULL"][i]}
                  </button>
                ))}
              </div>
              <section className="panel records">
                {!visible.length ? (
                  <div className="empty">
                    <History size={42} />
                    <strong>{t("暂无记录")}</strong>
                    <p>{t("完成训练后，可以在这里回看每组重量和次数。")}</p>
                    <button
                      className="primary"
                      onClick={() => {
                        if (filter !== "all") pick(filter as Key);
                        nav(0);
                      }}
                    >
                      {a ? t("继续训练") : t("去训练")}
                    </button>
                  </div>
                ) : (
                  visible.map((l) => (
                    <button
                      className="record"
                      key={l.id}
                      onClick={() => {
                        view(l);
                        open("detail");
                      }}
                    >
                      <b>{labels[l.key][0]}</b>
                      <div>
                        <strong>{pretty(fromDate(l.date))}</strong>
                        <span>
                          {exercises(l.items.length)} · {sets(count(l))} ·{" "}
                          {clock(l.seconds)}
                        </span>
                      </div>
                      <ChevronRight />
                    </button>
                  ))
                )}
              </section>
            </>
          )}
        </main>
      )}
      {modal === "settings" && (
        <Modal title={t("训练设置")} close={close}>
          <div className="setting between">
            {t("重量单位")}
            <Unit unit={unit} change={changeUnit} />
          </div>
          <div className="setting">
            {t("默认组间休息")}
            <div className="choices">
              {[60, 90, 120, 180].map((n) => (
                <button
                  key={n}
                  className={d.rest === n ? "selected" : ""}
                  onClick={() => save({ ...d, rest: n })}
                >
                  {n}
                  {" " + t("秒")}
                </button>
              ))}
            </div>
          </div>
          <button className="soft wide" onClick={exportFile}>
            <Download size={17} />
            {t("导出全部数据 (JSON)")}
          </button>
          <p className="sync">
            <CloudCheck size={18} />
            {status === "saved"
              ? t("已保存在本浏览器")
              : status === "saving"
                ? t("正在保存…")
                : t("暂未保存")}
          </p>
        </Modal>
      )}
      {modal === "days" && (
        <Modal title={t("调整训练日")} close={close}>
          {dayDraft.map((p) => (
            <div className="setting" key={p.key}>
              <strong>
                {labels[p.key][0]} · {labels[p.key][1]}
              </strong>
              <div className="choices weekdays">
                {days.slice(1).map((day, j) => (
                  <button
                    key={day}
                    className={p.day === j + 1 ? "selected" : ""}
                    onClick={() =>
                      daysSet(
                        dayDraft.map((q) =>
                          q.key === p.key
                            ? { ...q, day: j + 1 }
                            : q.day === j + 1
                              ? { ...q, day: p.day }
                              : q,
                        ),
                      )
                    }
                  >
                    {lang === "zh"
                      ? day.slice(1)
                      : lang === "ja"
                        ? day[0]
                        : day}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <p>{t("选择已有训练的日期，会自动交换两个训练日。")}</p>
          <button
            className="primary wide"
            onClick={() => {
              save({ ...d, plans: dayDraft });
              close();
            }}
          >
            {t("保存计划")}
          </button>
        </Modal>
      )}
      {modal === "exercise" && (
        <Editor
          unit={unit}
          initial={edited}
          close={close}
          index={index}
          total={items.length}
          submit={replaceItem}
          remove={() => updateItems(items.filter((_, i) => i !== index))}
          move={move}
        />
      )}
      {modal === "weight" && edited && (
        <WeightModal
          e={edited}
          unit={unit}
          submit={replaceItem}
          close={close}
        />
      )}
      {modal === "finish" && a && (
        <Modal title={t("结束训练")} close={close}>
          {done ? (
            <>
              <p>
                {lang === "en" ? (
                  "Only checked sets will be saved (" + done + ")."
                ) : (
                  <>
                    {t("将记录已勾选的") + " "}
                    {done}
                    {" " + t("组，未勾选的组不会计入。")}
                  </>
                )}
              </p>
              <div className="between setting">
                {t("训练日期")}
                {dateInput}
              </div>
              <label>
                {t("训练备注")}
                <textarea
                  placeholder={t("记录今天的感受（选填）")}
                  value={a.note}
                  maxLength={500}
                  onChange={(e) => updateActive({ note: e.target.value })}
                />
              </label>
              <label className="remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => rememberWeight(e.target.checked)}
                />
                {t("下次沿用每个动作最后完成的重量")}
              </label>
              <button className="primary wide" onClick={finish}>
                <Save size={18} />
                {t("保存训练")}
              </button>
            </>
          ) : (
            <>
              <p>{t("还没有完成的组。请先勾选实际完成的组。")}</p>
              <button className="primary wide" onClick={close}>
                {t("继续训练")}
              </button>
              <button className="danger wide" onClick={() => open("abandon")}>
                {t("放弃本次训练")}
              </button>
            </>
          )}
        </Modal>
      )}
      {modal === "abandon" && (
        <Modal title={t("放弃本次训练？")} close={close}>
          <p>{t("这次未结束的训练数据会被删除，原计划保持不变。")}</p>
          <div className="footer">
            <button className="soft grow" onClick={close}>
              {t("继续训练")}
            </button>
            <button
              className="primary grow"
              onClick={() => {
                save({ ...d, active: null });
                close();
              }}
            >
              {t("确认放弃")}
            </button>
          </div>
        </Modal>
      )}
      {modal === "detail" && detail && (
        <Modal
          title={labels[detail.key][0] + " " + t("· 训练记录")}
          close={close}
        >
          <p>
            {pretty(fromDate(detail.date))} · {clock(detail.seconds)} ·{" "}
            {sets(count(detail))}
          </p>
          {volume(detail) > 0 && (
            <p>
              {t("负重训练总量")}
              {(+show(volume(detail), unit)).toLocaleString()} {unit}
            </p>
          )}
          {detail.items.map((e) => (
            <div key={e.id} className="result">
              {thumb(e)}
              <div>
                <strong>{nameOf(e)}</strong>
                <span>
                  {e.rows
                    .map(
                      (r) =>
                        (e.kind === "load"
                          ? (r.w === null
                              ? t("未填重量")
                              : show(r.w, unit) + " " + unit) + " × "
                          : "") +
                        r.r +
                        (e.kind === "time" ? " " + t("秒") : " " + t("次")),
                    )
                    .join("　/　")}
                </span>
              </div>
            </div>
          ))}
          {detail.note && <p className="note">{detail.note}</p>}
          <div className="footer">
            <button className="danger" onClick={() => open("delete")}>
              <Trash2 size={17} />
              {t("删除记录")}
            </button>
            <button className="soft grow" onClick={() => open("correct")}>
              <Pencil size={16} />
              {t("修改记录")}
            </button>
          </div>
        </Modal>
      )}
      {modal === "correct" && detail && (
        <Correction
          initial={detail}
          unit={unit}
          close={() => open("detail")}
          submit={(entry) => {
            save({
              ...d,
              logs: logs.map((l) => (l.id === entry.id ? entry : l)),
            });
            view(entry);
            open("detail");
          }}
        />
      )}
      {modal === "delete" && detail && (
        <Modal title={t("删除这条记录？")} close={close}>
          <p>{t("此操作无法撤销。")}</p>
          <div className="footer">
            <button className="soft grow" onClick={() => open("detail")}>
              {t("取消")}
            </button>
            <button
              className="primary grow"
              onClick={() => {
                save({ ...d, logs: logs.filter((l) => l.id !== detail.id) });
                close();
              }}
            >
              {t("删除")}
            </button>
          </div>
        </Modal>
      )}
      {status === "conflict" && (
        <Modal title={t("其他页面已更新记录")} close={() => {}}>
          <p>
            {t(
              "为避免覆盖新数据，请先导出当前副本，再读取浏览器中保存的版本。读取后本页未保存的更改会被替换。",
            )}
          </p>
          <button className="soft wide" onClick={exportFile}>
            {t("导出本页副本")}
          </button>
          <div className="footer">
            <button
              className="primary grow"
              onClick={() => {
                close();
                load(true);
              }}
            >
              {t("读取浏览器中保存的版本")}
            </button>
          </div>
        </Modal>
      )}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </>
  );
}
function WeightModal({
  e,
  unit,
  submit,
  close,
}: {
  e: Exercise;
  unit: Journal["unit"];
  submit: (e: Exercise) => void;
  close: () => void;
}) {
  const { t, lang, nameOf, identify, setNo } = useText();
  const [w, set] = useState(e.weight);
  return (
    <Modal title={nameOf(e)} close={close}>
      <label>
        {t("每组重量 (")}
        {unit})
        <Field
          value={show(w, unit)}
          label={t("每组重量")}
          weight
          change={(value) => set(toLb(value, unit))}
        />
      </label>
      <div className="choices">
        {[-5, -2.5, 2.5, 5].map((n) => (
          <button
            key={n}
            onClick={() =>
              set(
                toLb(
                  String(Math.min(99999, Math.max(0, +show(w, unit) + n))),
                  unit,
                ),
              )
            }
          >
            {n > 0 ? "+" : ""}
            {n}
          </button>
        ))}
      </div>
      <div className="footer">
        <button className="soft" onClick={() => set(null)}>
          {t("清空")}
        </button>
        <button
          className="primary grow"
          onClick={() => submit({ ...e, weight: w })}
        >
          {t("保存重量")}
        </button>
      </div>
    </Modal>
  );
}
function Correction({
  initial,
  unit,
  close,
  submit,
}: {
  initial: Log;
  unit: Journal["unit"];
  close: () => void;
  submit: (next: Log) => void;
}) {
  const { t, lang, nameOf, identify, setNo } = useText();
  const [draft, update] = useState(initial);
  const valid = draft.items.every(
    (e) => e.name.trim() && e.rows.every((r) => r.r > 0),
  );
  function patch(i: number, changes: Partial<Log["items"][0]>) {
    update({
      ...draft,
      items: draft.items.map((e, k) => (k === i ? { ...e, ...changes } : e)),
    });
  }
  return (
    <Modal title={t("修改训练记录")} close={close}>
      <div className="between setting">
        {t("训练日期")}
        <input
          type="date"
          aria-label={t("训练日期")}
          value={draft.date}
          max={dateId()}
          onChange={(v) => {
            if (v.target.value && v.target.value <= dateId())
              update({ ...draft, date: v.target.value });
          }}
        />
      </div>
      {draft.items.map((e, i) => (
        <div key={e.id} className="correction">
          <input
            aria-label={t("动作") + (i + 1)}
            maxLength={40}
            value={nameOf(e)}
            onChange={(v) =>
              patch(i, {
                name: identify(v.target.value)?.name ?? v.target.value,
                icon: identify(v.target.value)?.icon ?? -1,
              })
            }
          />
          {e.rows.map((r, j) => (
            <div className="flex" key={j}>
              <span>{setNo(j + 1)}</span>
              {e.kind === "load" && (
                <>
                  <Field
                    label={nameOf(e) + " " + (j + 1) + t("重量")}
                    weight
                    value={show(r.w, unit)}
                    change={(v) =>
                      patch(i, {
                        rows: e.rows.map((x, k) =>
                          k === j ? { ...x, w: toLb(v, unit) } : x,
                        ),
                      })
                    }
                  />
                  {unit}
                </>
              )}
              <Field
                label={nameOf(e) + " " + (j + 1) + t("数量")}
                value={String(r.r || "")}
                change={(v) =>
                  patch(i, {
                    rows: e.rows.map((x, k) => (k === j ? { ...x, r: +v } : x)),
                  })
                }
              />
              {e.kind === "time" ? t("秒") : t("次")}
            </div>
          ))}
        </div>
      ))}
      <label>
        {t("训练备注")}
        <textarea
          maxLength={500}
          value={draft.note}
          onChange={(v) => update({ ...draft, note: v.target.value })}
        />
      </label>
      <p>{t("修改仅适用于这次记录，不会改变训练计划。")}</p>
      <button
        disabled={!valid}
        className="primary wide"
        onClick={() => submit(draft)}
      >
        {t("保存修改")}
      </button>
    </Modal>
  );
}

import { Language, useText, type Lang } from "./lang";
export default function Page() {
  const [lang, setLang] = useState<Lang>("zh");
  useEffect(() => {
    try {
      const pref = localStorage.getItem("repflow.language");
      if (pref === "ja" || pref === "en") setLang(pref);
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : lang;
    document.title =
      "REPFLOW · " +
      { zh: "力量训练日志", en: "Workout log", ja: "トレーニング記録" }[lang];
  }, [lang]);
  function change(v: Lang) {
    setLang(v);
    try {
      localStorage.setItem("repflow.language", v);
    } catch {}
  }
  return (
    <Language.Provider value={lang}>
      <App change={change} />
    </Language.Provider>
  );
}
