# jgarrett.pro

John Garrett's personal site. It is a static site intended for GitHub Pages at [jgarrett.pro](https://jgarrett.pro).

There is no backend. Page content lives in JSON files under `data/`. Adding a role, project, certification, or book means editing the matching file.

## Pages

- **CV** (`index.html`) — name, optional headline and summary, and professional experience grouped by employer
- **What I'm Up To** (`up-to.html`) — current projects, each tagged Personal-Continuing Education or Professional, with optional skills, highlights, and architecture diagrams
- **Certifications** (`certifications.html`) — certifications, newest first
- **Reading List** (`books.html`) — books, with sort and filters

Top navigation links Home, What I'm Up To, Certifications, and Reading List.

## Preview locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000). A local server is required because the pages load JSON with `fetch`.

## Data files

Leave unused optional fields as empty strings, or omit them. Do not put secrets in these files; the site is public.

### `data/resume.json`

```json
{
  "name": "John Garrett",
  "headline": [
    "Systems Thinker",
    "AI Enthusiast",
    "Insatiably Curious Nerd",
    "Intrapreneur",
    "Jack of many trades; master of some"
  ],
  "summary": "Optional short summary",
  "heroImage": "",
  "headshot": "",
  "email": "",
  "cv": "",
  "roles": [
    {
      "title": "Job title",
      "company": "Company name",
      "dates": "2022 – Present",
      "location": "Optional location",
      "bullets": ["Optional bullet point"]
    }
  ]
}
```

List roles **newest first**. The CV page shows every role, grouped by employer. `bullets` is optional; omit it or use an empty list when a role has no bullet points.

`headline` is the line under the name in the home-page hero and profile sidebar. Use a list of descriptors, in the order they should appear. Keep each item's wording and punctuation exactly as it should display. The page joins them with a middle dot. A single string still works if you want one headline instead of a list. An empty string or empty list hides the headline.

Optional home-page fields render only when filled in:

- `summary` shows the About band
- `heroImage` replaces the hero gradient with a background image
- `headshot` shows a profile photo in the sidebar
- `email` shows a contact link in the sidebar
- `cv` shows the Download CV buttons

### `data/projects.json`

```json
{
  "projects": [
    {
      "name": "Project name",
      "description": "What the project is",
      "status": "Optional status",
      "date": "Optional date",
      "link": "https://example.com",
      "tag": "professional",
      "skills": ["Python", "AWS"],
      "details": [
        "Short highlight or outcome",
        "Another short highlight"
      ],
      "diagram": "flowchart LR\n  Request --> Build --> Handoff",
      "retired": false
    }
  ]
}
```

- `tag` labels the project on What I'm Up To. Allowed values are `personal` and `professional`. The page shows those as Personal-Continuing Education and Professional.
- Older entries that use `category` still work: `personal` maps to Personal-Continuing Education, and `professional-development` maps to Professional. Prefer `tag` for new entries.
- `skills` is an optional list of short strings. The card shows them as small tags under the Personal-Continuing Education or Professional label.
- `details` is an optional list of short bullet strings, such as highlights or outcomes. The card shows them under the description.
- `diagram` is an optional Mermaid definition string. When it is filled in, the card shows an Architecture toggle. Opening that toggle loads Mermaid the first time and renders the diagram. If rendering fails, the card shows the raw diagram text. A card with a diagram spans the full width on desktop. On a phone, a wide diagram keeps its size and the card scrolls sideways.
- Set `"retired": true` to hide a project from the page without deleting it.

### `data/certifications.json`

```json
{
  "certifications": [
    {
      "name": "Certification name",
      "issuer": "Issuer name",
      "earned": "May 2025",
      "logo": "assets/certifications/example.png"
    }
  ]
}
```

- `earned` is the month and year earned, such as `May 2025`.
- `logo` is a path to an image in this repository. Put logo files in `assets/certifications/`.
- The certifications page lists entries newest first.

### `data/books.json`

```json
{
  "books": [
    {
      "title": "Book title",
      "author": "Author name",
      "cover": "assets/covers/book-title.jpg",
      "audible": "https://www.audible.com/pd/example",
      "list": "read",
      "tier": "A",
      "categories": ["Category one", "Category two"],
      "type": "nonfiction",
      "notes": "Optional notes.\n\nA blank line starts another paragraph.",
      "keyPoints": ["Short point one", "Short point two"],
      "summary": ""
    }
  ]
}
```

- `list` is `read` for Read & Rated, or `shelf` for The Bookshelf. Read & Rated is the default view. `#read` and `#bookshelf` open the matching list.
- `tier` is required for a `read` book and must be one of `S`, `A`, `B`, `C`, `D`, or `F`. The reading list shows that rating as a tag such as `S Tier`. Shelf books have no tier tag, and any tier on a shelf book is ignored.
- `categories` is a list of one or more tags. Filter options come from the books still shown after the type filter on the current list.
- `cover` can be a path in this repository or a full image URL. Put image files in `assets/covers/`.
- `audible` is optional. Omit it or leave it empty to show the book without an Audible link.
- `notes` is optional plain text. When it is filled in, the card shows a My notes toggle. Separate paragraphs with a blank line. Omit `notes` or leave it empty to hide the toggle.
- `type` is `fiction` or `nonfiction`. It chooses which extra toggle to show, and the Reading List can filter by it. A book with no type appears only when the type filter is All. Type is not displayed as a tag.
- `keyPoints` is an optional list of short strings for a nonfiction book. When `type` is `nonfiction` and the list has entries, the card shows a Key points toggle with a bulleted list.
- `summary` is an optional one-sentence string for a fiction book. When `type` is `fiction` and the summary is filled in, the card shows a Summary toggle.
- Each toggle appears only when its own content is filled in, and the toggles open and close independently.

The Reading List is its own page at `books.html`. It has two lists: Read & Rated for finished books, and The Bookshelf for books bought but not read yet. Visitors can sort titles alphabetically and filter by type and by category on either list. The type filter defaults to All and shows a count on each option. The tier filter appears only on Read & Rated, and the type, category, and tier filters combine. An old link to `up-to.html#recommended-books` goes to `books.html`.

## GitHub Pages

This repository includes:

- `CNAME` set to `jgarrett.pro`
- `.github/workflows/pages.yml`, which deploys the site with GitHub Actions on pushes to `main`

GitHub Pages is not enabled by this repository alone. After Pages is turned on with **GitHub Actions** as the source, the workflow can publish the site. Point the `jgarrett.pro` DNS records at GitHub Pages when you are ready to use the custom domain.
