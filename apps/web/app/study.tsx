"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { ValidationError } from "../../../packages/contracts/api";
import { Header } from "./header";

// Keep Today and Revision on the existing demo until the remaining endpoints are ready.
const configured = process.env.NEXT_PUBLIC_STUDY_API?.replace(/\/$/, "");
const keyName = "planly-local-key";

export type RequestStudy = <T>(path: string, method?: string, data?: unknown) => Promise<T>;

export function StudyPage<T>({ title, path, children }: {
  title: string;
  path: string;
  children: (initial: T, request: RequestStudy) => ReactNode;
}) {
  const [access, setAccess] = useState<string | null>(null);
  const [initial, setInitial] = useState<T>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [local, setLocal] = useState(false);

  useEffect(() => {
    const dev = !configured && ["localhost", "127.0.0.1"].includes(location.hostname);
    setLocal(dev);
    setAccess(dev ? sessionStorage.getItem(keyName) || "" : "");
  }, []);

  const request: RequestStudy = async (endpoint, method = "GET", body) => {
    const base = configured || (local ? "http://127.0.0.1:4100" : "");
    if (!base) throw new Error("The study API is not configured.");
    const response = await fetch(base + endpoint, {
      method, body: JSON.stringify(body), credentials: local ? "omit" : "include",
      cache: "no-store", signal: AbortSignal.timeout(10000),
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(local ? { Authorization: "Bearer " + access } : {}),
      },
    }).catch(() => { throw new Error("Cannot reach the study API. Check the server and try again."); });
    if (!response.ok) {
      const problem: ValidationError = await response.json().catch(() => ({}));
      throw new Error(problem.issues?.map(i => [i.field, i.message].filter(Boolean).join(" · ")).join(". ")
        || problem.message || "Request failed. Try again.");
    }
    return response.json();
  };

  useEffect(() => {
    if (access === null || (local && !access)) return;
    let live = true;
    request<T>(path).then(result => {
      if (!live) return;
      if (local) sessionStorage.setItem(keyName, access);
      setInitial(result);
    }).catch(e => {
      if (!live) return;
      setError(e.message);
      if (local) {
        sessionStorage.removeItem(keyName);
        setAccess("");
      }
    });
    return () => { live = false; };
  }, [access, local, path, attempt]);

  return <main className="study">
    <Header current={title} mode={local ? "Local" : "Study"} />
    <div className="heading">
      <h1>{title}</h1>
      {local && initial && <button className="plain" onClick={() => {
        sessionStorage.removeItem(keyName);
        setInitial(undefined);
        setAccess("");
      }}>Disconnect</button>}
    </div>
    {error && <p role="alert">{error}</p>}
    {local && access === "" ? <section className="library">
      <h3>Connect a local account</h3>
      <p>Use a development key from apps/api/.env. It stays in this tab until you disconnect.</p>
      <form onSubmit={event => {
        event.preventDefault();
        setError("");
        setAccess(String(new FormData(event.currentTarget).get("key")).trim());
      }}>
        <label>Development key<input name="key" type="password" required autoComplete="off" /></label>
        <div className="actions"><button>Connect</button></div>
      </form>
    </section> : initial ? children(initial, request) : error ?
      <button onClick={() => { setError(""); setAttempt(n => n + 1); }}>Retry</button>
      : <p role="status">Loading {title.toLowerCase()}…</p>}
  </main>;
}
