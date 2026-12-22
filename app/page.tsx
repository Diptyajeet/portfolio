import data from "@/content/content.json";
import type { Content } from "@/lib/content";
import { Site } from "@/components/site";

export default function Page() {
  return <Site content={data as Content} />;
}
