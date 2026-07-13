# SAFETY.md — Clinical Safety Limitations

## Intended use

Open Diabetes Logbook is a personal record-keeping and reporting tool for people with diabetes who take insulin, and for parents or caregivers who manage insulin records. It stores what the user chooses to record and presents descriptive summaries of those records.

## Prohibited use

The application must never be used, extended, or interpreted to:

- Recommend, calculate, or suggest an insulin dose (no bolus calculator, correction calculator, insulin-on-board, or titration).
- Tell a user to increase, decrease, delay, or skip insulin.
- Diagnose diabetes or any other condition.
- Replace a doctor, diabetes educator, or the user's prescribed management plan.
- Automatically modify an insulin entry.

## Safety language rules

- Historical insulin-per-carbohydrate or insulin summaries are always labelled: **"Historical summary only. This is not an insulin recommendation."**
- Insights use descriptive language ("The records show…", "You logged…") and never prescriptive language ("You should take…", "Increase insulin…").
- Correlation is never described as causation.
- Glucose display ranges are labelled as display preferences, not medical targets.
- Ketone entries show: "High ketones can be serious. Follow your personal sick-day or ketone plan. Seek urgent medical help when directed by your healthcare professional or when you feel seriously unwell."
- Validation messages are neutral and never contain treatment advice.

## Known limitations

- **Data-entry errors:** totals reflect what the user typed; a mistyped value produces a wrong total. Records show their source and last-updated time, and edits are flagged.
- **Imported/estimated data:** nutrition values may be estimates and are labelled as such; they are never presented as exact.
- **Missing data:** days without records are excluded from averages and reported in the data-completeness statement; missing values are skipped, not treated as zero.
- **Offline risks:** clearing browser storage or losing connectivity can delay or lose unsaved entries.
- **Emergency limitations:** the application cannot detect emergencies. Users who feel seriously unwell must follow their personal diabetes care plan and contact emergency services or a healthcare professional.

## Regulatory considerations

This software is record-keeping software. It intentionally excludes dose calculation and clinical decision support, which in many jurisdictions would classify it as a regulated medical device requiring separate clinical, regulatory, and safety review. Any future feature of that kind must not be merged without such review.

## Reporting limitations

Reports summarise user-entered records only. They contain no diagnosis unless the user typed one, and they state their data-source and completeness. They are intended to support — never replace — a conversation with a qualified healthcare professional.
