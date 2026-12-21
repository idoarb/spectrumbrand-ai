import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { SpectrumApp } from "@/components/spectrum-app";
import { generatePosts } from "@/lib/posts.functions";
import { generateOutreach } from "@/lib/outreach.functions";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "SpectrumBrand.AI — החוזקות שלכם, הסיפור שלכם" },
    { name: "description", content: "מהחוזקות וקורות החיים — לפנייה אישית למעסיק ולמעקב אחרי התגובות. אתם בוחרים כל פרט. בעברית ובאנגלית, בקצב שלכם." },
    { property: "og:title", content: "SpectrumBrand.AI — Your strengths, your story" },
    { property: "og:description", content: "From your strengths and CV to a personal note to an employer, and tracking who replied. You choose every detail. Hebrew and English." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

function Index() {
  const posts = useServerFn(generatePosts);
  const outreach = useServerFn(generateOutreach);
  return <SpectrumApp writers={{ posts: (data) => posts({ data }), outreach: (data) => outreach({ data }) }} />;
}
