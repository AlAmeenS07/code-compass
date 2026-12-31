# CodeCompass

Ask questions about a Git repository and get answers with checked citations, such as `[src/app.ts:L10-L48]`.

![Repositories page](docs/screenshots/repositories.png)

## Setup

You need Docker, [Ollama](https://ollama.com) and a [Gemini API key](https://aistudio.google.com/apikey).

1. Copy `.env.example` to `.env` and set `GEMINI_API_KEY`.
2. Run `ollama pull nomic-embed-text`.
3. Run `docker compose up` and open http://localhost:8080.

Without Ollama on your computer, skip step 2 and run `docker compose --profile ollama up` (not tested yet).

**Development** (Node.js 20 or newer):

```bash
npm install
docker compose up -d mongodb
npm run build -w @codecompass/shared
npm run dev -w @codecompass/server   # http://localhost:4000
npm run dev -w @codecompass/client   # http://localhost:5173, in a second terminal
npm test
```

## Architecture

- **`packages/client`**: React app with the repositories and chat pages.
- **`packages/server`**: Express API, indexing, search and agent.
- **`packages/shared`**: request and response types with zod.
- **`eval`**: evaluation questions, script and results.

How it works:

1. **Index:** clone the repository, cut the code into functions and classes with ts-morph, create embeddings with Ollama and save them in MongoDB. Sync updates only changed files.
2. **Search:** combine vector and BM25 search with Reciprocal Rank Fusion. Re-ranking is optional (`RERANK=true`).
3. **Answer:** a Gemini agent uses `search_code`, `get_symbol`, `find_references`, `read_file` and `git_history`, for at most 6 rounds.
4. **Check:** citations that do not match lines the agent saw are removed.

## API

```bash
API=http://localhost:8080/api/v1

curl http://localhost:8080/api/health
curl $API/repos
curl -X POST $API/repos -H "Content-Type: application/json" \
  -d '{"url":"https://github.com/sindresorhus/yocto-queue"}'
curl $API/jobs/JOB_ID
curl -X POST $API/repos/REPO_ID/sync
curl "$API/repos/REPO_ID/files?path=index.js"
curl -N -X POST $API/ask -H "Content-Type: application/json" \
  -d '{"repoId":"REPO_ID","question":"How does the queue remove an item?","stream":true}'
curl -X DELETE $API/repos/REPO_ID
```

Routes are under `/api/v1`, so the API can change later without breaking clients. Sync counts are in the job's `result`.

## Evaluation

`npm run eval` asks [20 questions](eval/questions.yaml) about Immer 10.1.1 in three configurations.

**Only 5 of 60 answers are done**, because the free Gemini plan allows 15 requests per minute. This is too few to compare the configurations. Running the command again continues from there.

| Configuration | Answered | Hit@5 | Valid citations | Answers passed | Avg latency | Avg tool calls |
| --- | --- | --- | --- | --- | --- | --- |
| naive | 2/20 | 0% | 100% | 100% | 17.4 s | 5.0 |
| ast | 2/20 | 0% | 100% | 100% | 17.9 s | 5.5 |
| ast-hybrid-rerank | 1/20 | 0% | 100% | 100% | 33.1 s | 4.0 |

## Design decisions

- **Chunks by function:** each piece of code stays complete.
- **MongoDB for everything:** vector search, word search and app data in one database.
- **Hybrid search:** vectors find similar meaning, BM25 finds exact names.
- **Own agent loop:** full control of rounds, timeout and citation checks.
- **Ollama for embeddings, Gemini for answers:** both free to start. The chat model can be changed in `.env`.

## Known limits

- The full evaluation and the `/testdata` sample repository are not done.
- References are matched by name only.
- Chat history is not saved, and there is no login. Run it only on your own computer.
