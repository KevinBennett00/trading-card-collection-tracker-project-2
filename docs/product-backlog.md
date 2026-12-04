# Product backlog — Trading Card Collection Tracker

Goal: Reimplement the Project 1 MVP as a Node.js web application. Card records retain the name, game, set name, and card number. The product is a personal collection tracker; marketplace features, images, and accounts are not part of this baseline.

| ID | Priority | User story | Acceptance criteria |
| --- | --- | --- | --- |
| P2-01 | Must | As a collector, I can view my collection. | The browser lists existing cards, and an empty collection has a clear empty state. |
| P2-02 | Must | As a collector, I can add a card. | A form accepts the four card fields; valid cards appear in the list, and invalid input shows feedback without storing the card. |
| P2-03 | Must | As a collector, I can open a card's details. | The detail page displays the selected card's fields; a missing card returns a useful not-found response. |
| P2-04 | Must | As a collector, I can edit a card. | The edit form starts with the current values; valid changes are saved, and invalid changes leave the existing record intact. |
| P2-05 | Must | As a collector, I can remove a card. | I can confirm removal, and the removed card no longer appears in the collection. |
| P2-06 | Must | As a collector, I can return to my saved collection. | Adds, edits, and removals persist after an application restart. |

Before implementing validation, compare the planned rules and edge cases with the original Project 1 MVP so the web version preserves its behavior.
