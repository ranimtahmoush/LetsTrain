# LetsTrain

LetsTrain is a full-stack fitness platform where clients can find trainers, book classes, and chat. Admins can review trainer registrations before trainers become visible to clients.

- [Frontend](frontend/) uses React and Material UI.
- [Backend](backend/) uses Express and MongoDB. Chat uses Socket.IO.

## Run locally

You need Node.js, npm, and a MongoDB instance. Use [backend/.env.example](backend/.env.example) as the configuration template for your local `backend/.env`. Set `MONGO_URI` to your development database and use your own `JWT_SECRET`.

In one terminal, run:

```sh
cd backend
npm ci
npm start
```

In a second terminal, run:

```sh
cd frontend
npm ci
npm start
```

Open [localhost:3000](http://localhost:3000). See the [admin setup guide](ADMIN_SETUP.md) for the trainer approval workflow. Use a disposable development database for the guide's reset and seed steps.
