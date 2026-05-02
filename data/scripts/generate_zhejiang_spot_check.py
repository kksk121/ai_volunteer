#!/usr/bin/env python3
"""Generate manual spot-check CSVs for Zhejiang admission-history data.

The script reads cleaned/import_ready CSV files only and never writes back to
production data. Outputs are deterministic so repeated runs are easy to diff.
"""

from __future__ import annotations

import csv
import random
import re
from collections import defaultdict
from pathlib import Path
from typing import Dict, Iterable, List

ROOT = Path(__file__).resolve().parents[2]
LOG_DIR = ROOT / "data" / "logs"
RANDOM = random.Random(20250502)
YEARS = [2022, 2023, 2024, 2025]
OUTPUT_FIELDS = [
    "year",
    "sampleType",
    "schoolCode",
    "schoolName",
    "majorCode",
    "majorName",
    "minScore",
    "minRank",
    "planCount",
    "sourceUrl",
    "issueReason",
    "manualCheckResult",
    "manualNotes",
]


def candidate_paths(year: int) -> List[Path]:
    return [
        ROOT / "data" / "import_ready" / f"admission_history_zhejiang_{year}.csv",
        ROOT / "data" / "import_ready" / f"admission_history_zhejiang_{year}_segment1_real_normalized.csv",
        ROOT / "data" / "import_ready" / f"admission_history_zhejiang_{year}_segment1_real.csv",
        ROOT / "data" / "cleaned" / "zhejiang" / "admission_history" / f"admission_history_zhejiang_{year}_cleaned.csv",
        ROOT / "data" / "cleaned" / "zhejiang" / "admission_history" / f"admission_history_zhejiang_{year}_segment1.csv",
    ]


def find_source(year: int) -> Path:
    for path in candidate_paths(year):
        if path.exists():
            return path
    raise FileNotFoundError(f"No admission-history CSV found for {year}")


def to_int(value) -> int | None:
    if value is None:
        return None
    text = str(value).replace(",", "").strip()
    if not text:
        return None
    try:
      return int(float(text))
    except ValueError:
      return None


def read_rows(year: int) -> List[Dict[str, str]]:
    for path in candidate_paths(year):
        if not path.exists():
            continue
        rows: List[Dict[str, str]] = []
        with path.open("r", encoding="utf-8-sig", newline="") as f:
            reader = csv.DictReader(f)
            for row in reader:
                rank = to_int(row.get("minRank"))
                if rank and rank > 0:
                    row["_sourcePath"] = str(path)
                    row["_minRankInt"] = rank
                    rows.append(row)
        if rows:
            return rows
    raise FileNotFoundError(f"No ranked admission-history rows found for {year}")


def sample(rows: List[Dict[str, str]], limit: int = 50) -> List[Dict[str, str]]:
    if len(rows) <= limit:
        return list(rows)
    return RANDOM.sample(rows, limit)


def key_for(row: Dict[str, str]) -> str:
    school_id = row.get("schoolId") or row.get("schoolCode") or ""
    major_id = row.get("majorId") or row.get("majorCode") or ""
    return f"{school_id}::{major_id}"


def suspicious_reason(row: Dict[str, str]) -> str:
    major = row.get("majorName", "")
    school = row.get("schoolName", "")
    reasons = []
    if not school.strip():
        reasons.append("schoolName_empty")
    if not major.strip():
        reasons.append("majorName_empty")
    if len(major) > 35:
        reasons.append("majorName_too_long")
    if "\n" in major or "\r" in major:
        reasons.append("majorName_has_newline")
    if re.search(r"\s{2,}", major):
        reasons.append("majorName_abnormal_spaces")
    if any(marker in major for marker in ["...", "……", "— —", "__", "??"]):
        reasons.append("majorName_truncation_marker")
    return ";".join(reasons)


def make_output_row(year: int, sample_type: str, row: Dict[str, str], issue_reason: str) -> Dict[str, str]:
    return {
        "year": str(year),
        "sampleType": sample_type,
        "schoolCode": row.get("schoolCode", ""),
        "schoolName": row.get("schoolName", ""),
        "majorCode": row.get("majorCode", ""),
        "majorName": row.get("majorName", ""),
        "minScore": row.get("minScore", ""),
        "minRank": str(row.get("_minRankInt") or row.get("minRank") or ""),
        "planCount": row.get("planCount", ""),
        "sourceUrl": row.get("sourceUrl", ""),
        "issueReason": issue_reason,
        "manualCheckResult": "",
        "manualNotes": "",
    }


def volatility_keys(all_rows: Dict[int, List[Dict[str, str]]]) -> Dict[str, str]:
    grouped: Dict[str, List[Dict[str, str]]] = defaultdict(list)
    for year in [2022, 2023, 2024]:
        for row in all_rows.get(year, []):
            grouped[key_for(row)].append(row)

    abnormal = {}
    for key, rows in grouped.items():
        years = {row.get("year") or row.get("year".lower()) for row in rows}
        ranks = [row["_minRankInt"] for row in rows if row.get("_minRankInt")]
        if len(rows) >= 2 and len(set(ranks)) >= 2 and max(ranks) - min(ranks) >= 30000:
            abnormal[key] = f"rank_volatility_gt_30000;years={len(years) or len(rows)};range={max(ranks) - min(ranks)}"
    return abnormal


def build_samples(year: int, rows: List[Dict[str, str]], abnormal_keys: Dict[str, str]) -> List[Dict[str, str]]:
    sorted_rows = sorted(rows, key=lambda row: row["_minRankInt"])
    total = len(sorted_rows)
    high_pool = sorted_rows[: max(50, total // 5)]
    mid_start = max(0, total // 2 - max(50, total // 10))
    mid_end = min(total, total // 2 + max(50, total // 10))
    mid_pool = sorted_rows[mid_start:mid_end]
    low_pool = sorted_rows[max(0, total - max(50, total // 5)) :]
    suspicious_pool = [row for row in rows if suspicious_reason(row)]
    volatility_pool = [row for row in rows if key_for(row) in abnormal_keys]

    samples = []
    groups = [
        ("high_rank", sample(high_pool), "minRank_top_range"),
        ("middle_rank", sample(mid_pool), "minRank_middle_range"),
        ("low_rank", sample(low_pool), "minRank_low_range"),
    ]
    for sample_type, picked, reason in groups:
        samples.extend(make_output_row(year, sample_type, row, reason) for row in picked)

    samples.extend(
        make_output_row(year, "suspicious_major_line", row, suspicious_reason(row))
        for row in sample(suspicious_pool)
    )
    samples.extend(
        make_output_row(year, "rank_volatility", row, abnormal_keys[key_for(row)])
        for row in sample(volatility_pool)
    )
    return samples


def write_year(year: int, rows: List[Dict[str, str]], abnormal_keys: Dict[str, str]) -> int:
    output = LOG_DIR / f"zhejiang_spot_check_{year}.csv"
    samples = build_samples(year, rows, abnormal_keys)
    LOG_DIR.mkdir(parents=True, exist_ok=True)
    with output.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=OUTPUT_FIELDS)
        writer.writeheader()
        writer.writerows(samples)
    print(f"[spot-check] {year}: source={find_source(year)} rows={len(rows)} samples={len(samples)} output={output}")
    return len(samples)


def main() -> None:
    all_rows = {year: read_rows(year) for year in YEARS}
    abnormal_keys = volatility_keys(all_rows)
    print(f"[spot-check] abnormal volatility keys={len(abnormal_keys)}")
    for year in YEARS:
        write_year(year, all_rows[year], abnormal_keys)


if __name__ == "__main__":
    main()
