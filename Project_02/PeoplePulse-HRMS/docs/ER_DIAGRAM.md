# ER Diagram

```mermaid
erDiagram
    USER ||--o| EMPLOYEE : "has profile"
    USER ||--o{ NOTIFICATION : receives
    DEPARTMENT ||--o{ EMPLOYEE : contains
    EMPLOYEE ||--o{ EMPLOYEE : "manages (manager)"
    EMPLOYEE ||--o| DEPARTMENT : "heads (manager)"
    EMPLOYEE ||--o{ ATTENDANCE : records
    EMPLOYEE ||--o{ LEAVE : applies
    EMPLOYEE ||--o{ PAYROLL : paid
    USER ||--o{ LEAVE : "reviews (reviewedBy)"

    USER { ObjectId _id string name string email string password string role bool isActive }
    EMPLOYEE { ObjectId _id ObjectId user string employeeId ObjectId department ObjectId manager string designation string status object salary object leaveBalance }
    DEPARTMENT { ObjectId _id string name string description ObjectId manager string status }
    ATTENDANCE { ObjectId employee string date date checkIn date checkOut number workingHours bool isLate }
    LEAVE { ObjectId employee string leaveType string startDate string endDate number days string status array history }
    PAYROLL { ObjectId employee number month number year number gross number net string status }
    NOTIFICATION { ObjectId user string title string message string type bool isRead }
```

The diagram renders on GitHub and in VS Code (Markdown Preview Mermaid). Text version:

```
User 1 ──── 0..1 Employee ──── * Attendance
  │                 │  └─────── * Leave   (reviewedBy -> User)
  │                 │  └─────── * Payroll
  │                 ├── department -> Department (1 dept : many employees)
  │                 └── manager    -> Employee   (1 manager : many reports)
  └──── * Notification
Department.manager -> Employee
```
