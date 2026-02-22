# VibeCode AI

## Overview
AI-powered coding mentor for beginners in Africa. The AI teaches coding step by step like a real instructor through interactive guided lessons.

## Tech Stack
- **Frontend:** React + Tailwind CSS + Shadcn UI
- **Backend:** Node.js + Express
- **Database:** PostgreSQL (Drizzle ORM)
- **AI:** OpenAI via Replit AI Integrations (gpt-5-mini)

## Architecture
- `shared/schema.ts` - Database schema (sessions table with conversation history)
- `server/routes.ts` - API routes (POST /api/sessions, POST /api/sessions/:id/generate-lesson, POST /api/sessions/:id/review-code)
- `server/storage.ts` - Database storage layer
- `server/db.ts` - PostgreSQL connection
- `client/src/pages/home.tsx` - Landing page with learning path selection
- `client/src/pages/lesson.tsx` - Chat-style lesson interface with code editor

## Learning Flow
1. User selects a learning path (Web Development, Python, Blockchain)
2. Session created with system prompt and learning path context
3. AI teaches step by step with SSE streaming responses
4. User writes code in editor and submits for review
5. AI reviews code and provides feedback
6. Conversation history persisted in PostgreSQL

## Key Features
- Dark theme with blue/purple accents
- SSE streaming for AI responses
- Step-by-step lesson sidebar
- Code editor with syntax highlighting area
- Session-based conversation persistence

## Running
- Workflow: `npm run dev` starts Express server on port 5000
- Database: PostgreSQL via DATABASE_URL
