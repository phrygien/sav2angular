# CosmIA SAV — Angular 22

Customer support (SAV) management application in **Angular 22** with integrated **Express SSR** (`@angular/ssr`) and a **pure CSS3 flat design system**.

## Features

- **Authentication & Role Access**: Session-cookie authentication (`/api/auth/login`, `/api/auth/me`, `/api/auth/logout`) supporting `super_admin` and `simple_user` roles, plus automatic demo/offline store when `COSMIA_API_URL` is not configured (`admin@cosmia.fr` / `password` and `lucas@cosmia.fr` / `password`).
- **Kanban Boards**: Drag-and-drop columns (`En attente`, `En cours`, `Clôturé`) across 4 views (`/kanban`, `/kanban-retour-retractation`, `/kanban-changement-adresse`, `/kanban-invertion-colis`), collapsible agent distribution panel, search & category/project filters, quick ticket claiming and assignment.
- **Ticket Details**: 4-tab view (`/kanban/details/:id`) with status stepper, click-to-copy ticket/order numbers, Jodit internal notes editor, chatbot history, email conversation reader with message translation, compose reply drawer with AI suggestion/translation and collaborative Socket.IO locking, and associated tickets drawer.
- **Dashboard & Analytics**: Multi-project volume summaries and 5 analytics tabs powered by `Chart.js` (`Tickets`, `Partition`, `Répartition`, `Activité`, `Utilisateurs`).
- **Redundant Tickets & User Management**: Duplicate ticket grouping table (`/tiket-redondant`), admin users CRUD and project assignments (`/users`, `/users/create`, `/users/edit/:id`), and user preferences (`/settings/*`).

## Development

```bash
npm install
npm run dev
```

Runs the Angular 22 dev server with Express SSR API routes on `http://0.0.0.0:3000`.

## Production Build

```bash
npm run build
npm start
```
