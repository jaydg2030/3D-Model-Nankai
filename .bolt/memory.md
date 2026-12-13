# Project memory

## Product intent & audience

- 3D interactive geological simulation of the 1946 Showa Nankai subduction earthquake cycle (BEFORE/DURING/AFTER as one continuous timeline), built with Vite + Three.js (OrbitControls).
- Core chain: plate convergence → elastic strain accumulation → megathrust rupture → coseismic rebound → seafloor displacement → tsunami generation → terrain-based coastal inundation → postseismic relaxation/afterslip.
- Audience appears to be educational/scientific-visualization oriented; scientific accuracy prioritized over spectacle. Approximations must be labeled, not invented.

## Brand personality & voice

- Scientifically grounded, interpretive, restrained. Every visual effect needs a physical explanation.
- Voice: precise, plain, avoids dramatization; communicates uncertainty honestly (identifies approximations).

## Visual design & UX direction

- Clean, unobtrusive UI; single continuous timeline with integrated timestamps and phase info — explicitly no separate phase buttons and no text box behind the timeline.
- Free orbit/zoom/pan camera; must support bird's-eye, oblique, and cross-sectional inspection of plates, coastline, fault, tsunami.
- All geological features labeled; labels anchored to structures, visible throughout relevant phases.
- Color/texture differentiate: oceanic vs. continental crust, lithospheric mantle, asthenosphere, mantle wedge, megathrust interface, locked zone, rupture region, elastic strain, seafloor displacement, tsunami water.
- Water rendered as continuous 3D height-field geometry with visible advancing front; avoid thin transparent sheets, translating rectangular planes, abrupt water boundaries.
- Vertical exaggeration permitted for deep structures but must be stated and proportionally consistent.
- No floating objects, unexplained geometry, or plate meshes intersecting the city.

## Decisions, constraints & rationale

- Single shared simulation clock and a unified deformation state; no independent animation loops mutating the same meshes, no duplicated terrain/plate representations.
- Reference geometry stored per deformable structure; deformation computed fresh from reference each frame (prevents compounding/clay-like stretching artifacts).
- Coseismic rebound driven by accumulated strain state, not scripted; AFTER phase inherits actual prior state (no reset to original geometry).
- Tsunami generation uses seafloor displacement as sole shared source of truth; shallow-water/height-field model respecting bathymetry and volume conservation; inundation follows terrain elevation, connected low-lying regions, flows around obstacles.
- Rupture propagates along the megathrust with spatially varying slip; deformation field spatially differentiated (forearc subsidence/uplift patterns, e.g., Muroto uplift vs. Kochi subsidence per 1946 observations).
- Magma/volcanic system on a separate slow geological timeline, never triggered by the earthquake, never instantaneously appearing/solidifying.
- Verified 2024-build requirements: production build passes, no runtime errors, no duplicate/misaligned meshes, correct phase transitions.

## Open questions & assumptions

- Interface language: English, Japanese, or both? (awaiting answer)
- Detail level of coastal city model (simple labeled blocks vs. richer urban area) for demonstrating inundation — pending.
- Whether to add persistence (camera position/timeline state between visits) or keep fully self-contained — pending.
- Assumed stacking of technical choices: Three.js + OrbitControls + Vite; staged implementation prioritizing working physics over decorative detail.
- Assumed approximate/bathymetry data will be simplified unless real datasets are supplied.