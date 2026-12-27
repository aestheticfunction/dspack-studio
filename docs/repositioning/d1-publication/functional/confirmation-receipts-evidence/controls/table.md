| | Taken out | Tests that claim it | Result |
|---|---|---|---|
| **a** | The receipt is not held where its item was pressed while the list around it changes (receipt.tsx: `kept` starts false). | `R1 an outline's step (360x640\|390x844) tap` | **2 of 2 fail** |
| **b** | Put back is not kept 36 px from the control pressed (receipt-place.ts: always beside, on the side nearer that control). | `R1 an (example\|outline's step) (1440x900\|390x844) (mouse\|tap)` | **4 of 4 fail** |
| **c** | Nothing is said over Put back's place once it is pressed (receipt.tsx: `backSaid` says nothing over it). | `R2 an (example\|outline's step) (1440x900\|390x844\|320x568) (mouse\|tap)` | **6 of 6 fail** |
| **d** | An id that a receipt holds does not count as taken (editors.tsx: `taken` without the receipts' ids). | `R4 an example .section 7: edited, added, an id a receipt holds` | **1 of 1 fail** |
| **e** | Receipts do not lapse (receipts.ts: the holder keeps them whatever is shown, and gives them to whoever asks). | `R5 an example` | **3 of 3 fail** |
| **f** | Remove acts as main's does: by where the example was drawn, and its row stays until the edit is applied (editors.tsx: no receipt in the step of the press; the position, not the id). | `R1 an example (1440x900\|390x844\|320x568) (mouse\|tap)` | **None fails: 3 of 3 pass** |
| **i** | The examples' receipts are not told that another project is opened (project-chip.tsx: no `within`). | `R5 an example .*another project opened` | **None fails: 1 of 1 pass** |
| **j** | The browser's scroll anchoring stays on for the panel that scrolls a held receipt (receipt.tsx: no `holdAnchor`): the sweep's finding. | `R1 an outline's step 360x640 tap` | **1 of 1 fail** |
