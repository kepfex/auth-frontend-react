import assert from "node:assert/strict";
import test from "node:test";
import {
  WIDTH, HEIGHT, initialFrame, layout, zoomAtCenter, rotate,
  drawPortrait, encodePortrait, loadPortrait, MAX_BYTES,
} from "../src/lib/image/portrait.ts";

test("La salida 2:3 coincide con el contrato de Laravel", () => {
  assert.deepEqual([WIDTH, HEIGHT], [400, 600]);
  assert.equal(layout({width: 800, height: 1200}, initialFrame).scale, 0.5);
});

test("El recorte cubre todo el lienzo en las cuatro orientaciones y los límites de zoom", () => {
  for (const [width, height] of [[1200, 800], [150, 900], [1600, 1600], [400, 600], [80, 120]]) {
    for (let turns = -4; turns <= 4; turns++) {
      for (const zoom of [0, 1, 1.37, 2, 3.99, 5]) {
        for (const offset of [-100000, 0, 100000]) {
          const {frame, scale} = layout({width, height}, {turns, zoom, x: offset, y: -offset});
          const w = turns % 2 ? height : width;
          const h = turns % 2 ? width : height;
          assert.ok(frame.zoom >= 1 && frame.zoom <= 4);
          assert.ok(frame.turns >= 0 && frame.turns < 4);
          assert.ok(w * scale + 1e-6 >= WIDTH + Math.abs(frame.x) * 2);
          assert.ok(h * scale + 1e-6 >= HEIGHT + Math.abs(frame.y) * 2);
        }
      }
    }
  }
});

test("El zoom conserva el centro de la selección", () => {
  const image = {width: 800, height: 800};
  const frame = {...initialFrame, zoom: 2, x: 50, y: 80};
  assert.deepEqual(zoomAtCenter(image, frame, 3), {turns: 0, zoom: 3, x: 75, y: 120});
});

test("Dos giros opuestos restauran un encuadre interior", () => {
  const image = {width: 800, height: 600};
  const frame = {turns: 0, x: 30, y: 20, zoom: 2};
  assert.deepEqual(rotate(image, rotate(image, frame, 1), -1), frame);
});

test("El render aplica fondo blanco, mantiene la proporción y omite las guías", () => {
  const ops = [];
  const ctx = new Proxy({}, {get: (target, name) => target[name] ?? ((...args) => ops.push([name, ...args]))});
  const image = {width: 600, height: 400};
  drawPortrait({getContext: () => ctx}, image, {...initialFrame, turns: 1});
  assert.equal(ctx.fillStyle, "#ffffff");
  assert.deepEqual(ops, [
    ["save"], ["fillRect", 0, 0, 400, 600], ["translate", 200, 300],
    ["rotate", Math.PI / 2], ["scale", 1, 1], ["drawImage", image, -300, -200], ["restore"],
  ]);
});

test("Se rechazan archivos vacíos, demasiado grandes o con contenido falso", async () => {
  await assert.rejects(loadPortrait(new File([], "foto.jpg")), /10 MB/);
  await assert.rejects(loadPortrait({size:MAX_BYTES+1}), /10 MB/);
  await assert.rejects(loadPortrait(new File(["texto"], "foto.png")), /JPG o PNG/);
});

test("El resultado es un archivo JPEG y se controlan fallos de compresión", async () => {
  const canvas = {toBlob(cb, type, quality) {
    assert.equal(type, "image/jpeg");
    assert.equal(quality, 0.9);
    cb(new Blob(["test"], {type}));
  }};
  const result = await encodePortrait(canvas);
  assert.equal(result.type, "image/jpeg");
  assert.equal(result.name, "fotografia.jpg");
  for (const blob of [null, new Blob(["a"], {type:"image/png"}), new Blob([new Uint8Array(2097153)], {type:"image/jpeg"})]) {
    await assert.rejects(encodePortrait({toBlob: cb => cb(blob)}), /JPEG/);
  }
});
