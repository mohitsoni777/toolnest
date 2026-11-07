import { test } from "node:test";
import assert from "node:assert/strict";
import { circle, parsePoints, polygon, polygonSelfIntersects, quadrilateral, rectangle, square, trapezoid, triangleBaseHeight, triangleSides } from "./logic";

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("rectangle and square", () => {
  assert.deepEqual(rectangle(100, 50), { area: 5000, perimeter: 300 });
  assert.deepEqual(square(30), { area: 900, perimeter: 120 });
});

test("triangle from base and height, and from three sides (Heron)", () => {
  assert.equal(triangleBaseHeight(60, 40).area, 1200);
  near(triangleSides(3, 4, 5).area, 6);
  near(triangleSides(60, 80, 100).area, 2400);
  assert.equal(triangleSides(60, 80, 100).perimeter, 240);
  assert.throws(() => triangleSides(1, 2, 5), /cannot form a triangle/);
  assert.throws(() => triangleSides(1, 2, 3), /cannot form a triangle/);
});

test("trapezoid and circle", () => {
  assert.equal(trapezoid(30, 50, 20).area, 800);
  near(circle(10).area, 314.1592653589793);
  near(circle(10).perimeter as number, 62.83185307179586);
});

test("quadrilateral measured with one diagonal", () => {
  // 10 m square with its diagonal
  near(quadrilateral(10, 10, 10, 10, Math.SQRT2 * 10).area, 100, 1e-7);
  assert.equal(quadrilateral(100, 80, 90, 70, 110).perimeter, 340);
  assert.throws(() => quadrilateral(10, 10, 10, 10, 25), /does not fit/);
});

test("polygon by shoelace is independent of direction and handles a repeated first point", () => {
  const unit = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];
  assert.equal(polygon(unit).area, 1);
  assert.equal(polygon([...unit].reverse()).area, 1);
  assert.equal(polygon([...unit, { x: 0, y: 0 }]).area, 1);
  const tri = [
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 0, y: 3 },
  ];
  assert.equal(polygon(tri).area, 6);
  assert.equal(polygon(tri).perimeter, 12);
  // L-shape: 10 x 10 square with a 5 x 5 corner removed
  const L = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 5 },
    { x: 5, y: 5 },
    { x: 5, y: 10 },
    { x: 0, y: 10 },
  ];
  assert.equal(polygon(L).area, 75);
});

test("parsing corner lists", () => {
  const ok = parsePoints("0,0\n10, 0\n10 5\n\n0;5");
  assert.equal(ok.error, undefined);
  assert.equal(ok.points.length, 4);
  assert.match(parsePoints("0,0\n1,1").error ?? "", /at least three/);
  assert.match(parsePoints("0,0\n1\n2,2").error ?? "", /Line 2/);
  assert.match(parsePoints("0,0\na,b\n2,2").error ?? "", /Line 2/);
  assert.equal(parsePoints("0,0\n4,0\n0,3\n0,0").points.length, 3);
});

test("detects an outline that crosses itself", () => {
  const bowtie = [
    { x: 0, y: 0 },
    { x: 2, y: 2 },
    { x: 2, y: 0 },
    { x: 0, y: 2 },
  ];
  assert.equal(polygonSelfIntersects(bowtie), true);
  const fine = [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 2, y: 2 },
    { x: 0, y: 2 },
  ];
  assert.equal(polygonSelfIntersects(fine), false);
});
