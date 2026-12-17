import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { absoluteUrl, jsonLdScript, pageOpenGraph } from "./seo";

describe("absoluteUrl", () => {
  it("joins the site URL and a path", () => {
    expect(absoluteUrl("/valorant")).toBe("http://localhost:3000/valorant");
    expect(absoluteUrl("/")).toBe("http://localhost:3000/");
  });
});

describe("jsonLdScript", () => {
  it("escapes < so data cannot close the script tag", () => {
    expect(jsonLdScript({ name: "</script><script>alert(1)</script>" })).not.toContain("</script>");
    expect(JSON.parse(jsonLdScript({ name: "a<b" }))).toEqual({ name: "a<b" });
  });
});

describe("robots", () => {
  it("lets crawlers in, keeps private and transactional pages out, and points to the sitemap", () => {
    const r = robots();
    const rules = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rules.allow).toBe("/");
    expect(rules.disallow).toEqual(expect.arrayContaining(["/api/", "/checkout/", "/painel"]));
    expect(r.sitemap).toBe("http://localhost:3000/sitemap.xml");
  });
});

describe("sitemap", () => {
  it("lists the home, every game catalog and the Valorant Points page", () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls).toEqual([
      "http://localhost:3000/",
      "http://localhost:3000/valorant",
      "http://localhost:3000/steam",
      "http://localhost:3000/fortnite",
      "http://localhost:3000/valorant/gift-card",
    ]);
  });
});

describe("pageOpenGraph", () => {
  it("keeps the shared share image and site fields on every page", () => {
    expect(pageOpenGraph({ title: "T", description: "D", path: "/valorant" })).toMatchObject({
      title: "T",
      description: "D",
      url: "/valorant",
      siteName: "Inject",
      locale: "pt_BR",
      images: [{ url: "/opengraph-image", width: 1200, height: 630 }],
    });
  });
});
