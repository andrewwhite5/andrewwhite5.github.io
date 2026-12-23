import assert from "node:assert/strict";
import {test} from "node:test";
import {bodies, bodyAt, linkTo, projectAt, projects} from "../src/projects.js";

test("every project has a name and its own simple link", () => {
  assert.equal(new Set(projects.map((p) => p.id)).size, projects.length);
  for (const {id, name} of projects) {
    assert.match(id, /^[a-z0-9-]+$/);
    assert.ok(name);
  }
});

test("a project's link leads to that project, and anything else leads to Earth", () => {
  for (const project of projects) assert.equal(projectAt(linkTo(project)), project);
  for (const hash of ["", "#", "#no-such-project"]) assert.equal(projectAt(hash), undefined);
});

test("every address shows the right globe", () => {
  for (const project of projects) assert.equal(bodyAt(linkTo(project)), project.body);
  for (const [id, {link}] of Object.entries(bodies)) assert.equal(bodyAt(link), id);
  assert.equal(bodyAt(""), "earth");
  assert.equal(bodyAt("#no-such-project"), "earth");
});
