"""Check crawlable pages after a Next.js production build. Run from the project root."""
import json
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree

OUTPUT = Path(".next/server/app")


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.links = set()
        self.canonicals = []
        self.metadata = {}
        self.text = {"title": [], "h1": [], "json": []}
        self.reading = None
        self.in_head = False
        self.feed(path.read_text())

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "head":
            self.in_head = True
        if tag == "a" and attrs.get("href"):
            self.links.add(attrs["href"])
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))
        if tag == "meta" and "name" in attrs:
            self.metadata[attrs["name"]] = attrs.get("content", "")
        if tag == "h1" or (tag == "title" and self.in_head) or (tag == "script" and attrs.get("type") == "application/ld+json"):
            self.reading = "json" if tag == "script" else tag
            self.text[self.reading].append("")

    def handle_data(self, value):
        if self.reading:
            self.text[self.reading][-1] += value

    def handle_endtag(self, tag):
        if tag == "head":
            self.in_head = False
        if tag == self.reading or (tag == "script" and self.reading == "json"):
            self.reading = None


def read_page(path):
    return Page(OUTPUT / ("index.html" if path == "/" else path.lstrip("/") + ".html"))


def check():
    tree = ElementTree.parse(OUTPUT / "sitemap.xml.body")
    urls = [node.text for node in tree.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
    assert urls and len(urls) == len(set(urls)), "Missing or duplicate sitemap URLs"
    origin = urlsplit(urls[0])
    base = f"{origin.scheme}://{origin.netloc}"
    assert origin.scheme == "https" and origin.hostname not in ("localhost", "127.0.0.1")
    robots = (OUTPUT / "robots.txt.body").read_text()
    assert f"Sitemap: {base}/sitemap.xml" in robots and "Allow: /" in robots
    paths = {urlsplit(url).path or "/" for url in urls}
    index = json.loads((OUTPUT / "search-index.json.body").read_text())
    tool_paths = {f"/{studio}/{slug}" for studio, slug, *_ in index["t"]}
    studios = {f"/{slug}" for slug, *_ in index["s"]}
    assert paths == tool_paths | studios | {"/", "/studios", "/about", "/privacy"}
    pages = {path: read_page(path) for path in paths}
    titles, descriptions = Counter(), Counter()
    for url in urls:
        path = urlsplit(url).path or "/"
        page = pages[path]
        assert urlsplit(url).netloc == origin.netloc and url.startswith(base + "/"), url
        assert len(page.canonicals) == 1 and page.canonicals[0].rstrip("/") == url.rstrip("/"), url
        assert "noindex" not in page.metadata.get("robots", "").lower(), url
        assert len(page.text["h1"]) == 1 and page.text["h1"][0].strip(), url
        assert len(page.text["title"]) == 1 and page.text["title"][0].strip(), url
        assert page.metadata.get("description", "").strip(), url
        titles[page.text["title"][0]] += 1
        descriptions[page.metadata["description"]] += 1
        internal = {urlsplit(link).path for link in page.links if link.startswith("/") and not link.startswith("//")}
        assert internal <= paths, (path, internal - paths)
        if path in tool_paths:
            assert path in pages["/studios"].links and path in pages[path.rsplit("/", 1)[0]].links, path
            structured = [json.loads(block) for block in page.text["json"]]
            items = [item for block in structured for item in (block if isinstance(block, list) else [block])]
            assert any(item.get("@type") == "WebApplication" and item.get("url") == url for item in items), url
            assert any(item.get("@type") == "BreadcrumbList" and item["itemListElement"][-1]["item"] == url for item in items), url
    assert max(titles.values()) == max(descriptions.values()) == 1, "Duplicate title or meta description"
    for source in Path("features").glob("*/tools/*/meta.ts"):
        path = f"/{source.parents[2].name}/{source.parent.name}"
        if path not in tool_paths:
            assert "noindex" in read_page(path).metadata.get("robots", ""), path
    for route in Path("app").glob("*/[[]tool[]]/page.tsx"):
        path = "/" + route.parents[1].name
        if path not in studios:
            assert "noindex" in read_page(path).metadata.get("robots", ""), path
    print(f"Checked {len(paths)} sitemap pages, including {len(tool_paths)} tools in {len(studios)} categories.")


if __name__ == "__main__":
    check()
