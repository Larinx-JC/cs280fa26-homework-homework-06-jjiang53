# Flashcards Fullstack — Homework 6

This project uses the Hono API from Homework 5 and the React frontend from Homework 4 as the foundation for Homework 6.

Integration and the additional Homework 6 features are in progress.

## Project Structure

```text
api/          Hono API with SQLite, Drizzle ORM, and Zod validation
web/          React frontend with Vite and TypeScript
info.json     GitHub repository URL
README.md     Project setup instructions
```

## Requirements

- Node.js
- pnpm

## Run Locally

Clone this repository and open its root directory.

### 1. Start the API

In a terminal, run:

```sh
cd api
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev
```

The API runs at `http://localhost:3000`.

The migration command creates the database tables, and the seed command adds sample decks and cards.

### 2. Configure the Frontend

Create a file named `.env` inside the `web` directory:

```env
VITE_API_URL=http://localhost:3000
```

### 3. Start the Frontend

Open a second terminal at the repository root and run:

```sh
cd web
pnpm install
pnpm dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`.

Keep both terminals running while using the application.

## Development Commands

Run these commands inside `api`:

```sh
pnpm typecheck
pnpm build
```

Run these commands inside `web`:

```sh
pnpm lint
pnpm build
```

## Submission

Update the root `info.json` with this repository's GitHub URL:

```json
{
  "repo": "https://github.com/YOUR_USERNAME/YOUR_REPOSITORY"
}
```

Commit and push the latest changes before submitting on Gradescope.