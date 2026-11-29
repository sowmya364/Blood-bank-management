# StarUML diagrams (all 8)

`BloodBank-UML-Diagrams.mdj` is a ready-to-open StarUML project for the LifeLine Blood Bank Management System. It contains all eight diagrams in one file.

| # | Diagram | StarUML diagram type |
|---|---|---|
| 1 | 01 - Use Case Diagram | `UMLUseCaseDiagram` |
| 2 | 02 - Class Diagram | `UMLClassDiagram` |
| 3 | 03 - Sequence Diagram | `UMLSequenceDiagram` |
| 4 | 04 - Activity Diagram | `UMLActivityDiagram` |
| 5 | 05 - Statechart Diagram | `UMLStatechartDiagram` |
| 6 | 06 - Component Diagram | `UMLComponentDiagram` |
| 7 | 07 - Deployment Diagram | `UMLDeploymentDiagram` |
| 8 | 08 - ER Diagram | `ERDDiagram` |

## Open in StarUML

1. Install StarUML 6 or newer.
2. Choose `File > Open` and select `docs/uml/BloodBank-UML-Diagrams.mdj`.
3. In **Model Explorer**, expand **Blood Bank Management System** for diagrams 1–7 and **Blood Bank Database** for diagram 8.
4. Double-click a diagram to view it. Use `File > Export > PNG/PDF` for the SE report.

## Regenerate and validate

The project file is generated from `generate-mdj.js`, so the diagrams can be rebuilt if requirements change:

```powershell
& 'C:\tools\node\node.exe' docs\uml\generate-mdj.js
```

The generator parses the result, checks that every `_id` is unique and every `$ref` resolves, then prints the eight diagram names. It does not require the StarUML samples that were used while developing the format.

The older `.puml` files remain available for the first five diagrams. `BloodBank-UML-Diagrams.mdj` is the authoritative source for all eight.
