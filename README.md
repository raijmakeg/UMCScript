# UMCScript

## Run with Docker

Start Docker Desktop (with Linux containers), then run:

```sh
docker compose up --build -d
```

Open http://localhost:3000. To use another host port, set `PORT` in a
local `.env` file, for example `PORT=8080`, before starting Compose.

The Dockerfile builds the React/Vite app using Node.js and serves the
static output with Nginx. The current app requires no API keys or runtime
environment variables. Local `.env` files are excluded from the image.

After changing the source, run the same command to rebuild and restart.
View logs or stop the app with:

```sh
docker compose logs -f web
docker compose down
```
