const title = "Andrew White";
const url = "https://andrewwhite5.github.io/";
const description = "A collection of my data projects.";

// What apps show when someone shares a link to the site. The build copies the picture to share.jpg.
const share = [
  `<meta name="description" content="${description}">`,
  `<meta property="og:type" content="website">`,
  `<meta property="og:title" content="${title}">`,
  `<meta property="og:description" content="${description}">`,
  `<meta property="og:url" content="${url}">`,
  `<meta property="og:image" content="${url}share.jpg">`,
  `<meta property="og:image:width" content="1200">`,
  `<meta property="og:image:height" content="630">`,
  `<meta property="og:image:alt" content="${title} beside the Earth at night, with city lights, an aurora, and the Moon in the background">`,
  `<meta name="twitter:card" content="summary_large_image">`
].join("");

// The local preview gets an orange icon, so its tab is easy to tell from the live site's.
const icon = process.argv.includes("preview") ? "icon-preview" : "icon";

export default {
  root: "src",
  title,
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
  head: `<meta name="robots" content="noindex"><link rel="icon" href="images/${icon}.png" type="image/png" sizes="192x192">` + share
};
