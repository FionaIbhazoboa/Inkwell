# Inkwell

A platform for writers to share blog posts and publish original works chapter by chapter. Readers follow writers and works to unlock gated content.

---

## Features

- **Public Feed** — Writers post short dispatches, visible to everyone
- **The Library** — Writers publish multi-chapter works; readers must follow both the writer and the specific work to unlock chapters
- **Role-based auth** — Choose Reader or Writer at registration
- **Follow system** — Follow users and individual works
- **Comments** — Leave notes on chapters (followers only)
- **Writer Dashboard** — Manage posts, works, and chapters
- **SQLite database** — Zero-config local database
- **REST API** — Express backend with JWT authentication

---

## Tech Stack

| Layer     | Technology                    |
|-----------|-------------------------------|
| Frontend  | React 18, React Router v6     |
| Backend   | Node.js, Express              |
| Database  | SQLite (via better-sqlite3)   |
| Auth      | JWT + bcryptjs                |
| Fonts     | Fraunces, Cormorant Garamond, DM Mono |

---

## Prerequisites

- **Node.js** v16 or higher — [Download](https://nodejs.org/)
- **npm** v8 or higher (comes with Node)
- **VS Code** (recommended) with the built-in terminal

---

## Setup Instructions

### 1. Open the project in VS Code

```
File → Open Folder → select the `inkwell` folder
```

### 2. Install server dependencies

Open a terminal in VS Code (`Ctrl+` ` ` or **Terminal → New Terminal**):

```bash
cd server
npm install
```

### 3. Install client dependencies

Open a **second terminal**:

```bash
cd client
npm install
```

> ⚠️ This step installs React and takes 1–3 minutes. Wait until you see the prompt return.

---

## Running the App

You need **two terminals open simultaneously**.

### Terminal 1 — Start the API server

```bash
cd server
npm run dev
```

You should see:
```
Inkwell server running on http://localhost:5000
```

### Terminal 2 — Start the React frontend

```bash
cd client
npm start
```

The app will automatically open at **http://localhost:3000**

---

## First Steps

1. **Register** as a Writer at `/register` — choose the Writer role
2. Go to **Dashboard** and create a new Work
3. Add chapters to your work from the Dashboard
4. Write a Feed post from the Dashboard
5. Register a second account as a **Reader**
6. On the work page, follow the author and the work to unlock chapters
7. Leave comments on chapters

---

## API Endpoints

### Auth
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Create account | — |
| POST | `/api/auth/login` | Sign in | — |

### Feed
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/feed` | All posts | — |
| GET | `/api/feed/:id` | Single post | — |
| POST | `/api/feed` | Create post | Writer |
| DELETE | `/api/feed/:id` | Delete own post | Writer |

### Works
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/works` | All works (filter by `?author_id=`) | — |
| GET | `/api/works/:id` | Work metadata | — |
| POST | `/api/works` | Create work | Writer |
| PUT | `/api/works/:id` | Update work | Writer (owner) |
| DELETE | `/api/works/:id` | Delete work | Writer (owner) |
| GET | `/api/works/:id/chapters` | Chapter list | Auth + follow |
| GET | `/api/works/:id/chapters/:cid` | Chapter content + comments | Auth + follow |
| POST | `/api/works/:id/chapters` | Add chapter | Writer (owner) |
| DELETE | `/api/works/:id/chapters/:cid` | Delete chapter | Writer (owner) |
| POST | `/api/works/:id/chapters/:cid/comments` | Post comment | Auth + follow |

### Users
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/users` | All writers | — |
| GET | `/api/users/:id` | User profile | — |
| PUT | `/api/users/me/profile` | Update bio | Auth |
| POST | `/api/users/:id/follow` | Follow user | Auth |
| DELETE | `/api/users/:id/follow` | Unfollow user | Auth |
| POST | `/api/users/works/:workId/follow` | Follow work | Auth |
| DELETE | `/api/users/works/:workId/follow` | Unfollow work | Auth |
| GET | `/api/users/:id/follow-status` | Check follow status | Auth |

---

## Project Structure

```
inkwell/
├── server/
│   ├── index.js          # Express entry point
│   ├── db.js             # SQLite setup & schema
│   ├── middleware.js      # JWT auth middleware
│   ├── inkwell.db        # SQLite database (auto-created)
│   └── routes/
│       ├── auth.js
│       ├── feed.js
│       ├── works.js
│       └── users.js
└── client/
    ├── public/
    │   └── index.html
    └── src/
        ├── App.js
        ├── index.js
        ├── index.css
        ├── api.js
        ├── context/
        │   └── AuthContext.js
        ├── components/
        │   ├── Navbar.js
        │   └── Toast.js
        └── pages/
            ├── Home.js
            ├── Login.js
            ├── Register.js
            ├── Library.js
            ├── WorkPage.js
            ├── ChapterPage.js
            ├── ProfilePage.js
            ├── Dashboard.js
            └── PostPage.js
```

---

## Database

SQLite database is stored at `server/inkwell.db` and is created automatically on first run. No setup required.

**Tables:** `users`, `feed_posts`, `works`, `chapters`, `follows_users`, `follows_works`, `comments`

---

## Environment Variables (Optional)

Create `server/.env` to override defaults:

```env
PORT=5000
JWT_SECRET=your-secret-key-here
```

---

## VS Code Tips

- Install the **SQLite Viewer** extension to browse `inkwell.db` directly in VS Code
- Install **Thunder Client** or **REST Client** extension to test API endpoints
- Use the VS Code split terminal (`Ctrl+Shift+5`) to run both server and client side by side
