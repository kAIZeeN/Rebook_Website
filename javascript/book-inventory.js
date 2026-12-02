function getBookLoanCounts(bookId) {
  var requests = [];
  var state = { removed: [], statuses: {} };
  try {
    requests = JSON.parse(localStorage.getItem("rebook-admin-borrow-requests") || "[]");
    state = JSON.parse(localStorage.getItem("rebook-admin-admin-borrow.html-state") || '{"removed":[],"statuses":{}}');
  } catch (error) {
    return { reserved: 0, borrowed: 0 };
  }

  var counts = { reserved: 0, borrowed: 0 };
  requests.forEach(function (request) {
    if (request.bookId !== bookId || state.removed.indexOf("borrow-request-" + request.id) !== -1) return;
    var status = state.statuses["borrow-request-" + request.id] || "pending";
    var holdsCopy = request.inventoryReserved;
    if (holdsCopy === undefined) holdsCopy = status === "pending" || status === "approved";
    if (!holdsCopy) return;
    if (status === "pending") counts.reserved += 1;
    if (status === "approved") counts.borrowed += 1;
  });
  return counts;
}
