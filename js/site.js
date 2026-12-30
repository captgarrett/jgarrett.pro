const TIERS = ["S", "A", "B", "C", "D", "F"];

function $(selector, root = document) {
  return root.querySelector(selector);
}

function escapeText(value) {
  return String(value ?? "");
}

function isNonEmpty(value) {
  return typeof value === "string" && value.trim() !== "";
}

function stringList(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

const MERMAID_SRC =
  "https://cdn.jsdelivr.net/npm/mermaid@13.0.0/dist/mermaid.esm.min.mjs";
let mermaidPromise = null;

function loadMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = import(MERMAID_SRC)
      .then((module) => {
        const mermaid = module.default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          themeVariables: {
            background: "#f4f5f7",
            primaryColor: "#ffffff",
            primaryTextColor: "#1c2b4a",
            primaryBorderColor: "#1c2b4a",
            secondaryColor: "#fff4ec",
            secondaryTextColor: "#1c2b4a",
            secondaryBorderColor: "#e36b1e",
            tertiaryColor: "#f4f5f7",
            tertiaryTextColor: "#1c2b4a",
            tertiaryBorderColor: "#1c2b4a",
            lineColor: "#e36b1e",
            textColor: "#1c2b4a",
            mainBkg: "#ffffff",
            nodeBorder: "#1c2b4a",
            clusterBkg: "#ffffff",
            clusterBorder: "#1c2b4a",
            titleColor: "#1c2b4a",
            edgeLabelBackground: "#f4f5f7",
            fontFamily: 'Georgia, "Times New Roman", serif',
          },
          flowchart: {
            htmlLabels: false,
            curve: "basis",
            padding: 12,
          },
        });
        return mermaid;
      })
      .catch((error) => {
        mermaidPromise = null;
        throw error;
      });
  }
  return mermaidPromise;
}

function showDiagramSource(panel, source) {
  panel.replaceChildren();
  const fallback = document.createElement("pre");
  fallback.className = "project-diagram-source";
  fallback.textContent = source;
  panel.append(fallback);
}

async function renderProjectDiagram(panel, source, diagramId) {
  if (panel.dataset.rendered === "true") return;
  panel.replaceChildren();
  const status = document.createElement("p");
  status.className = "project-diagram-status";
  status.textContent = "Loading diagram…";
  panel.append(status);

  try {
    const mermaid = await loadMermaid();
    const { svg } = await mermaid.render(diagramId, source);
    panel.replaceChildren();
    const figure = document.createElement("div");
    figure.className = "project-diagram-figure";
    figure.innerHTML = svg;
    const rendered = figure.querySelector("svg");
    const viewBox = rendered?.viewBox?.baseVal;
    if (viewBox?.width) {
      rendered.style.setProperty("--diagram-width", `${Math.ceil(viewBox.width)}px`);
    }
    panel.append(figure);
    panel.dataset.rendered = "true";
  } catch (error) {
    showDiagramSource(panel, source);
    panel.dataset.rendered = "true";
  }
}

async function loadJson(path) {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Could not load ${path}`);
  }
  return response.json();
}

function showEmpty(container, title, message) {
  container.replaceChildren();
  const box = document.createElement("div");
  box.className = "card empty-state";
  const heading = document.createElement("strong");
  heading.textContent = title;
  const text = document.createElement("p");
  text.textContent = message;
  box.append(heading, text);
  container.append(box);
}

function showError(container) {
  showEmpty(
    container,
    "Content unavailable",
    "This page could not load its data file. Please try again later."
  );
}

function setOptionalText(selector, value) {
  const el = $(selector);
  if (!el) return;
  if (isNonEmpty(value)) {
    el.textContent = value.trim();
    el.classList.remove("hidden");
  } else {
    el.classList.add("hidden");
  }
}

function headlineParts(value) {
  if (Array.isArray(value)) {
    return value
      .map((part) => (typeof part === "string" ? part.trim() : ""))
      .filter(Boolean);
  }
  if (isNonEmpty(value)) return [value.trim()];
  return [];
}

function sameHeadlineLine(a, b) {
  const first = a.getBoundingClientRect();
  const second = b.getBoundingClientRect();
  return first.top < second.bottom - 4 && second.top < first.bottom - 4;
}

function tidyHeadline(el) {
  const items = [...el.children];
  items.forEach((item) => item.classList.remove("is-wrapped-sep"));
  const markWrapped = () => {
    items.forEach((item, index) => {
      if (!item.classList.contains("headline-sep")) return;
      const prev = items[index - 1];
      const next = items[index + 1];
      if (!prev || !next) return;
      if (!sameHeadlineLine(prev, item) || !sameHeadlineLine(next, item)) {
        item.classList.add("is-wrapped-sep");
      }
    });
  };
  markWrapped();
  markWrapped();
}

function tidyHeadlines() {
  document.querySelectorAll(".hero-headline, .sidebar-headline").forEach((el) => {
    if (!el.classList.contains("hidden")) tidyHeadline(el);
  });
}

function setHeadline(selector, value) {
  const el = $(selector);
  if (!el) return;
  const parts = headlineParts(value);
  el.replaceChildren();
  if (parts.length === 0) {
    el.classList.add("hidden");
    return;
  }

  parts.forEach((part, index) => {
    const item = document.createElement("span");
    item.className = "headline-part";
    item.textContent = part;
    el.append(item);
    if (index < parts.length - 1) {
      const separator = document.createElement("span");
      separator.className = "headline-sep";
      separator.setAttribute("aria-hidden", "true");
      separator.textContent = "·";
      el.append(separator);
    }
  });
  el.classList.remove("hidden");
  tidyHeadline(el);
}

function renderResume(data) {
  const name = isNonEmpty(data.name) ? data.name.trim() : "John Garrett";
  document.title = `Home · ${name}`;

  const nameEl = $("#person-name");
  const sidebarName = $("#sidebar-name");
  if (nameEl) nameEl.textContent = name;
  if (sidebarName) sidebarName.textContent = name;

  setHeadline("#person-headline", data.headline);
  setHeadline("#sidebar-headline", data.headline);

  const summaryEl = $("#person-summary");
  const aboutBand = $("#about-band");
  if (summaryEl && aboutBand) {
    if (isNonEmpty(data.summary)) {
      summaryEl.textContent = data.summary.trim();
      aboutBand.classList.remove("hidden");
    } else {
      aboutBand.classList.add("hidden");
    }
  }

  const hero = $("#hero-banner");
  if (hero && isNonEmpty(data.heroImage)) {
    hero.style.backgroundImage = `linear-gradient(135deg, rgba(21, 34, 56, 0.45), rgba(21, 34, 56, 0.2)), url("${data.heroImage.trim()}")`;
  }

  const headshot = $("#headshot");
  if (headshot) {
    if (isNonEmpty(data.headshot)) {
      headshot.src = data.headshot.trim();
      headshot.alt = name;
      headshot.classList.remove("hidden");
    } else {
      headshot.classList.add("hidden");
    }
  }

  const email = $("#sidebar-email");
  if (email) {
    if (isNonEmpty(data.email)) {
      email.textContent = data.email.trim();
      email.href = `mailto:${data.email.trim()}`;
      email.classList.remove("hidden");
    } else {
      email.classList.add("hidden");
    }
  }

  const rolesEl = $("#roles");
  const roles = Array.isArray(data.roles) ? data.roles : [];
  if (!rolesEl) return;

  if (roles.length === 0) {
    showEmpty(
      rolesEl,
      "Experience coming soon",
      "Roles will appear here once they are added."
    );
    return;
  }

  rolesEl.replaceChildren();
  const groups = [];
  for (const role of roles) {
    const company = isNonEmpty(role.company) ? role.company.trim() : "";
    const last = groups[groups.length - 1];
    if (last && last.company === company) {
      last.roles.push(role);
    } else {
      groups.push({ company, roles: [role] });
    }
  }

  for (const group of groups) {
    const section = document.createElement("section");
    section.className = "employer-group";

    const head = document.createElement("header");
    head.className = "employer-head";

    if (group.company) {
      const heading = document.createElement("p");
      heading.className = "employer-name";
      heading.textContent = group.company;
      head.append(heading);
    }

    const locations = [
      ...new Set(
        group.roles
          .map((role) => (isNonEmpty(role.location) ? role.location.trim() : ""))
          .filter(Boolean)
      ),
    ];
    const span = employerDateSpan(group.roles);
    const metaParts = [];
    if (locations.length === 1) metaParts.push(locations[0]);
    if (span) metaParts.push(span);
    if (metaParts.length > 0) {
      const meta = document.createElement("p");
      meta.className = "employer-meta";
      meta.textContent = metaParts.join(" · ");
      head.append(meta);
    }
    if (head.childNodes.length > 0) section.append(head);

    const timeline = document.createElement("ol");
    timeline.className = "role-timeline";

    group.roles.forEach((role, index) => {
      const item = document.createElement("li");
      item.className = index === 0 ? "timeline-role is-senior" : "timeline-role";

      const marker = document.createElement("span");
      marker.className = "timeline-marker";
      marker.setAttribute("aria-hidden", "true");
      item.append(marker);

      const body = document.createElement("div");
      body.className = "timeline-body";

      const title = document.createElement("p");
      title.className = "role-title";
      title.textContent = escapeText(role.title);
      body.append(title);

      if (isNonEmpty(role.dates)) {
        const dates = document.createElement("p");
        dates.className = "role-dates";
        dates.textContent = role.dates.trim();
        item.append(body, dates);
      } else {
        item.append(body);
      }

      if (
        isNonEmpty(role.location) &&
        locations.length !== 1
      ) {
        const location = document.createElement("p");
        location.className = "role-meta";
        location.textContent = role.location.trim();
        body.append(location);
      }

      const bullets = Array.isArray(role.bullets)
        ? role.bullets.filter((bullet) => isNonEmpty(bullet))
        : [];
      if (bullets.length > 0) {
        const list = document.createElement("ul");
        for (const bullet of bullets) {
          const bulletItem = document.createElement("li");
          bulletItem.textContent = bullet.trim();
          list.append(bulletItem);
        }
        body.append(list);
      }

      timeline.append(item);
    });

    section.append(timeline);
    rolesEl.append(section);
  }
}

function splitDateRange(dates) {
  const match = String(dates || "")
    .trim()
    .match(/^(.+?)\s+to\s+(.+)$/i);
  if (!match) return null;
  return { start: match[1].trim(), end: match[2].trim() };
}

function employerDateSpan(roles) {
  const ranges = roles.map((role) => splitDateRange(role.dates)).filter(Boolean);
  if (ranges.length === 0) return "";
  const start = ranges[ranges.length - 1].start;
  const end = ranges[0].end;
  return `${start} to ${end}`;
}

function renderCertSummary(data) {
  const container = $("#cert-summary");
  if (!container) return;

  const certifications = Array.isArray(data.certifications)
    ? [...data.certifications]
    : [];
  certifications.sort(
    (a, b) => earnedSortValue(b.earned) - earnedSortValue(a.earned)
  );

  container.replaceChildren();
  if (certifications.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "Certifications will appear here once they are added.";
    container.append(empty);
  } else {
    const list = document.createElement("ul");
    list.className = "cert-summary-list";
    for (const cert of certifications.slice(0, 4)) {
      const item = document.createElement("li");
      const name = document.createElement("strong");
      name.textContent = escapeText(cert.name);
      item.append(name);
      const meta = [cert.issuer, cert.earned]
        .filter((part) => isNonEmpty(part))
        .map((part) => part.trim())
        .join(" · ");
      if (meta) {
        const detail = document.createElement("span");
        detail.textContent = meta;
        item.append(detail);
      }
      list.append(item);
    }
    container.append(list);
  }

  const link = document.createElement("a");
  link.className = "text-link";
  link.href = "certifications.html";
  link.textContent = "View certifications";
  container.append(link);
}

function renderProjectList(listEl, projects, emptyTitle, emptyMessage) {
  if (!listEl) return;

  if (projects.length === 0) {
    showEmpty(listEl, emptyTitle, emptyMessage);
    return;
  }

  listEl.replaceChildren();
  projects.forEach((project, index) => {
    const article = document.createElement("article");
    article.className = "card project";

    const diagram = isNonEmpty(project.diagram) ? project.diagram.trim() : "";
    if (diagram) article.classList.add("has-diagram");

    const top = document.createElement("div");
    top.className = "project-top";

    const title = document.createElement("h3");
    title.textContent = escapeText(project.name);
    top.append(title);

    if (isNonEmpty(project.status) || isNonEmpty(project.date)) {
      const pill = document.createElement("span");
      pill.className = "status-pill";
      pill.textContent = [project.status, project.date]
        .filter((part) => isNonEmpty(part))
        .map((part) => part.trim())
        .join(" · ");
      top.append(pill);
    }

    article.append(top);

    const tagLabel = projectTagLabel(project);
    if (tagLabel) {
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = tagLabel;
      article.append(tag);
    }

    const skills = stringList(project.skills);
    if (skills.length > 0) {
      const skillRow = document.createElement("div");
      skillRow.className = "project-skills";
      for (const skill of skills) {
        const chip = document.createElement("span");
        chip.className = "skill-tag";
        chip.textContent = skill;
        skillRow.append(chip);
      }
      article.append(skillRow);
    }

    if (isNonEmpty(project.description)) {
      const description = document.createElement("p");
      description.textContent = project.description.trim();
      article.append(description);
    }

    const details = stringList(project.details);
    if (details.length > 0) {
      const list = document.createElement("ul");
      list.className = "project-details";
      for (const detail of details) {
        const item = document.createElement("li");
        item.textContent = detail;
        list.append(item);
      }
      article.append(list);
    }

    if (isNonEmpty(project.link)) {
      const link = document.createElement("a");
      link.className = "project-link";
      link.href = project.link.trim();
      link.rel = "noopener noreferrer";
      link.target = "_blank";
      link.textContent = "View project";
      article.append(link);
    }

    if (diagram) {
      const panelId = `project-architecture-${index}`;
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "notes-toggle";
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-controls", panelId);
      toggle.append("Architecture");
      const chevron = document.createElement("span");
      chevron.className = "notes-chevron";
      chevron.setAttribute("aria-hidden", "true");
      toggle.append(chevron);

      const panel = document.createElement("div");
      panel.className = "project-diagram";
      panel.id = panelId;
      panel.hidden = true;

      toggle.addEventListener("click", async () => {
        const expanded = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", expanded ? "false" : "true");
        panel.hidden = expanded;
        if (!expanded) await renderProjectDiagram(panel, diagram, `project-diagram-${index}`);
      });

      article.append(toggle, panel);
    }

    listEl.append(article);
  });
}

function projectTagLabel(project) {
  const raw = String(project.tag || project.category || "")
    .trim()
    .toLowerCase();
  if (raw === "personal") return "Personal-Continuing Education";
  if (raw === "professional" || raw === "professional-development") {
    return "Professional";
  }
  return "";
}

function renderProjects(data) {
  const projects = Array.isArray(data.projects) ? data.projects : [];
  const active = projects.filter((project) => project && project.retired !== true);
  renderProjectList(
    $("#projects"),
    active,
    "No projects listed yet",
    "Projects will appear here once they are added."
  );
}

function uniqueCategories(books) {
  const tags = new Set();
  for (const book of books) {
    const categories = Array.isArray(book.categories) ? book.categories : [];
    for (const tag of categories) {
      if (isNonEmpty(tag)) tags.add(tag.trim());
    }
  }
  return [...tags].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

function fillSelect(select, values, allLabel) {
  const current = select.value;
  select.replaceChildren();
  const all = document.createElement("option");
  all.value = "";
  all.textContent = allLabel;
  select.append(all);
  for (const value of values) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.append(option);
  }
  if ([...select.options].some((option) => option.value === current)) {
    select.value = current;
  }
}

function bookNoteParagraphs(notes) {
  if (!isNonEmpty(notes)) return [];
  return notes
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function bookKeyPoints(book) {
  if (!Array.isArray(book.keyPoints)) return [];
  return book.keyPoints
    .map((point) => (typeof point === "string" ? point.trim() : ""))
    .filter(Boolean);
}

function appendBookToggle(id, label, fillPanel) {
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "notes-toggle";
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", id);
  toggle.append(label);
  const chevron = document.createElement("span");
  chevron.className = "notes-chevron";
  chevron.setAttribute("aria-hidden", "true");
  toggle.append(chevron);

  const panel = document.createElement("div");
  panel.className = "book-notes";
  panel.id = id;
  panel.hidden = true;
  fillPanel(panel);

  toggle.addEventListener("click", () => {
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", expanded ? "false" : "true");
    panel.hidden = expanded;
  });

  return { toggle, panel };
}

function bookList(book) {
  const list = String(book.list || "").trim().toLowerCase();
  if (list === "shelf") return "shelf";
  if (list === "read") return "read";
  return TIERS.includes(String(book.tier || "").toUpperCase()) ? "read" : "shelf";
}

function booksOnList(books, list) {
  return books.filter((book) => bookList(book) === list);
}

function listFromHash(fallback = "read") {
  if (location.hash === "#bookshelf") return "shelf";
  if (location.hash === "#read") return "read";
  return fallback;
}

function bookType(book) {
  const type = String(book.type || "").trim().toLowerCase();
  return type === "fiction" || type === "nonfiction" ? type : "";
}

function booksOfType(books, type) {
  if (!type) return books;
  return books.filter((book) => bookType(book) === type);
}

function bookMatches(book, category, tier, list, type) {
  const categories = Array.isArray(book.categories)
    ? book.categories.map((tag) => String(tag).trim())
    : [];
  const categoryOk = !category || categories.includes(category);
  const tierOk =
    list !== "read" || !tier || String(book.tier || "").toUpperCase() === tier;
  const typeOk = !type || bookType(book) === type;
  return categoryOk && tierOk && typeOk;
}

function renderBooks(books, list, type) {
  const grid = $("#books");
  const sort = $("#sort").value;
  const category = $("#category").value;
  const tier = list === "read" ? $("#tier").value : "";
  const listed = booksOnList(books, list);

  let visible = listed.filter((book) => bookMatches(book, category, tier, list, type));
  if (sort === "alpha") {
    visible = [...visible].sort((a, b) =>
      String(a.title || "").localeCompare(String(b.title || ""), undefined, {
        sensitivity: "base",
      })
    );
  }

  if (books.length === 0) {
    $("#list-switch").classList.add("hidden");
    $("#type-switch").classList.add("hidden");
    $("#filters").classList.add("hidden");
    showEmpty(
      grid,
      "No titles on the reading list yet",
      "Titles will appear here once they are added."
    );
    return;
  }

  $("#list-switch").classList.remove("hidden");
  $("#type-switch").classList.toggle("hidden", listed.length === 0);
  $("#filters").classList.toggle("hidden", listed.length === 0);
  $("#filters").classList.toggle("filters-shelf", list === "shelf");
  $("#tier-filter").classList.toggle("hidden", list !== "read");

  if (listed.length === 0) {
    showEmpty(
      grid,
      list === "shelf" ? "No books on the shelf yet" : "No rated books yet",
      list === "shelf"
        ? "Books bought but not read yet will appear here."
        : "Finished books will appear here once they are rated."
    );
    return;
  }

  if (visible.length === 0) {
    showEmpty(
      grid,
      "No matching books",
      list === "shelf"
        ? "Try a different type or category, or clear the filters."
        : "Try a different type, category, or tier, or clear the filters."
    );
    return;
  }

  grid.replaceChildren();
  for (const book of visible) {
    const article = document.createElement("article");
    article.className = "card book";

    const cover = document.createElement("img");
    cover.className = "book-cover";
    cover.alt = isNonEmpty(book.title) ? `Cover of ${book.title.trim()}` : "Book cover";
    cover.src = isNonEmpty(book.cover) ? book.cover.trim() : "assets/cover-placeholder.svg";
    cover.loading = "lazy";
    cover.decoding = "async";
    cover.addEventListener("error", () => {
      cover.src = "assets/cover-placeholder.svg";
    });

    const body = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = escapeText(book.title);
    body.append(title);

    if (isNonEmpty(book.author)) {
      const author = document.createElement("p");
      author.className = "author";
      author.textContent = book.author.trim();
      body.append(author);
    }

    const meta = document.createElement("div");
    meta.className = "book-meta";
    const bookTier = String(book.tier || "").toUpperCase();
    if (list === "read" && TIERS.includes(bookTier)) {
      const badge = document.createElement("span");
      badge.className = `tag tier-badge tier-${bookTier}`;
      badge.textContent = `${bookTier} Tier`;
      meta.append(badge);
    }
    const categories = Array.isArray(book.categories) ? book.categories : [];
    for (const tag of categories) {
      if (!isNonEmpty(tag)) continue;
      const chip = document.createElement("span");
      chip.className = "tag";
      chip.textContent = tag.trim();
      meta.append(chip);
    }
    if (meta.childNodes.length > 0) body.append(meta);

    if (isNonEmpty(book.audible)) {
      const link = document.createElement("a");
      link.className = "audible-link";
      link.href = book.audible.trim();
      link.rel = "noopener noreferrer";
      link.target = "_blank";
      link.textContent = "Listen on Audible";
      body.append(link);
    }

    const bookIndex = grid.childElementCount;
    const toggles = document.createElement("div");
    toggles.className = "book-toggles";
    const panels = [];

    const paragraphs = bookNoteParagraphs(book.notes);
    if (paragraphs.length > 0) {
      const notesToggle = appendBookToggle(
        `book-notes-${bookIndex}`,
        "My notes",
        (panel) => {
          for (const paragraph of paragraphs) {
            const text = document.createElement("p");
            text.textContent = paragraph;
            panel.append(text);
          }
        }
      );
      toggles.append(notesToggle.toggle);
      panels.push(notesToggle.panel);
    }

    const bookType = String(book.type || "").trim().toLowerCase();
    const keyPoints = bookKeyPoints(book);
    if (bookType === "nonfiction" && keyPoints.length > 0) {
      const pointsToggle = appendBookToggle(
        `book-points-${bookIndex}`,
        "Key points",
        (panel) => {
          const list = document.createElement("ul");
          for (const point of keyPoints) {
            const item = document.createElement("li");
            item.textContent = point;
            list.append(item);
          }
          panel.append(list);
        }
      );
      toggles.append(pointsToggle.toggle);
      panels.push(pointsToggle.panel);
    } else if (bookType === "fiction" && isNonEmpty(book.summary)) {
      const summaryToggle = appendBookToggle(
        `book-summary-${bookIndex}`,
        "Summary",
        (panel) => {
          const text = document.createElement("p");
          text.textContent = book.summary.trim();
          panel.append(text);
        }
      );
      toggles.append(summaryToggle.toggle);
      panels.push(summaryToggle.panel);
    }

    if (toggles.childElementCount > 0) {
      body.append(toggles, ...panels);
    }

    article.append(cover, body);
    grid.append(article);
  }
}

async function initChrome() {
  const year = String(new Date().getFullYear());
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = year;
  });

  try {
    const data = await loadJson("data/resume.json");
    if (isNonEmpty(data.name)) {
      document.querySelectorAll("[data-owner-name]").forEach((el) => {
        el.textContent = data.name.trim();
      });
    }
    const cvLinks = [...document.querySelectorAll("[data-cv]")];
    if (isNonEmpty(data.cv)) {
      cvLinks.forEach((el) => {
        el.href = data.cv.trim();
        el.classList.remove("hidden");
      });
    }
    document.querySelectorAll(".footer-panel").forEach((panel) => {
      const visibleButton = panel.querySelector("[data-cv]:not(.hidden)");
      if (!visibleButton) panel.classList.add("hidden");
    });
  } catch (error) {
    document.querySelectorAll(".footer-panel").forEach((panel) => {
      panel.classList.add("hidden");
    });
  }
}

async function initResume() {
  const rolesEl = $("#roles");
  try {
    const data = await loadJson("data/resume.json");
    renderResume(data);
  } catch (error) {
    showError(rolesEl);
  }

  const summaryEl = $("#cert-summary");
  try {
    const certs = await loadJson("data/certifications.json");
    renderCertSummary(certs);
  } catch (error) {
    if (summaryEl) showError(summaryEl);
  }
}

async function initProjects() {
  const listEl = $("#projects");
  try {
    const data = await loadJson("data/projects.json");
    renderProjects(data);
  } catch (error) {
    showError(listEl);
  }
}

const MONTHS = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function earnedSortValue(earned) {
  const match = String(earned || "")
    .trim()
    .match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (!match) return 0;
  const month = MONTHS[match[1].toLowerCase()] || 0;
  const year = Number(match[2]);
  return year * 12 + month;
}

function renderCertifications(data) {
  const grid = $("#certifications");
  const certifications = Array.isArray(data.certifications)
    ? [...data.certifications]
    : [];

  certifications.sort(
    (a, b) => earnedSortValue(b.earned) - earnedSortValue(a.earned)
  );

  if (certifications.length === 0) {
    showEmpty(
      grid,
      "No certifications listed yet",
      "Certifications will appear here once they are added."
    );
    return;
  }

  grid.replaceChildren();
  for (const cert of certifications) {
    const article = document.createElement("article");
    article.className = "card cert";

    const logo = document.createElement("img");
    logo.className = "cert-logo";
    logo.alt = isNonEmpty(cert.name)
      ? `${cert.name.trim()} logo`
      : "Certification logo";
    logo.src = isNonEmpty(cert.logo) ? cert.logo.trim() : "";

    const body = document.createElement("div");
    const name = document.createElement("h3");
    name.textContent = escapeText(cert.name);
    body.append(name);

    if (isNonEmpty(cert.issuer)) {
      const issuer = document.createElement("p");
      issuer.className = "cert-issuer";
      issuer.textContent = cert.issuer.trim();
      body.append(issuer);
    }

    if (isNonEmpty(cert.earned)) {
      const earned = document.createElement("p");
      earned.className = "cert-earned";
      earned.textContent = cert.earned.trim();
      body.append(earned);
    }

    article.append(logo, body);
    grid.append(article);
  }
}

async function initCertifications() {
  const grid = $("#certifications");
  try {
    const data = await loadJson("data/certifications.json");
    renderCertifications(data);
  } catch (error) {
    showError(grid);
  }
}

async function initBooks() {
  const grid = $("#books");
  try {
    const data = await loadJson("data/books.json");
    const books = Array.isArray(data.books) ? data.books : [];
    fillSelect($("#tier"), TIERS, "All tiers");
    [...$("#tier").options].forEach((option) => {
      if (option.value) option.textContent = `${option.value} Tier`;
    });

    const updateCounts = () => {
      document.querySelector('[data-count="read"]').textContent = String(
        booksOnList(books, "read").length
      );
      document.querySelector('[data-count="shelf"]').textContent = String(
        booksOnList(books, "shelf").length
      );
    };

    const syncTabs = (list) => {
      document.querySelectorAll("#list-switch [role='tab']").forEach((tab) => {
        const selected = tab.dataset.list === list;
        tab.setAttribute("aria-selected", selected ? "true" : "false");
        tab.tabIndex = selected ? 0 : -1;
      });
    };

    let currentList = listFromHash();
    let currentType = "";

    const syncType = () => {
      const listed = booksOnList(books, currentList);
      document.querySelector('[data-type-count="all"]').textContent = String(listed.length);
      document.querySelector('[data-type-count="fiction"]').textContent = String(
        booksOfType(listed, "fiction").length
      );
      document.querySelector('[data-type-count="nonfiction"]').textContent = String(
        booksOfType(listed, "nonfiction").length
      );
      document.querySelectorAll("#type-switch button").forEach((button) => {
        button.setAttribute("aria-pressed", button.dataset.type === currentType ? "true" : "false");
      });
    };

    const refreshCategories = () => {
      const current = booksOfType(booksOnList(books, currentList), currentType);
      fillSelect($("#category"), uniqueCategories(current), "All categories");
    };

    const showList = (list, updateHash) => {
      currentList = list;
      if (list !== "read") $("#tier").value = "";
      syncTabs(list);
      syncType();
      refreshCategories();
      if (updateHash) {
        const hash = list === "shelf" ? "#bookshelf" : "#read";
        if (location.hash !== hash) history.replaceState(null, "", hash);
      }
      renderBooks(books, list, currentType);
    };

    updateCounts();
    $("#sort").addEventListener("change", () => renderBooks(books, currentList, currentType));
    $("#category").addEventListener("change", () => renderBooks(books, currentList, currentType));
    $("#tier").addEventListener("change", () => renderBooks(books, currentList, currentType));
    document.querySelectorAll("#type-switch button").forEach((button) => {
      button.addEventListener("click", () => {
        currentType = button.dataset.type;
        syncType();
        refreshCategories();
        renderBooks(books, currentList, currentType);
      });
    });
    document.querySelectorAll("#list-switch [role='tab']").forEach((tab) => {
      tab.addEventListener("click", () => showList(tab.dataset.list, true));
      tab.addEventListener("keydown", (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const nextList =
          event.key === "ArrowLeft" || event.key === "Home" ? "read" : "shelf";
        showList(nextList, true);
        document.querySelector(`#list-switch [data-list="${nextList}"]`).focus();
      });
    });
    window.addEventListener("hashchange", () => {
      if (location.hash === "#read" || location.hash === "#bookshelf") {
        showList(listFromHash(currentList), false);
      }
    });
    syncType();
    showList(currentList, location.hash === "#read" || location.hash === "#bookshelf");
  } catch (error) {
    showError(grid);
  }
}

const page = document.body.dataset.page;
initChrome();
if (page === "resume") {
  initResume();
  window.addEventListener("resize", tidyHeadlines);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(tidyHeadlines);
  }
}
if (page === "projects") initProjects();
if (page === "books") initBooks();
if (page === "certifications") initCertifications();
