# HydroShare: accept UTF-8 CSV uploads with a byte-order mark

**Status: locally verified patch candidate. Not submitted to or merged into HydroShare.**

[HydroShare issue #6263](https://github.com/hydroshare/hydroshare/issues/6263) describes CSV uploads that do not enter the expected preview flow when their encoding includes a UTF-8 byte-order mark (BOM). This is a real interoperability problem: CSV files written by spreadsheet software can begin with three encoding bytes that do not belong to the first field.

## What changed

HydroShare recognizes the `.csv` extension and then parses the file before creating a CSV aggregation. If the first line starts with a BOM, the unpatched reader can mistake a leading comment for a data record, fail to recognize a quoted first field, or carry the marker into the preview. Header sniffing also tried to rewind a text stream by subtracting the character length, which does not reliably recover the position of a multibyte line.

The [patch](hydroshare-6263.patch) applies BOM-aware UTF-8 decoding consistently in validation, counting, pandas reads, header sniffing, and preview generation. It records the actual stream position before reading a candidate header line instead of estimating it. The original uploaded bytes are untouched. An integration test follows HydroShare's existing automatic-aggregation test style and checks the resulting header, row count, and preview.

## Evidence

Base: [HydroShare commit 4529dc3c49dbe3c4b21e517f6def104bf3488725](https://github.com/hydroshare/hydroshare/commit/4529dc3c49dbe3c4b21e517f6def104bf3488725). The harness runs HydroShare's actual metadata and preview methods, pandas parsing, and Pydantic validation; it only isolates those methods from Django. It uses synthetic station records, not the reporter's data.

| Fixture | Before | After |
|---|---|---|
| Plain UTF-8 control | Pass | Pass |
| UTF-8 BOM + leading comment | Rejected | Pass |
| UTF-8 BOM + quoted first heading | Parser error | Pass |
| UTF-8 BOM + multibyte comment and headings | Rejected | Pass |

[Before output](before.txt) · [After output](after.txt). Ran on Python 3.12.16, pandas 2.2.3, and Pydantic 2.13.4. The patch also applied cleanly against the pinned base and passed Python compilation checks. The Django/S3-backed integration test was added but not run here because the HydroShare application stack was unavailable. The live HydroShare service was not modified or tested by uploading files.

## Reproduce locally

From this portfolio folder, use a trusted HydroShare checkout and install the harness dependencies in a virtual environment:

```sh
git clone https://github.com/hydroshare/hydroshare.git hydroshare
git -C hydroshare checkout --detach 4529dc3c49dbe3c4b21e517f6def104bf3488725
python -m pip install 'pandas==2.2.3' 'pydantic==2.13.4'
python reproduce.py hydroshare  # expected failing cases in the baseline
git -C hydroshare apply "$PWD/hydroshare-6263.patch"
python reproduce.py hydroshare  # expected four passing cases
```

In a configured HydroShare test environment, run the added integration test from its checkout:

```sh
python manage.py test hs_composite_resource.tests.test_composite_resource_auto_aggregate.CompositeResourceTestAutoAggregate.test_auto_aggregate_csv_with_utf8_bom --noinput
```

The patch carries context from HydroShare, whose BSD 3-Clause terms are preserved in [LICENSE-HydroShare.txt](LICENSE-HydroShare.txt). Prepared with Codex.
