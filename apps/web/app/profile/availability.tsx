"use client";

import { useState, type FormEvent } from "react";
import type { Availability } from "../../../../packages/contracts/api";
import type { RequestStudy } from "../study";

type Exception = { id: string; date: string; minutes: number | null };

export function AvailabilityEditor({ initial, request }: { initial: Availability; request: RequestStudy }) {
  const [exceptions, setExceptions] = useState<Exception[]>(() => [
    ...initial.overrides.map(o => ({ ...o, id: o.date })),
    ...initial.leave.map(date => ({ date, id: date, minutes: null })),
  ].sort((a,b) => a.date.localeCompare(b.date)));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [zones] = useState(() => ["UTC", ...Intl.supportedValuesOf("timeZone")]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const optional = (key: string) => data.get(key) === "" ? null : Number(data.get(key));
    const body: Availability = {
      dailyMinutes: Number(data.get("daily")),
      weekdayMinutes: optional("weekday"),
      weekendMinutes: optional("weekend"),
      timeZone: String(data.get("zone")),
      cutoffHour: Number(data.get("cutoff")),
      overrides: [], leave: [],
    };
    for (const item of exceptions) {
      if (item.minutes === null) body.leave.push(item.date);
      else body.overrides.push({ date: item.date, minutes: Number(data.get(item.id)) });
    }
    setError("");
    setSaving(true);
    try {
      await request("/availability", "PUT", body);
      setSaved(true);
    } catch (e) { setError((e as Error).message); }
    finally { setSaving(false); }
  }

  function add(minutes: number | null) {
    setSaved(false);
    setExceptions([...exceptions, { date: "", id: crypto.randomUUID(), minutes }]);
  }

  return <form onSubmit={submit} onChange={() => setSaved(false)}>
    <fieldset disabled={saving}>
      <section className="library">
        <h3>Study time</h3>
        <p>Enter minutes per day. Leave weekday or weekend minutes blank to use the daily default.</p>
        <div className="columns">
          <label>Daily default<input type="number" min={0} max={1440} name="daily" required
            defaultValue={initial.dailyMinutes} /></label>
          <label>Weekdays<input type="number" min={0} max={1440} name="weekday"
            placeholder="Use default" defaultValue={initial.weekdayMinutes ?? ""} /></label>
          <label>Weekends<input type="number" min={0} max={1440} name="weekend"
            placeholder="Use default" defaultValue={initial.weekendMinutes ?? ""} /></label>
        </div>
        <div className="columns">
          <label>Time zone<input list="zones" name="zone" defaultValue={initial.timeZone} required /></label>
          <datalist id="zones">{zones.map(z => <option value={z} key={z} />)}</datalist>
          <label>Study day starts at<select name="cutoff" defaultValue={initial.cutoffHour}>
            {Array.from({length:24}, (_, i) => <option key={i} value={i}>{String(i).padStart(2,"0")}:00</option>)}
          </select></label>
        </div>
        <p>Work before this hour counts toward the previous study day.</p>
      </section>
      <section className="library">
        <h3>Date changes and leave</h3>
        <p>{exceptions.length ? "Use each date once." : "No exceptions. Your usual hours apply every day."}</p>
        {exceptions.map(item => <div className="row exception" key={item.id}>
          <label>{item.minutes === null ? "Day off" : "Custom date"}
            <input type="date" required value={item.date} onChange={e => setExceptions(exceptions.map(
              row => row.id === item.id ? { ...row, date: e.target.value } : row
            ))} />
          </label>
          {item.minutes !== null && <label>Available minutes<input type="number" min={0} max={1440}
            name={item.id} defaultValue={item.minutes} required /></label>}
          <button type="button" className="plain" onClick={() => {
            setExceptions(exceptions.filter(row => row.id !== item.id));
            setSaved(false);
          }}>Remove</button>
        </div>)}
        <div className="actions">
          <button type="button" className="plain" onClick={() => add(initial.dailyMinutes)}>Set custom hours</button>
          <button type="button" className="plain" onClick={() => add(null)}>Add day off</button>
        </div>
      </section>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button type="submit">{saving ? "Saving…" : "Save availability"}</button>
        {saved && <span role="status">Availability saved</span>}
      </div>
    </fieldset>
  </form>;
}
