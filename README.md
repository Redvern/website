# redvern website

The one-page site for Redvern. Static HTML, CSS and JavaScript. No framework and no build step.

## preview

```sh
python -m http.server 8080
```

Open `http://127.0.0.1:8080/`.

## deploy

Publish the repository root with GitHub Pages from `main`. The expected address is
`https://redvern.github.io/website/`. The canonical URL and the Open Graph image URLs in `index.html`
use that address; update them if the site moves to a custom domain.

## content

The current versions are **Windows 1.2.54**, **Android 1.0.5** and **iOS 1.0.16**. When a release
changes, update the hero meta, the download cards, the footer versions and the matching release links.

The screens are previews from the current releases. The profile card is an illustration; the app
uses Flackle's own profile card.

## assets

- `windows.png`, `android.png`, `ios.png`, `ios-profile.png` and `banner.png` come from the
  Redvern profile assets.
- `mark.svg`, `favicon.png` and `app-icon.png` come from the Redvern app brand.
- `banner.png` is the Open Graph image.
- Inter Tight is included as `inter-tight.woff2` under the SIL Open Font License; see `assets/OFL.txt`.

## license

The site code is GPL-3.0. The Redvern name, mark and screens belong to the Redvern project. Inter
Tight is licensed under the SIL Open Font License.
