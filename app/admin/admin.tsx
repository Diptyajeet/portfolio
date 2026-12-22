"use client";

import { useCallback, useEffect, useState } from "react";
import { DEMOS, findProblem, proofFor, type Content, type Skill, type Work } from "@/lib/content";

type Edit = (change: (c: Content) => Content, removed?: string) => void;
type Tab = "skills" | "work" | "profile";

const newId = (name: string, taken: string[]) => {
  const base = name.toLowerCase().replace(/\+/g, "p").replace(/#/g, "sharp").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
  let id = base;
  for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
  return id;
};
const ids = (c: Content) => [...c.skills, ...c.work].map((x) => x.id);
const without = <T,>(list: T[], i: number) => list.filter((_, j) => j !== i);
const replaceAt = <T,>(list: T[], i: number, item: T) => list.map((x, j) => (j === i ? item : x));
const swap = <T,>(list: T[], a: number, b: number) => {
  const next = [...list];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
};

export function Admin() {
  const [content, setContent] = useState<Content | null>(null);
  const [saved, setSaved] = useState("");
  const [tab, setTab] = useState<Tab>("skills");
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  const [undo, setUndo] = useState<{ label: string; content: Content } | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/content");
      if (!res.ok) throw new Error();
      const data: Content = await res.json();
      setContent(data);
      setSaved(JSON.stringify(data));
      setUndo(null);
      setMessage(null);
    } catch {
      setMessage({ text: "The content could not be loaded. Check that npm run dev is still running, then reload.", bad: true });
    }
  }, []);
  useEffect(() => void load(), [load]);

  const dirty = content !== null && JSON.stringify(content) !== saved;

  const save = useCallback(async () => {
    if (!content || saving) return;
    const problem = findProblem(content);
    if (problem) return setMessage({ text: problem, bad: true });
    setSaving(true);
    try {
      const body = JSON.stringify(content);
      const res = await fetch("/api/content", { method: "PUT", headers: { "Content-Type": "application/json" }, body });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error);
      setSaved(body);
      setUndo(null);
      setMessage({ text: "Saved. Your portfolio is up to date on this computer." });
    } catch (e) {
      const why = e instanceof Error && e.message && !(e instanceof TypeError) ? e.message : "Check that npm run dev is still running, then try again.";
      setMessage({ text: `Not saved. ${why}`, bad: true });
    } finally {
      setSaving(false);
    }
  }, [content, saving]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save();
      }
    };
    const leave = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    addEventListener("keydown", key);
    addEventListener("beforeunload", leave);
    return () => { removeEventListener("keydown", key); removeEventListener("beforeunload", leave); };
  }, [save, dirty]);

  if (!content) return <main className="mx-auto max-w-4xl p-8 text-lg">{message?.text ?? "Loading…"}</main>;

  const edit: Edit = (change, removed) => {
    setUndo(removed ? { label: removed, content } : null);
    setContent(change(content));
    setMessage(null);
  };
  const tabs: [Tab, string][] = [["skills", "Skills"], ["work", "Projects and certificates"], ["profile", "Profile"]];

  return (
    <div className="mx-auto max-w-4xl px-5 pb-40 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 pt-8">
        <h1 className="text-3xl font-semibold tracking-tight">Edit portfolio</h1>
        <a className="link" href="/" target="_blank">View site</a>
      </header>
      <nav aria-label="Sections" className="mt-6 flex flex-wrap gap-x-7 border-b border-line">
        {tabs.map(([id, label]) => (
          <button key={id} aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}
            className={`-mb-px min-h-11 border-b-2 text-lg ${tab === id ? "border-rose" : "border-transparent text-soft hover:text-text"}`}>
            {label}
          </button>
        ))}
      </nav>
      <main className="pt-8">
        {tab === "skills" && <Skills content={content} edit={edit} />}
        {tab === "work" && <WorkTab content={content} edit={edit} />}
        {tab === "profile" && <ProfileTab content={content} edit={edit} report={(text) => setMessage({ text, bad: true })} />}
      </main>
      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-ink">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <p role="status" className={message?.bad ? "text-rose" : "text-soft"}>
            {message?.text ?? (undo ? `Removed ${undo.label}. ` : dirty ? "You have unsaved changes." : "Everything is saved.")}
            {!message && undo && <button className="link min-h-11 text-text" onClick={() => { setContent(undo.content); setUndo(null); }}>Undo</button>}
          </p>
          <div className="flex gap-3">
            {dirty && <button className="btn" onClick={() => void load()}>Discard changes</button>}
            <button className="btn btn-main" disabled={!dirty || saving} onClick={() => void save()}>{saving ? "Saving…" : "Save"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Skills ---------- */

function Skills({ content, edit }: { content: Content; edit: Edit }) {
  const [name, setName] = useState("");
  const [group, setGroup] = useState(content.groups[0] ?? "");
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [groupName, setGroupName] = useState("");
  const target = content.groups.includes(group) ? group : (content.groups[0] ?? "");
  const missing = content.skills.filter((s) => !proofFor(content, s.id).length).length;

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return setError("Type the skill's name first.");
    if (!target) return setError("Add a skill group first.");
    if (content.skills.some((s) => s.name.toLowerCase() === clean.toLowerCase())) return setError(`${clean} is already in your list.`);
    const id = newId(clean, ids(content));
    edit((c) => ({ ...c, skills: [...c.skills, { id, name: clean, group: target }] }));
    setName("");
    setError("");
    setOpen(id);
  };
  const addGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = groupName.trim();
    if (!clean || content.groups.includes(clean)) return;
    edit((c) => ({ ...c, groups: [...c.groups, clean] }));
    setGroup(clean);
    setGroupName("");
  };

  return (
    <>
      <form onSubmit={add} className="grid gap-3 sm:grid-cols-[1fr_14rem_auto] sm:items-end">
        <Field label="New skill or language"><input className="field" value={name} onChange={(e) => { setName(e.target.value); setError(""); }} placeholder="Kotlin" /></Field>
        <Field label="Group">
          <select className="field" value={target} onChange={(e) => setGroup(e.target.value)}>{content.groups.map((g) => <option key={g}>{g}</option>)}</select>
        </Field>
        <button className="btn btn-main">Add skill</button>
      </form>
      {error && <p role="alert" className="mt-2 text-rose">{error}</p>}
      <p className="mt-6 max-w-[65ch] text-soft">
        {missing
          ? `${missing} skills have no work linked. Until you link some, they appear under “Also familiar with” on your site.`
          : "Every skill has work linked to it."}
      </p>

      {content.groups.map((g, gi) => {
        const list = content.skills.filter((s) => s.group === g);
        return (
          <section key={g} className="mt-10">
            <div className="flex items-center gap-2">
              <GroupName name={g} taken={content.groups} onRename={(to) => edit((c) => ({
                ...c,
                groups: replaceAt(c.groups, gi, to),
                skills: c.skills.map((s) => (s.group === g ? { ...s, group: to } : s)),
              }))} />
              <Move label={g} up={gi > 0} down={gi < content.groups.length - 1} onMove={(d) => edit((c) => ({ ...c, groups: swap(c.groups, gi, gi + d) }))} />
              {!list.length && <button className="min-h-11 px-2 text-soft hover:text-rose" onClick={() => edit((c) => ({ ...c, groups: without(c.groups, gi) }), g)}>Remove</button>}
            </div>
            <ul className="mt-2">
              {list.map((s, i) => (
                <SkillRow key={s.id} skill={s} content={content} edit={edit} open={open === s.id} onToggle={() => setOpen(open === s.id ? null : s.id)}
                  above={list[i - 1]} below={list[i + 1]} />
              ))}
            </ul>
          </section>
        );
      })}

      <form onSubmit={addGroup} className="mt-12 flex max-w-md items-end gap-3">
        <Field label="New group"><input className="field" value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="Mobile" /></Field>
        <button className="btn shrink-0" disabled={!groupName.trim() || content.groups.includes(groupName.trim())}>Add group</button>
      </form>
    </>
  );
}

function SkillRow(p: { skill: Skill; content: Content; edit: Edit; open: boolean; onToggle: () => void; above?: Skill; below?: Skill }) {
  const { skill, content, edit } = p;
  const linked = proofFor(content, skill.id);
  const patch = (x: Partial<Skill>) => edit((c) => ({ ...c, skills: c.skills.map((s) => (s.id === skill.id ? { ...s, ...x } : s)) }));
  const move = (d: number) => {
    const other = d < 0 ? p.above : p.below;
    if (other) edit((c) => ({ ...c, skills: swap(c.skills, c.skills.findIndex((s) => s.id === skill.id), c.skills.findIndex((s) => s.id === other.id)) }));
  };
  const remove = () => edit((c) => ({
    ...c,
    skills: c.skills.filter((s) => s.id !== skill.id),
    work: c.work.map((w) => ({ ...w, skills: w.skills.filter((id) => id !== skill.id) })),
  }), skill.name);

  return (
    <li className="border-t border-line py-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="min-w-40 flex-1 text-lg">{skill.name}</span>
        <button className={`min-h-11 ${linked.length ? "text-soft" : "text-straw"} hover:text-text`} aria-expanded={p.open} onClick={p.onToggle}>
          {p.open ? "Close" : linked.length ? `${linked.length} linked, edit` : "Link work"}
        </button>
        <Move label={skill.name} up={!!p.above} down={!!p.below} onMove={move} />
        <button className="min-h-11 text-soft hover:text-rose" aria-label={`Remove ${skill.name}`} onClick={remove}>Remove</button>
      </div>
      {p.open && (
        <div className="open mt-2 mb-4 rounded-lg bg-raise p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name"><input className="field" value={skill.name} onChange={(e) => patch({ name: e.target.value })} /></Field>
            <Field label="Group"><select className="field" value={skill.group} onChange={(e) => patch({ group: e.target.value })}>{content.groups.map((g) => <option key={g}>{g}</option>)}</select></Field>
          </div>
          <fieldset className="mt-5">
            <legend className="text-soft">Work that shows this skill</legend>
            <div className="mt-1 grid sm:grid-cols-2">
              {content.work.map((w) => (
                <Tick key={w.id} label={w.title} on={w.skills.includes(skill.id)} onChange={(on) => edit((c) => ({
                  ...c,
                  work: c.work.map((x) => (x.id === w.id ? { ...x, skills: on ? [...x.skills, skill.id] : x.skills.filter((id) => id !== skill.id) } : x)),
                }))} />
              ))}
            </div>
          </fieldset>
        </div>
      )}
    </li>
  );
}

/** Renames on Enter or when you leave the field, so half-typed names never merge two groups. */
function GroupName({ name, taken, onRename }: { name: string; taken: string[]; onRename: (to: string) => void }) {
  const [value, setValue] = useState(name);
  const commit = () => {
    const to = value.trim();
    if (!to || (to !== name && taken.includes(to))) return setValue(name);
    if (to !== name) onRename(to);
  };
  return (
    <input aria-label={`Name of group ${name}`} value={value} onChange={(e) => setValue(e.target.value)} onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className="min-h-11 min-w-0 flex-1 rounded-md bg-transparent text-xl font-medium hover:bg-raise focus:bg-raise" />
  );
}

/* ---------- Projects and certificates ---------- */

const KINDS: [Work["kind"], string, string][] = [
  ["project", "Projects", "project"],
  ["certificate", "Certificates", "certificate"],
  ["demo", "Live demos", "live demo"],
];

function WorkTab({ content, edit }: { content: Content; edit: Edit }) {
  const [open, setOpen] = useState<string | null>(null);
  const add = (kind: Work["kind"], title: string) => {
    const id = newId(title, ids(content));
    edit((c) => ({ ...c, work: [...c.work, { id, kind, title, status: "", summary: "", url: "", demo: "", skills: [] }] }));
    setOpen(id);
  };
  return (
    <div className="space-y-14">
      {KINDS.map(([kind, heading, word]) => {
        const list = content.work.filter((w) => w.kind === kind);
        return (
          <section key={kind}>
            <div className="flex items-center justify-between gap-4 pb-3">
              <h2 className="text-xl font-medium">{heading}</h2>
              {kind !== "demo" && <button className="btn" onClick={() => add(kind, `New ${word}`)}>Add {word}</button>}
            </div>
            <ul>
              {list.map((w, i) => (
                <WorkRow key={w.id} work={w} content={content} edit={edit} open={open === w.id} onToggle={() => setOpen(open === w.id ? null : w.id)} above={list[i - 1]} below={list[i + 1]} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function WorkRow(p: { work: Work; content: Content; edit: Edit; open: boolean; onToggle: () => void; above?: Work; below?: Work }) {
  const { work, content, edit } = p;
  const cert = work.kind === "certificate";
  const patch = (x: Partial<Work>) => edit((c) => ({ ...c, work: c.work.map((w) => (w.id === work.id ? { ...w, ...x } : w)) }));
  const move = (d: number) => {
    const other = d < 0 ? p.above : p.below;
    if (other) edit((c) => ({ ...c, work: swap(c.work, c.work.findIndex((w) => w.id === work.id), c.work.findIndex((w) => w.id === other.id)) }));
  };
  return (
    <li className="border-t border-line py-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="min-w-48 flex-1 text-lg">{work.title || "Untitled"}</span>
        <button className="min-h-11 text-soft hover:text-text" aria-expanded={p.open} aria-label={`${p.open ? "Close" : "Edit"} ${work.title}`} onClick={p.onToggle}>{p.open ? "Close" : "Edit"}</button>
        <Move label={work.title} up={!!p.above} down={!!p.below} onMove={move} />
        <button className="min-h-11 text-soft hover:text-rose" aria-label={`Remove ${work.title}`} onClick={() => edit((c) => ({ ...c, work: c.work.filter((w) => w.id !== work.id) }), work.title)}>Remove</button>
      </div>
      {p.open && (
        <div className="open mt-2 mb-4 space-y-4 rounded-lg bg-raise p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title"><input className="field" value={work.title} onChange={(e) => patch({ title: e.target.value })} /></Field>
            <Field label={cert ? "Date" : "Status"}><input className="field" value={work.status} placeholder={cert ? "Oct 2025" : "Ongoing"} onChange={(e) => patch({ status: e.target.value })} /></Field>
          </div>
          <Field label={cert ? "Issued by" : "What it does and what you did"}>
            {cert
              ? <input className="field" value={work.summary} onChange={(e) => patch({ summary: e.target.value })} />
              : <textarea className="field" rows={4} value={work.summary} onChange={(e) => patch({ summary: e.target.value })} />}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={cert ? "Certificate link" : "GitHub or live link"}><input className="field" type="url" value={work.url} placeholder="https://" onChange={(e) => patch({ url: e.target.value.trim() })} /></Field>
            {!cert && (
              <Field label="Live demo">
                <select className="field" value={work.demo} onChange={(e) => patch({ demo: e.target.value })}>
                  <option value="">None</option>
                  {Object.entries(DEMOS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select>
              </Field>
            )}
          </div>
          <fieldset>
            <legend className="text-soft">Skills it shows</legend>
            <div className="mt-1 grid grid-cols-2 sm:grid-cols-3">
              {content.skills.map((s) => (
                <Tick key={s.id} label={s.name} on={work.skills.includes(s.id)} onChange={(on) => patch({ skills: on ? [...work.skills, s.id] : work.skills.filter((id) => id !== s.id) })} />
              ))}
            </div>
          </fieldset>
        </div>
      )}
    </li>
  );
}

/* ---------- Profile ---------- */

function ProfileTab({ content, edit, report }: { content: Content; edit: Edit; report: (text: string) => void }) {
  const { profile, education } = content;
  const patch = (x: Partial<Content["profile"]>) => edit((c) => ({ ...c, profile: { ...c.profile, ...x } }));
  const upload = async (kind: "photo" | "resume", input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    try {
      const res = await fetch(`/api/upload?kind=${kind}`, { method: "POST", body: file });
      const data = await res.json();
      if (!res.ok) return report(data.error);
      patch({ [kind]: data.path });
    } catch {
      report("The file was not uploaded. Check that npm run dev is still running, then try again.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={profile.photo} alt="Current photo" className="size-24 rounded-full object-cover" />
        <Field label="Change photo"><input type="file" accept="image/png,image/jpeg,image/webp" className="min-h-11 max-w-full py-2" onChange={(e) => void upload("photo", e.currentTarget)} /></Field>
      </div>
      <Field label="Name"><input className="field" value={profile.name} onChange={(e) => patch({ name: e.target.value })} /></Field>
      <Field label="Headline"><textarea className="field" rows={2} value={profile.headline} onChange={(e) => patch({ headline: e.target.value })} /></Field>
      <Field label="About"><textarea className="field" rows={3} value={profile.about} onChange={(e) => patch({ about: e.target.value })} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email"><input className="field" type="email" value={profile.email} onChange={(e) => patch({ email: e.target.value })} /></Field>
        <Field label="Location"><input className="field" value={profile.location} onChange={(e) => patch({ location: e.target.value })} /></Field>
      </div>

      <section className="pt-8">
        <h2 className="text-xl font-medium">CV download</h2>
        <p className="mt-1 max-w-[65ch] text-soft">Anyone can open this file once the site is online, so use a version without your phone number.</p>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <input type="file" aria-label="Upload CV" accept="application/pdf" className="min-h-11 max-w-full py-2" onChange={(e) => void upload("resume", e.currentTarget)} />
          {profile.resume && <><a className="link" href={profile.resume} target="_blank">Open current CV</a><button className="min-h-11 text-soft hover:text-rose" onClick={() => patch({ resume: "" })}>Hide CV</button></>}
        </div>
      </section>

      <section className="pt-8">
        <h2 className="text-xl font-medium">Links</h2>
        {profile.links.map((l, i) => (
          <div key={i} className="mt-3 grid gap-3 sm:grid-cols-[12rem_1fr_auto]">
            <input className="field" aria-label="Link name" value={l.label} placeholder="LinkedIn" onChange={(e) => patch({ links: replaceAt(profile.links, i, { ...l, label: e.target.value }) })} />
            <input className="field" aria-label="Link address" type="url" value={l.url} placeholder="https://" onChange={(e) => patch({ links: replaceAt(profile.links, i, { ...l, url: e.target.value.trim() }) })} />
            <button className="min-h-11 text-soft hover:text-rose" aria-label={`Remove ${l.label} link`} onClick={() => edit((c) => ({ ...c, profile: { ...c.profile, links: without(c.profile.links, i) } }), l.label || "link")}>Remove</button>
          </div>
        ))}
        <button className="btn mt-4" onClick={() => patch({ links: [...profile.links, { label: "", url: "" }] })}>Add link</button>
      </section>

      <section className="pt-8">
        <h2 className="text-xl font-medium">Education</h2>
        {education.map((e, i) => {
          const set = (x: Partial<typeof e>) => edit((c) => ({ ...c, education: replaceAt(c.education, i, { ...e, ...x }) }));
          return (
            <div key={i} className="mt-3 grid gap-3 sm:grid-cols-[1.4fr_1.2fr_1fr_auto]">
              <input className="field" aria-label="Course" placeholder="Course" value={e.title} onChange={(x) => set({ title: x.target.value })} />
              <input className="field" aria-label="School" placeholder="School" value={e.place} onChange={(x) => set({ place: x.target.value })} />
              <input className="field" aria-label="Dates and result" placeholder="Dates, result" value={e.detail} onChange={(x) => set({ detail: x.target.value })} />
              <button className="min-h-11 text-soft hover:text-rose" aria-label={`Remove ${e.title}`} onClick={() => edit((c) => ({ ...c, education: without(c.education, i) }), e.title || "education entry")}>Remove</button>
            </div>
          );
        })}
        <button className="btn mt-4" onClick={() => edit((c) => ({ ...c, education: [...c.education, { title: "", place: "", detail: "" }] }))}>Add education</button>
      </section>
    </div>
  );
}

/* ---------- Small parts ---------- */

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block w-full min-w-0"><span className="mb-1 block text-soft">{label}</span>{children}</label>;
}

function Tick({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 pr-3">
      <input type="checkbox" className="size-5 shrink-0" checked={on} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

function Move({ label, up, down, onMove }: { label: string; up: boolean; down: boolean; onMove: (d: -1 | 1) => void }) {
  return (
    <span className="flex">
      <button className="size-11 text-soft hover:text-text disabled:opacity-25" disabled={!up} aria-label={`Move ${label} up`} onClick={() => onMove(-1)}>↑</button>
      <button className="size-11 text-soft hover:text-text disabled:opacity-25" disabled={!down} aria-label={`Move ${label} down`} onClick={() => onMove(1)}>↓</button>
    </span>
  );
}
