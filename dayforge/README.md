# Dayforge — Daily Planner

A clean, dark-themed daily planner with a time-block calendar. Built with React + Vite.

**Features:**
- Hour-by-hour calendar grid (5 AM – midnight)
- Drag tasks to reschedule
- Resize task blocks to adjust duration
- Click any empty slot to pre-fill the start time
- 5 categories: Work, Personal, Health, Errand, Other
- Stats strip: tasks planned, completed, time blocked, free time
- Navigate between days
- All data saved to `localStorage` — no backend needed

## Local Development

```bash
npm install
npm run dev
```

## Deploy to Cloudflare Pages

1. Push repo to GitHub
2. Cloudflare Pages → Create project → Connect to Git → select repo
3. Build command: `npm run build` | Output dir: `dist`
4. Deploy — every push to `main` auto-deploys ✅
