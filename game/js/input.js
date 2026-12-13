// input.js — keyboard, mouse, and touch intent. One action button does the
// fishing (hold to charge/reel, release to cast/give line, tap to hook);
// A/D or mouse X aims; L ledger, 1-4 spots, P/Esc pause, M mute, F fullscreen.

import { wakeAudio } from "./audio.js";

export function bindInput(state, actions) {
  const held = { action: false, left: false, right: false };
  const canvas = document.getElementById("lake");

  function pressAction() {
    wakeAudio();
    if (held.action) return;
    held.action = true;
    actions.actionDown();
  }
  function releaseAction() {
    if (!held.action) return;
    held.action = false;
    actions.actionUp();
  }

  window.addEventListener("keydown", (event) => {
    if (event.repeat) { if (event.code === "Space") event.preventDefault(); return; }
    switch (event.code) {
      case "Space":
        event.preventDefault();
        pressAction();
        break;
      case "KeyA": case "ArrowLeft": held.left = true; break;
      case "KeyD": case "ArrowRight": held.right = true; break;
      case "KeyW": case "ArrowUp": actions.aimNudge(0.06); break;
      case "KeyS": case "ArrowDown": actions.aimNudge(-0.06); break;
      case "KeyL": wakeAudio(); actions.toggleLedger(); break;
      case "KeyP": actions.togglePause(); break;
      case "Escape": actions.escape(); break;
      case "KeyM": actions.toggleMute(); break;
      case "KeyF": actions.toggleFullscreen(); break;
      case "Digit1": case "Digit2": case "Digit3": case "Digit4":
        actions.switchSpot(Number(event.code.slice(-1)) - 1);
        break;
      case "Enter": actions.confirm(); break;
      default: break;
    }
  });
  window.addEventListener("keyup", (event) => {
    switch (event.code) {
      case "Space": event.preventDefault(); releaseAction(); break;
      case "KeyA": case "ArrowLeft": held.left = false; break;
      case "KeyD": case "ArrowRight": held.right = false; break;
      default: break;
    }
  });
  window.addEventListener("blur", releaseAction);

  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    const x01 = (event.clientX - rect.left) / rect.width;
    actions.aimAt(x01);
  });
  canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    pressAction();
  });
  canvas.addEventListener("pointerup", releaseAction);
  canvas.addEventListener("pointercancel", releaseAction);
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());

  return held;
}
