const borrowForm = document.querySelector(".borrow-card form");
const borrowBooks = {
  "book-1": { title: "Sons of the Sword (Featured Story)", image: "sons-of-the-sword.png" },
  "book-2": { title: "In the Town: A Book of London Verses", image: "in-the-town.png" },
  "book-3": { title: "A History of the American People", image: "history-of-the-american-people.png" },
  "book-4": { title: "Narrative of the Surveying Voyages of His Majesty's Ships Adventure and Beagle, Vol. 3", image: "surveying-voyages-adventure-beagle.png" },
  "book-5": { title: "The Confessions of a Dancing Girl", image: "confessions-of-a-dancing-girl.png" },
  "book-6": { title: "A Social Mirage", image: "a-social-mirage.png" },
  "book-7": { title: "Voyage du Bornou au Baguirmi", image: "voyage-du-bornou-au-baguirmi.png" },
  "book-8": { title: "Poems", image: "poems.png" },
  "book-9": { title: "The Spring Chicken at Mrs. Martin's", image: "the-spring-chicken.png" },
  "book-10": { title: "Modern English Biography", image: "modern-english-biography.png" },
  "book-11": { title: "The Natural History of Pliny, Vol. 6", image: "natural-history-pliny.png" },
  "book-12": { title: "The City of God, Vol. 1", image: "city-of-god.png" }
};

const borrowBookId = new URLSearchParams(window.location.search).get("book") || "book-1";
const borrowReviewState = JSON.parse(localStorage.getItem("rebook-admin-admin-books.html-state") || '{"statuses":{}}');
const donatedBorrowBook = JSON.parse(localStorage.getItem("rebook-admin-book-donations") || "[]")
  .find((book) => book.id === borrowBookId && borrowReviewState.statuses?.[`donated-book-${book.id}`] === "approved");
const borrowBook = borrowBooks[borrowBookId] || donatedBorrowBook;
const titleField = document.querySelector('[data-book-field="title"]');
const bookIdField = document.querySelector('[data-book-field="book-id"]');
const coverField = document.querySelector('[data-book-field="cover"]');

if (borrowBook) {
  if (titleField) titleField.textContent = borrowBook.title;
  if (bookIdField) bookIdField.value = borrowBookId;
  if (coverField) {
    const imagePath = donatedBorrowBook
      ? donatedBorrowBook.image || ""
      : `assets/images/books/${borrowBook.image}`;
    coverField.setAttribute("aria-label", `Cover of ${borrowBook.title}`);
    coverField.setAttribute("data-label", imagePath ? `BOOK COVER\n${imagePath}` : `BOOK COVER\n${borrowBook.title}`);
    const coverImage = coverField.querySelector(".img-slot__img");
    if (coverImage && imagePath) {
      coverImage.style.backgroundImage = `url("${imagePath}")`;
    }
  }
  document.title = `Borrow ${borrowBook.title} | ReBook`;
} else {
  if (titleField) titleField.textContent = "This book is not approved for borrowing.";
  const submitButton = borrowForm.querySelector("button[type='submit']");
  if (submitButton) submitButton.disabled = true;
}

borrowForm.addEventListener("submit", (event) => {
  if (!borrowBook) {
    event.preventDefault();
    return;
  }
  const requests = JSON.parse(localStorage.getItem("rebook-admin-borrow-requests") || "[]");
  const requestId = `RB-BR-${Date.now()}`;
  const fields = new FormData(borrowForm);
  const bookId = fields.get("book");
  const donatedBooks = JSON.parse(localStorage.getItem("rebook-admin-book-donations") || "[]");
  const currentReviewState = JSON.parse(localStorage.getItem("rebook-admin-admin-books.html-state") || '{"statuses":{}}');
  const donatedBook = donatedBooks.find((book) =>
    book.id === bookId && currentReviewState.statuses?.[`donated-book-${book.id}`] === "approved"
  );
  const quantities = JSON.parse(localStorage.getItem("rebook-book-quantities") || "{}");
  const startingQuantities = {
    "book-1": 1, "book-2": 5, "book-3": 3, "book-4": 2,
    "book-5": 1, "book-6": 1, "book-7": 1, "book-8": 1,
    "book-9": 1, "book-10": 1, "book-11": 1, "book-12": 1
  };
  const quantity = donatedBook
    ? Number(donatedBook.quantity || 0)
    : Number(quantities[bookId] ?? startingQuantities[bookId] ?? 0);

  if (quantity < 1) {
    event.preventDefault();
    alert("Sorry, this book is currently out of stock.");
    return;
  }

  if (donatedBook) {
    donatedBook.quantity = quantity - 1;
    localStorage.setItem("rebook-admin-book-donations", JSON.stringify(donatedBooks));
  } else {
    quantities[bookId] = quantity - 1;
    localStorage.setItem("rebook-book-quantities", JSON.stringify(quantities));
  }

  requests.push({
    id: requestId,
    bookId,
    title: document.querySelector('[data-book-field="title"]').textContent.trim(),
    borrower: fields.get("fullName"),
    city: fields.get("city"),
    barangay: fields.get("barangay"),
    postalCode: fields.get("postalCode"),
    address: fields.get("address"),
    schedule: fields.get("schedule"),
    date: new Date().toISOString(),
    inventoryReserved: true
  });

  localStorage.setItem("rebook-admin-borrow-requests", JSON.stringify(requests));
  borrowForm.action = "borrow-confirmation.html?reference=" + encodeURIComponent(requestId);
});
