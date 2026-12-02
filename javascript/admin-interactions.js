// Small admin controls for this static demo. Changes are saved in this browser.
var adminPage = location.pathname.split("/").pop();
var adminMain = document.querySelector("main");
var adminMessage = adminMain ? adminMain.querySelector(".admin-feedback") : null;

function showAdminMessage(message) {
  if (adminMessage) adminMessage.textContent = message;
}

function readAdminData(key, fallback) {
  try {
    var saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    return fallback;
  }
}

function saveAdminData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function addAdminButton(label, className) {
  var button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.setAttribute("aria-label", label);
  return button;
}

function lowerText(value) {
  return (value || "").trim().toLowerCase();
}

var defaultBookQuantities = {
  "book-1": 1, "book-2": 5, "book-3": 3, "book-4": 2,
  "book-5": 1, "book-6": 1, "book-7": 1, "book-8": 1,
  "book-9": 1, "book-10": 1, "book-11": 1, "book-12": 1
};
var builtInBookIdsByTitle = {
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

function changeBookQuantity(bookId, amount) {
  var donatedBooks = readAdminData("rebook-admin-book-donations", []);
  var donatedBook = donatedBooks.find(function (book) { return book.id === bookId; });
  if (donatedBook) {
    donatedBook.quantity = Math.max(0, Number(donatedBook.quantity || 0) + amount);
    saveAdminData("rebook-admin-book-donations", donatedBooks);
    return;
  }

  var quantities = readAdminData("rebook-book-quantities", {});
  var current = Number(quantities[bookId] ?? defaultBookQuantities[bookId] ?? 0);
  quantities[bookId] = Math.max(0, current + amount);
  saveAdminData("rebook-book-quantities", quantities);
}

function getBookQuantity(bookId) {
  var donatedBook = readAdminData("rebook-admin-book-donations", []).find(function (book) {
    return book.id === bookId;
  });
  if (donatedBook) return Number(donatedBook.quantity || 0);
  var quantities = readAdminData("rebook-book-quantities", {});
  return Number(quantities[bookId] ?? defaultBookQuantities[bookId] ?? 0);
}

function recordApprovedBookCopies(quantity) {
  var approvedCopies = Number(readAdminData("rebook-admin-approved-book-copies", 0));
  saveAdminData("rebook-admin-approved-book-copies", approvedCopies + Number(quantity || 0));
}

function setupInventoryColumns(tableBody) {
  var headerRow = tableBody.closest("table").querySelector("thead tr");
  var actionsHeader = headerRow.lastElementChild;
  ["Quantity", "Stock status"].forEach(function (label) {
    var th = document.createElement("th");
    th.scope = "col";
    th.textContent = label;
    headerRow.insertBefore(th, actionsHeader);
  });

  Array.from(tableBody.rows).forEach(function (row) {
    var title = lowerText(row.querySelector(".book-title-cell span")?.textContent || row.cells[0].textContent);
    var bookId = row.dataset.donatedBook === "true"
      ? (row.dataset.adminKey || "").replace("donated-book-", "")
      : builtInBookIdsByTitle[title];
    var quantity = document.createElement("td");
    quantity.dataset.inventoryQuantity = bookId || "";
    var stock = document.createElement("td");
    stock.dataset.inventoryStatus = bookId || "";
    if (bookId) {
      quantity.textContent = getBookQuantity(bookId);
      stock.textContent = Number(quantity.textContent) > 0 ? "Available" : "Unavailable";
    } else {
      quantity.textContent = "—";
      stock.textContent = "—";
    }
    var actionsCell = row.lastElementChild;
    row.insertBefore(quantity, actionsCell);
    row.insertBefore(stock, actionsCell);
  });
}

function refreshInventoryRow(bookId) {
  var row = document.querySelector('[data-inventory-quantity="' + bookId + '"]')?.closest("tr");
  if (!row) return;
  var quantity = getBookQuantity(bookId);
  row.querySelector("[data-inventory-quantity]").textContent = quantity;
  row.querySelector("[data-inventory-status]").textContent = quantity > 0 ? "Available" : "Unavailable";
}

function updateBorrowInventory(row, nextStatus) {
  var requestId = (row.dataset.adminKey || "").replace("borrow-request-", "");
  var requests = readAdminData("rebook-admin-borrow-requests", []);
  var request = requests.find(function (item) { return item.id === requestId; });
  if (!request) return true;

  var wasReserved = request.inventoryReserved;
  if (wasReserved === undefined) wasReserved = !["rejected", "returned"].includes(row.dataset.adminStatus);
  var shouldBeReserved = nextStatus === "approved" || nextStatus === "pending";
  if (shouldBeReserved && !wasReserved) {
    if (getBookQuantity(request.bookId) < 1) {
      showAdminMessage("This book has no available copies to reserve.");
      return false;
    }
    changeBookQuantity(request.bookId, -1);
  } else if (!shouldBeReserved && wasReserved) {
    changeBookQuantity(request.bookId, 1);
  }

  request.inventoryReserved = shouldBeReserved;
  saveAdminData("rebook-admin-borrow-requests", requests);
  refreshInventoryRow(request.bookId);
  return true;
}

function mergeApprovedDonation(row, state) {
  var donationId = (row.dataset.adminKey || "").replace("donated-book-", "");
  var donations = readAdminData("rebook-admin-book-donations", []);
  var donation = donations.find(function (book) { return book.id === donationId; });
  if (!donation) return false;

  var normalizedTitle = lowerText(donation.title).replace(/\s+/g, " ");
  var builtInId = builtInBookIdsByTitle[normalizedTitle];
  var merged = false;
  if (builtInId) {
    changeBookQuantity(builtInId, Number(donation.quantity || 0));
    refreshInventoryRow(builtInId);
    recordApprovedBookCopies(donation.quantity);
    merged = true;
  } else {
    var approvedDuplicate = donations.find(function (book) {
      return book.id !== donationId
        && lowerText(book.title).replace(/\s+/g, " ") === normalizedTitle
        && state.statuses["donated-book-" + book.id] === "approved"
        && state.removed.indexOf("donated-book-" + book.id) === -1;
    });
    if (approvedDuplicate) {
      approvedDuplicate.quantity = Number(approvedDuplicate.quantity || 0) + Number(donation.quantity || 0);
      if (!approvedDuplicate.image && donation.image) approvedDuplicate.image = donation.image;
      merged = true;
    } else {
      return false;
    }
  }

  donations = donations.filter(function (book) { return book.id !== donationId; });
  saveAdminData("rebook-admin-book-donations", donations);
  state.removed.push("donated-book-" + donationId);
  return true;
}

if (adminPage === "admin-donation.html") {
  setupDonationTable();
} else if (adminPage === "admin-dashboard.html") {
  setupDashboardStats();
} else if (adminMain) {
  setupAdminTable();
}

function setupDashboardStats() {
  function updateStats() {
    var donations = readAdminData("rebook-admin-donations", []);
    var donationState = readAdminData("rebook-admin-donation-state", { removed: [] });
    var books = readAdminData("rebook-admin-book-donations", []);
    var bookState = readAdminData("rebook-admin-admin-books.html-state", { removed: [], statuses: {} });
    var users = readAdminData("rebook-registered-users", []);
    var userState = readAdminData("rebook-admin-admin-users.html-state", { removed: [] });
    var borrowState = readAdminData("rebook-admin-admin-borrow.html-state", { removed: [], statuses: {} });
    var borrowRequests = readAdminData("rebook-admin-borrow-requests", []);
    var inventoryQuantities = readAdminData("rebook-book-quantities", {});
    var donorEmails = [];

    var activeDonations = donations.filter(function (donation) {
      return donation.status !== "rejected" && donationState.removed.indexOf(donation.id) === -1;
    });
    var activeBooks = books.filter(function (book) {
      var key = "donated-book-" + book.id;
      return bookState.removed.indexOf(key) === -1 && bookState.statuses[key] === "approved";
    });
    var activeUsers = users.filter(function (user) {
      return userState.removed.indexOf("registered-" + user.email.toLowerCase()) === -1;
    });

    var moneyTotal = activeDonations
      .reduce(function (sum, donation) { return sum + Number(donation.amount || 0); }, 0);

    activeDonations.forEach(function (donation) { donorEmails.push(donation.email || donation.name); });
    activeBooks.forEach(function (book) { donorEmails.push(book.email || book.donor); });
    var donorCount = new Set(donorEmails.filter(Boolean).map(function (email) {
      return email.toLowerCase();
    })).size;
    var returnCount = Object.keys(borrowState.statuses).filter(function (key) {
      return borrowState.statuses[key] === "returned" && borrowState.removed.indexOf(key) === -1;
    }).length;

    var donatedBookCopies = activeBooks.reduce(function (sum, book) {
      var heldCopies = borrowRequests.reduce(function (held, request) {
        if (request.bookId !== book.id || borrowState.removed.indexOf("borrow-request-" + request.id) !== -1) return held;
        var status = borrowState.statuses["borrow-request-" + request.id] || "pending";
        var holdsCopy = request.inventoryReserved;
        if (holdsCopy === undefined) holdsCopy = status === "pending" || status === "approved";
        return held + (holdsCopy ? 1 : 0);
      }, 0);
      return sum + Number(book.quantity || 0) + heldCopies;
    }, 0);
    var inventoryAddedCopies = Object.keys(defaultBookQuantities).reduce(function (sum, bookId) {
      var heldCopies = borrowRequests.reduce(function (held, request) {
        if (request.bookId !== bookId || borrowState.removed.indexOf("borrow-request-" + request.id) !== -1) return held;
        var status = borrowState.statuses["borrow-request-" + request.id] || "pending";
        var holdsCopy = request.inventoryReserved;
        if (holdsCopy === undefined) holdsCopy = status === "pending" || status === "approved";
        return held + (holdsCopy ? 1 : 0);
      }, 0);
      var totalCopies = Number(inventoryQuantities[bookId] ?? defaultBookQuantities[bookId]) + heldCopies;
      return sum + Math.max(0, totalCopies - defaultBookQuantities[bookId]);
    }, 0);
    var mergedBuiltInCopies = Math.max(
      inventoryAddedCopies,
      Number(readAdminData("rebook-admin-approved-book-copies", 0))
    );
    document.querySelector('[data-dashboard-stat="books"]').textContent = (12500 + donatedBookCopies + mergedBuiltInCopies).toLocaleString("en-PH");
    document.querySelector('[data-dashboard-stat="users"]').textContent = (9500 + activeUsers.length).toLocaleString("en-PH");
    document.querySelector('[data-dashboard-stat="funds"]').textContent = String.fromCharCode(8369) + (10200 + moneyTotal).toLocaleString("en-PH");
    document.querySelector('[data-dashboard-stat="returned"]').textContent = (100 + returnCount).toLocaleString("en-PH");
    document.querySelector('[data-dashboard-stat="donors"]').textContent = (3600 + donorCount).toLocaleString("en-PH");
  }

  updateStats();
  window.addEventListener("pageshow", updateStats);
  window.addEventListener("storage", updateStats);
}

function addRegisteredUsers(tableBody) {
  var users = readAdminData("rebook-registered-users", []);

  users.forEach(function (user) {
    var row = document.createElement("tr");
    row.dataset.adminKey = "registered-" + user.email.toLowerCase();

    var usernameCell = document.createElement("td");
    var username = document.createElement("span");
    username.className = "username-cell";
    var avatar = document.createElement("span");
    avatar.className = "user-avatar";
    avatar.textContent = user.username.charAt(0).toUpperCase();
    username.appendChild(avatar);
    username.appendChild(document.createTextNode(user.username));
    usernameCell.appendChild(username);
    row.appendChild(usernameCell);

    [user.email, "0", user.registeredAt, "—"].forEach(function (value) {
      var cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    var actionsCell = document.createElement("td");
    var actions = document.createElement("div");
    actions.className = "row-actions";
    actions.innerHTML = `
      <span class="icon-button edit-action" role="img" aria-label="Edit" title="Edit">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.5-.8 4.3 4.3-.8L19.8 7.7a2.1 2.1 0 0 0-3-3L4 16.5Z"/><path d="m14.9 6.6 3 3"/></svg>
      </span>
      <span class="icon-button block-action" role="img" aria-label="Block" title="Block">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/></svg>
      </span>
      <span class="icon-button view-action" role="img" aria-label="View" title="View">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></svg>
      </span>`;
    actionsCell.appendChild(actions);
    row.appendChild(actionsCell);

    tableBody.appendChild(row);
  });
}

function setupAdminTable() {
  var tableBody = adminMain.querySelector("tbody");
  if (!tableBody) return;

  if (adminPage === "admin-books.html") {
    addDonatedBooks(tableBody);
    setupInventoryColumns(tableBody);
    window.addEventListener("storage", function (event) {
      if (event.key !== "rebook-book-quantities" && event.key !== "rebook-admin-book-donations") return;
      tableBody.querySelectorAll("[data-inventory-quantity]").forEach(function (cell) {
        var bookId = cell.dataset.inventoryQuantity;
        if (bookId) refreshInventoryRow(bookId);
      });
    });
  }
  if (adminPage === "admin-borrow.html") {
    window.addEventListener("storage", function (event) {
      if (event.key === "rebook-admin-borrow-requests") window.location.reload();
    });
  }
  if (adminPage === "admin-borrow.html") addBorrowRequests(tableBody);
  if (adminPage === "admin-users.html") addRegisteredUsers(tableBody);

  var pageKey = "rebook-admin-" + adminPage + "-state";
  var state = readAdminData(pageKey, { removed: [], statuses: {}, edits: {} });
  var search = adminMain.querySelector("[data-admin-search], #borrow-search, #user-search");
  var filter = adminMain.querySelector("[data-admin-filter]");
  var rows = tableBody.querySelectorAll("tr");

  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    if (row.dataset.empty === "true") continue;
    var key = row.dataset.adminKey || adminPage + "-" + i;
    row.dataset.adminKey = key;
    row.dataset.adminStatus = state.statuses[key] || "pending";

    if (state.edits[key]) applyAdminEdit(row, state.edits[key]);
    if (state.removed.indexOf(key) !== -1) {
      row.remove();
      continue;
    }
    prepareAdminActions(row);
  }

  if (adminPage === "admin-users.html") setupUserFilters();
  if (search) search.addEventListener("input", filterAdminRows);
  if (filter) filter.addEventListener("change", filterAdminRows);
  adminMain.addEventListener("click", handleAdminAction);
  filterAdminRows();

  function saveState() {
    saveAdminData(pageKey, state);
  }

  function prepareAdminActions(row) {
    var group = row.querySelector(".row-actions");
    if (!group) return;

    var oldButtons = group.querySelectorAll("span[role='img']");
    for (var i = 0; i < oldButtons.length; i++) {
      var oldButton = oldButtons[i];
      var label = oldButton.getAttribute("aria-label") || oldButton.title;
      var className = oldButton.className;
      if (adminPage === "admin-books.html" || adminPage === "admin-borrow.html") {
        label = oldButton.classList.contains("approve-action") ? "Approve" : "Reject";
      }
      var button = addAdminButton(label, className);
      button.title = oldButton.title;
      if (adminPage !== "admin-books.html" && adminPage !== "admin-borrow.html") {
        button.innerHTML = oldButton.innerHTML;
      }
      oldButton.replaceWith(button);
    }

    if (adminPage === "admin-users.html") {
      if (!group.querySelector(".suspend-action")) {
        var suspendButton = addAdminButton("Suspend", "icon-button suspend-action");
        suspendButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
        var blockButton = group.querySelector(".block-action");
        if (blockButton) blockButton.after(suspendButton);
        else group.appendChild(suspendButton);
      }
      var userBlockButton = group.querySelector(".block-action");
      if (userBlockButton) {
        userBlockButton.title = row.dataset.adminStatus === "blocked" ? "Unblock" : "Block";
        userBlockButton.setAttribute("aria-label", userBlockButton.title);
      }
      var userSuspendButton = group.querySelector(".suspend-action");
      if (userSuspendButton) {
        userSuspendButton.title = row.dataset.adminStatus === "suspended" ? "Resume" : "Suspend";
        userSuspendButton.setAttribute("aria-label", userSuspendButton.title);
      }
      if (!group.querySelector(".delete-action")) {
        group.appendChild(addAdminButton("Delete", "icon-button delete-action"));
      }
    } else {
      group.appendChild(addAdminButton("Edit", "admin-action-button edit-action"));
      group.appendChild(addAdminButton("Delete", "admin-action-button delete-action"));
      if (!group.querySelector(".review-status")) {
        var status = document.createElement("span");
        status.className = "review-status";
        group.appendChild(status);
      }
    }
    if (adminPage === "admin-borrow.html") {
      var returnButton = group.querySelector(".return-action");
      if (!returnButton) {
        returnButton = addAdminButton("Return", "admin-action-button return-action");
        group.appendChild(returnButton);
      }
      returnButton.title = row.dataset.adminStatus === "returned" ? "Undo return" : "Mark returned";
      returnButton.setAttribute("aria-label", returnButton.title);
    }
    updateStatusLabel(row);
  }

  function updateStatusLabel(row) {
    var label = row.querySelector(".review-status");
    if (label) {
      var status = row.dataset.adminStatus;
      label.textContent = status.charAt(0).toUpperCase() + status.slice(1);
    }
  }

  function filterAdminRows() {
    var query = lowerText(search ? search.value : "");
    var selectedStatus = filter ? filter.value : "all";
    var activeTab = document.querySelector(".subnav-tab.active");
    var userFilter = activeTab ? activeTab.dataset.userFilter : "active";
    var visibleCount = 0;
    var currentRows = tableBody.querySelectorAll("tr[data-admin-key]");

    for (var i = 0; i < currentRows.length; i++) {
      var row = currentRows[i];
      var matches = lowerText(row.textContent).indexOf(query) !== -1;
      if (selectedStatus !== "all" && row.dataset.adminStatus !== selectedStatus) matches = false;

      if (adminPage === "admin-users.html") {
        var date = row.cells[3] ? row.cells[3].textContent.trim() : "";
        if (userFilter === "new" && date.indexOf("2026-") !== 0) matches = false;
        if (userFilter === "staff") matches = false;
        if (userFilter === "suspended" && row.dataset.adminStatus !== "suspended") matches = false;
        if (userFilter === "blocked" && row.dataset.adminStatus !== "blocked") matches = false;
        if (userFilter === "active" && ["blocked", "suspended"].indexOf(row.dataset.adminStatus) !== -1) matches = false;
      }

      row.hidden = !matches;
      if (matches) visibleCount++;
    }

    if (adminPage === "admin-books.html") {
      var count = adminMain.querySelector(".inventory-count");
      if (count) count.textContent = currentRows.length + " books in inventory · " + visibleCount + " shown";
    }
    if (adminPage === "admin-users.html") {
      var heading = adminMain.querySelector("h1");
      var name = userFilter.charAt(0).toUpperCase() + userFilter.slice(1);
      if (heading) heading.textContent = name + " Users (" + visibleCount + ")";
    }
  }

  function setupUserFilters() {
    var tabs = document.querySelectorAll(".admin-subnav .subnav-tab");
    for (var i = 0; i < tabs.length; i++) {
      var oldTab = tabs[i];
      var value = lowerText(oldTab.textContent);
      var tab = addAdminButton(oldTab.textContent, "subnav-tab");
      tab.dataset.userFilter = value;
      if (oldTab.classList.contains("active")) {
        tab.classList.add("active");
        tab.setAttribute("aria-current", "page");
      }
      oldTab.replaceWith(tab);
      tab.addEventListener("click", function () {
        var allTabs = document.querySelectorAll(".admin-subnav .subnav-tab");
        for (var j = 0; j < allTabs.length; j++) {
          allTabs[j].classList.remove("active");
          allTabs[j].removeAttribute("aria-current");
        }
        this.classList.add("active");
        this.setAttribute("aria-current", "page");
        filterAdminRows();
      });
    }
  }

  function handleAdminAction(event) {
    var button = event.target.closest("button");
    if (!button || !adminMain.contains(button)) return;
    var row = button.closest("tr[data-admin-key]");
    if (!row) return;
    var key = row.dataset.adminKey;

    if (button.classList.contains("return-action")) {
      if (row.dataset.adminStatus !== "approved" && row.dataset.adminStatus !== "returned") {
        showAdminMessage("Approve the borrow request before marking the book returned.");
        return;
      }
      var returnStatus = row.dataset.adminStatus === "returned" ? "approved" : "returned";
      if (!updateBorrowInventory(row, returnStatus)) return;
      row.dataset.adminStatus = returnStatus;
      state.statuses[key] = row.dataset.adminStatus;
      button.title = row.dataset.adminStatus === "returned" ? "Undo return" : "Mark returned";
      button.setAttribute("aria-label", button.title);
      updateStatusLabel(row);
      saveState();
      filterAdminRows();
      showAdminMessage(row.dataset.adminStatus === "returned" ? "Book marked returned." : "Return mark removed.");
    } else if (button.classList.contains("approve-action") || button.classList.contains("reject-action")) {
      var nextStatus = button.classList.contains("approve-action") ? "approved" : "rejected";
      if (adminPage === "admin-borrow.html" && !updateBorrowInventory(row, nextStatus)) return;
      if (adminPage === "admin-books.html" && row.dataset.donatedBook === "true"
        && nextStatus === "approved" && mergeApprovedDonation(row, state)) {
        saveState();
        row.remove();
        filterAdminRows();
        showAdminMessage("Donation approved and added to the existing book.");
        return;
      }
      row.dataset.adminStatus = nextStatus;
      state.statuses[key] = row.dataset.adminStatus;
      updateStatusLabel(row);
      saveState();
      filterAdminRows();
      showAdminMessage("Request marked " + row.dataset.adminStatus + ".");
    } else if (button.classList.contains("edit-action")) {
      editAdminRow(row, key);
    } else if (button.classList.contains("delete-action")) {
      var title = row.cells[0].textContent.trim();
      if (confirm("Delete " + title + "? This change is saved in this browser.")) {
        state.removed.push(key);
        saveState();
        row.remove();
        filterAdminRows();
        showAdminMessage(title + " deleted.");
      }
    } else if (button.classList.contains("suspend-action")) {
      row.dataset.adminStatus = row.dataset.adminStatus === "suspended" ? "active" : "suspended";
      state.statuses[key] = row.dataset.adminStatus;
      button.title = row.dataset.adminStatus === "suspended" ? "Resume" : "Suspend";
      button.setAttribute("aria-label", button.title);
      saveState();
      filterAdminRows();
      showAdminMessage(row.cells[0].textContent.trim() + " is now " + row.dataset.adminStatus + ".");
    } else if (button.classList.contains("block-action")) {
      row.dataset.adminStatus = row.dataset.adminStatus === "blocked" ? "active" : "blocked";
      state.statuses[key] = row.dataset.adminStatus;
      button.title = row.dataset.adminStatus === "blocked" ? "Unblock" : "Block";
      button.setAttribute("aria-label", button.title);
      saveState();
      filterAdminRows();
      showAdminMessage(row.cells[0].textContent.trim() + " is now " + row.dataset.adminStatus + ".");
    } else if (button.classList.contains("view-action")) {
      var details = [];
      for (var i = 0; i < row.cells.length - 1; i++) details.push(row.cells[i].textContent.trim());
      alert(details.join("\n"));
    }
  }

  function editAdminRow(row, key) {
    var values = {};
    if (adminPage === "admin-books.html") {
      var bookTitle = row.querySelector(".book-title-cell span");
      values.title = prompt("Book title", bookTitle.textContent.trim());
      if (values.title === null) return;
      values.author = prompt("Author", row.cells[2].textContent.trim());
      if (values.author === null) return;
      values.condition = prompt("Condition", row.cells[3].textContent.trim());
      if (values.condition === null) return;
    } else if (adminPage === "admin-users.html") {
      values.username = prompt("Username", row.querySelector(".username-cell").textContent.trim());
      if (values.username === null) return;
      values.email = prompt("Email", row.cells[1].textContent.trim());
      if (values.email === null) return;
    } else {
      values.title = prompt("Book title", row.querySelector(".book-title-cell span").textContent.trim());
      if (values.title === null) return;
      values.borrower = prompt("Borrower details", row.cells[1].textContent.trim().replace(/\s+/g, " "));
      if (values.borrower === null) return;
    }

    for (var field in values) values[field] = values[field].trim();
    state.edits[key] = values;
    applyAdminEdit(row, values);
    saveState();
    filterAdminRows();
    showAdminMessage("Changes saved in this browser.");
  }

  function applyAdminEdit(row, values) {
    if (values.title !== undefined) row.querySelector(".book-title-cell span").textContent = values.title;
    if (values.author !== undefined) row.cells[2].textContent = values.author;
    if (values.condition !== undefined) row.cells[3].textContent = values.condition;
    if (values.username !== undefined) {
      var name = row.querySelector(".username-cell");
      var avatar = name.querySelector(".user-avatar");
      if (avatar) avatar.textContent = values.username.charAt(0).toUpperCase();
      name.lastChild.textContent = values.username;
    }
    if (values.email !== undefined) row.cells[1].textContent = values.email;
    if (values.borrower !== undefined) {
      var borrower = row.cells[1].querySelector(".borrower-details");
      borrower.textContent = values.borrower;
    }
  }
}

function addDonatedBooks(tableBody) {
  var donatedBooks = readAdminData("rebook-admin-book-donations", []);
  for (var i = 0; i < donatedBooks.length; i++) {
    var book = donatedBooks[i];
    var row = document.createElement("tr");
    row.dataset.adminKey = "donated-book-" + book.id;
    row.dataset.adminStatus = "pending";
    row.dataset.donatedBook = "true";

    var titleCell = document.createElement("td");
    titleCell.className = "book-title-cell";
    var info = document.createElement("div");
    info.className = "donated-book-info";
    var title = document.createElement("span");
    title.textContent = book.title;
    var donor = document.createElement("small");
    donor.textContent = "Donated by " + book.donor + (book.email ? " · " + book.email : "");
    info.appendChild(title);
    info.appendChild(donor);
    titleCell.appendChild(info);
    row.appendChild(titleCell);

    var categoryCell = document.createElement("td");
    var category = document.createElement("span");
    category.className = "category-tag";
    category.textContent = book.category;
    categoryCell.appendChild(category);
    row.appendChild(categoryCell);

    var authorCell = document.createElement("td");
    authorCell.textContent = book.author;
    row.appendChild(authorCell);

    var conditionCell = document.createElement("td");
    conditionCell.textContent = book.condition;
    row.appendChild(conditionCell);

    var actionsCell = document.createElement("td");
    var actions = document.createElement("div");
    actions.className = "row-actions";
    actions.setAttribute("aria-label", "Actions for donated book " + book.title);
    actions.innerHTML = '<span class="approve-action" role="img" aria-label="Approve" title="Approve">✓</span><span class="reject-action" role="img" aria-label="Reject" title="Reject">×</span>';
    actionsCell.appendChild(actions);
    row.appendChild(actionsCell);
    tableBody.appendChild(row);
  }
}

function addBorrowRequests(tableBody) {
  var requests = readAdminData("rebook-admin-borrow-requests", []);
  if (!requests.length) {
    var emptyRow = document.createElement("tr");
    emptyRow.dataset.empty = "true";
    var emptyCell = document.createElement("td");
    emptyCell.colSpan = 5;
    emptyCell.textContent = "No borrow requests yet.";
    emptyRow.appendChild(emptyCell);
    tableBody.appendChild(emptyRow);
    return;
  }

  for (var i = 0; i < requests.length; i++) {
    var request = requests[i];
    var row = document.createElement("tr");
    row.dataset.adminKey = "borrow-request-" + request.id;
    row.dataset.adminStatus = "pending";

    var titleCell = document.createElement("td");
    titleCell.className = "book-title-cell";
    var title = document.createElement("span");
    title.textContent = request.title;
    titleCell.appendChild(title);
    row.appendChild(titleCell);

    var borrowerCell = document.createElement("td");
    var borrower = document.createElement("div");
    borrower.className = "borrower-details borrower-details--request";
    var borrowerName = document.createElement("span");
    borrowerName.textContent = request.borrower;
    var borrowerAddress = document.createElement("span");
    borrowerAddress.textContent = request.address + ", " + request.barangay + ", " + request.city + " " + request.postalCode;
    var borrowerSchedule = document.createElement("span");
    borrowerSchedule.textContent = "Preferred: " + request.schedule;
    borrower.appendChild(borrowerName);
    borrower.appendChild(borrowerAddress);
    borrower.appendChild(borrowerSchedule);
    borrowerCell.appendChild(borrower);
    row.appendChild(borrowerCell);

    var standingCell = document.createElement("td");
    var standing = document.createElement("span");
    standing.className = "standing-badge standing-badge--active";
    standing.textContent = "Active";
    standingCell.appendChild(standing);
    row.appendChild(standingCell);

    var dateCell = document.createElement("td");
    dateCell.textContent = new Date(request.date).toLocaleDateString("en-PH");
    row.appendChild(dateCell);

    var actionsCell = document.createElement("td");
    var actions = document.createElement("div");
    actions.className = "row-actions";
    actions.setAttribute("aria-label", "Actions for borrow request " + request.title);
    actions.innerHTML = '<span class="approve-action" role="img" aria-label="Approve" title="Approve">✓</span><span class="reject-action" role="img" aria-label="Reject" title="Reject">×</span>';
    actionsCell.appendChild(actions);
    row.appendChild(actionsCell);
    tableBody.appendChild(row);
  }
}

function updateDonationStats(records, donationState) {
  var removedMoney = donationState.removed || [];
  var moneyDonations = records.filter(function (donation) {
    return donation.status !== "rejected" && removedMoney.indexOf(donation.id) === -1;
  });
  var totalMoney = moneyDonations.reduce(function (total, donation) {
    var edit = donationState.edits[donation.id] || {};
    return total + Number(edit.amount !== undefined ? edit.amount : donation.amount || 0);
  }, 0);

  var bookRecords = readAdminData("rebook-admin-book-donations", []);
  var bookState = readAdminData("rebook-admin-admin-books.html-state", { removed: [] });
  var bookDonations = bookRecords.filter(function (book) {
    return bookState.removed.indexOf("donated-book-" + book.id) === -1;
  });

  var donors = new Set();
  var moneyDonors = new Set();
  var monthlyDonors = new Set();
  function addDonor(set, email, name, fallback) {
    var identity = String(email || name || fallback || "").trim().toLowerCase();
    if (identity) set.add(identity);
    return identity;
  }

  moneyDonations.forEach(function (donation) {
    var identity = addDonor(donors, donation.email, donation.name, donation.id);
    moneyDonors.add(identity);
    if (donation.frequency === "monthly") monthlyDonors.add(identity);
  });
  bookDonations.forEach(function (book) {
    addDonor(donors, book.email, book.donor, book.id);
  });

  var monthlyPercent = moneyDonors.size
    ? Math.round((monthlyDonors.size / moneyDonors.size) * 100)
    : 0;
  var average = moneyDonations.length ? totalMoney / moneyDonations.length : 0;
  var formatPeso = function (amount) {
    return String.fromCharCode(8369) + amount.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  var values = {
    money: formatPeso(totalMoney),
    books: bookDonations.length.toLocaleString("en-PH"),
    donors: donors.size.toLocaleString("en-PH"),
    monthly: monthlyPercent + "%",
    average: formatPeso(average)
  };
  Object.keys(values).forEach(function (key) {
    var element = document.querySelector('[data-donation-stat="' + key + '"]');
    if (element) element.textContent = values[key];
  });
}

function setupDonationTable() {
  var tableBody = document.querySelector("[data-donation-records]");
  if (!tableBody) return;

  var records = readAdminData("rebook-admin-donations", []);
  var state = readAdminData("rebook-admin-donation-state", { removed: [], edits: {} });
  var search = adminMain.querySelector("[data-admin-search]");
  var filter = adminMain.querySelector("[data-admin-filter]");

  function renderDonations() {
    tableBody.textContent = "";
    updateDonationStats(records, state);
    var visibleRecords = [];
    var query = lowerText(search.value);

    for (var i = 0; i < records.length; i++) {
      var donation = records[i];
      if (state.removed.indexOf(donation.id) !== -1) continue;
      var edit = state.edits[donation.id] || {};
      var name = edit.name || donation.name;
      var email = edit.email || donation.email;
      var amount = edit.amount || donation.amount;
      var frequency = donation.frequency === "monthly" ? "Monthly" : "One-time";
      var matches = lowerText(name + " " + email + " " + donation.reference + " " + frequency).indexOf(query) !== -1;
      if (filter.value !== "all" && donation.status !== filter.value) matches = false;
      if (matches) visibleRecords.push({ donation: donation, name: name, email: email, amount: amount });
    }

    if (visibleRecords.length === 0) {
      var emptyRow = document.createElement("tr");
      var emptyCell = document.createElement("td");
      emptyCell.colSpan = 8;
      emptyCell.textContent = records.length ? "No donations match these filters." : "No money donations recorded in this browser yet.";
      emptyRow.appendChild(emptyCell);
      tableBody.appendChild(emptyRow);
    }

    for (var j = 0; j < visibleRecords.length; j++) {
      var item = visibleRecords[j];
      var donation = item.donation;
      var row = document.createElement("tr");
      var frequency = donation.frequency === "monthly" ? "Monthly" : "One-time";
      var cells = [item.name, item.email, "₱" + Number(item.amount).toLocaleString("en-PH", { minimumFractionDigits: 2 }), frequency, donation.reference,
        new Date(donation.date).toLocaleDateString("en-PH"), donation.status];
      for (var k = 0; k < cells.length; k++) {
        var cell = document.createElement("td");
        cell.textContent = cells[k];
        row.appendChild(cell);
      }

      var actionCell = document.createElement("td");
      var actions = document.createElement("div");
      actions.className = "donation-actions";
      var actionNames = ["Approve", "Reject", "Edit", "Delete"];
      var actionTypes = ["approve", "reject", "edit", "delete"];
      for (var a = 0; a < actionNames.length; a++) {
        var button = addAdminButton(actionNames[a], "donation-action");
        button.dataset.action = actionTypes[a];
        button.dataset.id = donation.id;
        actions.appendChild(button);
      }
      actionCell.appendChild(actions);
      row.appendChild(actionCell);
      tableBody.appendChild(row);
    }
  }

  search.addEventListener("input", renderDonations);
  filter.addEventListener("change", renderDonations);
  tableBody.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-id]");
    if (!button) return;
    var record = null;
    for (var i = 0; i < records.length; i++) {
      if (records[i].id === button.dataset.id) record = records[i];
    }
    if (!record) return;

    if (button.dataset.action === "approve" || button.dataset.action === "reject") {
      record.status = button.dataset.action === "approve" ? "approved" : "rejected";
      saveAdminData("rebook-admin-donations", records);
      showAdminMessage("Donation marked " + record.status + ".");
    } else if (button.dataset.action === "edit") {
      var donorName = prompt("Donor name", record.name);
      if (donorName === null) return;
      var donorEmail = prompt("Donor email", record.email);
      if (donorEmail === null) return;
      var amount = prompt("Amount in PHP", String(record.amount));
      if (amount === null) return;
      if (Number(amount) <= 0 || isNaN(Number(amount))) {
        showAdminMessage("Enter a valid amount greater than zero.");
        return;
      }
      state.edits[record.id] = { name: donorName.trim(), email: donorEmail.trim(), amount: Number(amount) };
      saveAdminData("rebook-admin-donation-state", state);
      showAdminMessage("Donation details updated.");
    } else if (button.dataset.action === "delete") {
      if (!confirm("Delete donation " + record.reference + "? This change is saved in this browser.")) return;
      state.removed.push(record.id);
      saveAdminData("rebook-admin-donation-state", state);
      showAdminMessage("Donation deleted.");
    }
    renderDonations();
  });

  window.addEventListener("storage", function (event) {
    if (["rebook-admin-donations", "rebook-admin-donation-state", "rebook-admin-book-donations", "rebook-admin-admin-books.html-state"].indexOf(event.key) === -1) return;
    records = readAdminData("rebook-admin-donations", []);
    state = readAdminData("rebook-admin-donation-state", { removed: [], edits: {} });
    renderDonations();
  });

  renderDonations();
}
