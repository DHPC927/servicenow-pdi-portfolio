# Import a CSV of incidents — Data Source, Import Set, Transform Map with Coalesce, and an onBefore script that cleans the messy rows

Loading data from a file is the import-set interview staple: a **Data Source**
holding a CSV, a **staging table** the platform builds from the header row, a
**Transform Map** that says which staging column lands in which Incident
field, **Coalesce** on Number so a second import updates instead of
duplicates, and a **transform script** for the rows a plain mapping cannot
fix. The CSV here has five incidents and two deliberately bad rows (a blank
urgency, a state called *Pending* that does not exist). Built 2026-11-20
(IST) on dev410303, every click mine; run twice — the second run is the
proof that Coalesce works (0 inserts, 3 updates, 2 ignored, still five
incidents).

| | |
|---|---|
| Instance | dev410303.service-now.com (Global scope) |
| CSV | [`src/incident-import-sample.csv`](src/incident-import-sample.csv) — 5 rows: number, short_description, impact, urgency, caller, state · row 3 has a blank urgency, row 4 has state *Pending* |
| Data Source | **Incident CSV** · Type *File* · Format *CSV* · File retrieval method *Attachment* · Import set table label *Incident CSV Import* → table `u_incident_csv_import` (6 string columns created from the header row) |
| Transform Map | **Incident CSV to Incident** · source `u_incident_csv_import` → target `incident` · Run business rules ✓ · Enforce mandatory fields *No* · Copy empty fields ✗ · order 100 |
| Field Maps | `u_number → Number` **Coalesce ✓** · `u_short_description → Short description` · `u_impact → Impact` · `u_caller → Caller` (matched on display name, Choice action **ignore**) |
| Transform Script | **onBefore**, order 100 — [`src/incident-csv-onbefore-transform.js`](src/incident-csv-onbefore-transform.js): blank urgency → 3, state label → stored value, unknown label → New (1) |
| Runs | TH0001001: 5 inserts · TH0001002 (same CSV loaded again): 0 inserts, **3 updates, 2 ignored** — five incidents before and after, same sys_ids |
| Update set | **Incident CSV Import v1.0.0** — Complete, 16 records, exported: [`export/incident-csv-import-v1.0.0-update-set.xml`](export/incident-csv-import-v1.0.0-update-set.xml) |

Record-by-record, with sys_ids: [`src/definition.md`](src/definition.md)

## Build

| Step | Proof |
|---|---|
| Local Update Sets → New → *Incident CSV Import v1.0.0* (Global) → Submit and Make Current | — |
| System Import Sets → Administration → Data Sources → New: Name *Incident CSV*, Import set table label *Incident CSV Import*, Type *File*, Format *CSV*, File retrieval method *Attachment* → Submit; paperclip → the CSV attached | [01](proof/01-data-source-csv-attached.jpg) |
| Data Source → Related Links → **Load All Records** → ImportProcessor Complete / Success, *Processed: 5, inserts 5* — the staging table `u_incident_csv_import` now exists with six `u_` columns | [02](proof/02-load-all-records-5-inserted.jpg) |
| System Import Sets → Transform Maps → New: Name *Incident CSV to Incident*, Source table *Incident CSV*, Target table *Incident*, Run business rules ✓, Enforce mandatory fields *No* → Save | [03](proof/03-transform-map-saved.jpg) |
| Field Maps → New, four times: `u_number → Number` with **Coalesce** ticked; `u_short_description → Short description`; `u_impact → Impact`; `u_caller → Caller` with Choice action **ignore**, Referenced value field name blank | [04](proof/04-field-maps-coalesce-on-number.jpg) |
| Transform Scripts → New: When *onBefore*, Order 100, the script pasted (first attempt used a remembered wrapper with `isUpdate` — see *Things worth knowing*) | [05](proof/05-transform-script-onbefore.jpg) |
| Import Sets → ISET0010001 → Related Links → **Transform** → tick the map → Transform → Complete / Success | [06](proof/06-first-transform-complete.jpg) |
| Data Source → **Load All Records** again (ISET0010002, 5 pending rows) → Import Sets → ISET0010002 → Transform | [07](proof/07-transform-history-two-runs.jpg) |
| ISET0010002's rows after the run: INC0020002/4/5 **Updated**, INC0020001/3 **Ignored** (*No field values changed*), every row pointing at its existing incident | [08](proof/08-reimport-rows-updated-ignored.jpg) |
| Incident list `number starts with INC00200`: still 5 rows, priorities 5 / 3 / 4 / 1 / 4, states New / In Progress / New / New / On Hold | [09](proof/09-incidents-after-reimport.jpg) |
| Update set → State **Complete** → Update → related link *Export to XML* → 16 records, 52,592 bytes | [10](proof/10-update-set-complete-16-records.jpg) |

## What the CSV asked for, and what landed

| Row | CSV impact / urgency / state | Fixed by | Incident after run 2 |
|---|---|---|---|
| INC0020001 Printer on floor 3 not printing | 3 / 3 / New | — | P5, **New**, urgency 3, Abel Tuter |
| INC0020002 VPN drops every ten minutes | 2 / 2 / In Progress | label → `2` | P3, **In Progress**, urgency 2, Fred Luddy |
| INC0020003 Email stuck in outbox | 2 / *(blank)* / New | blank urgency → `3` | P4, **New**, urgency 3, Beth Anglin |
| INC0020004 Laptop battery swelling | 1 / 1 / *Pending* | unknown label → `1` | **P1**, **New**, urgency 1, Abel Tuter |
| INC0020005 Need access to the shared drive | 3 / 2 / On Hold | label → `3` | P4, **On Hold**, urgency 2, Fred Luddy |

Priority is not in the CSV on purpose: this PDI's before business rule
*Priority from urgency and impact* (Task 6) recomputes it on every insert and
update, so the import carries impact + urgency and the rule does the rest.
The brief's "blank priority defaults to 3" became "blank urgency defaults to
3" for the same reason — a priority set by the import would be overwritten a
millisecond later.

## How the pieces fit

1. **Data Source** (`sys_data_source`) — *where the data comes from*: a file
   attached to the record, read as CSV, first line as the header.
2. **Load All Records** — reads the file into an **Import Set**
   (`sys_import_set`, one per load, ISET…) whose rows live in the **staging
   table** `u_incident_csv_import`. The platform creates that table on the
   first load, one string column per header (`u_number`, `u_urgency`, …),
   extending `sys_import_set_row`. Nothing has touched Incident yet.
3. **Transform Map** (`sys_transform_map`) — *staging table → target table*,
   with one **Field Map** (`sys_transform_entry`) per column. **Coalesce** on a
   field map makes that field the key: before writing, the transformer looks
   for an incident with the same Number; found → update, not found → insert.
4. **Transform Script** (`sys_transform_script`, *onBefore*) — runs once per
   row after the field maps are applied and before the target is saved;
   `source` is the staging row, `target` the incident about to be written.
   Anything a plain copy cannot do (defaults, label-to-value translation,
   validation) goes here.
5. **Transform** — runs the map over an import set; the result is a
   **Transform History** row (TH…, inserts / updates / ignored / errors) and
   each staging row gets an *Import State* (inserted / updated / ignored /
   error) plus a pointer to its target record.

## Things worth knowing

- **The first run silently did nothing useful, and the banner still said
  Success.** My transform-script wrapper was written from memory as
  `(function transformRow(source, target, map, log, isUpdate) {…})(source, target, map, log, isUpdate);`.
  On this release `isUpdate` is not a variable the transformer provides, so
  every row threw `ReferenceError: "isUpdate" is not defined` *before the
  body ran*, the incidents were created with platform defaults (urgency 3,
  state New, so priorities 5 / 4 / 4 / 3 / 5), and the run reported
  *Complete · Success · errors 0*. Only the **Import Log** showed the five
  errors. This instance's own template is
  `(function runTransformScript(source, map, log, target) {…})(source, map, log, target);`
  — use the template the form gives you, and read the Import Log after every
  transform, not the green box.
- **`log.info()` from a transform script never reaches the Import Log here.**
  System property `glide.importlog.info.allowed_sources` is
  `INTEGRATION_STUDIO`, so info-level lines from ordinary transforms are
  dropped. Use `log.warn()` / `log.error()` if you want to see the fix-ups
  listed. The script keeps `log.info` because that is what the brief's
  "log it" means in most shops; the property is the thing to know.
- **Coalesce "ignored" is not an error.** Rows whose incident already matched
  field-for-field come back *ignored — No field values changed* and the
  incident's `sys_mod_count` stays put (INC0020001 and INC0020003 are still
  at 0). TH0001002 therefore reads 3 updates + 2 ignored, not 5 updates.
- **State and urgency go through the script, not field maps, on purpose.**
  A field map onto a choice field defaults to *Choice action = create*: an
  unknown value such as *Pending* would have been **added as a new choice
  on Incident** rather than rejected. The script translates labels to the
  stored values and anything unknown becomes New.
- **Caller is a reference, so its field map needed *Choice action = ignore*.**
  The default *create* would insert a new `sys_user` for a misspelled name.
  Matching is on the display value (Name) because *Referenced value field
  name* is blank; all three callers exist in the demo data. The box only
  appears once Target field is chosen, and the first save went in as
  *create* — re-opened and fixed before the run.
- **The update set carries the data source but not its CSV.** Attachments
  (`sys_attachment`) are not tracked by update sets, so after importing this
  XML elsewhere, attach the CSV again before *Load All Records*. What *is* in
  the 16 records: data source, staging table + its 7 dictionary rows, the
  auto-created module, transform map, 4 field maps, transform script.
- **No P1 flow fired for INC0020004** even though it is a P1 now: it was
  inserted as P3 (the broken first run) and became P1 on the coalesce
  update; this PDI's P1 flows (Tasks 7–9) trigger on create.
- **Instance clock.** The UI shows UTC−8 (admin's time zone); the Table API
  is UTC; IST is UTC+5:30. A "today" filter typed with the IST date finds
  nothing late at night.
