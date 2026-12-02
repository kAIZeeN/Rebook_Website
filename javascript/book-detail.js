const books = {
  "book-1": {
    quantity: 1,
    title: "Sons of the Sword (Featured Story)",
    image: "sons-of-the-sword.png",
    author: "Georges Surdez",
    language: "English",
    isbn: "Not listed",
    condition: "Good",
    category: "Sci-fi, Fantasy",
    status: "available"
  },
  "book-2": {
    quantity: 5,
    title: "In the Town: A Book of London Verses",
    image: "in-the-town.png",
    category: "Arts & Culture",
    status: "available"
  },
  "book-3": {
    quantity: 3,
    title: "A History of the American People",
    image: "history-of-the-american-people.png",
    category: "Education & Reference",
    status: "available"
  },
  "book-4": {
    quantity: 2,
    title: "Narrative of the Surveying Voyages of His Majesty's Ships Adventure and Beagle, Vol. 3",
    image: "surveying-voyages-adventure-beagle.png",
    category: "Education & Reference",
    status: "available"
  },
  "book-5": {
    quantity: 1,
    title: "The Confessions of a Dancing Girl",
    image: "confessions-of-a-dancing-girl.png",
    category: "Arts & Culture",
    status: "available"
  },
  "book-6": {
    quantity: 1,
    title: "A Social Mirage",
    image: "a-social-mirage.png",
    category: "Arts & Culture",
    status: "reserved"
  },
  "book-7": {
    quantity: 1,
    title: "Voyage du Bornou au Baguirmi",
    image: "voyage-du-bornou-au-baguirmi.png",
    category: "Education & Reference",
    status: "available"
  },
  "book-8": {
    quantity: 1,
    title: "Poems",
    image: "poems.png",
    category: "Arts & Culture",
    status: "borrowed"
  },
  "book-9": {
    quantity: 1,
    title: "The Spring Chicken at Mrs. Martin's",
    image: "the-spring-chicken.png",
    category: "Arts & Culture",
    status: "available"
  },
  "book-10": {
    quantity: 1,
    title: "Modern English Biography",
    image: "modern-english-biography.png",
    category: "Education & Reference",
    status: "available"
  },
  "book-11": {
    quantity: 1,
    title: "The Natural History of Pliny, Vol. 6",
    image: "natural-history-pliny.png",
    category: "Health & Medicine",
    status: "available"
  },
  "book-12": {
    quantity: 1,
    title: "The City of God, Vol. 1",
    image: "city-of-god.png",
    category: "Religion & Philosophy",
    status: "available"
  }
};

const requestedBook = new URLSearchParams(window.location.search).get("book") || "book-1";
window.addEventListener("storage", (event) => {
  if ([
    "rebook-admin-admin-borrow.html-state",
    "rebook-admin-admin-books.html-state",
    "rebook-admin-borrow-requests",
    "rebook-book-quantities",
    "rebook-admin-book-donations"
  ].includes(event.key)) window.location.reload();
});
const donatedBooks = JSON.parse(localStorage.getItem("rebook-admin-book-donations") || "[]");
const reviewState = JSON.parse(localStorage.getItem("rebook-admin-admin-books.html-state") || '{"statuses":{}}');
const donatedBook = donatedBooks.find((item) =>
  item.id === requestedBook && reviewState.statuses?.[`donated-book-${item.id}`] === "approved"
);
const book = books[requestedBook] || (donatedBook && {
  ...donatedBook,
  image: donatedBook.image || "",
  status: "available"
});

if (book) {
  const savedQuantities = JSON.parse(localStorage.getItem("rebook-book-quantities") || "{}");
  const quantity = donatedBook
    ? Number(donatedBook.quantity || 0)
    : Number(savedQuantities[requestedBook] ?? book.quantity);
  const loanCounts = getBookLoanCounts(requestedBook);
  const imagePath = book.image
    ? (book.image.startsWith("data:") ? book.image : `assets/images/books/${book.image}`)
    : "";
  const cover = document.querySelector('[data-book-field="cover"]');
  const title = document.querySelector('[data-book-field="title"]');
  const bookId = document.querySelector('[data-book-field="book-id"]');
  const borrowLink = document.querySelector('[data-book-field="borrow-link"]');
  const status = document.querySelector('[data-book-field="status"]');
  const quantityField = document.querySelector('[data-book-field="quantity"]');
  const reservedField = document.querySelector('[data-book-field="reserved"]');
  const borrowedField = document.querySelector('[data-book-field="borrowed"]');

  if (cover) {
    cover.setAttribute("aria-label", `Cover of ${book.title}`);
    cover.setAttribute("data-label", imagePath ? `BOOK COVER\n${imagePath}` : `BOOK COVER\n${book.title}`);
    if (imagePath) cover.querySelector(".img-slot__img").style.backgroundImage = `url("${imagePath}")`;
  }
  if (title) title.textContent = book.title;
  if (quantityField) quantityField.textContent = quantity;
  if (reservedField) reservedField.textContent = loanCounts.reserved;
  if (borrowedField) borrowedField.textContent = loanCounts.borrowed;
  if (bookId) bookId.value = requestedBook;
  if (borrowLink) {
    borrowLink.href = `borrow.html?book=${requestedBook}`;
    borrowLink.hidden = quantity < 1;
  }
  if (status) {
    const currentStatus = loanCounts.reserved
      ? "Reserved"
      : loanCounts.borrowed
        ? "Borrowed"
        : quantity > 0
          ? "Available"
          : "Unavailable";
    const statusClass = loanCounts.reserved
      ? "reserved"
      : loanCounts.borrowed
        ? "borrowed"
        : quantity > 0
          ? "available"
          : "unavailable";
    status.textContent = currentStatus;
    status.className = `status status--${statusClass}`;
  }

  ["author", "language", "isbn", "condition", "category", "description"].forEach((field) => {
    const value = document.querySelector(`[data-book-field="${field}"]`);
    if (value) value.textContent = book[field] || "Not listed";
  });

  const caption = document.querySelector('[data-book-field="caption"]');
  if (caption) caption.textContent = `Details of ${book.title}`;
  document.title = `${book.title} | ReBook`;

}

const parameters = new URLSearchParams(window.location.search);
const selectedSchedule = parameters.get("schedule");
const requestReference = parameters.get("reference");
const scheduleOutput = document.querySelector("#preferredSchedule");
const scheduleInput = document.querySelector("#schedule");

if (scheduleInput) {
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  scheduleInput.min = today.toISOString().split("T")[0];
}

if (selectedSchedule && scheduleOutput) {
  const date = new Date(`${selectedSchedule}T00:00:00`);

  scheduleOutput.textContent = date.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}

if (requestReference) {
  const referenceOutput = document.querySelector("[data-borrow-reference]");
  if (referenceOutput) referenceOutput.textContent = requestReference;
}
