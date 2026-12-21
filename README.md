# BookWaffle

A multi-page, responsive static book library powered by the public Gutendex API.

## Pages
- `index.html` — Home and popular books
- `explore.html` — Search, genre filters and pagination
- `saved.html` — Locally saved books
- `book.html?id=BOOK_ID` — Book detail page
- `about.html` — About and privacy information

## Run locally
Open `index.html` in a modern browser. An internet connection is required for the Gutendex API and Google Fonts.

## Deploy
Upload the entire `BookWaffle` folder to a static host such as Vercel, Netlify or GitHub Pages. Keep the folder structure intact.

## Logo
The supplied BookWaffle logo is stored at `assets/logo.png`. Replace it with your SVG if preferred, then update the image source in each HTML page to `assets/1000031398.svg`.

## Notes
- Bookmarks are stored in the browser's localStorage; they are not synced across devices.
- Book records and download links come from Gutendex / Project Gutenberg.
- This is a static frontend; there is no user account system or backend.
