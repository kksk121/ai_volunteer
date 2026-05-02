#!/usr/bin/env python3
"""Generate Zhejiang spot-check CSVs and a unified manual review table.

The script reads cleaned/import_ready CSV files only and never writes back to
production data. It enriches missing 2025 school/major names from derived plans
and School/Major import files, then writes explicit missing-name diagnostics if
any sampled rows still cannot be resolved.
"""

from __future__ import annotations

import csv
import json
import random
import re
from collections import Counter, defaultdict
from pathlib import Path
from typing import Dict, List, Tuple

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

MANUAL_REVIEW_FIELDS = [
    "year",
    "priority",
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

MISSING_FIELDS = [
    "year",
    "sampleType",
    "schoolCode",
    "schoolId",
    "schoolName",
    "majorCode",
    "majorId",
    "majorName",
    "minScore",
    "minRank",
    "issueReason",
    "possibleSource",
    "manualFixNeeded",
]


def read_csv(path: Path) -> List[Dict[str, str]]:
    if not path.exists():
        return []
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def candidate_paths(year: int) -> List[Path]:
    return [
        ROOT / "data" / "import_ready" / f"admission_history_zhejiang_{year}.csv",
        ROOT / "data" / "import_ready" / f"admission_history_zhejiang_{year}_segment1_real_normalized.csv",
        ROOT / "data" / "import_ready" / f"admission_history_zhejiang_{year}_segment1_real.csv",
        ROOT / "data" / "cleaned" / "zhejiang" / "admission_history" / f"admission_history_zhejiang_{year}_cleaned.csv",
        ROOT / "data" / "cleaned" / "zhejiang" / "admission_history" / f"admission_history_zhejiang_{year}_segment1.csv",
    ]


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


def value(row: Dict[str, str], *keys: str) -> str:
    for key in keys:
        item = row.get(key)
        if item is not None and str(item).strip():
            return str(item).strip()
    return ""


def canonical_major_id(school_code: str, major_code: str, major_id: str = "") -> str:
    if major_id:
        return major_id
    if major_code.startswith("ZJ"):
        return major_code
    if school_code and major_code:
        return f"ZJ{school_code}_{major_code}"
    return major_code


def normalize_identity(row: Dict[str, str]) -> Dict[str, str]:
    school_code = value(row, "schoolCode", "school_code", "admission_school_code")
    major_code = value(row, "majorCode", "major_code", "admission_major_code")
    major_id = canonical_major_id(school_code, major_code, value(row, "majorId", "major_id"))
    return {
        "schoolCode": school_code,
        "schoolId": value(row, "schoolId", "school_id"),
        "majorCode": major_code or major_id,
        "majorId": major_id,
    }


def load_reference_maps() -> Dict[str, Dict]:
    schools_by_code: Dict[str, str] = {}
    schools_by_id: Dict[str, str] = {}
    majors_by_code: Dict[str, str] = {}
    majors_by_id: Dict[str, str] = {}
    plan_by_pair: Dict[Tuple[str, str], Dict[str, str]] = {}
    plan_by_major_id: Dict[str, Dict[str, str]] = {}

    school_files = [
        ROOT / "data" / "import_ready" / "schools_zhejiang_2025_real.csv",
        ROOT / "data" / "import_ready" / "schools_zhejiang_increment_2022_2024.csv",
    ]
    major_files = [
        ROOT / "data" / "import_ready" / "majors_zhejiang_2025_real.csv",
        ROOT / "data" / "import_ready" / "majors_zhejiang_increment_2022_2024.csv",
    ]

    for path in school_files:
        for row in read_csv(path):
            code = value(row, "schoolCode", "school_code")
            school_id = value(row, "schoolId", "id")
            name = value(row, "schoolName", "name")
            if code and name:
                schools_by_code[code] = name
            if school_id and name:
                schools_by_id[school_id] = name

    for path in major_files:
        for row in read_csv(path):
            code = value(row, "majorCode", "major_code")
            major_id = value(row, "majorId", "id") or code
            name = value(row, "majorName", "name")
            if code and name:
                majors_by_code[code] = name
            if major_id and name:
                majors_by_id[major_id] = name

    for row in read_csv(ROOT / "data" / "import_ready" / "admission_plans_zhejiang_2025_derived.csv"):
        identity = normalize_identity(row)
        school_name = value(row, "schoolName", "school_name")
        major_name = value(row, "majorName", "major_name")
        ref = {
            "schoolName": school_name,
            "majorName": major_name,
            "schoolId": identity["schoolId"],
            "majorId": identity["majorId"],
            "possibleSource": "admission_plans_zhejiang_2025_derived.csv",
        }
        if identity["schoolCode"] and identity["majorId"]:
            plan_by_pair[(identity["schoolCode"], identity["majorId"])] = ref
        if identity["majorId"]:
            plan_by_major_id[identity["majorId"]] = ref
        if identity["schoolCode"] and school_name:
            schools_by_code.setdefault(identity["schoolCode"], school_name)
        if identity["schoolId"] and school_name:
            schools_by_id.setdefault(identity["schoolId"], school_name)
        if identity["majorId"] and major_name:
            majors_by_id.setdefault(identity["majorId"], major_name)
        if identity["majorCode"] and major_name:
            majors_by_code.setdefault(identity["majorCode"], major_name)

    return {
        "schoolsByCode": schools_by_code,
        "schoolsById": schools_by_id,
        "majorsByCode": majors_by_code,
        "majorsById": majors_by_id,
        "plansByPair": plan_by_pair,
        "plansByMajorId": plan_by_major_id,
    }


def enrich_row(row: Dict[str, str], refs: Dict[str, Dict]) -> Dict[str, str]:
    identity = normalize_identity(row)
    plan_ref = refs["plansByPair"].get((identity["schoolCode"], identity["majorId"])) or refs["plansByMajorId"].get(identity["majorId"]) or {}
    school_name = (
        value(row, "schoolName", "school_name")
        or plan_ref.get("schoolName", "")
        or refs["schoolsById"].get(identity["schoolId"], "")
        or refs["schoolsByCode"].get(identity["schoolCode"], "")
    )
    major_name = (
        value(row, "majorName", "major_name")
        or plan_ref.get("majorName", "")
        or refs["majorsById"].get(identity["majorId"], "")
        or refs["majorsByCode"].get(identity["majorCode"], "")
    )
    row["schoolCode"] = identity["schoolCode"]
    row["schoolId"] = identity["schoolId"] or plan_ref.get("schoolId", "")
    row["majorCode"] = identity["majorCode"]
    row["majorId"] = identity["majorId"] or plan_ref.get("majorId", "")
    row["schoolName"] = school_name
    row["majorName"] = major_name
    row["_possibleSource"] = plan_ref.get("possibleSource", "")
    return row


def read_rows(year: int, refs: Dict[str, Dict]) -> List[Dict[str, str]]:
    for path in candidate_paths(year):
        rows = []
        for row in read_csv(path):
            rank = to_int(value(row, "minRank", "min_rank"))
            if rank and rank > 0:
                row["_sourcePath"] = str(path)
                row["_minRankInt"] = rank
                rows.append(enrich_row(row, refs))
        if rows:
            print(f"[spot-check] {year}: using source={path}")
            return rows
    raise FileNotFoundError(f"No ranked admission-history rows found for {year}")


def sample(rows: List[Dict[str, str]], limit: int = 50) -> List[Dict[str, str]]:
    if len(rows) <= limit:
        return list(rows)
    return RANDOM.sample(rows, limit)


def key_for(row: Dict[str, str]) -> str:
    return f"{row.get('schoolCode', '')}::{row.get('majorId') or row.get('majorCode', '')}"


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
    if any(marker in major for marker in ["...", "……", "__", "??"]):
        reasons.append("majorName_truncation_marker")
    return ";".join(reasons)


def append_missing_reason(reason: str, row: Dict[str, str]) -> str:
    reasons = [item for item in reason.split(";") if item]
    if not row.get("schoolName", "").strip():
        reasons.append("schoolName_empty")
    if not row.get("majorName", "").strip():
        reasons.append("majorName_empty")
    return ";".join(dict.fromkeys(reasons))


def make_output_row(year: int, sample_type: str, row: Dict[str, str], issue_reason: str) -> Dict[str, str]:
    issue_reason = append_missing_reason(issue_reason, row)
    return {
        "year": str(year),
        "sampleType": sample_type,
        "schoolCode": row.get("schoolCode", ""),
        "schoolName": row.get("schoolName", ""),
        "majorCode": row.get("majorCode", ""),
        "majorName": row.get("majorName", ""),
        "minScore": value(row, "minScore", "min_score"),
        "minRank": str(row.get("_minRankInt") or value(row, "minRank", "min_rank")),
        "planCount": value(row, "planCount", "plan_count"),
        "sourceUrl": value(row, "sourceUrl", "source_url"),
        "issueReason": issue_reason,
        "manualCheckResult": "",
        "manualNotes": "",
    }


def make_missing_row(output_row: Dict[str, str], source_row: Dict[str, str]) -> Dict[str, str]:
    return {
        "year": output_row["year"],
        "sampleType": output_row["sampleType"],
        "schoolCode": output_row["schoolCode"],
        "schoolId": source_row.get("schoolId", ""),
        "schoolName": output_row["schoolName"],
        "majorCode": output_row["majorCode"],
        "majorId": source_row.get("majorId", ""),
        "majorName": output_row["majorName"],
        "minScore": output_row["minScore"],
        "minRank": output_row["minRank"],
        "issueReason": output_row["issueReason"],
        "possibleSource": source_row.get("_possibleSource", "") or source_row.get("_sourcePath", ""),
        "manualFixNeeded": "true",
    }


def volatility_keys(all_rows: Dict[int, List[Dict[str, str]]]) -> Dict[str, str]:
    grouped: Dict[str, List[Dict[str, str]]] = defaultdict(list)
    for year in [2022, 2023, 2024]:
        for row in all_rows.get(year, []):
            grouped[key_for(row)].append(row)

    abnormal = {}
    for key, rows in grouped.items():
        years = {value(row, "year") for row in rows}
        ranks = [row["_minRankInt"] for row in rows if row.get("_minRankInt")]
        if len(rows) >= 2 and len(set(ranks)) >= 2 and max(ranks) - min(ranks) >= 30000:
            abnormal[key] = f"rank_volatility_gt_30000;years={len(years) or len(rows)};range={max(ranks) - min(ranks)}"
    return abnormal


def build_samples(year: int, rows: List[Dict[str, str]], abnormal_keys: Dict[str, str]) -> Tuple[List[Dict[str, str]], List[Dict[str, str]]]:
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
    missing = []
    groups = [
        ("high_rank", sample(high_pool), "minRank_top_range"),
        ("middle_rank", sample(mid_pool), "minRank_middle_range"),
        ("low_rank", sample(low_pool), "minRank_low_range"),
        ("suspicious_major_line", sample(suspicious_pool), ""),
        ("rank_volatility", sample(volatility_pool), ""),
    ]
    for sample_type, picked, default_reason in groups:
        for row in picked:
            reason = suspicious_reason(row) if sample_type == "suspicious_major_line" else default_reason
            if sample_type == "rank_volatility":
                reason = abnormal_keys[key_for(row)]
            output_row = make_output_row(year, sample_type, row, reason)
            samples.append(output_row)
            if not output_row["schoolName"].strip() or not output_row["majorName"].strip():
                missing.append(make_missing_row(output_row, row))
    return samples, missing


def write_csv(path: Path, fields: List[str], rows: List[Dict[str, str]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)


def write_year(year: int, rows: List[Dict[str, str]], abnormal_keys: Dict[str, str]) -> List[Dict[str, str]]:
    output = LOG_DIR / f"zhejiang_spot_check_{year}.csv"
    samples, missing = build_samples(year, rows, abnormal_keys)
    write_csv(output, OUTPUT_FIELDS, samples)
    print(f"[spot-check] {year}: rows={len(rows)} samples={len(samples)} blankSchoolName={sum(1 for r in samples if not r['schoolName'])} blankMajorName={sum(1 for r in samples if not r['majorName'])} output={output}")

    if year == 2025:
        missing_path = LOG_DIR / "zhejiang_spot_check_2025_missing_names.csv"
        if missing:
            write_csv(missing_path, MISSING_FIELDS, missing)
            print(f"[spot-check] 2025 missing names={len(missing)} output={missing_path}")
        elif missing_path.exists():
            missing_path.unlink()
            print("[spot-check] 2025 missing names=0 removed stale missing file")
    return samples


def priority_for(row: Dict[str, str]) -> str:
    issue = row.get("issueReason", "")
    if not row.get("schoolName", "").strip() or not row.get("majorName", "").strip():
        return "critical"
    if any(token in issue for token in ["schoolName_empty", "majorName_empty", "suspicious", "line", "empty"]):
        return "high"
    if row.get("sampleType") == "rank_volatility":
        return "medium"
    return "normal"


def write_manual_review(all_samples: Dict[int, List[Dict[str, str]]]) -> List[Dict[str, str]]:
    rows = []
    for year in YEARS:
        for row in all_samples[year]:
            rows.append({"priority": priority_for(row), **row})
    order = {"critical": 0, "high": 1, "medium": 2, "normal": 3}
    rows.sort(key=lambda row: (order[row["priority"]], int(row["year"]), row["sampleType"]))
    output = LOG_DIR / "zhejiang_spot_check_manual_review.csv"
    write_csv(output, MANUAL_REVIEW_FIELDS, rows)
    print(f"[spot-check] manual review rows={len(rows)} output={output}")
    return rows


def write_summary(all_samples: Dict[int, List[Dict[str, str]]], manual_rows: List[Dict[str, str]]) -> None:
    summary = {}
    for year in YEARS:
        rows = all_samples[year]
        summary[str(year)] = {
            "total": len(rows),
            "blankSchoolName": sum(1 for row in rows if not row.get("schoolName", "").strip()),
            "blankMajorName": sum(1 for row in rows if not row.get("majorName", "").strip()),
            "sampleTypes": dict(Counter(row["sampleType"] for row in rows)),
        }
    priorities = Counter(row["priority"] for row in manual_rows)
    summary["manualReview"] = {
        "total": len(manual_rows),
        "critical": priorities.get("critical", 0),
        "high": priorities.get("high", 0),
        "medium": priorities.get("medium", 0),
        "normal": priorities.get("normal", 0),
    }
    output = LOG_DIR / "zhejiang_spot_check_summary.json"
    output.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[spot-check] summary output={output}")


def main() -> None:
    refs = load_reference_maps()
    all_rows = {year: read_rows(year, refs) for year in YEARS}
    abnormal_keys = volatility_keys(all_rows)
    print(f"[spot-check] abnormal volatility keys={len(abnormal_keys)}")

    all_samples = {}
    for year in YEARS:
        all_samples[year] = write_year(year, all_rows[year], abnormal_keys)
    manual_rows = write_manual_review(all_samples)
    write_summary(all_samples, manual_rows)


if __name__ == "__main__":
    main()
