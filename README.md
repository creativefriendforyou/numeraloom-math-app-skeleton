# Numeraloom Math App Skeleton

A simple Next.js skeleton for the Numeraloom math education app.

## What it does
- Home screen with multiplication tables **2 through 10**
- One tap into each table's learning module
- **Lesson** button shown but disabled for now
- **Quiz** flow live now
- Large keypad for kid-friendly answer entry
- Browser-local progress tracking to highlight weak multiplication facts
- Quiz factors limited to **1 through 10**

## Run locally

```bash
npm install
npm run dev
```

Open: `http://localhost:51009/`

## Build check

```bash
npm run build
```

## App structure
- `src/app/page.tsx` — home screen with table cards
- `src/app/numbers/[table]/page.tsx` — quiz module for a selected number
- `src/lib/math-progress.ts` — local progress tracking and next-question selection
- `src/app/api/healthz/route.ts` — lightweight health endpoint

## Current tracking model
Progress is stored in `localStorage` under `numeraloom-math-progress-v1`.

For each multiplication fact, the app tracks:
- attempts
- correct answers
- average response time
- best response time
- last response time

## Next good improvements
- Add real lesson content before the quiz
- Separate input mode for missing factor vs missing product
- Add teacher/parent summary across devices
- Persist progress server-side instead of only in the browser
- Add Numeraloom visuals, animation, and character voice
