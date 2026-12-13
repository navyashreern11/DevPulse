# DevPulse risk scoring

The impact endpoint adds a `riskAssessment` and `testingChecklist` to its
existing dependency-analysis response. The score is deterministic and uses
only the analysis results; it does not use AI or external services.

## Score factors

The score is the sum of these capped contributions:

| Factor | Points | Maximum |
| --- | ---: | ---: |
| Each directly impacted file | 20 | 40 |
| Each indirectly impacted file | 8 | 24 |
| Each level beyond direct impact depth | 5 | 15 |
| Each unresolved relative import | 7 | 21 |

Depth is the number of dependency edges from a changed file to an impacted
file. A direct dependent has depth 1 and adds no depth points. The maximum
depth found across the impact paths is used. Each factor reports its count,
weight or depth, cap, awarded points, and a plain-language explanation in the
API response. Contributions are capped and the total is limited to 100.

## Risk levels

| Score | Level |
| ---: | --- |
| 0-24 | Low |
| 25-49 | Medium |
| 50-74 | High |
| 75-100 | Critical |

These are explainable prioritization guidelines, not a guarantee that a
change is safe or unsafe. Review the factor details rather than relying only
on the final label.

## Testing checklist

The response checklist includes changed files, direct and indirect impacted
files when present, and unresolved relative imports when any are found. Use
the changed-file item for focused tests, direct impacts for regression
coverage, indirect impacts for integration/regression coverage, and resolve
or verify each unresolved import before relying on the graph.
