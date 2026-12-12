# Expense Tracker 💰

Know where every dollar goes — log spending in seconds, see totals by category and by month.

Try it live: https://rohan-rusho.github.io/expense-tracker/

## Features

- **Add expense** — name, amount, category (8 categories), and date. Invalid input is rejected with a clear message.
- **Totals by category** — every category gets a total and a bar scaled to your biggest category.
- **Monthly total** — this month's total sits at the top, next to your all-time total and expense count.
- **Delete entries** — remove any expense with the ✕ button, or clear everything at once (with confirmation).
- **Filter the list** — filter by month or by category to review what you spent.
- **Saved in localStorage** — your expenses survive a refresh. Nothing leaves your browser.

## Run locally

No build step, no dependencies — just open `index.html` in a browser, or serve it:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy

Deploy anywhere that serves static files (GitHub Pages, Netlify, Vercel…). Upload the whole folder as-is.

## Tech

Pure HTML, CSS, and vanilla JavaScript. Google Fonts only (Bricolage Grotesque, Inter, JetBrains Mono).
