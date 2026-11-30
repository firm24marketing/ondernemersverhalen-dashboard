import type { Person, Story } from "./types";
import { slugify } from "./status";

/**
 * Bouwt het invulpakket voor Strapi volgens de vastgestelde werkwijze
 * (claude/ondernemersverhalen-strapi-werkwijze.md).
 *
 * Verhaal-markdown in het dashboard:
 *   - alinea's gescheiden door een lege regel
 *   - "## Kop" = tussenkop (H2)
 *   - "> citaat" = pull quote (blockquote)
 */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function inline(s: string) {
  // **vet**, *cursief*, [tekst](url)
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>")
    .replace(/\[(.+?)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="nofollow noopener noreferrer">$1</a>');
}

function pronoun(people: Person[], lang: "nl" | "en") {
  if (people.length > 1) return lang === "nl" ? "hun" : "their";
  const g = people[0]?.gender;
  if (lang === "nl") return g === "v" ? "haar" : g === "m" ? "zijn" : "hun";
  return g === "v" ? "her" : g === "m" ? "his" : "their";
}
function subject(people: Person[]) {
  if (people.length > 1) return "they";
  const g = people[0]?.gender;
  return g === "v" ? "she" : g === "m" ? "he" : "they";
}

export function namesAmp(people: Person[]) {
  return people.map((p) => p.name).join(" & ");
}

export function buildTitle(story: Story, people: Person[]) {
  const names = namesAmp(people);
  return `${names} ${story.language === "en" ? "of" : "van"} ${story.company_name ?? ""}`.trim();
}

export function buildAltText(story: Story, people: Person[]) {
  const company = story.company_name ?? "";
  if (story.language === "en") {
    return people.length > 1
      ? `Entrepreneurs ${namesAmp(people)}, owners of ${company}`
      : `Entrepreneur ${people[0]?.name ?? ""}, owner of ${company}`;
  }
  if (people.length > 1) return `Ondernemers ${namesAmp(people)}, oprichters van ${company}`;
  return `Ondernemer ${people[0]?.name ?? ""}, ${people[0]?.gender === "v" ? "oprichtster" : "oprichter"} van ${company}`;
}

export function storyToHtml(story: Story, people: Person[]) {
  const md = (story.story_markdown ?? "").replace(/\r\n/g, "\n").trim();
  if (!md) return "";
  const blocks = md.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);

  // Titelregel uit het doc weglaten
  if (blocks[0] && /^#\s|^ondernemersverhaal\b/i.test(blocks[0])) blocks.shift();

  const out: string[] = [];
  const pushHr = () => { if (out[out.length - 1] !== "<hr>") out.push("<hr>"); };
  let firstParagraph = true;

  for (const b of blocks) {
    if (b.startsWith("## ")) {
      // kop staat in de huisopmaak direct boven de eerste alinea (zonder lege regel)
      const [head, ...rest] = b.split("\n");
      pushHr();
      out.push(`<h2>${inline(head.slice(3).trim())}</h2>`);
      if (rest.join(" ").trim()) out.push(`<p>${inline(rest.join(" ").trim())}</p>`);
    } else if (b.startsWith(">")) {
      const text = b.split("\n").map((l) => l.replace(/^>\s?/, "")).join(" ").trim();
      pushHr();
      out.push(`<blockquote>${inline(text)}</blockquote>`);
      out.push("<hr>");
    } else {
      let html = inline(b.replace(/\n/g, " "));
      if (firstParagraph) {
        firstParagraph = false;
        for (const p of people) {
          const n = esc(p.name);
          html = html.replace(n, `<strong>${n}</strong>`);
        }
        if (story.company_name) {
          const c = esc(story.company_name);
          const link = story.website
            ? `<strong><a href="${esc(story.website)}" target="_blank" rel="nofollow noopener noreferrer">${c}</a></strong>`
            : `<strong>${c}</strong>`;
          html = html.replace(c, link);
        }
      }
      out.push(`<p>${html}</p>`);
    }
  }
  return out.join("\n");
}

export function ctaHtml(ctaText: string, previous: { title: string; url: string | null } | null) {
  let text = esc(ctaText);
  const placeholder = /\[naam ondernemer\(s\)\] van \[bedrijfsnaam\]/i;
  const prev = previous ? `<strong>${esc(previous.title)}</strong>` : "<strong>[vorige verhaal]</strong>";
  text = placeholder.test(text) ? text.replace(placeholder, prev) : text;
  return `<hr>\n<h2>Tot slot</h2>\n<p>${text}</p>`;
}

export interface StrapiPackage {
  title: string; slug: string; metaTitle: string; metaDescription: string; introQuote: string;
  publishedAt: string; imageName: string; altText: string; content: string;
}

export function buildStrapiPackage(
  story: Story, people: Person[], cta: string | null, previous: { title: string; url: string | null } | null,
): StrapiPackage {
  const title = story.title || buildTitle(story, people);
  const lang = story.language;
  const names = namesAmp(people);
  const company = story.company_name ?? "";
  const metaTitle = story.meta_title || (lang === "en" ? `The entrepreneurial story of ${title}` : `Het ondernemersverhaal van ${title}`);
  const metaDescription = story.meta_description || (lang === "en"
    ? `Read the entrepreneurial story of ${names} of ${company}: how ${subject(people)} built ${pronoun(people, "en")} business, the challenges along the way and ${pronoun(people, "en")} tips for you.`
    : `Benieuwd naar het complete verhaal omtrent ${names} en ${pronoun(people, "nl")} onderneming ${company}? Lees het hele verhaal hier op de website!`);
  const body = storyToHtml(story, people);
  const content = cta ? `${body.replace(/\n<hr>$/, "")}\n${ctaHtml(cta, previous)}` : body;
  return {
    title,
    slug: story.slug || slugify(company),
    metaTitle,
    metaDescription,
    introQuote: story.intro_quote ?? "",
    publishedAt: story.publish_date ?? "",
    imageName: `${company}.png`,
    altText: buildAltText(story, people),
    content,
  };
}
