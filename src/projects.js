// Every project on the site. Its links, label and title all come from here.
// Body is the globe that the project's label points to.
export const projects = [
  {id: "geomagnetic-storms", name: "Geomagnetic storm audit", body: "earth", status: "In progress"},
  {id: "lost-moon-rover", name: "Locating a lost Moon rover", body: "moon", status: "In progress"}
];

export const bodies = {earth: {name: "Earth", link: "#"}, moon: {name: "the Moon", link: "#moon"}};

export const linkTo = (project) => `#${project.id}`;
export const projectAt = (hash) => projects.find((project) => linkTo(project) === hash);
export const bodyAt = (hash) => projectAt(hash)?.body ?? (hash === bodies.moon.link ? "moon" : "earth");
