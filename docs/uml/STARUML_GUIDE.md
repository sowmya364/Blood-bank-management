# Using the StarUML project

The manual recreation steps below were replaced by a ready-to-open project:

**`docs/uml/BloodBank-UML-Diagrams.mdj`**

It contains all eight diagrams required for the SE report:

1. Use Case Diagram — actors Admin, Donor, Hospital; system boundary; include relationships.
2. Class Diagram — seven JPA entity classes, four enums, attributes, operations and associations.
3. Sequence Diagram — hospital request flow and admin approval flow with transactional inventory updates.
4. Activity Diagram — login, role-based workflows, request decision and commit.
5. Statechart Diagram — `PENDING → APPROVED / REJECTED → FULFILLED` request lifecycle.
6. Component Diagram — browser, security, controllers, services, repositories, entities and MySQL.
7. Deployment Diagram — user devices, Vercel Docker/Spring Boot container and MySQL/H2 database.
8. ER Diagram — all seven tables from `src/main/resources/db/schema.sql` with keys and relationships.

## Steps

1. Install StarUML 6 or newer.
2. Open `docs/uml/BloodBank-UML-Diagrams.mdj`.
3. Expand **Blood Bank Management System** and **Blood Bank Database** in Model Explorer.
4. Double-click any diagram to open it.
5. Export as PNG/PDF from `File > Export` for the report, or use the already generated `BloodBank-UML-Diagrams.pdf`.

## Source of truth

- StarUML: `BloodBank-UML-Diagrams.mdj` (all eight diagrams).
- Generator/validator: `generate-mdj.js` (run with Node.js).
- PlantUML text sources for the first five diagrams: `usecase.puml`, `class.puml`, `sequence.puml`, `activity.puml`, `component.puml`.

See `docs/uml/README.md` for file details and regeneration commands.
