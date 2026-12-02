(() => {
  const page = document.querySelector(".books-page");
  const viewport = page?.querySelector(".carousel--books .carousel__track");
  let items = [...(page?.querySelectorAll(".book-item") || [])];
  const searchInput = document.querySelector(
    ".rebook-navbar .search-box input[type='search']"
  );
  const results = page?.querySelector(".books-results");
  const arrows = [...(page?.querySelectorAll("[data-books-direction]") || [])];
  const dots = [...(page?.querySelectorAll(".carousel__dots .carousel__dot") || [])];

  if (!page || !viewport || !searchInput || !results) return;

  const publicStatus = (bookId, quantity) => {
    const counts = getBookLoanCounts(bookId);
    if (counts.reserved) return { label: "Reserved", className: "reserved" };
    if (counts.borrowed) return { label: "Borrowed", className: "borrowed" };
    if (quantity > 0) return { label: "Available", className: "available" };
    return { label: "Unavailable", className: "unavailable" };
  };

  const builtInAuthors = {
    "book-1": "Georges Surdez",
    "book-2": "",
    "book-3": "Woodrow Wilson",
    "book-4": "Robert FitzRoy",
    "book-5": "",
    "book-6": "",
    "book-7": "Heinrich Barth",
    "book-8": "",
    "book-9": "",
    "book-10": "Frederic Boase",
    "book-11": "Pliny the Elder",
    "book-12": "Saint Augustine"
  };

  const allDonatedBooks = JSON.parse(localStorage.getItem("rebook-admin-book-donations") || "[]");
  const reviewState = JSON.parse(localStorage.getItem("rebook-admin-admin-books.html-state") || '{"statuses":{}}');
  const donatedBooks = allDonatedBooks.filter((book) =>
    reviewState.statuses?.[`donated-book-${book.id}`] === "approved"
  );
  donatedBooks.forEach((book) => {
    if (document.getElementById(book.id)) return;
    const item = document.createElement("li");
    item.className = "carousel__item book-item";
    item.id = book.id;
    item.dataset.status = Number(book.quantity) > 0 ? "available" : "unavailable";
    item.dataset.cat = "";
    item.dataset.author = book.author || "";

    const link = document.createElement("a");
    link.className = "book-card";
    link.href = `book-detail.html?book=${encodeURIComponent(book.id)}`;
    const cover = document.createElement("div");
    cover.className = "img-slot";
    cover.style.setProperty("--ratio", "2 / 3");
    cover.setAttribute("role", "img");
    cover.setAttribute("aria-label", `Cover of ${book.title}`);
    cover.dataset.label = `BOOK COVER\n${book.title}`;
    const coverImage = document.createElement("span");
    coverImage.className = "img-slot__img";
    if (book.image) coverImage.style.backgroundImage = `url("${book.image}")`;
    cover.appendChild(coverImage);
    const title = document.createElement("span");
    title.className = "book-card__title";
    title.textContent = book.title;
    const status = document.createElement("span");
    const bookStatus = publicStatus(book.id, Number(book.quantity));
    item.dataset.status = bookStatus.className;
    status.className = `status status--${bookStatus.className}`;
    status.textContent = bookStatus.label;
    link.append(cover, title, status);
    item.appendChild(link);
    viewport.appendChild(item);
  });
  items = [...page.querySelectorAll(".book-item")];

  const builtInBookIdsByTitle = {
    "sons of the sword (featured story)": "book-1",
    "in the town: a book of london verses": "book-2",
    "a history of the american people": "book-3",
    "narrative of the surveying voyages of his majesty's ships adventure and beagle, vol. 3": "book-4",
    "the confessions of a dancing girl": "book-5",
    "a social mirage": "book-6",
    "voyage du bornou au baguirmi": "book-7",
    "poems": "book-8",
    "the spring chicken at mrs. martin's": "book-9",
    "modern english biography": "book-10",
    "the natural history of pliny, vol. 6": "book-11",
    "the city of god, vol. 1": "book-12"
  };
  const savedQuantities = JSON.parse(localStorage.getItem("rebook-book-quantities") || "{}");
  items.forEach((item) => {
    const title = item.querySelector(".book-card__title")?.textContent.trim().toLocaleLowerCase();
    const bookId = builtInBookIdsByTitle[title];
    if (bookId) item.dataset.author = builtInAuthors[bookId] || "";
    if (!bookId) return;
    const quantity = Number(savedQuantities[bookId] ?? ({
      "book-1": 1, "book-2": 5, "book-3": 3, "book-4": 2,
      "book-5": 1, "book-6": 1, "book-7": 1, "book-8": 1,
      "book-9": 1, "book-10": 1, "book-11": 1, "book-12": 1
    })[bookId]);
    const badge = item.querySelector(".status");
    if (badge) {
      const bookStatus = publicStatus(bookId, quantity);
      item.dataset.status = bookStatus.className;
      badge.textContent = bookStatus.label;
      badge.className = `status status--${bookStatus.className}`;
    }
  });

  const selectedValue = (name, fallback) =>
    document.querySelector(`input[name='${name}']:checked`)?.id || fallback;

  const applyFilters = () => {
    const status = selectedValue("status", "s-all").replace("s-", "");
    const category = selectedValue("category", "c-all").replace("c-", "");
    const query = searchInput.value.trim().toLocaleLowerCase();
    let visibleCount = 0;

    items.forEach((item) => {
      const title = item.querySelector(".book-card__title")?.textContent.toLocaleLowerCase() || "";
      const author = (item.dataset.author || "").toLocaleLowerCase();
      const matches = (status === "all" || item.dataset.status === status)
        && (category === "all" || item.dataset.cat === category)
        && (!query || title.includes(query) || author.includes(query));
      item.hidden = !matches;
      if (matches) visibleCount += 1;
    });

    results.textContent = visibleCount === 1
      ? "Showing 1 book."
      : `Showing ${visibleCount} books.`;
    viewport.scrollTo({ left: 0, behavior: "auto" });
    updateDots();
  };

  const updateDots = () => {
    if (!dots.length) return;
    const maxScroll = viewport.scrollWidth - viewport.clientWidth;
    const atEnd = maxScroll > 0 && viewport.scrollLeft >= maxScroll / 2;
    const activeIndex = atEnd ? dots.length - 1 : 0;
    dots.forEach((dot, index) => {
      const active = index === activeIndex;
      dot.classList.toggle("carousel__dot--active", active);
      if (active) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  };

  const scrollPage = (direction) => {
    const amount = Math.max(viewport.clientWidth * 0.85, 1);
    viewport.scrollBy({
      left: direction * amount,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    });
  };

  searchInput.value = new URLSearchParams(window.location.search).get("q") || "";
  searchInput.addEventListener("input", applyFilters);
  page.querySelectorAll("input[name='status'], input[name='category']").forEach((input) => {
    input.addEventListener("change", applyFilters);
  });

  arrows.forEach((arrow) => {
    arrow.addEventListener("click", () => {
      scrollPage(arrow.dataset.booksDirection === "next" ? 1 : -1);
    });
  });
  dots.forEach((dot, index) => {
    dot.addEventListener("click", () => {
      const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
      viewport.scrollTo({
        left: dots.length === 1 || index === 0 ? 0 : maxScroll,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
      });
    });
  });
  viewport.addEventListener("scroll", updateDots, { passive: true });
  window.addEventListener("resize", updateDots);
  window.addEventListener("storage", (event) => {
    if ([
      "rebook-admin-admin-borrow.html-state",
      "rebook-admin-admin-books.html-state",
      "rebook-admin-borrow-requests",
      "rebook-book-quantities",
      "rebook-admin-book-donations"
    ].includes(event.key)) window.location.reload();
  });
  applyFilters();
})();
