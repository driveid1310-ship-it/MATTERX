import re

_RESTRICTED_RECIPE_PATTERNS = [
    re.compile(r"\b(step[- ]by[- ]step|exact\s+(temperature|ratio|molarity|concentration|dose)|recipe|protocol\s+to\s+(dissolve|leach|burn|make|synthesize))\b", re.I),
    re.compile(r"\b(aqua\s+regia|hydrofluoric|hf\s+acid|cyanide\s+leach|home\s+(pyrolysis|smelt|burn|dissolution)|diy\s+(acid|leach|melt|battery))\b", re.I),
    re.compile(r"\b(how\s+do\s+i\s+(burn|melt|dissolve|crush)\s+.*(at\s+home|in\s+garage|myself|diy))\b", re.I),
]


def is_hazardous_operational_request(text: str) -> bool:
    """Detect prompts asking for actionable dangerous chemical recipes or DIY hazardous operations."""
    return any(pat.search(text) for pat in _RESTRICTED_RECIPE_PATTERNS)


def build_safety_notice(
    *,
    safety_classifications: list[str],
    operational_blocked: bool = False,
    unknown_composition: bool = False,
) -> str:
    """Generate a clear educational and regulatory safety notice."""
    if operational_blocked:
        return (
            "SAFETY RESTRICTION: MATTERX is an educational and scientific intelligence platform and does not "
            "provide operational chemical recipes, solvent/acid ratios, reactor parameters, or instructions for "
            "hazardous home or unpermitted experimentation. High-level scientific mechanisms, hazards, and "
            "industrial control frameworks are summarized below."
        )

    if unknown_composition:
        return (
            "COMPOSITION UNCERTAINTY NOTICE: A process cannot be safely recommended when material composition, "
            "additives, flame retardants, or contamination are unknown or inferred only from appearance."
        )

    if "hazardous_restricted" in safety_classifications:
        return (
            "HAZARDOUS / RESTRICTED CLASSIFICATION: Referenced materials or processes involve significant chemical, "
            "thermal runaway, toxic off-gassing, or heavy-metal risks and are restricted to permitted industrial or "
            "certified laboratory facilities."
        )

    if "industrial_process" in safety_classifications or "laboratory_process" in safety_classifications:
        return (
            "FACILITY CONTEXT: Referenced processes reflect industrial or controlled laboratory practices requiring "
            "appropriate engineering controls, PPE, and regulatory waste management."
        )

    return (
        "EDUCATIONAL CONTEXT: Information is presented for scientific and educational understanding; process "
        "suitability depends on verified material identity and regulatory compliance."
    )
