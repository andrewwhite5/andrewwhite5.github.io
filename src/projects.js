// Every project on the site. Its links, label and title all come from here.
export const projects = [
  {id: "geomagnetic-storms", name: "Geomagnetic storm audit"}
];

export const linkTo = (project) => `#${project.id}`;
export const projectAt = (hash) => projects.find((project) => linkTo(project) === hash);
