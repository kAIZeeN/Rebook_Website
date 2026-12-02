# ReBook

ReBook is a static web application for sharing books with a community. Users can browse and search the catalog, donate books or money, and submit book borrow requests. Admin pages let staff review donated books and manage borrow requests.

## Run the website

Open the live GitHub Pages site:

[https://kaizeen.github.io/Rebook_Website/](https://kaizeen.github.io/Rebook_Website/)

There is no build step or package installation. To run a local copy instead:

1. Open the project folder in a terminal.
2. Start a local web server, for example:

   ```sh
   python -m http.server 8000
   ```

3. Open `https://kaizeen.github.io/Rebook_Website/` in your browser.

You can also open `https://kaizeen.github.io/Rebook_Website/Homepage.html` directly, though using one local server address keeps the browser's saved demo data together.

## User instructions

### Browse and search for books

1. Select **Books** in the navigation.
2. Search by book title or author, or filter by status and category.
3. Select a book card to see its details and available quantity.
4. Select **Borrow** to submit a request. The request is saved as pending and reserves one copy.

### Donate a book

1. Select **Donate**, then **Donate Books**.
2. Enter donor details and select **Next**.
3. Enter the book details and quantity. A cover image and description are optional.
4. Select **Submit**. The donation will appear in the admin Books page for review; it will not appear in the public catalog until approved.
5. If the title matches a book already in the catalog, the approved quantity is added to that book instead of creating another public listing.

### Donate money

1. Select **Donate**, then **Donate Money**.
2. Complete the donation form and follow the on-screen checkout steps. Checkout is a local demo flow.

## Admin instructions

go to `https://kaizeen.github.io/Rebook_Website/admin-login.html` directly, or select **Log Out** from an admin page to return to the admin login screen.

Demo login:

- Username: `admin`
- Password: `admin123`

From the admin navigation:

- **Dashboard** shows project summary counts.
- **Books** shows inventory and pending donated books. Use **Approve** to publish a new donated title or add its quantity to an existing book. Use **Reject** to keep it out of the public catalog.
- **Borrow Request** shows submitted requests. Approve or reject requests, and mark approved books as returned. Rejected requests and returned books restore their reserved copy.
- **Donations** shows money donation records.
- **Users** shows users created through the demo sign-up flow.

## Project files

- `Homepage.html` - public landing page
- `books.html`, `book-detail.html` - public book catalog and details
- `donate.html`, `donatebooks.html`, `donatebooks-details.html` - donation pages
- `borrow.html`, `borrow-confirmation.html` - book borrow request flow
- `admin-login.html`, `admin-dashboard.html`, `admin-books.html`, `admin-borrow.html`, `admin-donation.html`, `admin-users.html` - admin pages
- `css/` - page and component styles
- `javascript/` - browser interactions and demo data handling
- `assets/` - images and other visual assets

## Data and demo limitations

This project is a front-end demo with no server or database. Forms and admin changes are stored in the browser's `localStorage`; they are only available in the same browser profile and local site address. Clearing site data removes them. The demo admin login is implemented in client-side JavaScript and is not secure for production use.

## Technologies

- HTML
- CSS
- JavaScript
