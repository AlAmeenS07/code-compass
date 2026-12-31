# CodeCompass

Ask questions about a Git repository and get answers with checked links to the exact lines of code.

CodeCompass clones a repository, cuts its code into functions and classes, and saves them in MongoDB.
An AI agent then searches the code, reads files and Git history, and writes an answer.
Every citation, such as `[src/app.ts:L10-L48]`, is checked against the lines the agent really saw.

![Repositories page](docs/screenshots/repositories.png)

## Setup with Docker

You need Docker, a [Gemini API key](https://aistudio.google.com/apikey) and [Ollama](https://ollama.com).

1. Copy `.env.example` to `.env` and set `GEMINI_API_KEY`.
2. Download the embedding model: `ollama pull nomic-embed-text`
3. Start the app: `docker compose up`
4. Open http://localhost:8080

**No Ollama on your computer?** Skip step 2 and use `docker compose --profile ollama up`.
It runs Ollama in Docker and downloads the model. This option has not been tested yet.

**Linux:** a local Ollama must accept connections from Docker. Start it with `OLLAMA_HOST=0.0.0.0`.

## Setup for development

You need Node.js 20 or newer, and steps 1 and 2 from above.

```bash
npm install
docker compose up -d mongodb
npm run build -w @codecompass/shared
npm run dev -w @codecompass/server   # http://localhost:4000
npm run dev -w @codecompass/client   # http://localhost:5173, in a second terminal
```

| Command | What it does |
|---|---|
| `npm test` | Runs all tests |
| `npm run check` | Checks code style and common mistakes |
| `npm run eval` | Runs the evaluation |

All settings are explained in [.env.example](.env.example) and checked when the server starts.

## Architecture

```mermaid
flowchart LR
  Browser --> Client["React app (nginx)"]
  Client -->|/api| Server[Express server]
  Server --> MongoDB[(MongoDB)]
  Server --> Ollama["Ollama: embeddings"]
  Server --> Gemini["Gemini: agent and re-ranking"]
  Server --> Git[Cloned repositories]
```

| Folder | What is in it |
|---|---|
| `packages/shared` | Request and response types with zod, used by the server and the client |
| `packages/server` | API, indexing, search and agent |
| `packages/client` | React pages: repositories and chat |
| `eval` | Evaluation questions, script and results |

**Indexing** runs as a background job:

1. Clone the repository with Git.
2. Cut each `.ts`, `.tsx`, `.js` and `.jsx` file into functions, classes, methods and types with ts-morph.
   Markdown files and `package.json` are cut with a LangChain text splitter.
3. Add a header to each piece, such as `// file src/tree.ts | class Tree | method addRoute`.
4. Turn each piece into an embedding with Ollama and save it in MongoDB.

**Sync** compares the Git fingerprint of each file and indexes only the files that changed.

**Answering a question:**

1. The agent chooses tools, for at most 6 rounds and 60 seconds.
2. `search_code` searches by meaning (vector) and by words (BM25), and merges both lists with
   Reciprocal Rank Fusion. With `RERANK=true`, the model picks the best 5 of 20 results.
3. The answer is streamed to the browser.
4. Citations that do not match lines the agent saw are removed.

| Tool | What it does |
|---|---|
| `search_code` | Searches the code, with optional filters for path, kind and module |
| `get_symbol` | Finds the exact definition of a name |
| `find_references` | Finds where a name is used |
| `read_file` | Reads exact lines of a file |
| `git_history` | Shows recent commits of a file or symbol |

## API

The examples use the Docker address. In development, use `http://localhost:4000`.
All routes are under `/api/v1`, except the health check, so that a later version can change them safely.

```bash
# Health check
curl http://localhost:8080/api/health

# Add a repository. Send "url", or "path" for a local folder (development only).
curl -X POST http://localhost:8080/api/v1/repos \
  -H "Content-Type: application/json" \
  -d '{"url":"https://github.com/sindresorhus/yocto-queue"}'
# {"repoId":"...","jobId":"..."}

# Follow a job
curl http://localhost:8080/api/v1/jobs/JOB_ID

# List repositories
curl http://localhost:8080/api/v1/repos

# Index only the changed files
curl -X POST http://localhost:8080/api/v1/repos/REPO_ID/sync

# Read one indexed file
curl "http://localhost:8080/api/v1/repos/REPO_ID/files?path=index.js"

# Ask a question
curl -X POST http://localhost:8080/api/v1/ask \
  -H "Content-Type: application/json" \
  -d '{"repoId":"REPO_ID","question":"How does the queue remove an item?"}'

# Ask and stream the answer (SSE)
curl -N -X POST http://localhost:8080/api/v1/ask \
  -H "Content-Type: application/json" \
  -d '{"repoId":"REPO_ID","question":"How does the queue remove an item?","stream":true}'

# Delete a repository and its index
curl -X DELETE http://localhost:8080/api/v1/repos/REPO_ID
```

Sync runs as a job, so its counts (`added`, `updated`, `deleted`, `skipped`) are in the `result` of the job.

## Evaluation

[eval/questions.yaml](eval/questions.yaml) has 20 questions about
[Immer 10.1.1](https://github.com/immerjs/immer/tree/v10.1.1), at a fixed commit.
`npm run eval` asks them in three configurations and uses its own database.

**The run is not finished: 5 of 60 answers.** The free Gemini plan allows 15 requests per minute,
and one answer needs several. These numbers are too few to compare the configurations.

| Configuration | Answered | Hit@5 | Valid citations | Answers passed | Avg latency | Avg tool calls |
| --- | --- | --- | --- | --- | --- | --- |
| naive | 2/20 | 0% | 100% | 100% | 17.4 s | 5.0 |
| ast | 2/20 | 0% | 100% | 100% | 17.9 s | 5.5 |
| ast-hybrid-rerank | 1/20 | 0% | 100% | 100% | 33.1 s | 4.0 |

- **Hit@5:** an expected file is in the first 5 search results.
- **Valid citations:** share of the written citations that match lines the agent saw.
- **Answers passed:** the answer cites an expected file and names an expected symbol.

Every answer is saved in [eval/results.json](eval/results.json), so `npm run eval` continues where it stopped.

## Design decisions

| Decision | Why |
|---|---|
| Cut code by function | A piece is always complete, so the search and the model see whole ideas |
| MongoDB for everything | Vector search, word search and normal data in one database |
| Search by meaning and words | Meaning finds similar ideas, words find exact names |
| Merge by rank, not by score | The two searches use different score scales |
| Own agent loop | Full control of the round limit, the timeout and the lines used to check citations |
| Ollama for embeddings | Free, and works for many pieces without a request limit |
| Gemini for answers | Free plan and good tool use. `CHAT_PROVIDER=ollama` switches to a local model |
| Interfaces for each part | Chunkers, searches and tools can be replaced. The evaluation uses this |

## Known limits

- The full evaluation run and a `/testdata` sample repository are not done.
- A checked citation proves that the model saw those lines, not that they prove the sentence.
- References are found by name only, so two functions with the same name are mixed.
- Functions assigned to an object, such as `app.use = function () {}`, are not found by name.
- Without re-ranking, documents can come before code in the search results.
- A job that is running when the server stops is marked as failed and must be started again.
- Chat history is not saved.
- There is no login, and `path` can index any local Git repository the server can read. Run it only on your own computer.
- In Docker, all users share the limit of 10 questions per minute.
