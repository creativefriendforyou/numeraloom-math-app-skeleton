# APP-INTERFACE

## App
- **Name:** Numeraloom Math App Skeleton
- **ID:** numeraloom-math-app-skeleton
- **Type:** web-app
- **Path:** `/Users/dave/.openclaw/workspace/projects/Numeraloom/apps/numeraloom-math-app-skeleton`

## Purpose
A bare-bones Numeraloom multiplication practice app for kids. It provides a home screen for tables 2 through 10, a disabled lesson state, and a live quiz flow with keypad entry and lightweight struggle tracking.

## Run
```bash
npm install
npm run dev
```

- Local URL: `http://localhost:51009/`
- HTTPS preview URL: `https://davegodoit.tail65962b.ts.net/51009/`

## Health
- `GET http://localhost:51009/api/healthz`

## Main flow
1. Open the home screen and pick a table from 2 to 10.
2. Enter the learning module for that number.
3. Leave **Lesson soon** disabled for now.
4. Use the keypad to answer multiplication prompts for that table.
5. Review the per-factor progress list to spot slow or inaccurate facts.

## Notes
- Progress is currently stored in browser `localStorage`, so it is device-local.
- Facts are weighted so weaker or unseen factors appear more often.
- Quiz facts currently run from `×1` through `×10` only.
- This is intentionally a skeleton app with no animation or character graphics yet.
