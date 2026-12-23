# User app

The user app is an independently deployable Express/TypeScript service. It owns
user registration and ticket persistence; its controllers, routes, and services
are separated so the routes can later be moved behind separate user and agent
service deployments. Set `MONGODB_URI` and `JWT_SECRET` in `.env` before
starting it. For a hosted deploy, point `MONGODB_URI` at a MongoDB Atlas
cluster (`mongodb+srv://...`) and allow the host in Atlas Network Access.
Keep `JWT_SECRET` consistent with the API gateway and other services that
verify its tokens. Public registration accepts an optional `role` of `user`
or `agent` and defaults to `user` when the role is omitted.

Create `.env` from `.env.example`, then install dependencies and run (Node.js
20.19 or newer is required):

```sh
npm install
npm run build
npm start
```

The API listens on port 3001 by default. `POST /auth/register` and
`POST /auth/login` return a bearer token. Ticket routes require that token:

| Method | Path | Access |
| --- | --- | --- |
| `GET` | `/tickets` | Users see their own tickets; agents see all tickets. Supports `q`, `status`, `priority`, `category`, `page`, and `limit` |
| `GET` | `/tickets/stats` | Dashboard counts by status, priority, assignment, and category |
| `POST` | `/tickets` | Create a ticket |
| `GET` | `/tickets/:id` | View an owned ticket or any ticket as an agent |
| `GET` | `/tickets/:id/activity` | Comments and activity history for a ticket |
| `POST` | `/tickets/:id/comments` | Add a comment to a ticket |
| `PATCH` / `PUT` | `/tickets/:id` | Update an owned ticket or any ticket as an agent |
| `DELETE` | `/tickets/:id` | Delete an owned ticket or any ticket as an agent |
| `GET` | `/users` | Agents list regular users for ticket assignment |

Ticket fields are `title`, `description`, `category`, `priority` (`low`,
`medium`, `high`, `urgent`), `status` (`open`, `in_progress`, `resolved`,
`closed`), `createdBy`, `assignedTo`, `createdAt`, and `updatedAt`.
`createdBy` is assigned by the service from the authenticated identity.
`assignedTo` can be set to a regular user's MongoDB ID or `null` by an agent.
Registration requires `name`, `username`, and `password`, and may include
`role` (`user` or `agent`). The password is stored as `password_hash` using
bcrypt and public responses never include it.
