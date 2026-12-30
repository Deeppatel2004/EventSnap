# EventSnap

EventSnap is an event-based photo-sharing web app that lets people collect and share event photos through secure guest invitations.

## LIVE APPLICATION

**[Open EventSnap](https://event-snap-nu.vercel.app/)**

**Backend API:** https://eventsnap-swux.onrender.com


## Features

- Create and manage private events.
- Invite guests using invitation links or QR codes.
- Allow invited guests to upload photos without creating an account.
- View shared event photos in a gallery.
- Hide and restore photos with owner controls.
- Validate invitation permissions and usage limits.

## Screenshots

### Dashboard
![EventSnap Dashboard](docs/dashboard.png)

### Guest Invitation
![EventSnap Guest Invitation](docs/guest-invite.png)

## Setup

Enable the repository's pre-commit hook:

```bash
git config core.hooksPath .githooks
```
## Running locally

### Backend

```bash
cd server
npm install
copy .env.example .env
npm run dev
```

### Frontend

```bash
cd client
npm install
copy .env.example .env
npm run dev
```

The frontend runs at `http://localhost:5173` and the API at `http://localhost:5000`.

Configure the required environment variables in the client and server `.env` files before running the application.

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS, React Router, Axios
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Image storage:** Cloudinary

## How invitation links work

1. An event owner creates an invitation with a role and optional usage or expiry limits.
2. EventSnap generates a unique invitation token and shares it through a link or QR code.
3. The server stores a hash of the token rather than storing the raw token.
4. When a guest opens the invitation, the server validates the token and checks whether it is active, expired, revoked, or used up.
5. The guest's invitation role determines the actions they are allowed to perform.

Invitation tokens should be treated as private credentials. Never publish active invitation links or tokens in this repository.