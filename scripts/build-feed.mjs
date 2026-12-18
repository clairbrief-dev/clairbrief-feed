import fs from "node:fs/promises";
import { XMLParser } from "fast-xml-parser";

const MAX_PER_FEED = 6;
const MAX_TOTAL = 120;
const CONCURRENCY = 6;

const FEEDS = {
  declarations: [
    { source: "Politico Europe", perspective: "Bruxelles / UE", kind: "independent", lang: "en-US", isDeclaration: true, url: "https://www.politico.eu/feed/" },
    { source: "TASS · Officiel", perspective: "Perspective Russie", kind: "state", lang: "en-US", isDeclaration: true, url: "https://tass.com/rss/v2.xml" },
    { source: "CGTN · China", perspective: "Perspective Chine", kind: "state", lang: "en-US", isDeclaration: true, url: "https://www.cgtn.com/subscribe/rss/section/china.xml" },
    { source: "Google News · Dirigeants", perspective: "Interviews & propos", kind: "aggregator", lang: "en-US", isDeclaration: true, url: "https://news.google.com/rss/search?q=(president+OR+minister+OR+CEO+OR+CIA+OR+Kremlin+OR+Beijing)+(interview+OR+statement+OR+says+OR+declared)&hl=en-US&gl=US&ceid=US:en" },
    { source: "Google News · France/UE", perspective: "Déclarations FR/UE", kind: "aggregator", lang: "fr-FR", isDeclaration: true, url: "https://news.google.com/rss/search?q=(president+OR+ministre+OR+CEO+OR+BCE)+(declaration+OR+interview+OR+affirme)&hl=fr&gl=FR&ceid=FR:fr" }
  ],
  economie: [
    { source: "France Info Éco", perspective: "France / UE", kind: "public", lang: "fr-FR", url: "https://www.francetvinfo.fr/economie.rss" },
    { source: "Le Monde Éco", perspective: "France / UE", kind: "independent", lang: "fr-FR", url: "https://www.lemonde.fr/economie/rss_full.xml" },
    { source: "Les Échos", perspective: "France / Éco", kind: "independent", lang: "fr-FR", url: "https://www.lesechos.fr/rss/rss_une.xml" },
    { source: "BBC Business", perspective: "UK / Monde", kind: "public", lang: "en-US", url: "https://feeds.bbci.co.uk/news/business/rss.xml" },
    { source: "The Guardian Business", perspective: "UK / Monde", kind: "independent", lang: "en-US", url: "https://www.theguardian.com/uk/business/rss" },
    { source: "DW Business", perspective: "Allemagne / UE", kind: "public", lang: "en-US", url: "https://rss.dw.com/rdf/rss-en-bus" },
    { source: "SCMP Business", perspective: "Asie / Économie", kind: "independent", lang: "en-US", url: "https://www.scmp.com/rss/92/feed" }
  ],
  tech: [
    { source: "France Info Sciences", perspective: "France / UE", kind: "public", lang: "fr-FR", url: "https://www.francetvinfo.fr/sciences.rss" },
    { source: "Le Monde Pixels", perspective: "France / UE", kind: "independent", lang: "fr-FR", url: "https://www.lemonde.fr/pixels/rss_full.xml" },
    { source: "Ars Technica", perspective: "US / Tech", kind: "independent", lang: "en-US", url: "https://feeds.arstechnica.com/arstechnica/index" },
    { source: "The Verge", perspective: "US / Tech", kind: "independent", lang: "en-US", url: "https://www.theverge.com/rss/index.xml" },
    { source: "BBC Tech", perspective: "UK / Tech", kind: "public", lang: "en-US", url: "https://feeds.bbci.co.uk/news/technology/rss.xml" },
    { source: "Quanta Magazine", perspective: "Sciences fondamentales", kind: "independent", lang: "en-US", url: "https://api.quantamagazine.org/feed/" },
    { source: "SCMP Tech", perspective: "Asie / Tech", kind: "independent", lang: "en-US", url: "https://www.scmp.com/rss/36/feed" }
  ],
  environnement: [
    { source: "France Info Env.", perspective: "France / UE", kind: "public", lang: "fr-FR", url: "https://www.francetvinfo.fr/monde/environnement.rss" },
    { source: "Le Monde Planète", perspective: "France / UE", kind: "independent", lang: "fr-FR", url: "https://www.lemonde.fr/planete/rss_full.xml" },
    { source: "The Guardian Env.", perspective: "UK / Monde", kind: "independent", lang: "en-US", url: "https://www.theguardian.com/environment/rss" },
    { source: "DW Environment", perspective: "Allemagne / UE", kind: "public", lang: "en-US", url: "https://rss.dw.com/rdf/rss-en-eco" },
    { source: "NASA Breaking", perspective: "Espace / Climat", kind: "public", lang: "en-US", url: "https://www.nasa.gov/news-release/feed/" }
  ],
  monde: [
    { source: "Courrier Int.", perspective: "Presse internationale", kind: "independent", lang: "fr-FR", url: "https://www.courrierinternational.com/feed/all/rss.xml" },
    { source: "France Info Monde", perspective: "France / UE", kind: "public", lang: "fr-FR", url: "https://www.francetvinfo.fr/monde.rss" },
    { source: "France 24", perspective: "France / Int.", kind: "public", lang: "fr-FR", url: "https://www.france24.com/fr/rss" },
    { source: "RFI", perspective: "Francophonie / Monde", kind: "public", lang: "fr-FR", url: "https://www.rfi.fr/fr/rss" },
    { source: "BBC World", perspective: "UK / Monde", kind: "public", lang: "en-US", url: "https://feeds.bbci.co.uk/news/world/rss.xml" },
    { source: "The Guardian World", perspective: "UK / Monde", kind: "independent", lang: "en-US", url: "https://www.theguardian.com/world/rss" },
    { source: "DW World", perspective: "Allemagne / UE", kind: "public", lang: "en-US", url: "https://rss.dw.com/rdf/rss-en-world" },
    { source: "Al Jazeera", perspective: "Moyen-Orient / Monde", kind: "public", lang: "en-US", url: "https://www.aljazeera.com/xml/rss/all.xml" },
    { source: "SCMP World", perspective: "Asie / International", kind: "independent", lang: "en-US", url: "https://www.scmp.com/rss/5/feed" }
  ],
  chine_asie: [
    { source: "CGTN China", perspective: "Perspective Chine", kind: "state", lang: "en-US", url: "https://www.cgtn.com/subscribe/rss/section/china.xml" },
    { source: "SCMP China", perspective: "Chine / Hong Kong", kind: "independent", lang: "en-US", url: "https://www.scmp.com/rss/4/feed" },
    { source: "SCMP Asia", perspective: "Asie-Pacifique", kind: "independent", lang: "en-US", url: "https://www.scmp.com/rss/3/feed" },
    { source: "BBC Asia", perspective: "UK / Asie", kind: "public", lang: "en-US", url: "https://feeds.bbci.co.uk/news/world/asia/rss.xml" }
  ],
  russie_eurasie: [
    { source: "TASS", perspective: "Perspective Russie", kind: "state", lang: "en-US", url: "https://tass.com/rss/v2.xml" },
    { source: "The Moscow Times", perspective: "Russie / Indépendant", kind: "independent", lang: "en-US", url: "https://www.themoscowtimes.com/rss/news" },
    { source: "BBC Europe", perspective: "UK / Europe", kind: "public", lang: "en-US", url: "https://feeds.bbci.co.uk/news/world/europe/rss.xml" }
  ],
  sante: [
    { source: "France Info Santé", perspective: "France / UE", kind: "public", lang: "fr-FR", url: "https://www.francetvinfo.fr/sante.rss" },
    { source: "Le Monde Santé", perspective: "France / UE", kind: "independent", lang: "fr-FR", url: "https://www.lemonde.fr/sante/rss_full.xml" },
    { source: "BBC Health", perspective: "UK / Santé", kind: "public", lang: "en-US", url: "https://feeds.bbci.co.uk/news/health/rss.xml" },
    { source: "The Guardian Health", perspective: "UK / Santé", kind: "independent", lang: "en-US", url: "https://www.theguardian.com/society/health/rss" }
  ],
  culture: [
    { source: "France Info Culture", perspective: "France / UE", kind: "public", lang: "fr-FR", url: "https://www.francetvinfo.fr/culture.rss" },
    { source: "Le Monde Culture", perspective: "France / UE", kind: "independent", lang: "fr-FR", url: "https://www.lemonde.fr/culture/rss_full.xml" },
    { source: "The Guardian Culture", perspective: "UK / Culture", kind: "independent", lang: "en-US", url: "https://www.theguardian.com/culture/rss" },
    { source: "BBC Culture", perspective: "UK / Culture", kind: "public", lang: "en-US", url: "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml" }
  ]
};

const TOPIC_LABELS = {
  declarations: "Déclarations",
  economie: "Économie",
  tech: "Tech & sciences",
  environnement: "Environnement",
  monde: "Monde",
  chine_asie: "Chine & Asie",
  russie_eurasie: "Russie & Eurasie",
  sante: "Santé",
  culture: "Culture"
};

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });

function stripHtml(html = "") {
  return String(html)
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeKey(s = "") {
  return stripHtml(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function excerpt(s = "", max = 240) {
  const clean = stripHtml(s);
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return `${sp > 80 ? cut.slice(0, sp) : cut}…`;
}

function extractLink(node) {
  if (!node?.link) return "";
  if (typeof node.link === "string") return node.link.trim();
  if (Array.isArray(node.link)) {
    const alt = node.link.find((l) => l?.["@_href"]);
    return (alt?.["@_href"] || "").trim();
  }
  return (node.link["@_href"] || "").trim();
}

async function fetchFeed(topicKey, feed) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(feed.url, {
      signal: ctrl.signal,
      headers: { "User-Agent": "ClairBriefBot/1.0 (+https://github.com)" }
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const parsed = parser.parse(xml);
    const rawItems =
      parsed?.rss?.channel?.item ??
      parsed?.feed?.entry ??
      [];
    const list = Array.isArray(rawItems) ? rawItems : [rawItems];

    return list.slice(0, MAX_PER_FEED).map((it, idx) => {
      const titre = stripHtml(typeof it.title === "string" ? it.title : it.title?.["#text"] || "");
      const rawDesc = it.description ?? it.summary ?? it.content ?? it["content:encoded"] ?? "";
      const resume = excerpt(typeof rawDesc === "string" ? rawDesc : rawDesc?.["#text"] || "", 240);
      const lien = extractLink(it);
      const pubDate = it.pubDate || it.updated || it.published || "";
      const key = normalizeKey(titre);
      return {
        id: `${topicKey}-${key.slice(0, 32)}-${idx}`,
        topicKey,
        topicLabel: TOPIC_LABELS[topicKey],
        source: feed.source,
        perspective: feed.perspective,
        kind: feed.kind,
        lang: feed.lang,
        isDeclaration: Boolean(feed.isDeclaration),
        titre,
        resume,
        lien,
        pubDate: pubDate ? new Date(pubDate).toISOString() || "" : "",
        _key: key,
        _ok: Boolean(titre && resume.length >= 20)
      };
    }).filter((x) => x._ok);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function runPool(tasks, limit) {
  const out = [];
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, tasks.length) }, async () => {
    while (i < tasks.length) {
      const idx = i++;
      out[idx] = await tasks[idx]();
    }
  });
  await Promise.all(workers);
  return out;
}

async function main() {
  const tasks = [];
  for (const [topicKey, list] of Object.entries(FEEDS)) {
    for (const feed of list) {
      tasks.push(() => fetchFeed(topicKey, feed));
    }
  }

  const batches = await runPool(tasks, CONCURRENCY);
  const seen = new Set();
  const items = batches
    .flat()
    .sort((a, b) => (Date.parse(b.pubDate) || 0) - (Date.parse(a.pubDate) || 0))
    .filter((item) => {
      if (!item._key || seen.has(item._key)) return false;
      seen.add(item._key);
      return true;
    })
    .slice(0, MAX_TOTAL)
    .map(({ _key, _ok, ...rest }) => rest);

  const payload = {
    generatedAt: new Date().toISOString(),
    count: items.length,
    sourcesCount: new Set(items.map((x) => x.source)).size,
    items
  };

  await fs.mkdir("docs", { recursive: true });
  await fs.writeFile("docs/feed.json", JSON.stringify(payload, null, 2), "utf8");
  console.log(`Generated docs/feed.json (${payload.count} items, ${payload.sourcesCount} sources)`);
}

main();
