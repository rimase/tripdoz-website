# TRIPDOZ website — GitHub Pages

## Publish
1. Create a **public** GitHub repository named `tripdoz-website`.
2. Select **Add file → Upload files**. Upload the *contents* of this ZIP (index.html, contact.html, privacy.html, terms.html, style.css, script.js, README.md and the assets folder). Commit changes.
3. Open **Settings → Pages → Build and deployment**. Choose **Deploy from a branch**, branch `main`, folder `/(root)` and Save.
4. Visit `https://YOUR-USERNAME.github.io/tripdoz-website/` after deployment.

## Custom domain
When ready, enter `tripdoz.com` under Settings → Pages → Custom domain and follow GitHub's DNS instructions in GoDaddy. Enable **Enforce HTTPS** once the certificate is available. Do not change GoDaddy DNS before you are ready to connect the domain.

## Important checks before launch
- The category, hero and About photos use Unsplash download endpoints (external URLs). They have **not been downloaded into this package**; test that all photos render. For a dependable production site, download the licensed images and replace these URLs with local assets.
- The three app screenshots **are included locally** in `/assets`.
- Review the Privacy Policy and Terms & Conditions against actual app behavior and applicable law.
- Test the contact form: it uses the visitor's email app, not a server-backed submission service.
- Confirm all navigation and app links.

## The download link for ads and posts
`https://tripdoz.com/get/` (`get/index.html`) opens the App Store on an iPhone or iPad and Google Play on an Android phone. On a computer it shows both store buttons. Tags such as `?utm_source=facebook&utm_campaign=name` are passed on to Google Play, so Play Console can show which ad an install came from.

## The home page showcase
The home page is a story that plays while the visitor scrolls. There is no build step: edit a file and publish.

- `index.html`: the words of every scene. `home.css`: how they look.
- `showcase/story.js`: which app screen shows when, how the phone moves and what lifts off it.
- `showcase/world.js`: the landscape and its colours through the day.
- `showcase/ui/`: the app screens (real captures of Tripdoz 1.1.0). To update one, replace the file with the same size.
- `script.js`: the menu and footer links for all pages (the `LINKS` list).
- Visitors who turned off motion on their device get a normal page with the same text and screens.

The 3D library is [three.js](https://threejs.org) 0.180 (MIT, in `showcase/vendor/`). The font is Plus Jakarta Sans (Open Font License). Photos in the Moments scene are from Pexels.
