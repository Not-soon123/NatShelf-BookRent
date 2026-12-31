> **Status:** In progress. Data is currently stored in the browser. A backend and shared database are planned.

# NatShelf

NatShelf is a frontend demo for renting Amharic and English books at ASTU. The catalog includes fiction, non-fiction, self-improvement and psychology.

## Run locally

Use a recent Node.js LTS release with npm. From this folder, run

```sh
cd frontend
npm ci
npm run dev
```

To generate the static site, run `npm run build` from `frontend`. Serve the contents of `frontend/dist` at the website root. To check the build locally, run `npx vite preview` in `frontend`. The app uses hash routes, so it needs no server-side routing rules.

## Demo accounts and storage

Use the demo administrator account to manage books, approve reservations and record returns.

- Email — `admin@campusshelf.test`
- Password — `admin1234`

The demo stores books, uploaded covers, accounts, passwords and bookings in this browser. Use test data only. Anyone with access to the site data can read or change it. This project has no backend or shared database. Sign in as the administrator in the same browser and on the same origin to manage a reader’s bookings. Clearing the site data resets the demo.

## Contact settings

Copy `frontend/.env.example` to `frontend/.env.local` and replace the example values. Set `VITE_WHATSAPP` to the public number with country code and `VITE_TELEGRAM` to the public username. Restart Vite or rebuild the static site after editing these values. They are visible to site visitors. A channel without a destination is marked unavailable.

## Design and covers

The default theme is in `frontend/src/themes.css`. Shared interface rules are in `index.css`, book layouts in `shelf.css`, and cover designs in `covers.css` and `Cover.jsx`. The illustration and sample cover art are local WebP files in `frontend/public`. The designs for sample titles are illustrative. A cover uploaded in the admin editor takes priority. Fontsource packages supply Poppins, Lora and Noto Sans Ethiopic locally. Their licenses are in `frontend/public/licenses`.
