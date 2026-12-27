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

function renderResume(data) {
  const nameEl = $("#person-name");
  const headlineEl = $("#person-headline");
  const summaryEl = $("#person-summary");
  const rolesEl = $("#roles");

  const name = isNonEmpty(data.name) ? data.name.trim() : "John Garrett";
  nameEl.textContent = name;
  document.title = `Resume · ${name}`;

  if (isNonEmpty(data.headline)) {
    headlineEl.textContent = data.headline.trim();
    headlineEl.classList.remove("hidden");
  }

  if (isNonEmpty(data.summary)) {
    summaryEl.textContent = data.summary.trim();
    summaryEl.classList.remove("hidden");
  }

  const roles = Array.isArray(data.roles) ? data.roles.slice(0, 3) : [];
  if (roles.length === 0) {
    showEmpty(
      rolesEl,
      "Experience coming soon",
      "Roles will appear here once they are added."
    );
    return;
  }

  rolesEl.replaceChildren();
  for (const role of roles) {
    const article = document.createElement("article");
    article.className = "card role";

    const top = document.createElement("div");
    top.className = "role-top";

    const left = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = escapeText(role.title);
    left.append(title);

    if (isNonEmpty(role.company)) {
      const company = document.createElement("p");
      company.className = "company";
      company.textContent = role.company.trim();
      left.append(company);
    }

    const meta = document.createElement("p");
    meta.className = "meta";
    const metaParts = [];
    if (isNonEmpty(role.dates)) metaParts.push(role.dates.trim());
    if (isNonEmpty(role.location)) metaParts.push(role.location.trim());
    meta.textContent = metaParts.join(" · ");

    top.append(left, meta);
    article.append(top);

    const bullets = Array.isArray(role.bullets)
      ? role.bullets.filter((item) => isNonEmpty(item))
      : [];
    if (bullets.length > 0) {
      const list = document.createElement("ul");
      for (const bullet of bullets) {
        const item = document.createElement("li");
        item.textContent = bullet.trim();
        list.append(item);
      }
      article.append(list);
    }

    rolesEl.append(article);
  }
}

function renderProjects(data) {
  const listEl = $("#projects");
  const projects = Array.isArray(data.projects) ? data.projects : [];
  const active = projects.filter((project) => project && project.retired !== true);

  if (active.length === 0) {
    showEmpty(
      listEl,
      "No current projects listed",
      "Side projects will appear here once they are added."
    );
    return;
  }

  listEl.replaceChildren();
  for (const project of active) {
    const article = document.createElement("article");
    article.className = "card project";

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

    if (isNonEmpty(project.description)) {
      const description = document.createElement("p");
      description.textContent = project.description.trim();
      article.append(description);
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

    listEl.append(article);
  }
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

function bookMatches(book, category, tier) {
  const categories = Array.isArray(book.categories)
    ? book.categories.map((tag) => String(tag).trim())
    : [];
  const categoryOk = !category || categories.includes(category);
  const tierOk = !tier || String(book.tier || "").toUpperCase() === tier;
  return categoryOk && tierOk;
}

function renderBooks(books) {
  const grid = $("#books");
  const sort = $("#sort").value;
  const category = $("#category").value;
  const tier = $("#tier").value;

  let visible = books.filter((book) => bookMatches(book, category, tier));
  if (sort === "alpha") {
    visible = [...visible].sort((a, b) =>
      String(a.title || "").localeCompare(String(b.title || ""), undefined, {
        sensitivity: "base",
      })
    );
  }

  if (books.length === 0) {
    $("#filters").classList.add("hidden");
    showEmpty(
      grid,
      "No books listed yet",
      "Recommended books will appear here once they are added."
    );
    return;
  }

  $("#filters").classList.remove("hidden");

  if (visible.length === 0) {
    showEmpty(
      grid,
      "No matching books",
      "Try a different category or tier, or clear the filters."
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
    if (TIERS.includes(bookTier)) {
      const badge = document.createElement("span");
      badge.className = `tier-badge tier-${bookTier}`;
      badge.textContent = bookTier;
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

    article.append(cover, body);
    grid.append(article);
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
    fillSelect($("#category"), uniqueCategories(books), "All categories");
    fillSelect($("#tier"), TIERS, "All tiers");

    const rerender = () => renderBooks(books);
    $("#sort").addEventListener("change", rerender);
    $("#category").addEventListener("change", rerender);
    $("#tier").addEventListener("change", rerender);
    rerender();
  } catch (error) {
    showError(grid);
  }
}

const page = document.body.dataset.page;
if (page === "resume") initResume();
if (page === "projects") initProjects();
if (page === "certifications") initCertifications();
if (page === "books") initBooks();
