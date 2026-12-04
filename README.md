# WanderSpot API (server)

The REST API behind **WanderSpot**, a map of happy places for camper travelers: beaches, lakes, viewpoints, dog-friendly spots and overnight places. Users can sign up, pin places with photos and write reviews.

This is my final project for the Ironhack Full Stack Web Development bootcamp.

- **Live API:** https://wander-spot-server.vercel.app/api
- **Frontend repo:** https://github.com/ManzanoTony/wander-spot-client
- **Live app:** https://wanderspot.vercel.app

## Tech

- Node.js, Express 5
- MongoDB Atlas with Mongoose 9
- Authentication with JWT (jsonwebtoken) and hashed passwords (bcryptjs)
- Photo uploads to Cloudinary (cloudinary 2, multer, multer-storage-cloudinary)
- cors (only my frontend can call the API) and morgan (logs every request in the terminal)
- Deployed on Vercel

Note: `.npmrc` has `legacy-peer-deps=true`. multer-storage-cloudinary still lists cloudinary 1 as its peer, but cloudinary 1 has a known security issue, so I use cloudinary 2.

## How it works

1. `server.js` creates the Express app.
2. `config/` sets up CORS (the live app and `localhost:5173`), morgan and the JSON body parser.
3. `db/` connects to MongoDB Atlas. On Vercel the server can sleep between requests, so it checks the connection on every request and only connects when it is not connected yet.
4. `routes/index.routes.js` puts every route under `/api`: auth, places, reviews and upload.
5. `middlewares/auth.middlewares.js` has `verifyToken`: it reads the `Authorization: Bearer <token>` header, checks the token and saves the user (`_id`, `email`, `username`) in `req.payload`. Private routes use it.
6. `middlewares/cloudinary.config.js` sends uploaded photos to the `wanderspot` folder in Cloudinary (jpg, jpeg, png, webp).
7. `errors/` has the centralized error handling: a 404 for routes that don't exist, and a 500 for any error passed with `next(error)`.

**Login flow:** on signup the password is checked (6 to 20 characters, one uppercase, one lowercase, one number) and hashed with bcrypt (12 salt rounds). On login bcrypt compares the password with the hash, and if it matches the server signs a JWT token with the user's id, email and username. The frontend sends that token with every private request.

## Models

**User**
- `username`: text, required, unique, 3 to 20 characters
- `email`: text, required, unique, lowercase, valid email format
- `password`: text, required, stored hashed

**Place**
- `name`: text, required, 3 to 60 characters
- `description`: text, optional, max 1000 characters
- `latitude` (-90 to 90) and `longitude` (-180 to 180): numbers, required
- `type`: one of beach, lake, river, campsite, overnight parking, nature spot, viewpoint
- `features`: list from 14 options: dog friendly, nudist, overnight allowed, drinking water, toilets, showers, shade, free, electricity, grey water dump, black water dump, good phone signal, wifi, supermarket nearby
- `visited`: boolean, "been there" or "want to go"
- `images`: list of Cloudinary photo links, max 10
- `createdBy`: the user who added it (taken from the token, never from the form)

**Review**
- `rating`: whole number from 1 to 5
- `comment`: text, required, 3 to 500 characters
- `author`: the user who wrote it (from the token)
- `place`: the place it belongs to (from the URL)
- One review per user per place

All models have timestamps.

**Relationships:** Place to User (createdBy), Review to User (author), Review to Place (place).

## Routes

All routes start with `/api`. Private routes need the header `Authorization: Bearer <token>`.

| Method | URL | Body / query | Access | Description |
|---|---|---|---|---|
| POST | /auth/signup | username, email, password | Public | Creates a user |
| POST | /auth/login | email, password | Public | Returns a JWT token |
| GET | /auth/verify | | Private | Checks the token, returns the user |
| GET | /places | query: type, features, visited, search | Public | All places (with filters), each with `averageRating` and `reviewCount` |
| GET | /places/mine | | Private | The places of the logged in user |
| GET | /places/:placeId | | Public | One place, with the username of who added it |
| POST | /places | name, description, latitude, longitude, type, features, visited, images | Private | Creates a place |
| PUT | /places/:placeId | same as POST | Owner only | Edits a place. Photos removed in the edit are also deleted from Cloudinary |
| DELETE | /places/:placeId | | Owner only | Deletes a place, its reviews and its photos in Cloudinary |
| GET | /places/:placeId/reviews | | Public | The reviews of a place |
| POST | /places/:placeId/reviews | rating, comment | Private | Writes a review (one per user per place) |
| PUT | /reviews/:reviewId | rating, comment | Author only | Edits a review |
| DELETE | /reviews/:reviewId | | Author only | Deletes a review |
| POST | /upload | form-data field `image` | Private | Uploads one photo to Cloudinary, returns `{ imageUrl }` |

**Status codes:** 200 ok, 201 created, 400 something the user can fix (validation, email or username taken, already reviewed, invalid id), 401 no or invalid token, 403 not the owner, 404 not found, 500 server error.

The average rating is not saved in the database: it is calculated from the reviews every time the list is sent.

## Tests

Every route was tested with Postman: 66 requests and 116 checks, including the error cases (missing fields, wrong ids, no token, not the owner, review twice). All 116 checks pass, both on localhost and on the live API.

## Run it locally

1. Clone the repo and install the packages:
   ```
   npm install
   ```
2. Create a `.env` file from `.env.example` and fill in the values:

   | Variable | What it is for |
   |---|---|
   | `PORT` | The port of the local server, for example 5005 |
   | `ORIGIN` | The URL of the frontend that is allowed to call the API (CORS) |
   | `MONGODB_URI` | The connection string of the MongoDB Atlas database |
   | `TOKEN_SECRET` | A long random text used to sign the login tokens |
   | `CLOUDINARY_NAME` | Cloud name from the Cloudinary dashboard |
   | `CLOUDINARY_KEY` | API key from the Cloudinary dashboard |
   | `CLOUDINARY_SECRET` | API secret from the Cloudinary dashboard (never share it) |

3. Start the server (it restarts when a file changes):
   ```
   npm run dev
   ```

## Extra: photo cleanup script

Photos are uploaded as soon as they are chosen in the form. If a form is never saved, its photos stay in Cloudinary. This script lists the photos that no place uses, and deletes them with `--delete`:

```
node --env-file=.env scripts/cleanupPhotos.js
node --env-file=.env scripts/cleanupPhotos.js --delete
```

Guiding and learning

https://www.w3schools.com/js/
https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide
Ironhack guides, materials, and teachers.

AI use:

Claude: for debugging, concepts explanation, guiding through some logics. 


## Author

Gregory Manzano ([ManzanoTony](https://github.com/ManzanoTony)), Ironhack Full Stack Web Development bootcamp, 2026.
