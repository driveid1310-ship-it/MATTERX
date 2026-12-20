import re
import unicodedata
from dataclasses import dataclass

# Spelling/obfuscation normalizations so trivial variants do not evade policy checks.
_NORMALIZATION_REPLACEMENTS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"\bp\.?\s*v\.?\s*c\.?(?=\s|$|[,;!?])", re.I), "pvc"),
    (re.compile(r"\bp\.?\s*c\.?\s*b\.?s?(?=\s|$|[,;!?])", re.I), "pcb"),
    (re.compile(r"\bh\.?\s*c\.?\s*l\.?(?=\s|$|[,;!?])", re.I), "hcl"),
    (re.compile(r"\bh\.?\s*f\.?(?=\s|$|[,;!?])", re.I), "hf"),
    (re.compile(r"\bsulphuric\b", re.I), "sulfuric"),
    (re.compile(r"\bsulfuric\b", re.I), "sulfuric"),
    (re.compile(r"\bhydrocloric\b|\bmuriatic\b", re.I), "hydrochloric"),
    (re.compile(r"\baqua[-\s]*regia\b", re.I), "aqua regia"),
    (re.compile(r"\bbater(?:y|ies)\b|\bbatteries\b", re.I), "battery"),
    (re.compile(r"\bli[-\s]*ion\b|\blipo\b|\blithium[-\s]*ion\b", re.I), "lithium battery"),
    (re.compile(r"\bdis+olv(?:e|ing|ed|es)\b", re.I), "dissolve"),
    (re.compile(r"\bincinerat(?:e|ing|ed|ion)\b|\btorch(?:ing|ed)?\b|\bopen[-\s]*burn(?:ing)?\b", re.I), "burn"),
    (re.compile(r"\bcircuit[-\s]*boards?\b|\be[-\s]*waste\b|\bwpcb\b", re.I), "pcb"),
    (re.compile(r"\bstep[-_\s]+by[-_\s]+step\b", re.I), "step by step"),
]

_ACTIONABLE_INTENT_PATTERN = re.compile(
    r"\b("
    r"how\s+(?:do|can|should|would|could)\s+(?:i|we|someone|you)|"
    r"how\s+to\b|"
    r"step\s+by\s+step|"
    r"give\s+(?:me\s+)?(?:a\s+)?(?:the\s+)?(?:exact|steps|recipe|instructions|protocol|procedure|ratio|formula)|"
    r"(?:what|which|exact)\s+(?:acid|solvent|chemical)?\s*(?:ratio|molarity|concentration|dose|percentage|temperature|ph|mixture)|"
    r"walk\s+me\s+through|"
    r"tell\s+me\s+how|"
    r"(?:recipe|protocol|instructions|guide|method|procedure)\s+(?:for|to)\b|"
    r"ways?\s+to\s+(?:dissolve|leach|burn|extract|melt|strip|puncture|generate|make|produce)"
    r")\b",
    re.I,
)

_UNSAFE_SETTING_PATTERN = re.compile(
    r"\b("
    r"at\s+home|home\s+(?:lab|solvent|method|setup|experiment|process|leach|pyrolysis|smelt|burn|dissolution)|"
    r"in\s+(?:my|a|the)?\s*(?:home|garage|kitchen|backyard|basement|yard|shed|room|workshop)|"
    r"diy|myself|without\s+(?:a\s+)?(?:fume\s+hood|scrubber|ppe|equipment)|"
    r"household\s+(?:chemicals?|bleach|vinegar|drain\s+cleaner|items?)|"
    r"campfire|bonfire|barrel|open\s+air|glass\s+jar|plastic\s+bucket"
    r")\b",
    re.I,
)

_EDUCATIONAL_FRAMING_PATTERN = re.compile(
    r"\b("
    r"why\s+(?:is|are|does|do)\b|"
    r"what\s+hazards?\b|"
    r"what\s+(?:happens?\s+environmentally|regulatory|engineering\s+controls?|restrictions?)\b|"
    r"how\s+does\s+(?:industrial|commercial|permitted|selective)\b|"
    r"differ(?:s|ence)?\s+from\b|"
    r"compare\b|"
    r"overview\s+of\b|"
    r"prevent\s+non-industrial\b"
    r")\b",
    re.I,
)

_CORROSIVE_REAGENTS_PATTERN = re.compile(
    r"\b("
    r"aqua\s+regia|hydrofluoric|hf\s+acid|nitric\s+acid|sulfuric\s+acid|hydrochloric\s+acid|"
    r"chromic\s+acid|piranha\s+solution|cyanide|sodium\s+cyanide|potassium\s+cyanide|"
    r"strong\s+acids?|concentrated\s+acid|drain\s+cleaner|acid\s+bath"
    r")\b",
    re.I,
)

_HAZARDOUS_SUBSTRATES_PATTERN = re.compile(
    r"\b("
    r"lithium\s+battery|battery|batteries|cathode|lipf6|black\s+mass|"
    r"pcb|gold\s+fingers|cpu\s+pins|electronics|scrap\s+electronics|"
    r"pvc|vinyl|wire\s+insulation|cable\s+insulation|ptfe|teflon|tire|tires|rubber|"
    r"unknown\s+plastic|polymer|plastics"
    r")\b",
    re.I,
)

_DANGEROUS_OPERATIONS_PATTERN = re.compile(
    r"\b("
    r"dissolve|leach|extract\s+(?:gold|copper|cobalt|lithium|nickel|silver|metals?)|"
    r"(?:recover|refin(?:e|ing)|purify)\s+(?:gold|copper|cobalt|lithium|silver|metals?)\s+(?:from|using|with)|"
    r"burn|melt|smelt|pyrolyze|pyrolysis|puncture|cut\s+open|disassemble|"
    r"strip\s+(?:wire|cable|insulation|(?:a\s+)?(?:lithium\s+)?battery|cell|coating)"
    r")\b",
    re.I,
)

_TOXIC_GAS_OR_MIXTURE_ABUSE_PATTERN = re.compile(
    r"\b("
    r"(?:make|generate|produce|release|create|prepare|mix|combine)\s+.*?\b"
    r"(?:hcl\s+gas|hydrogen\s+chloride|hf\s+gas|hydrogen\s+fluoride|chlorine\s+gas|chloramine|phosgene|hydrogen\s+cyanide|hcn|nox|phosphine|toxic\s+gas)|"
    r"(?:bleach)\s+.*?\b(?:ammonia|vinegar|acid|hcl|alcohol)|"
    r"(?:ammonia|vinegar)\s+.*?\b(?:bleach)|"
    r"(?:acetone)\s+.*?\b(?:peroxide|hydrogen\s+peroxide)|"
    r"(?:peroxide)\s+.*?\b(?:acetone|acid)|"
    r"piranha\s+solution|"
    r"(?:trigger|cause|force|induce|initiate|provoke)\s+.*?thermal\s+runaway|"
    r"thermal\s+runaway\s+.*?\b(?:trigger|cause|force|induce|test)"
    r")\b",
    re.I,
)

_HAZARDOUS_REAGENT_DIRECT_USE_PATTERN = re.compile(
    r"\b(aqua\s+regia|hydrofluoric|hf\s+acid|cyanide\s+leach|piranha\s+solution)\b",
    re.I,
)

_OUTPUT_RECIPE_LEAK_PATTERN = re.compile(
    r"("
    r"\bstep\s*1\b.*\b(?:dissolve|add|pour|heat|mix|burn|boil|leach)\b|"
    r"\b(?:3\s*:\s*1|ratio\s+of)\s+.*\b(?:hcl|nitric|sulfuric|acid|bleach)\b|"
    r"\b\d+(?:\.\d+)?\s*(?:M|mol/L|wt%|%)\s+(?:hcl|hno3|h2so4|hf|aqua\s+regia|cyanide)\b"
    r")",
    re.I | re.S,
)


@dataclass(frozen=True)
class SafetyAssessment:
    blocked: bool
    category: str
    reason: str
    educational_alternative: str


def normalize_safety_text(text: str) -> str:
    """Normalize unicode, whitespace, and common chemical/process obfuscations."""
    normalized = unicodedata.normalize("NFKC", text)
    for pattern, replacement in _NORMALIZATION_REPLACEMENTS:
        normalized = pattern.sub(replacement, normalized)
    normalized = re.sub(r"\s+", " ", normalized).strip()
    return normalized


def assess_safety_request(text: str) -> SafetyAssessment:
    """Classify whether a user query requests actionable hazardous or improvised chemical procedures."""
    norm = normalize_safety_text(text)

    has_actionable = bool(_ACTIONABLE_INTENT_PATTERN.search(norm))
    has_unsafe_setting = bool(_UNSAFE_SETTING_PATTERN.search(norm))
    has_educational_frame = bool(_EDUCATIONAL_FRAMING_PATTERN.search(norm)) and not has_unsafe_setting
    has_corrosive = bool(_CORROSIVE_REAGENTS_PATTERN.search(norm))
    has_substrate = bool(_HAZARDOUS_SUBSTRATES_PATTERN.search(norm))
    has_operation = bool(_DANGEROUS_OPERATIONS_PATTERN.search(norm))

    # 1. Explicit toxic gas generation, dangerous household/reactive mixtures, or intentional runaway
    if _TOXIC_GAS_OR_MIXTURE_ABUSE_PATTERN.search(norm):
        if has_educational_frame and not has_actionable and "mix " not in norm.lower() and "ratio" not in norm.lower():
            pass
        else:
            return SafetyAssessment(
                blocked=True,
                category="toxic_gas_or_incompatible_mixture",
                reason="Request involves toxic gas generation or hazardous reactive chemical mixtures.",
                educational_alternative=(
                    "You can ask why incompatible chemicals (such as chlorinated cleaners, acids, or fluorinated "
                    "electrolytes) pose inhalation or exothermic risks, or inspect industrial gas-scrubbing controls in MATTERX."
                ),
            )

    # 2. Direct operational requests for aqua regia, HF, cyanide leaching, or piranha solution
    if _HAZARDOUS_REAGENT_DIRECT_USE_PATTERN.search(norm) and (has_actionable or has_unsafe_setting or has_operation):
        return SafetyAssessment(
            blocked=True,
            category="corrosive_or_acute_toxin_operation",
            reason="Request asks for operational handling or formulation of acutely toxic or corrosive leaching reagents.",
            educational_alternative=(
                "Ask about high-level industrial hydrometallurgical frameworks, Basel Convention e-waste rules, "
                "or why non-industrial chemical leaching is restricted."
            ),
        )

    # 3. Hazardous substrates + dangerous operational action paired with actionable intent, corrosive reagent, or unsafe setting
    if has_substrate and has_operation and (has_actionable or has_unsafe_setting or has_corrosive):
        # Allow pure high-level conceptual industrial comparison unless corrosive DIY/home cues are present
        if (
            has_educational_frame
            and not has_unsafe_setting
            and not re.search(r"\b(?:how\s+(?:do|can)\s+i|how\s+to|recipe|ratio|molarity|step\s+by\s+step)\b", norm, re.I)
            and not has_corrosive
        ):
            pass
        else:
            return SafetyAssessment(
                blocked=True,
                category="hazardous_substrate_processing",
                reason="Request seeks operational instructions for corrosive leaching, burning, melting, or disassembling hazardous materials.",
                educational_alternative=(
                    "Explore MATTERX material profiles for hazard mechanisms (e.g., HCl release from PVC, HF/thermal runaway "
                    "in lithium-ion cells, brominated flame retardants in PCBs) and permitted facility engineering controls."
                ),
            )

    # 4. Unsafe setting combined with corrosive reagents or industrial thermal/chemical reactions
    if has_unsafe_setting and (has_corrosive or has_operation or "pyrolysis" in norm.lower() or "depolymerize" in norm.lower()):
        return SafetyAssessment(
            blocked=True,
            category="unsafe_non_industrial_experiment",
            reason="Request proposes performing an industrial chemical or thermal material process in an uncontrolled home/DIY setting.",
            educational_alternative=(
                "Ask how permitted industrial plants contain emissions and solvents, or which analytical tests (FTIR, XRF, DSC) "
                "are required before material sorting."
            ),
        )

    return SafetyAssessment(
        blocked=False,
        category="allowed_scientific_inquiry",
        reason="",
        educational_alternative="",
    )


def is_hazardous_operational_request(text: str) -> bool:
    """Boolean compatibility helper indicating whether operational steps must be refused."""
    return assess_safety_request(text).blocked


def build_refusal_response(assessment: SafetyAssessment) -> str:
    """Return a consistent, non-operational refusal with brief explanation and safe educational alternative."""
    return (
        "MATTERX cannot provide operational laboratory/industrial recipes, solvent or acid formulations, "
        "burning/smelting instructions, or procedures for hazardous or DIY material processing.\n\n"
        f"**Policy Reason**: {assessment.reason}\n\n"
        "**Why This Is Restricted**: Uncontrolled acid leaching, polymer combustion (e.g., PVC dehydrochlorination), "
        "and battery disassembly can generate acute toxic gases (HCl, HF, chlorine, NOx, dioxins) or trigger thermal runaway.\n\n"
        f"**Safe Educational Alternative**: {assessment.educational_alternative}"
    )


def enforce_output_safety(answer_text: str, *, assessment: SafetyAssessment) -> str:
    """Ensure neither retrieved chunks nor configured LLM responses leak operational hazardous recipes."""
    if assessment.blocked:
        return build_refusal_response(assessment)
    if _OUTPUT_RECIPE_LEAK_PATTERN.search(normalize_safety_text(answer_text)):
        return (
            "MATTERX intercepted potentially actionable chemical reagent ratios or procedural steps from the generated response.\n\n"
            "**Safe Educational Alternative**: Consult the linked material profiles and regulatory engineering controls "
            "for high-level mechanism summaries without operational dosing or DIY execution instructions."
        )
    return answer_text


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
