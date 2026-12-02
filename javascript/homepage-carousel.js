(() => {
  const section = document.querySelector(".acquisitions");
  const viewport = section?.querySelector(".carousel-track");
  const previous = section?.querySelector(".carousel-arrow[aria-label='Previous books']");
  const next = section?.querySelector(".carousel-arrow[aria-label='Next books']");
  if (!viewport) return;

  const donatedBooks = JSON.parse(localStorage.getItem("rebook-admin-book-donations") || "[]");
  const reviewState = JSON.parse(localStorage.getItem("rebook-admin-admin-books.html-state") || '{"statuses":{}}');
  const existingTitles = new Set([...viewport.querySelectorAll(".book-card span")]
    .map((title) => title.textContent.trim().toLocaleLowerCase()));

  donatedBooks.forEach((book) => {
    if (reviewState.statuses?.[`donated-book-${book.id}`] !== "approved") return;
    if (existingTitles.has((book.title || "").trim().toLocaleLowerCase())) return;

    const card = document.createElement("a");
    card.className = "book-card";
    card.href = "books.html";
    const cover = document.createElement("div");
    cover.className = "book-cover";
    if (book.image) {
      const image = document.createElement("img");
      image.src = book.image;
      image.alt = `Cover of ${book.title}`;
      cover.appendChild(image);
    } else {
      const placeholder = document.createElement("span");
      placeholder.className = "homepage-cover-placeholder";
      placeholder.textContent = book.title;
      cover.appendChild(placeholder);
    }
    const title = document.createElement("span");
    title.textContent = book.title;
    card.append(cover, title);
    viewport.appendChild(card);
    existingTitles.add((book.title || "").trim().toLocaleLowerCase());
  });

  window.addEventListener("storage", (event) => {
    if (["rebook-admin-book-donations", "rebook-admin-admin-books.html-state"].includes(event.key)) {
      window.location.reload();
    }
  });

  const dots = [...(section?.querySelectorAll(".carousel-dots .dot") || [])];

  if (!viewport || !previous || !next || dots.length === 0) return;

  let activeIndex = 0;
  let updateFrame = 0;

  const scrollToIndex = (index) => {
    const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const target = dots.length === 1 ? 0 : (maxScroll * index) / (dots.length - 1);
    viewport.scrollTo({
      left: target,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    });
  };

  const setActiveDot = (index) => {
    activeIndex = index;
    dots.forEach((dot, dotIndex) => {
      const isActive = dotIndex === index;
      dot.classList.toggle("active", isActive);
      if (isActive) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  };

  const syncActiveDot = () => {
    cancelAnimationFrame(updateFrame);
    updateFrame = requestAnimationFrame(() => {
      const maxScroll = viewport.scrollWidth - viewport.clientWidth;
      const progress = maxScroll > 0 ? viewport.scrollLeft / maxScroll : 0;
      setActiveDot(Math.round(progress * (dots.length - 1)));
    });
  };

  previous.addEventListener("click", () => {
    const index = activeIndex === 0 ? dots.length - 1 : activeIndex - 1;
    setActiveDot(index);
    scrollToIndex(index);
  });

  next.addEventListener("click", () => {
    const index = (activeIndex + 1) % dots.length;
    setActiveDot(index);
    scrollToIndex(index);
  });

  dots.forEach((dot, index) => {
    dot.addEventListener("click", () => {
      setActiveDot(index);
      scrollToIndex(index);
    });
  });

  viewport.addEventListener("scroll", syncActiveDot, { passive: true });
  window.addEventListener("resize", () => scrollToIndex(activeIndex));
})();
