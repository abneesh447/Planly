"use client";

import { useState, type FormEvent } from "react";
import { goalKinds, priorities, type GoalDraft, type SavedGoal } from "../../../../packages/contracts/api";
import { StudyPage, type RequestStudy } from "../study";

const defaults = {
  quantity: [20, "problems", 10],
  time: [10, "hours", 60],
  topic: [4, "topics", 45],
  recurring: [2, "problems", 20],
  project: [5, "milestones", 60],
} as const;

function GoalForm({ goal, save, cancel }: {
  goal?: SavedGoal;
  save: (draft: GoalDraft) => void;
  cancel: () => void;
}) {
  const [kind, setKind] = useState<GoalDraft["kind"]>(goal?.kind ?? "quantity");
  const [units, unit, minutes] = defaults[kind];
  const original = goal?.kind === kind ? goal : undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    save({
      title: String(data.get("title")), kind,
      priority: data.get("priority") as GoalDraft["priority"],
      deadline: String(data.get("deadline")) || null,
      units: Number(data.get("units")), unit: String(data.get("unit")),
      minutesPerUnit: Number(data.get("minutes")),
      period: data.get("period") as GoalDraft["period"],
    });
  }

  return <section className="library">
    <h3>{goal ? "Edit goal" : "New goal"}</h3>
    <form onSubmit={submit}>
      <label>Goal title<input name="title" defaultValue={goal?.title} placeholder="Finish my DSA sheet"
        maxLength={160} required autoFocus /></label>
      <div className="columns">
        <label>Goal type<select value={kind} onChange={e => setKind(e.target.value as typeof kind)}>
          {goalKinds.map(k => <option value={k} key={k}>{k[0].toUpperCase() + k.slice(1)}</option>)}
        </select></label>
        <label>Priority<select name="priority" defaultValue={goal?.priority ?? "medium"}>
          {priorities.map(p => <option value={p} key={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}
        </select></label>
      </div>
      <div key={kind} className="columns">
        <label>Target units<input name="units" type="number" min={1} max={1000000}
          defaultValue={original?.units ?? units} required /></label>
        <label>Unit name<input name="unit" maxLength={40} defaultValue={original?.unit ?? unit} required /></label>
        <label>Minutes per unit<input name="minutes" type="number" min={1} max={1440}
          defaultValue={original?.minutesPerUnit ?? minutes} required /></label>
        {kind === "recurring" && <label>Repeat each<select name="period" defaultValue={original?.period ?? "day"}>
          <option value="day">Day</option><option value="week">Week</option>
        </select></label>}
      </div>
      <label>Deadline (optional)<input type="date" name="deadline" defaultValue={goal?.deadline ?? ""} /></label>
      <div className="actions">
        <button type="submit">Save goal</button>
        <button type="button" className="plain" onClick={cancel}>Cancel</button>
      </div>
    </form>
  </section>;
}

function Goals({ initial, request }: { initial: SavedGoal[]; request: RequestStudy }) {
  const [list, setList] = useState(initial);
  const [editing, setEditing] = useState<SavedGoal | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const active = list.filter(g => !g.archived);
  const archived = list.filter(g => g.archived);

  async function save(body: GoalDraft | { archived: boolean }, id?: string) {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const result = await request<SavedGoal>(id ? "/goals/" + encodeURIComponent(id) : "/goals",
        id ? "PATCH" : "POST", body);
      setList(current => id ? current.map(g => g.id === id ? result : g) : [result, ...current]);
      setEditing(null);
      setStatus("archived" in body ? body.archived ? "Goal archived" : "Goal restored" : "Goal saved");
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  function card(g: SavedGoal) {
    return <section key={g.id} aria-label={g.title}>
      <div className="row"><small>{g.kind}</small><span>{g.priority} priority</span></div>
      <h3>{g.title}</h3>
      <p>{g.units} {g.unit}{g.period && " per " + g.period} · {g.minutesPerUnit} min each
        {g.deadline && " · Due " + g.deadline}</p>
      <div className="actions">
        {!g.archived && <button onClick={() => { setError(""); setStatus(""); setEditing(g); }}>Edit</button>}
        <button className="plain" onClick={() => save({ archived: !g.archived }, g.id)}>
          {g.archived ? "Restore" : "Archive"}
        </button>
      </div>
    </section>;
  }

  return <fieldset disabled={busy}>
    {editing ? <GoalForm goal={editing === "new" ? undefined : editing}
      save={draft => save(draft, editing === "new" ? undefined : editing.id)}
      cancel={() => { setEditing(null); setError(""); }} /> : <>
      <div className="row">
        <strong>{active.length} active {active.length === 1 ? "goal" : "goals"}</strong>
        <button onClick={() => { setError(""); setStatus(""); setEditing("new"); }}>Add goal</button>
      </div>
      <p>These goals are saved to your account. Today still uses a sample plan.</p>
      {status && <p role="status">{status}</p>}
      {!active.length && <section><h3>No active goals</h3><p>Add a goal to set your first target.</p></section>}
      {active.map(card)}
      {!!archived.length && <details><summary>Archived ({archived.length})</summary>{archived.map(card)}</details>}
      <p><a href="/profile">Set your study hours and days off →</a></p>
    </>}
    {error && <p role="alert">{error}</p>}
  </fieldset>;
}

export default function GoalsPage() {
  return <StudyPage<SavedGoal[]> title="Goals" path="/goals">
    {(initial, request) => <Goals initial={initial} request={request} />}
  </StudyPage>;
}
