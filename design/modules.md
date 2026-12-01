# What you track: modules a family can turn off

Status: design for build, 2026-12-01.

## Problem

Xin asked on 2026-12-01: "can we have customizable modules? for example, some people might not breastfeed, so they don't need the breastfeeding module in their app. similarly, other functions might not be needed."

Today a family that never breastfeeds still sees a Breastfeed button in the log picker, a Breastfeeding card on `/care`, and breastfeeds on the Feeding card of Full day Today. Full day Today can already hide a card (design/today-widgets.md), but that only hides the card on one page of one phone. The tab, the log picker, the `/care` card and search still offer the tracker.

## Terms

- **Module**: one optional tracker, with every place in the app that offers it (its page or card, its log-picker entry, its Today card, its search entry).
- **Turned off**: the family chose not to use a module. A module that is turned off is hidden everywhere it is offered. Its data stays.
- **Solids**: the core of the app (foods, the food log, the plan, recipes, allergens, the food gallery and the journal). Solids is not a module and always stays on.

## Modules

Every module is on by default, so nothing changes for existing families.

| id | Name | What it tracks |
| --- | --- | --- |
| `breastfeeding` | Breastfeeding | Timed nursing sessions, per side |
| `bottles` | Bottles | Formula and breast-milk bottles, with amounts |
| `diapers` | Diapers | Wet, dirty, mixed and dry diapers |
| `sleep` | Sleep | Naps, nights and the next sleep window |
| `activities` | Activities | Reading, singing, tummy time and other play |
| `symptoms` | Symptoms | What the parent notices while the baby is unwell (shipped in `68c3eae`) |

Checked and left out:

- **Pumping**: the app has no pumping tracker.
- **Food gallery and journal**: both are views of the solids log, so they are part of solids.
- **Read to baby (`/read`)**: a reading shelf (rhymes and poems). Only its "Read this to baby" log buttons belong to the activities module.

## Where each module shows

When a module is turned off, every row of this table for it disappears.

| Place | breastfeeding | bottles | diapers | sleep | activities | symptoms |
| --- | --- | --- | --- | --- | --- | --- |
| Log picker (mobile log button) | Breastfeed | Bottle | Diaper | Sleep | — | Symptoms |
| Mobile tab bar, Full day view | Care tab* | Care tab* | Care tab* | Sleep tab | — | Care tab* |
| Desktop nav, Full day view | Care* | Care* | Care* | Sleep | — | Care* |
| Extras on `/more` and in the desktop More menu | Feeding & diapers* | Feeding & diapers* | Feeding & diapers* | Sleep windows | Activities | Feeding & diapers* |
| `/care` | Breastfeeding card | Bottle card, bottle history chart | Diaper card | — | — | Symptoms card |
| `/sleep` | — | — | — | the whole page | — | — |
| `/activities` | — | — | — | — | quick log, history | — |
| Idea shelves and `/read` | — | — | — | — | "Log" buttons | — |
| Full day Today card | Feeding† | Feeding† | Diapers | Sleep | Activities, Today's progress‡ | Symptoms |
| Today editor (Customize) | same rows as the cards | | | | | |
| Today before solids (under the readiness gate) | Breastfeed link | Bottle link | Diaper link | Sleep link | — | — |
| Search | breastfeeding words | bottle words | diaper words | Sleep windows | Activities | Symptoms |

\* `/care` holds four modules. Its tab, nav link and Extras row show while at least one of the four is on.

† The Feeding card shows breastfeeds and bottles. It shows while either module is on, and lists only the lines of the modules that are on. Its description in the Today editor follows ("Bottles today", "Breastfeeds today").

‡ Today's progress counts the plan food plus a goal of five activities. Without activities, five of its six segments could never fill, so the card follows the activities module.

When the sleep tab or the care tab leaves the Full day tab bar, History or Plan takes its slot, so the bar keeps two tabs on each side of the log button. With both gone, the bar is the solids bar (Today, History, Plan, More).

### A page that belongs to a module that is off

- `/sleep` with sleep off, and `/care` with all four of its modules off, show a short note instead of the page: "Turned off: Sleep", that nothing logged was deleted, a button per module that turns it back on, and a link to What you track. They do not 404, because a bookmark or an old link should explain itself.
- `/activities` with activities off shows the same note in place of the quick log and the history. The idea shelves stay, as reading pages, the way a guest sees them (no log buttons). The shelves are public content that search engines index.

### Not changed

- **History**: past entries stay where history shows them, for example the day lists and the recent-days summary on `/care`. Nothing is deleted, sync is unchanged, and a backup export contains everything. Turning a module back on brings back every card with all its data.
- **Caregiver view**: `CaregiverToday` shows the day's foods, their prep, reaction check-ins and the emergency link. Its tab bar is Today, Foods and Safety. None of that belongs to a module, so the caregiver view does not change.
- **Reminders**: push reminders are only for food check-ins and allergen maintenance.
- **The Today layout**: a turned-off module's cards keep their saved place and their show/hide state on each device. They come back where they were.

## Settings: "What you track"

A "What you track" section on `/more`, after Extras, with the anchor `#tracking`.

- Phones reach `/more` from the More tab. The Extras list just above it is the list of module pages, so the switches sit next to what they change.
- The desktop More menu gets a "What you track" link to `/more#tracking`.
- The Today editor gets a one-line hint that links there too, because a parent who looks for a missing card looks there first.
- `/account` keeps the device switches (caregiver view, Full day view). This section is a family setting, not a device setting, so it does not go there.

The section names the baby ("For Kai, on every phone in your family"). Each module is one row: an icon, the name, a one-line description, and a switch. Each change saves at once. Above the rows, one line says that solids always stays on and that turning a module off deletes nothing.

### The feeding and sleep plan

Intervention mode (the feeding and sleep plan, on `/more` below this section) schedules bottles and naps. While the plan is on:

- the Bottles and Sleep switches are disabled, and the row says why: "Stays on while the feeding and sleep plan is on."
- the app treats bottles and sleep as on, even if the saved choice says off. That covers a plan that a family switched on after they turned bottles off. Their choice comes back into force when the plan ends.

### Onboarding

Skipped. The setup wizard is four steps about solids readiness and allergy risk, and its last step is the disclaimer. A "What will you track?" step does not fit any of them, and every module starts on, so a new family loses nothing. The What you track section is one tap from the More tab.

## Storage and scope

The choice is **family-wide, per baby**: a list of turned-off module ids on the baby profile, `BabyProfile.modulesOff`.

- The baby profile already syncs to every family member through `/api/sync`, with last-write-wins on `updatedAt` (the most recent edit of the profile wins). Intervention mode and the gallery's cleared foods live there for the same reason. No new table and no new sync channel.
- Per baby is the natural unit in this app. Family membership is per baby (`baby_members`), and every log belongs to one baby. A newborn can be breastfed while the toddler is not.
- A device that is not signed in keeps the choice on its local profile. It uploads with the profile at the first sign-in.

The list stores what is **off**, not what is on. So:

- a missing or empty list means every module is on;
- a module that a later release adds is on until the family turns it off.

`normalizeModulesOff` (in `src/lib/modules.ts`) reads the saved list. It drops ids it does not know and duplicates, and it puts the rest in the default order. Turning a module on or off rewrites only that module's id and keeps ids it does not know. So an id that a newer app version saved survives an edit from an older version.

`babyProfileSchema` (sync and backup import) accepts `modulesOff` as a list of short strings, so the server keeps it.

## Edge cases

- **No baby yet**: every module is on. The What you track section asks the parent to set up a baby first.
- **Two babies**: each baby has its own list. The section names the active baby and says so.
- **Two parents edit the profile at once**: the later save wins the whole profile. This rule already applies to every profile field.
- **An app version from before this change**: it shows every module. It keeps `modulesOff` when it saves the profile, except from the profile-edit wizard, which dropped fields it did not ask about. This release fixes that wizard (it also dropped intervention mode, cleared foods and the allergen order).
- **A link to a hidden card** (`/care#breast`): the page opens at the top.
- **Before hydration**: the server does not know the local profile, so the first render shows every module, as it does for the Full day and caregiver switches. The app reads the saved choice right after.

## Out of scope

- A device-only override (one parent tracks sleep, the other does not).
- A separate module for the reading habit or for each activity.
- Renaming "Feeding & diapers" when only some of its modules are on.
