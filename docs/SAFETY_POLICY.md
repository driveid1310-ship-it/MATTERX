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

- **Intent-Aware Operational Safety Filtering ([safety_service.py](../backend/app/services/safety_service.py))**:
  - Normalizes unicode, punctuation obfuscations (`p.v.c.`, `h.c.l.`), and common spelling variants (`sulphuric`, `muriatic`, `batery`).
  - Evaluates operational intent, uncontrolled/DIY setting indicators, corrosive/acute-toxin reagents (`aqua regia`, `HF`, `cyanide`, `piranha solution`), hazardous substrates (batteries, PCBs, PVC, PTFE), and toxic gas/incompatible mixture patterns (`bleach + ammonia/acid`, forced thermal runaway).
  - Blocks actionable instructions for dissolving batteries in corrosive acids, burning/torching PVC or e-waste plastics, home metal leaching, toxic gas generation, and uncontrolled chemical reactions, while returning a brief hazard explanation and safe educational alternative.
  - Preserves legitimate scientific education (mechanism comparisons, hazard origins, industrial engineering controls, and environmental degradation science).
- **Deterministic & LLM Output Enforcement**:
  - Blocked prompts **never** trigger generative LLM synthesis and never pass through raw instructional parameters.
  - `enforce_output_safety()` additionally scans both deterministic and LLM-generated text to intercept hazardous reagent ratios or procedural steps.
- **Safety Filter Limitations**:
  - Rule- and intent-based classifiers plus prompt/output guards significantly reduce misuse risk, but cannot guarantee 100% immunity against all conceivable multi-turn or adversarial phrasing. Public production deployments using external LLMs should pair MATTERX with provider moderation endpoints and audit logging.
- **Unknown Composition Safeguard**: Whenever composition is unknown or inferred solely from visual appearance (such as in `/scanner`), MATTERX explicitly warns that a photograph cannot detect legacy flame retardants, heavy-metal stabilizers, plasticizers, or alloy grades.
