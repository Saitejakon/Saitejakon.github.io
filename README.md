# Public Portfolio

Static site: serve this folder locally (ES modules do not load from file://).

    python -m http.server 5500      # then open http://localhost:5500

## Edit your content
All content lives in `js/config.js` under `defaults` (name, about, skills, projects, education, contact, social links).
Public profile and social links are configured in `js/config.js`.

## Assets (optional)
- `assets/images/profile.png`: public profile photo
- `assets/resume.pdf`: public resume linked from the Resume button
- `assets/projects/<id>.jpg`: project thumbnails (gradient fallback if missing)

The site runs from `js/config.js` and the contact form opens the visitor's email app.
