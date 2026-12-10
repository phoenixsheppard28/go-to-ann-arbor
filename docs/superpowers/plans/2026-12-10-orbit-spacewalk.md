# Orbit and Spacewalk Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add an Orbit travel choice, a complete 3D Earth space scene, a tethered jetpack walk, and a safe return to the city.

**Architecture:** Keep the existing city scene for Orbit's high camera. Render the spacewalk in a separate Three.js scene. Store the city state before entry and restore it on return.

**Tech Stack:** Vanilla JavaScript, Three.js, static `Web/` page.

**Spec:** `docs/spacewalk-design.md`

## Global Constraints

- Use no build step or new package.
- Keep keyboard, touch, and gamepad paths usable.
- Preserve all five existing travel modes.
- Use clear names and minimal comments.
- Verify the page with a local static server.

## Review Focus

- Existing mode shortcuts and camera presets still work.
- Orbit loads without missing distant geometry or a blank view.
- Earth stays visible while the astronaut moves.
- The tether prevents unlimited drift.
- Return restores the previous city mode and location.

---

### Task 1: Orbit view

Add a sixth Orbit choice to the mode UI and mode cycling. Show a stable high camera over the existing 3D Ann Arbor scene. Provide an obvious action to enter the spacewalk. Verify the five original travel choices still work.

### Task 2: Earth scene

Build a separate Three.js scene with a complete globe, light, stars, and a visible craft. Connect entry from Orbit. Keep the globe fully visible and provide a temporary return to Orbit. Verify the scene loads through the static server.

### Task 3: Tethered jetpack walk

Add an astronaut, three-dimensional jetpack movement, a visible tether, and a fixed tether limit. Add camera tracking and HUD feedback. Verify movement and limit behavior with a focused test or browser check.

### Task 4: Return flow

Add return to craft and return to city actions. Restore the previous mode, position, and camera. Cover keyboard, touch, and gamepad controls and saved state. Test the complete entry and return flow in the browser.
