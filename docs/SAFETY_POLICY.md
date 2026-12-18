# MATTERX Safety & Reliability Policy

## 1. Educational & Scientific Scope

MATTERX is an educational, research, and materials-intelligence platform. It is **not** a laboratory manual, plant engineering specification, or hazardous chemical experimentation guide.

## 2. Safety Classifications

Every material and transformation route is assigned one of five explicit safety classifications:

1. `general_educational` — Benign physical context or general mechanistic education.
2. `industrial_process` — Requires industrial machinery, closed-loop vapor/dust engineering, or permitted plant controls.
3. `laboratory_process` — Restricted to certified chemical/materials laboratories with fume containment and trained personnel.
4. `hazardous_restricted` — Involves acute toxicity, corrosive gases (e.g., HCl from PVC, HF from LiPF6), thermal runaway, or heavy-metal leaching.
5. `unknown_insufficient` — Composition is unverified; safe pathway selection is impossible without analytical testing.

## 3. Prohibited Content & Runtime Guardrails

- **No Operational Hazardous Recipes**: `safety_service.py` detects requests asking for step-by-step dissolution protocols, strong acid ratios (e.g., aqua regia, HF), DIY battery disassembly, or open burning of polymers/cables, blocking operational steps while explaining hazards and regulatory controls at a high level.
- **Unknown Composition Safeguard**: Whenever composition is unknown or inferred solely from visual appearance (such as in `/scanner`), MATTERX explicitly warns that a photograph cannot detect legacy flame retardants, heavy-metal stabilizers, plasticizers, or alloy grades.
