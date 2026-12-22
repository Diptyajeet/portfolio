"use client";

import { useEffect, useMemo, useState } from "react";
import { proofFor, type Content, type Skill, type Work } from "@/lib/content";
import { Dial } from "./dial";
import { Demo } from "./demos";

const plural = (n: number, word: string) => (n ? `${n} ${word}${n > 1 ? "s" : ""}` : "");
const describe = (work: Work[]) => {
  const of = (k: Work["kind"]) => work.filter((w) => w.kind === k).length;
  return [plural(of("project"), "project"), plural(of("demo"), "live demo"), plural(of("certificate"), "certificate")]
    .filter(Boolean)
    .join(", ");
};

export function Site({ content }: { content: Content }) {
  const { profile, groups, skills, work, education } = content;
  const proof = useMemo(() => new Map(skills.map((s) => [s.id, proofFor(content, s.id)])), [content, skills]);
  const shown = useMemo(
    () => groups.flatMap((g) => skills.filter((s) => s.group === g && proof.get(s.id)!.length)),
    [groups, skills, proof],
  );
  const others = skills.filter((s) => !proof.get(s.id)!.length);
  const projects = work.filter((w) => w.kind === "project");
  const certificates = work.filter((w) => w.kind === "certificate");

  // Start on a skill with a live demo, so the section opens with something to use.
  const [selected, setSelected] = useState<string | null>(
    () => (shown.find((s) => proof.get(s.id)!.some((w) => w.kind === "demo")) ?? shown[0])?.id ?? null,
  );

  const open = (id: string) => {
    setSelected(id);
    history.replaceState(null, "", `#skill=${id}`);
    setTimeout(() => document.getElementById(`skill-${id}`)?.scrollIntoView({ block: "start" }), 50);
  };

  // Links such as /#skill=java open that skill.
  useEffect(() => {
    const read = () => {
      const id = location.hash.match(/^#skill=(.+)$/)?.[1];
      if (!id || !proof.get(id)?.length) return;
      setSelected(id);
      setTimeout(() => document.getElementById(`skill-${id}`)?.scrollIntoView({ block: "start", behavior: "instant" }), 50);
    };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, [proof]);

  const toggle = (s: Skill) => {
    const next = selected === s.id ? null : s.id;
    setSelected(next);
    history.replaceState(null, "", next ? `#skill=${next}` : location.pathname);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <header className="sticky top-0 z-10 -mx-5 bg-ink/90 px-5 backdrop-blur-sm sm:-mx-8 sm:px-8">
        <nav aria-label="Main" className="flex min-h-16 items-center justify-end gap-6 sm:gap-8">
          <a className="py-2 hover:text-rose" href="#skills">Skills</a>
          {projects.length > 0 && <a className="py-2 hover:text-rose" href="#projects">Projects</a>}
          <a className="py-2 hover:text-rose" href="#contact">Contact</a>
        </nav>
      </header>

      <main>
        <section className="grid items-center gap-12 pt-6 pb-24 md:min-h-[calc(100svh-4rem)] md:grid-cols-[1.15fr_1fr] md:gap-16 md:pt-0 md:pb-16">
          <div>
            <h1 className="text-[clamp(3.25rem,9vw,6.75rem)] leading-[0.92] font-semibold tracking-[-0.035em]">{profile.name}</h1>
            <p className="mt-8 max-w-[34ch] text-xl leading-snug sm:text-2xl">{profile.headline}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a className="btn btn-main" href={`mailto:${profile.email}`}>Email me</a>
              {profile.links.map((l) => (
                <a key={l.url} className="btn" href={l.url} target="_blank" rel="noreferrer">{l.label}</a>
              ))}
              {profile.resume && <a className="btn" href={profile.resume} target="_blank">CV</a>}
            </div>
          </div>
          <Dial photo={profile.photo} name={profile.name} skills={shown} describe={(s) => describe(proof.get(s.id)!)} onOpen={(s) => open(s.id)} />
        </section>

        <section id="skills" className="pb-28">
          <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">Skills, with the work behind them</h2>
          <p className="mt-4 text-lg text-soft">Choose a skill to see where I have used it.</p>
          <div className="mt-10">
            {groups.map((group) => {
              const list = shown.filter((s) => s.group === group);
              const current = list.find((s) => s.id === selected);
              if (!list.length) return null;
              return (
                <div key={group} className="border-t border-line py-6">
                  <div className="grid gap-x-8 gap-y-2 md:grid-cols-[11rem_1fr]">
                    <h3 className="pt-2 text-soft">{group}</h3>
                    <div className="flex flex-wrap gap-x-7 gap-y-1">
                      {list.map((s) => {
                        const on = s.id === selected;
                        return (
                          <button
                            key={s.id}
                            id={`skill-${s.id}`}
                            aria-expanded={on}
                            aria-controls={on ? "proof" : undefined}
                            onClick={() => toggle(s)}
                            className={`min-h-11 text-left text-2xl font-medium tracking-tight underline decoration-2 underline-offset-8 transition-colors sm:text-3xl ${
                              on ? "text-rose decoration-rose" : "decoration-transparent hover:decoration-edge"
                            }`}
                          >
                            {s.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {current && (
                    <div id="proof" key={current.id} className="open mt-6 rounded-xl bg-raise px-5 md:ml-[13rem] md:px-8">
                      {proof.get(current.id)!.map((w) => <Proof key={w.id} work={w} />)}
                    </div>
                  )}
                </div>
              );
            })}
            {others.length > 0 && (
              <div className="grid gap-x-8 gap-y-2 border-t border-line py-6 md:grid-cols-[11rem_1fr]">
                <h3 className="text-soft">Also familiar with</h3>
                <p className="max-w-[65ch] text-lg">{others.map((s) => s.name).join(", ")}</p>
              </div>
            )}
          </div>
        </section>

        {projects.length > 0 && (
          <section id="projects" className="pb-28">
            <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">Projects</h2>
            <div className="mt-10">
              {projects.map((w) => (
                <Project key={w.id} work={w} skills={skills.filter((s) => w.skills.includes(s.id))} onSkill={open} />
              ))}
            </div>
          </section>
        )}

        <section className="grid gap-16 pb-28 md:grid-cols-2">
          {certificates.length > 0 && (
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Certificates</h2>
              <ul className="mt-6">
                {certificates.map((w) => (
                  <li key={w.id} className="border-t border-line py-4">
                    {w.url ? <a className="link text-lg" href={w.url} target="_blank" rel="noreferrer">{w.title}</a> : <span className="text-lg">{w.title}</span>}
                    <span className="block text-soft">{[w.summary, w.status].filter(Boolean).join(", ")}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {education.length > 0 && (
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Education</h2>
              <ul className="mt-6">
                {education.map((e, i) => (
                  <li key={i} className="border-t border-line py-4">
                    <span className="text-lg">{e.title}</span>
                    <span className="block text-soft">{[e.place, e.detail].filter(Boolean).join(", ")}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </main>

      <footer id="contact" className="border-t border-line pt-14 pb-16">
        <p className="max-w-[55ch] text-lg text-soft">{profile.about}</p>
        <a className="link mt-8 inline-block text-[clamp(1.25rem,4.6vw,3rem)] font-medium tracking-tight break-all" href={`mailto:${profile.email}`}>{profile.email}</a>
        <EmailOptions email={profile.email} />
        <p className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
          <span className="text-soft">{profile.location}</span>
          {profile.links.map((l) => <a key={l.url} className="link" href={l.url} target="_blank" rel="noreferrer">{l.label}</a>)}
        </p>
      </footer>
    </div>
  );
}

/** For visitors whose computer has no mail app, where a mailto link does nothing. */
function EmailOptions({ email }: { email: string }) {
  const [note, setNote] = useState("Copy address");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setNote("Copied");
    } catch {
      setNote("Copy failed");
    }
    setTimeout(() => setNote("Copy address"), 2000);
  };
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      <a className="btn" href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}`} target="_blank" rel="noreferrer">Write in Gmail</a>
      <button className="btn" aria-live="polite" onClick={() => void copy()}>{note}</button>
    </div>
  );
}

function Proof({ work }: { work: Work }) {
  const label = work.kind === "certificate" ? "Certificate" : work.kind === "demo" ? "Live demo" : "Project";
  return (
    <article className="border-t border-line py-7 first:border-t-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h4 className="text-xl font-medium">{work.title}</h4>
        <span className="text-soft">{[label, work.status].filter(Boolean).join(", ")}</span>
      </div>
      <p className="mt-2 max-w-[65ch] text-soft">{work.summary}</p>
      {work.url && <a className="link mt-3 inline-block" href={work.url} target="_blank" rel="noreferrer">{work.kind === "certificate" ? "View certificate" : "View project"}</a>}
      {work.demo && <div className="mt-6"><Demo id={work.demo} /></div>}
    </article>
  );
}

function Project({ work, skills, onSkill }: { work: Work; skills: Skill[]; onSkill: (id: string) => void }) {
  const [demo, setDemo] = useState(false);
  return (
    <article className="grid gap-x-12 gap-y-4 border-t border-line py-9 md:grid-cols-2">
      <div>
        <h3 className="max-w-[20ch] text-2xl font-medium tracking-tight sm:text-3xl">{work.title}</h3>
        {work.status && <p className="mt-2 text-straw">{work.status}</p>}
      </div>
      <div>
        <p className="max-w-[60ch] text-lg leading-relaxed">{work.summary}</p>
        {skills.length > 0 && (
          <p className="mt-3 flex flex-wrap gap-x-4 text-soft">
            {skills.map((s) => <button key={s.id} className="min-h-9 hover:text-rose" onClick={() => onSkill(s.id)}>{s.name}</button>)}
          </p>
        )}
        {(work.url || work.demo) && (
          <div className="mt-4 flex flex-wrap gap-3">
            {work.url && <a className="btn" href={work.url} target="_blank" rel="noreferrer">View project</a>}
            {work.demo && <button className="btn" aria-expanded={demo} onClick={() => setDemo(!demo)}>{demo ? "Close demo" : "Try the demo"}</button>}
          </div>
        )}
      </div>
      {demo && <div className="open rounded-xl bg-raise p-5 md:col-span-2 md:p-8"><Demo id={work.demo} /></div>}
    </article>
  );
}
