// Every address on the site: one for each globe and one for each project. Links, labels, and titles all come from here.
export const site = {name: "Andrew White", description: "A collection of my data projects."};

// Body is the globe that the project's label points to.
export const projects = [
  {
    id: "geomagnetic-storms", name: "Geomagnetic storm audit", body: "earth", status: "In progress",
    description: "How well the top two models from NOAA’s MagNet competition forecast big geomagnetic storms."
  },
  {
    id: "lost-moon-rover", name: "Locating a lost Moon rover", body: "moon", status: "In progress",
    description: "Finding a Moon rover by matching what it sees to a map made from orbit."
  }
];

export const bodies = {earth: {name: "Earth", link: "/"}, moon: {name: "the Moon", link: "/moon"}};

export const linkTo = (project) => `/${project.id}`;
export const paths = [...Object.values(bodies).map((body) => body.link), ...projects.map(linkTo)];
export const projectAt = (path) => projects.find((project) => linkTo(project) === path);
export const bodyAt = (path) => projectAt(path)?.body ?? (path === bodies.moon.link ? "moon" : "earth");

// The same page can be reached as /moon, /moon/, or /moon.html.
export const addressOf = (path) => path.replace(/(\/index)?(\.html)?\/?$/, "") || "/";

// Links used to look like /#moon.
export const oldLink = (hash) => paths.find((path) => path !== "/" && path === hash.replace("#", "/"));

export function pageAt(path) {
  const project = projectAt(path);
  const name = project?.name ?? (path === bodies.moon.link && "The Moon");
  return {title: name ? `${name} | ${site.name}` : site.name, description: project?.description ?? site.description};
}
