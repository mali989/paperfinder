# ResearchLens — AI-Powered Research Paper Finder

> Discover high-impact Computer Science papers, identify research gaps, and explore future directions — powered by Claude AI + Semantic Scholar + OpenAlex.

---

## Features

- **AI Query Generation** — Claude translates your skills and interests into optimised academic search queries
- **Multi-Source Search** — Fetches papers concurrently from Semantic Scholar and OpenAlex (both free, no key required)
- **Research Gap Detection** — Claude AI scans abstracts to highlight future work, limitations, and open problems
- **Rich Filtering** — Filter by domain, year range, publication type (journal/conference), and result count
- **Citation Metrics** — Papers sorted by citation count for immediate quality signal
- **Quick Domain Chips** — One-click selection of popular CS research domains

---

## Tech Stack

| Layer       | Technology                              |
|-------------|----------------------------------------|
| Frontend    | React 18 + Vite (JSX, no TypeScript)  |
| Backend     | FastAPI + Python 3.11                  |
| AI          | Anthropic Claude (claude-sonnet-4)    |
| Paper APIs  | Semantic Scholar Graph API (free)      |
|             | OpenAlex API (free, open)              |
| Container   | Docker + Docker Compose                |

---

## Prerequisites

- **Node.js** ≥ 18
- **Python** ≥ 3.11
- **Anthropic API Key** — get one at https://console.anthropic.com
- **Docker** (optional, for containerised deployment)

---

## Quick Start (Local Development)

### 1. Clone and configure

```bash
git clone <your-repo>
cd research-finder
cp .env.example .env
# Edit .env and set ANTHROPIC_API_KEY=your_key_here
```

### 2. Start the Backend

```bash
cd backend
pip install -r requirements.txt
export ANTHROPIC_API_KEY=your_key_here   # or set in .env and use python-dotenv
uvicorn main:app --reload --port 8000
```

The API will be available at http://localhost:8000  
Swagger docs at http://localhost:8000/docs

### 3. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

The app will be available at http://localhost:3000  
(API calls are proxied to the backend via Vite dev server)

---

## Docker Deployment

```bash
# 1. Set your API key
cp .env.example .env
echo "ANTHROPIC_API_KEY=your_key_here" > .env

# 2. Build and start all services
docker compose up --build

# App:     http://localhost:3000
# API:     http://localhost:8000
# API docs: http://localhost:8000/docs
```

---

## API Reference

### `POST /api/search`

Search for research papers.

**Request body:**

```json
{
  "domain": "Machine Learning",
  "skills": "Python, PyTorch",
  "keywords": "transformer attention",
  "year_from": 2020,
  "year_to": 2025,
  "publication_type": "all",
  "max_results": 10
}
```

**`publication_type`** values: `"all"`, `"journal"`, `"conference"`

**Response:**

```json
{
  "query_used": "transformer self-attention machine learning efficiency",
  "total_found": 10,
  "search_duration_ms": 3214,
  "papers": [
    {
      "paper_id": "...",
      "title": "...",
      "abstract": "...",
      "authors": [{ "name": "Jane Doe", "affiliation": "MIT" }],
      "year": 2023,
      "venue": "NeurIPS",
      "citation_count": 450,
      "url": "https://...",
      "doi": "10.xxxx/...",
      "fields_of_study": ["Machine Learning", "Natural Language Processing"],
      "publication_type": "conference",
      "research_gaps": [
        {
          "snippet": "Future work should explore...",
          "category": "future_work"
        }
      ]
    }
  ]
}
```

### `GET /api/domains`

Returns a list of suggested research domains.

### `GET /health`

Health check endpoint.

---

## Project Structure

```
research-finder/
├── backend/
│   ├── main.py            # FastAPI application (all backend logic)
│   ├── requirements.txt   # Python dependencies
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── main.jsx       # React entry point
│   │   ├── App.jsx        # Main application shell
│   │   ├── SearchForm.jsx # Search input & filters
│   │   ├── PaperCard.jsx  # Individual paper display
│   │   ├── api.js         # Axios API service
│   │   └── index.css      # Global design system
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   ├── Dockerfile
│   └── nginx.conf
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Environment Variables

| Variable          | Required | Description                      |
|-------------------|----------|----------------------------------|
| `ANTHROPIC_API_KEY` | Yes    | Anthropic API key for Claude AI  |

No other API keys are needed — Semantic Scholar and OpenAlex are both free public APIs.

---

## Notes on Paper Quality

- Papers are fetched from **Semantic Scholar** and **OpenAlex**, which index millions of peer-reviewed papers including those from IEEE, ACM, Springer, Elsevier, and arXiv.
- Results are sorted by **citation count** as a proxy for impact/quality.
- The app does not limit to Q1/A* exclusively (those databases require paid API access), but the high-citation filter naturally surfaces high-quality work.
- For guaranteed Q1/A* filtering, integrate the **Web of Science API** or **Scimago** dataset and cross-reference venue names.

---

## License

MIT
## Test Line added just for demostration