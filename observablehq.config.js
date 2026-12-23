import {addressOf, pageAt, paths, site} from "./src/projects.js";

const url = "https://andrewwhite5.github.io";

// Each page's title, and what apps show when someone shares a link to it. The build copies the picture to share.jpg.
function about(path) {
  const address = addressOf(path), {title, description} = pageAt(address);
  return [
    `<title>${title}</title>`,
    `<link rel="canonical" href="${url}${address}">`,
    `<meta name="description" content="${description}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${url}${address}">`,
    `<meta property="og:image" content="${url}/share.jpg">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${site.name} beside the Earth at night, with city lights, an aurora, and the Moon in the background">`,
    `<meta name="twitter:card" content="summary_large_image">`
  ].join("");
}

// The local preview gets an orange icon, so its tab is easy to tell from the live site's.
const icon = process.argv.includes("preview") ? "icon-preview" : "icon";

export default {
  root: "src",
  // Every address is made from src/[page].md, which picks the view to show.
  dynamicPaths: paths.map((path) => (path === "/" ? "/index" : path)),
  pages: [],
  sidebar: false,
  toc: false,
  pager: false,
  search: false,
  header: "",
  footer: "",
  style: "style.css",
  globalStylesheets: [
    "https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Instrument+Serif&display=swap"
  ],
  // Keeps search engines away until the site is meant to be public.
  head: ({path}) => `<meta name="robots" content="noindex"><link rel="icon" href="images/${icon}.png" type="image/png" sizes="192x192">${about(path)}`
};
