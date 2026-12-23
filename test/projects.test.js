import assert from "node:assert/strict";
import {test} from "node:test";
import {addressOf, bodies, bodyAt, linkTo, oldLink, pageAt, paths, projectAt, projects, site} from "../src/projects.js";

test("every project has a name, a description and its own simple address", () => {
  assert.equal(new Set(paths).size, projects.length + Object.keys(bodies).length);
  for (const {id, name, description} of projects) {
    assert.match(id, /^[a-z0-9-]+$/);
    assert.ok(name);
    assert.ok(description);
  }
});

test("a project's link leads to that project, and anything else leads to Earth", () => {
  for (const project of projects) assert.equal(projectAt(linkTo(project)), project);
  for (const path of ["/", "/moon", "/no-such-project"]) assert.equal(projectAt(path), undefined);
});

test("every address shows the right globe", () => {
  for (const project of projects) assert.equal(bodyAt(linkTo(project)), project.body);
  for (const [id, {link}] of Object.entries(bodies)) assert.equal(bodyAt(link), id);
  assert.equal(bodyAt("/no-such-project"), "earth");
});

test("other spellings of an address count as the same page", () => {
  for (const path of ["/", "/index", "/index.html"]) assert.equal(addressOf(path), "/");
  for (const path of ["/moon", "/moon/", "/moon.html"]) assert.equal(addressOf(path), "/moon");
});

test("links from before the pages had their own addresses still work", () => {
  assert.equal(oldLink("#moon"), "/moon");
  for (const {id} of projects) assert.equal(oldLink(`#${id}`), `/${id}`);
  for (const hash of ["", "#", "#no-such-project"]) assert.equal(oldLink(hash), undefined);
});

test("every address has its own title", () => {
  assert.equal(pageAt("/").title, site.name);
  assert.equal(new Set(paths.map((path) => pageAt(path).title)).size, paths.length);
  for (const project of projects) {
    assert.equal(pageAt(linkTo(project)).title, `${project.name} | ${site.name}`);
    assert.equal(pageAt(linkTo(project)).description, project.description);
  }
});
