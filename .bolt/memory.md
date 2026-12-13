# Project memory

## Product intent & audience

- 3D interactive geological simulation of the 1946 Showa Nankai subduction earthquake cycle (BEFORE/DURING/AFTER as one continuous timeline), built with Vite + Three.js (OrbitControls) in vanilla JS ES modules.
- Core chain: plate convergence → locked-zone elastic strain accumulation → megathrust rupture → coseismic rebound → seafloor displacement → tsunami generation → terrain-based coastal inundation → postseismic relaxation/afterslip.
- Educational/scientific-visualization audience; scientific accuracy prioritized over spectacle. Approximations must be labeled, not invented.

## Brand personality & voice

- Scientifically grounded, interpretive, restrained. Every visual effect needs a physical explanation.
- Voice: precise, plain, avoids dramatization; communicates uncertainty honestly (identifies approximations).
- English interface; preserve proper Japanese geographic names (Nankai Trough, Cape Muroto).

## Visual design & UX direction

- Clean, unobtrusive UI; single continuous timeline with integrated timestamps and phase info — no separate phase buttons, no text box behind the timeline.
- Free orbit/zoom/pan camera supporting bird's-eye, oblique, and cross-sectional inspection.
- All geological features labeled; labels anchored to structures and visible throughout their relevant phases (Stored Elastic Strain label visible from first frame through accumulation, rupture, release).
- Color/texture differentiate: oceanic vs. continental crust, lithospheric mantle, asthenosphere, mantle wedge, megathrust interface, locked zone, rupture region, elastic strain, seafloor displacement, tsunami water.
- Water rendered as continuous 3D height-field geometry with visible advancing front; avoid thin transparent sheets, translating rectangular planes, abrupt water boundaries, or full-map flood coverage.
- Vertical exaggeration permitted for deep structures but must be stated and proportionally consistent.
- Simple labeled block-model coastal city; prioritize realistic terrain elevation, coastline shape, and visible inundation over detailed architecture.
- Convergence displayed at accelerated speed with an on-screen notice stating real reference rate (~4.5–6 cm/year); never imply real-time playback.

## Decisions, constraints & rationale

- Mandatory stack: Three.js, Vite, vanilla JS ES modules, OrbitControls, standard HTML/CSS; no React/R3F or other frameworks.
- Single authoritative simulation clock and one shared deformation state; no independent animation loops mutating the same meshes; no duplicate geometry/dependencies/abstractions.
- Reference vertex positions stored per deformable structure; deformation recomputed from reference each frame (prevents compounding artifacts). Meshes sufficiently subdivided for smooth deformation; normals updated after geometry changes.
- Interseismic: locked megathrust resists slip; deeper transition zone allows gradual creep — deep interface never depicted as fully free-slipping.
- One coherent, spatially varying overriding-plate displacement field: interseismic forearc tilting/subsidence with inland comparatively unaffected; coseismic southeastward horizontal motion, landward-tilting uplift, localized Cape Muroto uplift, Kochi subsidence — never uniform plate translation.
- 1946 observations used as geographic constraints only; no invented precise displacement values for dataless locations.
- Oceanic slab stays continuous and geometrically coherent; rupture is interface slip plus crustal response, never slab deformation.
- Stored Elastic Strain is a clearly identified conceptual volume anchored to the locked fault region, not a literal solid object.
- Coseismic rebound driven by actual accumulated strain state, not scripted; AFTER phase inherits prior state (no reset).
- Tsunami: generated solely from the shared seafloor displacement model; bathymetry-aware height-field/shallow-water approximation with depth-dependent propagation, refraction, volume conservation; inundation terrain-dependent (connected low ground, flows around/through the city, stops at blocking elevation). Labeled as educational approximation with synthetic bathymetry.
- Mantle wedge/volcanic system on a separate slow geological timeline, independent of the earthquake, never appearing/vanishing instantly.
- No persistence: no save feature, local storage, cookies, or accounts — fully self-contained.
- Verified requirements: passing production build, no runtime errors, no duplicate/misaligned meshes, no geometry glitches or resets across phase transitions, labels correctly attached throughout the full sequence.

## Open questions & assumptions

- Resolved: English interface; simple block city; no persistence. (No further questions requested — proceeding per given decisions.)
- Assumed synthetic/approximate bathymetry unless real datasets are supplied.
- Assumed staged implementation prioritizing working physics over decorative detail; exact slip-distribution values are illustrative approximations consistent with documented patterns.