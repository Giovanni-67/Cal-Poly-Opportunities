# Cal Poly Opportunity Matcher

**Find something to build, join, or research at Cal Poly San Luis Obispo.**

Clubs, research programs, and competitions are scattered across campus directories and department pages. Start with what you want to do, even if you don't know the name of a club or which department runs the program.

**[Open the app](https://giovanni-67.github.io/Cal-Poly-Opportunities/)**

## Try a search

Search for `robotics`, select **Hands-on**, and click **Find Opportunities**. The matcher treats `robotics` as a hardware interest, so both **Cal Poly Robotics Club** and **Cal Poly Racing** can appear with the reason “Related to Hardware.” Open a card, expand **Explore this opportunity**, and follow **Learn more** to the official source. Use **Browse all** to explore without filters.

The app also brings together study spots, academic services, and maker spaces. Bookmark opportunities and campus resources to make a shortlist. Browsing needs no account; bookmarks stay in this browser and do not sync. Some linked campus services require a Cal Poly sign-in.

## How matching works

- **Catalog:** [`data.js`](data.js) combines curated programs with the club directory snapshot in [`club-data.js`](club-data.js). Each listing has an official source link and review date. Topic tags and major associations are editorial discovery aids, not eligibility rules.
- **Direct results:** [`matcher.js`](matcher.js) normalizes common terms such as `CS` → `computer science`, then matches against titles, descriptions, tags, and majors. Type and interest filters narrow the results, and cards explain what matched.
- **Related activities:** [`discovery.js`](discovery.js) keeps suggestions separate from direct results. Seeing a related activity is not the same as finding the exact thing you searched for.

The app runs in the browser with HTML, CSS, and JavaScript and is hosted on GitHub Pages. Search and bookmarks do not need a backend.

## Sources and limits

The catalog has **429 opportunities**, including **406 SLO student organizations** from the September 2026 public Cal Poly Now directory snapshot. See [sources and review notes](SOURCES.md) for how the snapshot was collected and what it covers.

This is a curated guide, not a live feed of openings, deadlines, or study-space availability. The career agenda hides expired entries and may be empty; check [Cal Poly Career Services](https://careerservices.calpoly.edu/career-fairs-schedule) for current events. Always confirm participation requirements and hours on the official source. This project is independent and unaffiliated with Cal Poly. Use **Report bugs** in the footer to report a problem.

## Verify locally

The app has no build step. To run the checks with Node.js 24 (the version used in CI):

```sh
npm ci
npx playwright install chromium
npm run verify
```

The verification command checks syntax, runs the unit and catalog tests, and exercises the app in Chromium. See [VERIFICATION.md](VERIFICATION.md) for details and limits.
