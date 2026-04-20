# Hermes Shaders

A dockerized browser-based p5.js shader playground for the Hermes Agent Creative Hackathon.

This repo currently ships a static MVP:
- fullscreen procedural WebGL shader rendered with p5.js
- 12 exposed visual controls
- preset switching
- mock Hermes JSON-driven state updates in the UI
- containerized nginx runtime for deployment

Project layout:
- `SPEC.md`: product + agent spec
- `app/`: static frontend
- `Dockerfile`: nginx container image
- `docker-compose.yml`: local/prod deployment config

## Local run

```bash
docker build -t hermes-shaders .
docker run --rm -p 5091:80 hermes-shaders
```

Then open:
- http://localhost:5091

## Docker Compose

```bash
docker compose up -d --build
```

This publishes the app on host port `5091` by default.

## Public deployment target

The intended public hostname for this instance is:
- `fun.omarbenaidy.com`

## Connecting Hermes later

Replace the mock chat handler in `app/app.js` with:
- a POST to a Hermes bridge endpoint
- a response payload matching the `update_visual_state` contract in `SPEC.md`

## Notes

This scaffold intentionally keeps the runtime simple so the shader UI can evolve quickly during the hackathon.
