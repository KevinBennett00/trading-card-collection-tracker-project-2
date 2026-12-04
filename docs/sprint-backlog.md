# Sprint backlog — Trading Card Collection Tracker

| Sprint | Task | Completion evidence |
| --- | --- | --- |
| Setup | Add the backlogs, a runnable Node starter, and CI. Make `dev` default and protect `dev` and `release` before implementing features. | Green starter CI run and screenshots of active branch protections. |
| MVP | Implement and test card fields, validation, and persistence (P2-02, P2-06). | Unit tests cover valid/invalid input and storage across restarts. |
| MVP | Implement and test listing and card details (P2-01, P2-03). | Empty and populated collections and missing-card behavior are exercised. |
| MVP | Implement and test add, edit and remove flows (P2-02, P2-04, P2-05). | Each flow works through the browser; tests cover invalid input and failed lookups. |
| Release | Verify clean install, syntax check, tests and start on VLab; review and merge the final `dev` to `release` PR. | Recorded verification results and screenshot of the merged PR. |
| Release | Deploy the merged release; capture each page and the cloud resource/URL; document deployment; package and inspect both ZIPs; delete lab cloud resources. | Submission ZIP, deployed screenshots, deployment document and verified resource deletion. |

Definition of done: feature work starts from `dev`; pull requests back to `dev` include the relevant tests, CI passes, and the review, approval, and merge are handled manually. Keep commits scoped and record AI contributions in commit bodies or docstrings. Keep route handlers focused on HTTP input and output, and document significant logic where it is implemented.
