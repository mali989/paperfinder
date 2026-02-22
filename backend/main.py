"""
Research Paper Finder - FastAPI Backend
Integrates with Semantic Scholar, arXiv, CrossRef, and OpenAlex APIs (all free, no key required)
Uses Anthropic Claude for AI-driven gap identification and query generation
"""

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List
import httpx
import asyncio
import os
import json
import re
from datetime import datetime
import anthropic

app = FastAPI(
    title="Research Paper Finder API",
    description="AI-powered research paper discovery with gap identification",
    version="1.0.0"
)

# CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Pydantic Models ────────────────────────────────────────────────────────────

class SearchRequest(BaseModel):
    domain: str = Field(..., description="Research domain, e.g. 'Machine Learning'")
    skills: Optional[str] = Field(None, description="User skills, e.g. 'Python, TensorFlow'")
    keywords: Optional[str] = Field(None, description="Specific keywords")
    year_from: Optional[int] = Field(2020, description="Start year filter")
    year_to: Optional[int] = Field(None, description="End year filter")
    publication_type: Optional[str] = Field("all", description="'journal', 'conference', or 'all'")
    max_results: Optional[int] = Field(10, ge=1, le=25)

class Author(BaseModel):
    name: str
    affiliation: Optional[str] = None

class ResearchGap(BaseModel):
    snippet: str
    category: str  # "future_work" | "limitation" | "open_problem"

class Paper(BaseModel):
    paper_id: str
    title: str
    abstract: str
    authors: List[Author]
    year: int
    venue: Optional[str] = None
    citation_count: Optional[int] = None
    url: str
    doi: Optional[str] = None
    fields_of_study: Optional[List[str]] = None
    research_gaps: Optional[List[ResearchGap]] = None
    relevance_score: Optional[float] = None
    publication_type: Optional[str] = None  # journal / conference

class SearchResponse(BaseModel):
    query_used: str
    total_found: int
    papers: List[Paper]
    search_duration_ms: int

# ─── Anthropic Client ───────────────────────────────────────────────────────────

def get_anthropic_client():
    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="ANTHROPIC_API_KEY environment variable not set"
        )
    return anthropic.Anthropic(api_key=api_key)

# ─── AI Query Generation ────────────────────────────────────────────────────────

async def generate_search_query(request: SearchRequest) -> str:
    """Use Claude to generate an optimised search query from user input."""
    client = get_anthropic_client()

    prompt = f"""You are an expert academic research assistant. Generate a concise, effective search query
to find the most relevant computer science research papers based on the user's input.

User Input:
- Domain: {request.domain}
- Skills/Technologies: {request.skills or "Not specified"}
- Keywords: {request.keywords or "Not specified"}
- Publication type preference: {request.publication_type}
- Year range: {request.year_from} to {request.year_to or datetime.now().year}

Requirements:
1. Create a single focused search query (5-15 words)
2. Include the most important technical terms
3. Bias toward recent, high-impact work
4. Return ONLY the query string, nothing else."""

    message = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=100,
        messages=[{"role": "user", "content": prompt}]
    )
    query = message.content[0].text.strip().strip('"').strip("'")
    return query

# ─── Research Gap Identification ────────────────────────────────────────────────

async def identify_research_gaps(title: str, abstract: str) -> List[ResearchGap]:
    """Use Claude to identify research gaps in a paper's abstract."""
    if not abstract or len(abstract) < 100:
        return []

    client = get_anthropic_client()

    prompt = f"""Analyze this computer science research paper and identify any research gaps, limitations, 
open problems, or future work directions mentioned.

Paper Title: {title}

Abstract:
{abstract}

Return a JSON array of objects. Each object must have:
- "snippet": a brief quote or paraphrase (max 30 words) of the gap/limitation/future direction
- "category": one of "future_work", "limitation", or "open_problem"

Return at most 3 items. If no gaps are found, return an empty array [].
Return ONLY valid JSON, no markdown, no explanation."""

    try:
        message = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=400,
            messages=[{"role": "user", "content": prompt}]
        )
        raw = message.content[0].text.strip()
        # Strip markdown code fences if present
        raw = re.sub(r"```json|```", "", raw).strip()
        gaps_data = json.loads(raw)
        if not isinstance(gaps_data, list):
            return []
        return [ResearchGap(**g) for g in gaps_data if "snippet" in g and "category" in g]
    except Exception:
        return []

# ─── Semantic Scholar API ───────────────────────────────────────────────────────

SEMANTIC_SCHOLAR_BASE = "https://api.semanticscholar.org/graph/v1"

async def search_semantic_scholar(query: str, request: SearchRequest) -> List[dict]:
    """Fetch papers from Semantic Scholar (free, no key required for basic use)."""
    params = {
        "query": query,
        "limit": min(request.max_results * 2, 50),  # fetch more, filter after
        "fields": (
            "paperId,title,abstract,authors,year,venue,citationCount,"
            "externalIds,fieldsOfStudy,publicationTypes,openAccessPdf,url"
        ),
    }
    if request.year_from:
        params["year"] = f"{request.year_from}-"

    async with httpx.AsyncClient(timeout=20.0) as client:
        try:
            resp = await client.get(f"{SEMANTIC_SCHOLAR_BASE}/paper/search", params=params)
            resp.raise_for_status()
            data = resp.json()
            return data.get("data", [])
        except Exception as e:
            print(f"Semantic Scholar error: {e}")
            return []

# ─── OpenAlex API (fallback / supplement) ───────────────────────────────────────

OPENALEX_BASE = "https://api.openalex.org"

async def search_openalex(query: str, request: SearchRequest) -> List[dict]:
    """Fetch papers from OpenAlex (fully open, no API key needed)."""
    params = {
        "search": query,
        "per_page": min(request.max_results * 2, 50),
        "sort": "cited_by_count:desc",
        "filter": f"publication_year:>{(request.year_from or 2019) - 1}",
        "select": "id,title,abstract_inverted_index,authorships,publication_year,primary_location,cited_by_count,doi,type,concepts",
    }

    async with httpx.AsyncClient(timeout=20.0) as client:
        try:
            resp = await client.get(f"{OPENALEX_BASE}/works", params=params)
            resp.raise_for_status()
            data = resp.json()
            return data.get("results", [])
        except Exception as e:
            print(f"OpenAlex error: {e}")
            return []

# ─── Data Normalisation ─────────────────────────────────────────────────────────

def reconstruct_abstract(inverted_index: dict) -> str:
    """Reconstruct abstract from OpenAlex inverted index format."""
    if not inverted_index:
        return ""
    positions = []
    for word, pos_list in inverted_index.items():
        for pos in pos_list:
            positions.append((pos, word))
    positions.sort(key=lambda x: x[0])
    return " ".join(w for _, w in positions)

def normalise_semantic_scholar(raw: dict) -> Optional[Paper]:
    """Convert Semantic Scholar response to Paper model."""
    try:
        title = raw.get("title", "").strip()
        abstract = raw.get("abstract", "") or ""
        if not title or not abstract:
            return None

        authors = []
        for a in (raw.get("authors") or []):
            authors.append(Author(name=a.get("name", "Unknown"), affiliation=None))
        if not authors:
            authors = [Author(name="Unknown")]

        year = raw.get("year") or 0
        venue = raw.get("venue", "") or ""
        doi = (raw.get("externalIds") or {}).get("DOI")

        # Determine URL: prefer open-access PDF, else DOI, else S2 page
        pdf_info = raw.get("openAccessPdf") or {}
        if pdf_info.get("url"):
            url = pdf_info["url"]
        elif doi:
            url = f"https://doi.org/{doi}"
        else:
            url = f"https://www.semanticscholar.org/paper/{raw.get('paperId', '')}"

        pub_types = raw.get("publicationTypes") or []
        if any("JournalArticle" in pt for pt in pub_types):
            pub_type = "journal"
        elif any("Conference" in pt for pt in pub_types):
            pub_type = "conference"
        else:
            pub_type = "other"

        return Paper(
            paper_id=raw.get("paperId", ""),
            title=title,
            abstract=abstract,
            authors=authors,
            year=year,
            venue=venue,
            citation_count=raw.get("citationCount"),
            url=url,
            doi=doi,
            fields_of_study=raw.get("fieldsOfStudy"),
            publication_type=pub_type,
        )
    except Exception as e:
        print(f"Normalisation error (S2): {e}")
        return None

def normalise_openalex(raw: dict) -> Optional[Paper]:
    """Convert OpenAlex response to Paper model."""
    try:
        title = raw.get("title", "").strip()
        abstract = reconstruct_abstract(raw.get("abstract_inverted_index"))
        if not title:
            return None

        authors = []
        for a in (raw.get("authorships") or []):
            name = (a.get("author") or {}).get("display_name", "Unknown")
            institutions = a.get("institutions") or []
            affil = institutions[0].get("display_name") if institutions else None
            authors.append(Author(name=name, affiliation=affil))
        if not authors:
            authors = [Author(name="Unknown")]

        year = raw.get("publication_year") or 0
        location = raw.get("primary_location") or {}
        venue = ((location.get("source") or {}).get("display_name") or "")
        doi = raw.get("doi", "").replace("https://doi.org/", "") if raw.get("doi") else None

        url = raw.get("doi") or raw.get("id") or ""

        work_type = raw.get("type", "")
        if work_type == "journal-article":
            pub_type = "journal"
        elif work_type == "proceedings-article":
            pub_type = "conference"
        else:
            pub_type = "other"

        concepts = [c.get("display_name") for c in (raw.get("concepts") or []) if c.get("level", 0) <= 2]

        paper_id = raw.get("id", "").split("/")[-1]

        return Paper(
            paper_id=paper_id,
            title=title,
            abstract=abstract,
            authors=authors,
            year=year,
            venue=venue,
            citation_count=raw.get("cited_by_count"),
            url=url,
            doi=doi,
            fields_of_study=concepts[:5] if concepts else None,
            publication_type=pub_type,
        )
    except Exception as e:
        print(f"Normalisation error (OA): {e}")
        return None

def deduplicate_papers(papers: List[Paper]) -> List[Paper]:
    """Remove duplicate papers by title similarity."""
    seen_titles = set()
    unique = []
    for p in papers:
        normalised = re.sub(r'\W+', '', p.title.lower())[:50]
        if normalised not in seen_titles:
            seen_titles.add(normalised)
            unique.append(p)
    return unique

# ─── API Endpoints ──────────────────────────────────────────────────────────────

@app.get("/health")
async def health_check():
    return {"status": "ok", "timestamp": datetime.utcnow().isoformat()}

@app.post("/api/search", response_model=SearchResponse)
async def search_papers(request: SearchRequest):
    """Main endpoint: search for research papers using AI-generated queries."""
    start_time = datetime.now()

    # 1. Generate optimised search query with Claude
    try:
        search_query = await generate_search_query(request)
    except Exception as e:
        # Fall back to a basic query if Claude fails
        parts = [request.domain]
        if request.keywords:
            parts.append(request.keywords)
        search_query = " ".join(parts)

    # 2. Fetch papers from both APIs concurrently
    s2_raw, oa_raw = await asyncio.gather(
        search_semantic_scholar(search_query, request),
        search_openalex(search_query, request),
        return_exceptions=True
    )

    if isinstance(s2_raw, Exception):
        s2_raw = []
    if isinstance(oa_raw, Exception):
        oa_raw = []

    # 3. Normalise results
    papers: List[Paper] = []
    for raw in s2_raw:
        p = normalise_semantic_scholar(raw)
        if p:
            papers.append(p)

    for raw in oa_raw:
        p = normalise_openalex(raw)
        if p:
            papers.append(p)

    # 4. Filter by year
    year_to = request.year_to or datetime.now().year
    papers = [p for p in papers if p.year and request.year_from <= p.year <= year_to]

    # 5. Filter by publication type
    if request.publication_type and request.publication_type != "all":
        papers = [p for p in papers if p.publication_type == request.publication_type]

    # 6. Deduplicate
    papers = deduplicate_papers(papers)

    # 7. Sort by citation count (high-impact first)
    papers.sort(key=lambda p: (p.citation_count or 0), reverse=True)

    # 8. Take top N
    papers = papers[:request.max_results]

    # 9. AI gap identification (run concurrently for top papers)
    gap_tasks = [identify_research_gaps(p.title, p.abstract) for p in papers[:5]]
    gaps_results = await asyncio.gather(*gap_tasks, return_exceptions=True)

    for i, result in enumerate(gaps_results):
        if not isinstance(result, Exception):
            papers[i].research_gaps = result

    duration_ms = int((datetime.now() - start_time).total_seconds() * 1000)

    return SearchResponse(
        query_used=search_query,
        total_found=len(papers),
        papers=papers,
        search_duration_ms=duration_ms
    )

@app.get("/api/paper/{paper_id}/gaps")
async def get_paper_gaps(paper_id: str, abstract: str = Query(..., description="Paper abstract")):
    """Identify research gaps for a specific paper abstract."""
    gaps = await identify_research_gaps("", abstract)
    return {"paper_id": paper_id, "gaps": gaps}

@app.get("/api/domains")
async def list_domains():
    """Return suggested research domains."""
    return {
        "domains": [
            "Machine Learning",
            "Deep Learning",
            "Natural Language Processing",
            "Computer Vision",
            "Cybersecurity",
            "Distributed Systems",
            "Cloud Computing",
            "Blockchain",
            "Quantum Computing",
            "Bioinformatics",
            "Robotics",
            "Human-Computer Interaction",
            "Software Engineering",
            "Data Mining",
            "Computer Networks",
            "Graph Neural Networks",
            "Federated Learning",
            "Reinforcement Learning",
            "Edge Computing",
            "Privacy-Preserving ML",
        ]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
