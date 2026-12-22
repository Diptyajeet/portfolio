export type Kind = "project" | "certificate" | "demo";
export type Link = { label: string; url: string };
export type Skill = { id: string; name: string; group: string };
export type Work = {
  id: string;
  kind: Kind;
  title: string;
  status: string;
  summary: string;
  url: string;
  /** Key of a component in components/demos/index.tsx, or "" for none. */
  demo: string;
  skills: string[];
};
export type Education = { title: string; place: string; detail: string };
export type Profile = {
  name: string;
  headline: string;
  about: string;
  location: string;
  email: string;
  photo: string;
  resume: string;
  links: Link[];
};
export type Content = {
  profile: Profile;
  groups: string[];
  skills: Skill[];
  work: Work[];
  education: Education[];
};

export const DEMOS: Record<string, string> = {
  pathfinder: "Shortest path finder",
  scheduler: "CPU scheduler",
  dbindex: "Database index",
  budget: "Budget advisor",
};

export const proofFor = (content: Content, skillId: string) =>
  content.work.filter((w) => w.skills.includes(skillId));

/** Only web addresses and files in /public. Blocks javascript: and similar. */
export const isSafeUrl = (url: string) =>
  url === "" || /^https?:\/\/\S+$/i.test(url) || /^\/(?!\/)\S*$/.test(url);

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Returns a plain-language problem, or null when the content can be saved. */
export function findProblem(input: unknown): string | null {
  if (!isObj(input) || !isObj(input.profile)) return "The content is not in the expected format.";
  const strings = (o: unknown, keys: string[]) =>
    isObj(o) && keys.every((k) => typeof o[k] === "string");
  const list = (v: unknown): v is unknown[] => Array.isArray(v);

  if (
    !strings(input.profile, ["name", "headline", "about", "location", "email", "photo", "resume"]) ||
    !list(input.profile.links) ||
    !input.profile.links.every((l) => strings(l, ["label", "url"])) ||
    !list(input.groups) ||
    !input.groups.every((g) => typeof g === "string") ||
    !list(input.skills) ||
    !input.skills.every((s) => strings(s, ["id", "name", "group"])) ||
    !list(input.work) ||
    !input.work.every(
      (w) =>
        strings(w, ["id", "kind", "title", "status", "summary", "url", "demo"]) &&
        list((w as Work).skills) &&
        (w as Work).skills.every((s) => typeof s === "string"),
    ) ||
    !list(input.education) ||
    !input.education.every((e) => strings(e, ["title", "place", "detail"]))
  )
    return "The content is not in the expected format.";

  const c = input as unknown as Content;
  if (!c.profile.name.trim()) return "Your name is empty.";
  if (c.groups.some((g) => !g.trim())) return "A skill group has no name.";
  if (new Set(c.groups).size !== c.groups.length) return "Two skill groups have the same name.";
  const names = new Set<string>();
  for (const s of c.skills) {
    const key = s.name.trim().toLowerCase();
    if (!key) return "A skill has no name.";
    if (names.has(key)) return `"${s.name}" is listed twice.`;
    names.add(key);
    if (!c.groups.includes(s.group)) return `"${s.name}" is in a group that does not exist.`;
  }
  const ids = [...c.skills, ...c.work].map((x) => x.id);
  if (new Set(ids).size !== ids.length) return "Two items share the same id.";
  for (const w of c.work) {
    if (!w.title.trim()) return "A project or certificate has no title.";
    if (!["project", "certificate", "demo"].includes(w.kind)) return `"${w.title}" has an unknown type.`;
    if (!isSafeUrl(w.url)) return `The link on "${w.title}" must start with https://`;
  }
  for (const l of c.profile.links) {
    if (!l.label.trim() || !l.url.trim()) return "A profile link is missing its label or address.";
    if (!isSafeUrl(l.url)) return `The ${l.label} link must start with https://`;
  }
  if (!/^\/[^/\s]\S*$/.test(c.profile.photo)) return "The photo must be a file in the public folder.";
  if (!isSafeUrl(c.profile.resume)) return "The CV path is not valid.";
  return null;
}
