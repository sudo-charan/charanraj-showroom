# Charanraj M

An interactive gallery of five projects. Scroll to move between frames, use the arrow keys to navigate, or jump directly to the grid. Each frame opens a project description with a source link. The hall collapses to a single screen when reduced motion is enabled.

## Running locally

From the project root, run `python -m http.server 8000` and visit http://localhost:8000. There is no build step or package installation.

## Editing

- Edit the project list in `gallery.js`. Each ID matches its cover in `assets/`.
- Edit the bio, links and page metadata in `index.html`.
- The layout, frames and typography live in `style.css`.
- Vercel can serve the repository root as a static site. The configuration also maps /showroom to the home page.

## Credits

The gallery design takes inspiration from [Ryoku Showroom](https://ryoku.dev/showroom). The hall and project cover illustrations were generated for this portfolio. They are artistic representations of the projects. The site uses locally hosted Grenze Gotisch and Geologica fonts from Fontsource under the SIL Open Font License. License files are included in the assets directory.
