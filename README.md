# Insurance Policy Reader

**AI-powered insurance policy analyzer that explains your coverage in plain English.**

Upload any insurance policy PDF and get:
- A plain-English summary of your coverage
- Structured data extraction (deductibles, copays, exclusions, etc.)
- Interactive Q&A powered by RAG (Retrieval-Augmented Generation)

## Tech Stack (100% Free & Open Source)

| Layer | Technology |
|-------|-----------|
| **Backend** | Python + FastAPI + PostgreSQL |
| **Frontend** | Next.js 14 + React + TypeScript + Tailwind CSS |
| **LLM** | Groq API (FREE tier) — Llama 3.1 70B |
| **Vector DB** | ChromaDB (local, free) |
| **Embeddings** | sentence-transformers / all-MiniLM-L6-v2 (local, free) |
| **PDF Processing** | pdfplumber + PyPDF2 |

## Prerequisites

- **Python 3.11+**
- **Node.js 18+**
- **PostgreSQL** (or Docker)
- **Groq API Key** (free at [console.groq.com](https://console.groq.com))

## Quick Start

### 1. Start PostgreSQL

Using Docker (recommended):
```bash
docker-compose up -d
```

Or use an existing PostgreSQL instance and update the `DATABASE_URL` in `backend/.env`.

### 2. Set Up the Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and add your GROQ_API_KEY

# Start the server
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`. API docs at `http://localhost:8000/docs`.

### 3. Set Up the Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:3000`.

### 4. Get Your Free Groq API Key

1. Go to [console.groq.com](https://console.groq.com)
2. Sign up (free)
3. Create an API key
4. Add it to `backend/.env`:
   ```
   GROQ_API_KEY=gsk_your_key_here
   ```

## Project Structure

```
insurance-policy-reader/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app entry point
│   │   ├── config.py            # Configuration from environment
│   │   ├── database.py          # SQLAlchemy setup
│   │   ├── models.py            # ORM models (Policy table)
│   │   ├── schemas.py           # Pydantic request/response schemas
│   │   ├── api/
│   │   │   └── policies.py      # API endpoints + background processing
│   │   └── services/
│   │       ├── pdf_processor.py      # PDF text extraction
│   │       ├── groq_service.py       # Groq LLM integration
│   │       ├── embeddings_service.py # Local sentence-transformers
│   │       └── vector_store.py       # ChromaDB vector storage
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── app/                  # Next.js App Router pages
│   │   │   ├── page.tsx          # Landing page
│   │   │   ├── upload/page.tsx   # Upload page
│   │   │   ├── dashboard/page.tsx # Policy list
│   │   │   └── policy/[id]/page.tsx # Policy detail + AI chat
│   │   ├── components/           # React components
│   │   │   ├── PolicyUpload.tsx
│   │   │   ├── PolicySummary.tsx
│   │   │   ├── CoverageExplorer.tsx
│   │   │   ├── AskAI.tsx
│   │   │   ├── ProcessingStatus.tsx
│   │   │   └── Navbar.tsx
│   │   └── lib/
│   │       ├── api.ts            # API client (axios)
│   │       ├── types.ts          # TypeScript types
│   │       └── utils.ts          # Utility functions
│   ├── package.json
│   └── tailwind.config.ts
├── docker-compose.yml            # PostgreSQL for local dev
└── README.md
```

## How It Works

### Processing Pipeline

When you upload a PDF, the backend runs this pipeline in the background:

1. **Extract Text** — Uses pdfplumber (with PyPDF2 fallback) to extract all text
2. **Classify** — Groq/Llama identifies the policy type (Health, Auto, Home, etc.)
3. **Extract Data** — Structured extraction of deductibles, copays, coverage sections, exclusions
4. **Summarize** — Generates a plain-English summary with clear sections
5. **Embed & Index** — Chunks the text, generates embeddings with sentence-transformers, stores in ChromaDB

### RAG Q&A

When you ask a question:

1. Your question is embedded using sentence-transformers
2. ChromaDB finds the most relevant policy text chunks (cosine similarity)
3. Those chunks are sent to Groq/Llama as context
4. The LLM generates an answer based only on your policy's content

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/policies/upload` | Upload a PDF policy |
| `GET` | `/api/policies/` | List all policies |
| `GET` | `/api/policies/{id}` | Get policy details |
| `POST` | `/api/policies/{id}/ask` | Ask a question (RAG) |
| `DELETE` | `/api/policies/{id}` | Delete a policy |
| `GET` | `/api/health` | Health check |

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:password@localhost:5432/insurance_reader` |
| `GROQ_API_KEY` | Your Groq API key | Required |
| `UPLOAD_DIR` | PDF upload directory | `./uploads` |
| `CHROMA_PERSIST_DIR` | ChromaDB storage directory | `./data/chroma` |

## License

MIT — Free for personal and commercial use.
