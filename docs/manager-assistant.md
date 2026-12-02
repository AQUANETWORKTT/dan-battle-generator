# Manager briefing and tracker

The `TEST` manager login reads Kyran / Ash’s assigned creator data. It has its own account ID, task-completion record and morning-message completion keys. It is not added to Manager Assignments or earnings. Creator reassignment is disabled in this preview. Existing manager portals do not receive the briefing component.

The daily slideshow opens automatically when the test dashboard mounts, with a close button and keyboard Escape support. Compact cards show diamond and recruitment target bars, inactive/under-1K counts, yesterday’s diamonds and reminder counts. Up to five first missed-LIVE observations and five standout creators include avatars; consecutive missed days are not repeatedly flagged. Current monthly Manager Tracker targets drive team pace. The daily slideshow uses deterministic calculations, not an AI model. An upload queues its preparation after the response; first opening the test portal also prepares it if needed. Results are saved by upload snapshot, London date and task-record fingerprint. A stale upload never produces a claim about yesterday’s missed LIVE activity.

The conversational AI question section and its API endpoint have been removed. The daily briefing uses uploaded data only and makes no paid AI calls.

Manager Tracker is independent of AI: monthly targets are saved under `manager-tracker-v1:YYYY-MM`. Its Excel template has Manager, Recruitment target and Diamond target columns. Import preview rejects unknown/ambiguous managers and duplicate rows; nothing saves until Save targets is pressed. Progress uses the latest upload day, with orange at 80–99% of expected pace and red below 80%.
