import test from "node:test";
import assert from "node:assert/strict";
import { difference, kioskTime, scanKind, scanTone, statusStyles } from "../src/features/attendance-kiosk/lib/scan-feedback.ts";
import { cameraSession, cameraConstraints } from "../src/features/attendance-kiosk/lib/camera-session.ts";

test("Una salida anticipada y una entrada tardía siguen siendo marcaciones aceptadas", () => {
  const colors = new Set();
  for (const status of ["on_time","late","early","unmatched"]) {
    const scan = {accepted:true,result:"accepted",attendance:{status}};
    assert.equal(scanKind(scan),"accepted");
    assert.equal(scanTone(scan),status==="on_time"?"success":"warning");
    colors.add(statusStyles[status]);
  }
  assert.equal(colors.size,4);
});

test("Duplicado, inválido y rechazo tienen mensajes e iconos independientes", () => {
  const duplicate = {result:"duplicate",reason:"duplicate_mark",accepted:false};
  assert.equal(scanKind(duplicate),"duplicate");
  assert.equal(scanTone(duplicate),"warning");
  assert.equal(scanKind({result:"invalid",reason:"unknown_card"}),"invalid");
  for (const [reason,kind] of Object.entries({
    no_events_today:"schedule",non_working_day:"schedule",no_schedule:"schedule",
    inactive_override_schedule:"schedule",ambiguous_enrollment:"enrollment",no_grade_section:"enrollment",
    no_active_enrollment:"enrollment",inactive_card:"inactive",outside_window:"window",other:"rejected",
  })) assert.equal(scanKind({result:"rejected",reason}),kind);
});

test("La hora del servidor se muestra en Lima y la diferencia indica antes o después", () => {
  assert.equal(kioskTime("2026-12-16T19:05:02.000Z"),"14:05:02");
  assert.equal(difference(-40),"40 min antes");
  assert.equal(difference(10),"10 min después");
  assert.equal(difference(0),"0 min");
  assert.equal(difference(null),"—");
});

test("El modo manual exige la cámara elegida y el automático prefiere la posterior", () => {
  assert.equal(cameraConstraints("usb-2").video.deviceId.exact,"usb-2");
  assert.equal(cameraConstraints(null).video.facingMode.ideal,"environment");
  assert.equal(cameraConstraints(null).audio,false);
});

test("La cámara anterior se libera antes de iniciar la siguiente y ya no puede leer", async () => {
  const session = cameraSession(), log=[];
  let currentA;
  await session.start(async current => {
    currentA=current;
    log.push("A");
    return ()=>log.push("-A");
  },assert.fail);
  await session.start(async ()=>{log.push("B");return ()=>log.push("-B")},assert.fail);
  assert.equal(currentA(),false);
  session.stop();
  session.stop();
  assert.deepEqual(log,["A","-A","B","-B"]);
});

test("Cambio rápido A → B → C mientras A pide permiso, solo C queda activa", async () => {
  const session=cameraSession(),log=[];
  let resolve;
  const pending=new Promise(done=>{resolve=done});
  void session.start(async current=>{
    log.push("A");
    await pending;
    if(current())log.push("lectura obsoleta");
    return ()=>log.push("-A");
  },assert.fail);
  await Promise.resolve();
  void session.start(async ()=>{log.push("B");return ()=>{}},assert.fail);
  const ready=session.start(async ()=>{log.push("C");return ()=>log.push("-C")},assert.fail);
  resolve();
  await ready;
  session.stop();
  assert.deepEqual(log,["A","-A","C","-C"]);
});

test("Detener durante el inicio libera la cámara y permite reintentar tras un fallo", async () => {
  const session=cameraSession(),log=[];
  const pending=session.start(async ()=>()=>log.push("cerrada"),assert.fail);
  await Promise.resolve();
  session.stop();
  await pending;
  await session.start(async ()=>{throw new Error("ocupada")},e=>log.push(e.message));
  await session.start(async ()=>()=>log.push("recuperada"),assert.fail);
  session.stop();
  assert.deepEqual(log,["cerrada","ocupada","recuperada"]);
});
