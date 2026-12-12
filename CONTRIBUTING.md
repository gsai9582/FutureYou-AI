# Contributing to FutureYou

Use Node.js 24. Fork the repository and create a branch from main. There are no package installation steps.

1. Run `node --test` before editing. Each integration test gets a temporary database.
2. Start `node server.js` and open http://localhost:3000.
3. Keep role, skill and estimate logic in planner.js. The browser and API share it. Existing numeric role and topic IDs are saved in SQLite, so append new items or migrate saved plans before reordering.
4. Add a regression test for each changed behavior and run `node --test` again.
5. Open a pull request with a short explanation, test output and screenshots for visual changes. Use fictional profiles and exclude database files, environment files and cookie values.

## Browser checklist

- Try all five roles on a narrow screen and desktop. Check keyboard focus and adjust practice time to 2 and 20 hours.
- Choose Year 5, save, reload and restore. Check role, skills, hours and year. The name stays local.
- Open a separate browser profile and check that no plan is available. Delete only your test plan and refresh.
- Download a PNG card and check long role names. Open index.html directly to check that estimates still work without a server.

Report security issues privately to the repository owner. Avoid posting personal information, live cookies or private database contents in public issues.
