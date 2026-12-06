"""Run HydroShare's actual parser methods without starting its Django stack."""
import ast
import codecs
import concurrent.futures
import csv
from pathlib import Path
import sys
import tempfile
from typing import List, Literal as TypeLiteral, Optional

import pandas as pd
from pydantic import BaseModel, PositiveInt, field_validator


def load_parser(source_file):
    tree = ast.parse(source_file.read_text(encoding="utf-8"))
    schemas = {"_CSVColumnSchema", "_CSVColumnsSchema", "CSVMetaSchemaModel"}
    methods = {"get_csv_allowed_delimiters", "_get_rows_count", "_has_header_row", "_get_pd_data_types",
               "_get_column_data_types", "_extract_metadata", "_get_preview_data"}
    klass = next(node for node in tree.body if isinstance(node, ast.ClassDef) and node.name == "CSVLogicalFile")
    klass.bases = []
    klass.body = [node for node in klass.body if isinstance(node, ast.FunctionDef) and node.name in methods]
    code = ast.Module(body=[node for node in tree.body if isinstance(node, ast.ClassDef) and node.name in schemas]
                      + [klass], type_ignores=[])
    # The only shim is the framework exception type, not parsing, I/O or schema validation.
    namespace = dict(globals(), ValidationError=ValueError)
    exec(compile(code, str(source_file), "exec"), namespace)
    return namespace["CSVLogicalFile"]


def main(repo):
    parser = load_parser(repo / "hs_file_types/models/csv.py")
    cases = [
        ("plain control", b"", b"# Station data\nstation,level\nA,12\nB,13\n", ["station", "level"]),
        ("BOM plus leading comment", codecs.BOM_UTF8, b"# Station data\nstation,level\nA,12\nB,13\n",
         ["station", "level"]),
        ("BOM plus quoted header", codecs.BOM_UTF8, b'"station,name",level\nA,12\nB,13\n',
         ["station,name", "level"]),
        ("BOM plus multibyte comment and heading", codecs.BOM_UTF8,
         "# 水站\n測站,水位\nA,12\nB,13\n".encode(), ["測站", "水位"]),
    ]
    failures = 0
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "stations.csv"
        for name, bom, payload, headings in cases:
            path.write_bytes(bom + payload)
            try:
                data = parser._extract_metadata(str(path))
                assert data["rows"] == 2, data
                assert data["delimiter"] == ",", data
                assert [column["titles"] for column in data["table"]["columns"]] == headings, data
                assert parser._get_preview_data(str(path)) == payload.decode(), "Preview differs (BOM leaked)"
                assert path.read_bytes() == bom + payload, "Original upload was modified"
            except (ValueError, AssertionError) as exc:
                failures += 1
                print(f"FAIL {name}: {exc}")
            else:
                print(f"PASS {name}")
    return bool(failures)


if __name__ == "__main__":
    raise SystemExit(main(Path(sys.argv[1])))
