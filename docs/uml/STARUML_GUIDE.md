# Recreating the UML Diagrams in StarUML

The authoritative sources are the five `.puml` files in this folder. Follow these steps to reproduce them visually for the SE report.

## 0. Setup
1. Install StarUML (or any UML tool) on your machine.
2. Create a new project: `File > New`.
3. Add a model: right-click the project → `Add > Model`, name it `Blood Bank Management System`.

## 1. Use Case Diagram (`usecase.puml`)
1. Right-click the model → `Add Diagram > Use Case Diagram`.
2. Drag three **Actor** elements: `Admin`, `Donor`, `Hospital`.
3. Draw a **Rectangle** named `Blood Bank Management System`.
4. Inside it, add the use cases listed in `usecase.puml` (Secure Login, Manage Donors, Manage Blood Inventory, Submit Donation Availability, Submit Blood Request, Approve/Reject Request, etc.).
5. Connect each actor to its use cases with **Association** lines.
6. Add `<<include>>` dependencies: Approve/Reject Request → Manage Blood Inventory; Submit Blood Request → Search Blood Availability.
7. Export as PNG/PDF.

## 2. Class Diagram (`class.puml`)
1. Add a **Class Diagram**.
2. Create packages matching the Java packages: `shared`, `user`, `bloodgroup`, `donor`, `hospital`, `inventory`, `donation`, `request`.
3. Add classes with exactly the attributes and types from `class.puml` (visibility `-`, types `Long`, `String`, `LocalDateTime`, enums, etc.).
4. Add enum classifiers: `Role`, `RequestStatus`, `DonationStatus`, `Urgency`.
5. Draw associations with multiplicities:
   - User `1` — `0..1` Donor, User `1` — `0..1` Hospital
   - Donor `1` — `0..*` Donation, Hospital `1` — `0..*` BloodRequest
   - BloodGroup `1` — `0..*` Donor/Donation/BloodRequest, BloodGroup `1` — `1` BloodInventory
6. Add a note to Donor: “maps to table donors; DTOs, service and controller in same feature package”.

## 3. Activity Diagram (`activity.puml`)
1. Add an **Activity Diagram**.
2. Place **Initial Node** → `Open homepage` → `Login / Register` → **Decision** “Authenticated?”.
3. From the “no” branch: `Show error message` → **Activity Final**.
4. From “yes”: **Decision** “Role?” with three branches (DONOR, HOSPITAL, ADMIN).
5. Add the actions for each role exactly as in `activity.puml`; for ADMIN add the nested decision “Decision?” and “Enough units?”.
6. Merge all branches → `Transaction committed to MySQL` → **Activity Final**.

## 4. Sequence Diagram (`sequence.puml`)
1. Add a **Sequence Diagram**.
2. Create lifelines: `Hospital`, `HospitalController`, `RequestService`, `BloodRequestRepository`, `BloodInventoryRepository`, `MySQL`, `Admin`, `AdminController`.
3. Draw the request flow messages in order from `sequence.puml` (POST → service → repositories → MySQL → response).
4. Draw the approval flow with an **alt** combined fragment: “enough stock” vs “insufficient stock”.
5. Label returns with dashed lines.

## 5. Component Diagram (`component.puml`)
1. Add a **Component Diagram**.
2. Add components: Browser, Spring Security Filter Chain, Controllers, Services, Repositories, DTOs/Validation/ExceptionHandler, Entity Model, MySQL database.
3. Draw dependencies in the order: Browser → Security → Controllers → Services → Repositories → Entities → MySQL.
4. Add a note from Services to Security: “BCryptPasswordEncoder”.

## 6. Export for the report
`File > Export > PNG/PDF`, then insert the images into the SE documentation. The `.puml` files remain the source of truth if the design changes.
