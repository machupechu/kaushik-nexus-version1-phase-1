(function () {
  "use strict";

  const now = new Date();
  const iso = (offsetHours) => new Date(now.getTime() + offsetHours * 60 * 60 * 1000).toISOString();

  window.HelpDeskSeed = {
    meta: {
      version: 1,
      organization: "Northstar Financial Group",
      activeAgentId: "u-100"
    },
    accounts: [
      { userId: "u-100", email: "manager@northstar.example", password: "manager123", role: "manager" },
      { userId: "u-201", email: "employee@northstar.example", password: "employee123", role: "employee" }
    ],
    categories: ["Hardware", "Software", "Network", "Access", "Security", "Email", "Facilities IT"],
    priorities: ["Low", "Medium", "High", "Critical"],
    impacts: ["Single User", "Team", "Department", "Enterprise"],
    urgencies: ["Low", "Medium", "High", "Critical"],
    statuses: ["Open", "In Progress", "Pending", "Resolved", "Closed"],
    users: [
      { id: "u-100", name: "Avery Morgan", email: "manager@northstar.example", role: "Service Desk Manager", department: "IT Operations" },
      { id: "u-101", name: "Sam Rivera", email: "sam.rivera@northstar.example", role: "Support Analyst", department: "IT Operations" },
      { id: "u-102", name: "Mina Patel", email: "mina.patel@northstar.example", role: "Endpoint Engineer", department: "IT Operations" },
      { id: "u-201", name: "Jordan Lee", email: "employee@northstar.example", role: "Employee", department: "Finance" },
      { id: "u-202", name: "Taylor Chen", email: "taylor.chen@northstar.example", role: "HR Partner", department: "People" },
      { id: "u-203", name: "Riley Brooks", email: "riley.brooks@northstar.example", role: "Sales Lead", department: "Revenue" },
      { id: "u-204", name: "Casey Nguyen", email: "casey.nguyen@northstar.example", role: "Compliance Officer", department: "Risk" }
    ],
    assets: [
      { id: "a-001", tag: "LT-0429", name: "Dell Latitude 7440", ownerId: "u-201", type: "Laptop", status: "Assigned", location: "HQ Floor 18" },
      { id: "a-002", tag: "MB-1182", name: "MacBook Pro 14", ownerId: "u-203", type: "Laptop", status: "Assigned", location: "Remote" },
      { id: "a-003", tag: "NW-CORE-02", name: "Core Switch 02", ownerId: "u-100", type: "Network", status: "Production", location: "Data Room A" },
      { id: "a-004", tag: "PR-0041", name: "SecurePrint East", ownerId: "u-202", type: "Printer", status: "Production", location: "HQ Floor 12" }
    ],
    tickets: [
      {
        id: "t-1001",
        title: "VPN disconnects during payroll upload",
        requesterId: "u-201",
        assigneeId: "u-101",
        category: "Network",
        priority: "High",
        impact: "Department",
        urgency: "High",
        status: "In Progress",
        assetId: "a-001",
        description: "Finance users lose VPN connectivity while uploading payroll files to the banking portal.",
        createdAt: iso(-38),
        updatedAt: iso(-3),
        dueDate: iso(5),
        resolution: "",
        comments: [
          { id: "c-1", authorId: "u-101", createdAt: iso(-30), body: "Confirmed drops happen only on split tunnel profile. Network team is reviewing logs." },
          { id: "c-2", authorId: "u-100", createdAt: iso(-6), body: "Escalated to network engineering because payroll cutoff is today." }
        ]
      },
      {
        id: "t-1002",
        title: "New hire laptop provisioning for HR specialist",
        requesterId: "u-202",
        assigneeId: "u-102",
        category: "Hardware",
        priority: "Medium",
        impact: "Single User",
        urgency: "Medium",
        status: "Pending",
        assetId: "",
        description: "Prepare standard HR image, password manager, VPN, and compliance training shortcuts for Monday onboarding.",
        createdAt: iso(-12),
        updatedAt: iso(-1),
        dueDate: iso(28),
        resolution: "",
        comments: [
          { id: "c-3", authorId: "u-102", createdAt: iso(-2), body: "Awaiting final manager approval for hardware assignment." }
        ]
      },
      {
        id: "t-1003",
        title: "Mailbox rule created suspicious forwarding",
        requesterId: "u-204",
        assigneeId: "u-100",
        category: "Security",
        priority: "Critical",
        impact: "Enterprise",
        urgency: "Critical",
        status: "Open",
        assetId: "",
        description: "Compliance detected a forwarding rule sending messages to an external address from a shared mailbox.",
        createdAt: iso(-2),
        updatedAt: iso(-1),
        dueDate: iso(2),
        resolution: "",
        comments: []
      },
      {
        id: "t-1004",
        title: "CRM desktop client fails after update",
        requesterId: "u-203",
        assigneeId: "u-101",
        category: "Software",
        priority: "Medium",
        impact: "Team",
        urgency: "Medium",
        status: "Resolved",
        assetId: "a-002",
        description: "Revenue team reports that the CRM desktop client crashes on launch after the latest application update.",
        createdAt: iso(-80),
        updatedAt: iso(-18),
        dueDate: iso(-8),
        resolution: "Rolled back the desktop client to the approved build and disabled automatic update policy for the affected group.",
        comments: [
          { id: "c-4", authorId: "u-101", createdAt: iso(-18), body: "Resolution confirmed by requester after restart." }
        ]
      }
    ],
    articles: [
      {
        id: "k-001",
        title: "Reset Microsoft 365 MFA for a verified employee",
        category: "Access",
        body: "Verify identity through the employee profile and manager callback. In Entra admin center, revoke current sessions, require re-registration, and confirm the user can complete sign-in from a trusted device.",
        updatedAt: iso(-90),
        authorId: "u-100"
      },
      {
        id: "k-002",
        title: "Standard laptop provisioning checklist",
        category: "Hardware",
        body: "Assign asset tag, run endpoint enrollment, apply department software group, confirm disk encryption, validate VPN, install printer profile, and record handoff notes in the ticket.",
        updatedAt: iso(-60),
        authorId: "u-102"
      },
      {
        id: "k-003",
        title: "Triage suspicious mailbox forwarding",
        category: "Security",
        body: "Disable forwarding rule, preserve audit logs, revoke sessions, rotate credentials, run message trace, and escalate to security if external delivery occurred.",
        updatedAt: iso(-12),
        authorId: "u-100"
      }
    ],
    audit: [
      { id: "e-1", at: iso(-38), actorId: "u-100", action: "System initialized with production seed data." }
    ]
  };
})();
