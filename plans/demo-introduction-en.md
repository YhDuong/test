# Smart Evidence — Product Introduction

## What It Does

Smart Evidence turns invoices and supporting documents into clean, reliable data for
sustainability reporting. You upload the files; the system reads them, checks the
numbers, and shows you the results, with a confidence score for every value.

## The 4 Simple Steps

### Step 1 — Choose Site and Month

Pick the site and the reporting month. The system prepares a new batch for this report.

### Step 2 — Upload Your Files

Drag and drop invoices and documents (PDF, image, or Excel). Duplicate files are detected
and skipped automatically.

### Step 3 — Start the Analysis

One click, and the system runs the analysis in these steps:

1. **Read** — extract text and data from each file, whether PDF, image, or Excel.
2. **Extract** — identify the evidence values, such as amounts, units, and invoice
   information.
3. **Check** — verify the numbers automatically, including amounts and tax IDs.
4. **Score** — give every value a quality rating so you know how much to trust it.
5. **Organize** — group the results by scope and evidence type.

Live progress is shown until every file is done.

### Step 4 — Review the Results

This step summarizes the analysis for you to review:

- **Summary by scope** — extracted values grouped by indicators .
- **Totals by evidence type** — combined totals for each evidence type.
- **File-by-file details** — including invoice information such as type, number, date,
  and supplier.

Every value can be traced back to the source file it was read from, and you can open
that original file online to check whether the reading was accurate.

Once you are satisfied, you decide whether to continue to the next step: combining the
data and filling it into Enablon. This Enablon auto-fill step is not yet available, as
the third-party API has not been implemented.

## How It Works Behind the Scenes

```mermaid
flowchart LR
    A[Your Files] --> B[1 Read]
    B --> C[2 Extract]
    C --> D[3 Check]
    D --> E[4 Score]
    E --> F[5 Organize]
```

## Note on Recognition

Currently, recognition is configured and trained based on the existing files. An LLM
serves as a fallback, but when a new evidence type arrives, additional development and
configuration are still needed so the system can recognize it quickly and accurately.

## Key Benefits

| Benefit | What It Means for You |
|---------|----------------------|
| Automatic reading | Data is read automatically from PDFs, images, and Excel files |
| Automatic checks | Amounts and tax IDs are verified automatically |
| Quality score | Every value comes with a confidence rating |
| Duplicate detection | Already-uploaded files are skipped automatically |
| Multi-site and bilingual | Supports several plants; interface in Chinese and English |
| Auto-fill | Results are written into Enablon forms in one click (planned) |

## End-to-End Flow

```mermaid
flowchart LR
    A[Batch List] --> B[Step 1 Choose Site and Month]
    B --> C[Step 2 Upload Files]
    C --> D[Step 3 Start Analysis]
    D --> E[Step 4 Review Results]
    E --> F[Approve Correct Reject]
    E --> G[Enablon Auto-fill Planned]
```
