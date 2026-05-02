import csv
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

import pdfplumber

ROOT = Path(__file__).resolve().parents[2]

PDFS = {
    2022: {
        "path": ROOT / "data/raw/zhejiang/2022/admission_history_zhejiang_2022_official.pdf",
        "sourceUrl": "https://www.zjzs.net/module/download/downfile.jsp?classid=0&filename=5d79886d36aa4e5f81a8f1ce28ef7988.pdf&showname=%E6%B5%99%E6%B1%9F%E7%9C%81%E6%99%AE%E9%80%9A%E9%AB%98%E6%A0%A1%E6%8B%9B%E7%94%9F%E6%8A%95%E6%A1%A3%E5%8F%8A%E4%B8%93%E4%B8%9A%E5%BD%95%E5%8F%96%E6%83%85%E5%86%B5%EF%BC%882022%E5%B9%B4%EF%BC%89.pdf",
    },
    2023: {
        "path": ROOT / "data/raw/zhejiang/2023/admission_history_zhejiang_2023_official.pdf",
        "sourceUrl": "https://www.zjzs.net/module/download/downfile.jsp?classid=0&filename=3a31964d36f94c739093bdd13901a52e.pdf&showname=%E6%B5%99%E6%B1%9F%E7%9C%81%E6%99%AE%E9%80%9A%E9%AB%98%E6%A0%A1%E6%8B%9B%E7%94%9F%E6%8A%95%E6%A1%A3%E5%8F%8A%E4%B8%93%E4%B8%9A%E5%BD%95%E5%8F%96%E6%83%85%E5%86%B5%EF%BC%882023%E5%B9%B4%EF%BC%89.pdf",
    },
    2024: {
        "path": ROOT / "data/raw/zhejiang/2024/admission_history_zhejiang_2024_official.pdf",
        "sourceUrl": "https://www.zjzs.net/module/download/downfile.jsp?classid=0&filename=a9189771c9514010accbac9b2699af95.pdf&showname=%E6%B5%99%E6%B1%9F%E7%9C%81%E6%99%AE%E9%80%9A%E9%AB%98%E6%A0%A1%E6%8B%9B%E7%94%9F%E6%8A%95%E6%A1%A3%E5%8F%8A%E4%B8%93%E4%B8%9A%E5%BD%95%E5%8F%96%E6%83%85%E5%86%B5%EF%BC%882024%E5%B9%B4%EF%BC%89.pdf",
    },
}

HISTORY_FIELDS = [
    "province",
    "year",
    "batch",
    "subjectType",
    "schoolId",
    "schoolCode",
    "schoolName",
    "majorId",
    "majorCode",
    "majorName",
    "majorGroupCode",
    "majorGroupName",
    "minScore",
    "minRank",
    "avgScore",
    "avgRank",
    "maxScore",
    "planCount",
    "tuition",
    "subjectRequirement",
    "remarks",
    "sourceUrl",
    "sourceType",
    "isUnranked",
    "excludeFromRecommendation",
    "excludeReason",
]

SCHOOL_FIELDS = [
    "schoolCode",
    "name",
    "province",
    "city",
    "type",
    "level",
    "ownership",
    "tags",
    "officialWebsite",
    "description",
]

MAJOR_FIELDS = [
    "majorCode",
    "name",
    "category",
    "discipline",
    "degree",
    "duration",
    "description",
]

HEADER_WORDS = {
    "院校代",
    "名称",
    "码",
    "选考科目",
    "范围要求",
    "录",
    "取",
    "人数",
    "学制",
    "平均分",
    "最低分",
    "位次",
    "一段",
    "二段",
}

SUBJECT_TOKENS = {"不限", "物理", "化学", "生物", "历史", "地理", "技术", "思想政治", "政治"}


def normalize_text(value):
    if value is None:
        return ""
    text = str(value).translate(str.maketrans("０１２３４５６７８９（）／，", "0123456789()/,"))
    return text.replace(" ", "").replace("\u3000", "").strip()


def digits_only(value):
    return re.sub(r"\D", "", normalize_text(value))


def normalize_school_code(code):
    code = digits_only(code)
    if len(code) == 4 and code.startswith("0"):
        return code[1:]
    return code


def read_csv(path):
    if not path.exists():
        return []
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def write_csv(path, rows, fields):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def base_school_name(text):
    text = normalize_text(text)
    return re.split(r"[(（]", text)[0]


def load_existing_maps():
    schools = {}
    for row in read_csv(ROOT / "data/import_ready/schools_zhejiang_2025_real.csv"):
        schools[normalize_school_code(row.get("schoolCode", ""))] = row.get("name", "")
    for row in read_csv(ROOT / "data/schools.csv"):
        schools.setdefault(normalize_school_code(row.get("schoolCode", "")), row.get("name", ""))

    major_by_school_name = defaultdict(list)
    major_names = {}
    for row in read_csv(ROOT / "data/import_ready/majors_zhejiang_2025_real.csv"):
        major_code = row.get("majorCode", "")
        match = re.match(r"ZJ([^_]+)_(.+)", major_code)
        if not match:
            continue
        school_code = normalize_school_code(match.group(1))
        name = normalize_text(row.get("name", ""))
        major_by_school_name[(school_code, name)].append(major_code)
        major_names[major_code] = row.get("name", "")
    return schools, major_by_school_name, major_names


def is_school_word(text, x0):
    text = normalize_text(text)
    if x0 > 210:
        return False
    if not ("(" in text and ")" in text):
        return False
    if any(token in text for token in ("中外合作办学", "师范", "实验班", "试验班", "方向", "项目")):
        return False
    return len(base_school_name(text)) >= 2


def clean_major_name(text, school_code=""):
    text = normalize_text(text)
    if not text:
        return text
    if school_code:
        full_code = school_code if len(school_code) == 4 else f"0{school_code}" if len(school_code) == 3 else school_code
        chars = list(text)
        idx = 0
        remove = set()
        for i, ch in enumerate(chars):
            if idx < len(full_code) and ch == full_code[idx]:
                remove.add(i)
                idx += 1
        if idx == len(full_code):
            text = "".join(ch for i, ch in enumerate(chars) if i not in remove)
    text = re.sub(r"^\d{3,4}", "", text)
    return text.strip("&/")


def embedded_school_code(text):
    ds = digits_only(text)
    if len(ds) >= 4:
        return normalize_school_code(ds[:4])
    return ""


def group_by_top(words, tolerance=2.4):
    groups = []
    for word in sorted(words, key=lambda w: (w["top"], w["x0"])):
        for group in groups:
            if abs(group["top"] - word["top"]) <= tolerance:
                group["words"].append(word)
                group["top"] = min(group["top"], word["top"])
                break
        else:
            groups.append({"top": word["top"], "words": [word]})
    return groups


def numeric_value(words):
    text = "".join(digits_only(w["text"]) for w in sorted(words, key=lambda w: w["x0"]))
    return text


def numeric_rows(words):
    rows = []
    numeric_words = [
        w for w in words
        if 300 <= w["x0"] <= 438 and digits_only(w["text"])
    ]
    for group in group_by_top(numeric_words):
        bands = {
            "planCount": [w for w in group["words"] if 300 <= w["x0"] < 335],
            "duration": [w for w in group["words"] if 335 <= w["x0"] < 360],
            "avgScore": [w for w in group["words"] if 360 <= w["x0"] < 386],
            "minScore": [w for w in group["words"] if 386 <= w["x0"] < 410],
            "minRank": [w for w in group["words"] if 410 <= w["x0"] <= 438],
        }
        row = {key: numeric_value(value) for key, value in bands.items()}
        if row["planCount"] or row["minScore"] or row["minRank"]:
            row["top"] = group["top"]
            rows.append(row)
    return rows


def subject_for_top(words, top):
    near = [
        normalize_text(w["text"])
        for w in words
        if 238 <= w["x0"] <= 300 and abs(w["top"] - top) <= 3.4
    ]
    near = [w.replace("&", "").replace("/", "") for w in near]
    near = [w for w in near if w and w not in {"&", "/"}]
    return " ".join(near)


def parse_year(year, existing_schools, major_by_school_name, major_names, synthetic_major_map, new_schools):
    pdf_info = PDFS[year]
    rows = []
    raw_candidates = []
    exceptions = []
    table_count = 0
    active = False
    active_start_page = 0
    current_school_code = ""
    current_school_name = ""
    pending_school_name = ""

    with pdfplumber.open(pdf_info["path"]) as pdf:
        total_pages = len(pdf.pages)
        for page_number, page in enumerate(pdf.pages, start=1):
            text = page.extract_text(x_tolerance=1, y_tolerance=3) or ""
            if page_number > 5 and "普通类平行投档" in text:
                active = True
                if not active_start_page:
                    active_start_page = page_number
            if active and active_start_page and page_number > active_start_page + 5 and "艺术类" in text and "普通类平行投档" not in text:
                break
            if not active:
                continue
            # pdfplumber's table detector is prohibitively slow for these 300+ page PDFs.
            # The parser uses coordinate-banded words instead, so this is a lightweight
            # proxy for "table-like pages processed" in the parse log.
            table_count += 1

            words = page.extract_words(x_tolerance=1, y_tolerance=3, keep_blank_chars=False)
            number_rows = numeric_rows(words)
            candidates = []

            for word in sorted(words, key=lambda w: (w["top"], w["x0"])):
                text_value = normalize_text(word["text"])
                if not text_value:
                    continue
                if text_value.startswith("[") and text_value.endswith("]"):
                    continue
                if is_school_word(text_value, word["x0"]):
                    pending_school_name = base_school_name(text_value)
                    continue
                if word["x0"] < 92 and re.fullmatch(r"\d{4}", digits_only(text_value)):
                    current_school_code = normalize_school_code(text_value)
                    current_school_name = pending_school_name or existing_schools.get(current_school_code, "")
                    if current_school_code and current_school_name and current_school_code not in existing_schools:
                        new_schools[current_school_code] = current_school_name
                    continue
                if not (55 <= word["x0"] <= 235):
                    continue
                if word["top"] < 90 or text_value in HEADER_WORDS:
                    continue
                if re.fullmatch(r"[\d/,&]+", text_value):
                    continue
                if any(skip in text_value for skip in ("普通类平行投档", "各专业录取情况", "院校代码")):
                    continue
                if is_school_word(text_value, word["x0"]):
                    pending_school_name = base_school_name(text_value)
                    continue

                embedded_code = embedded_school_code(text_value)
                if embedded_code and pending_school_name:
                    current_school_code = embedded_code
                    current_school_name = pending_school_name
                    if current_school_code not in existing_schools:
                        new_schools[current_school_code] = current_school_name

                major_name = clean_major_name(text_value, embedded_code or current_school_code)
                if not major_name or major_name in HEADER_WORDS:
                    continue
                if len(major_name) <= 1:
                    continue

                candidates.append({
                    "top": word["top"],
                    "page": page_number,
                    "schoolCode": current_school_code,
                    "schoolName": current_school_name or existing_schools.get(current_school_code, ""),
                    "majorName": major_name,
                    "subjectRequirement": subject_for_top(words, word["top"]),
                    "assigned": False,
                })

            for nr in number_rows:
                eligible = [
                    c for c in candidates
                    if not c["assigned"] and c["top"] <= nr["top"] + 3.2 and c["schoolCode"]
                ]
                if not eligible:
                    continue
                candidate = eligible[-1]
                candidate["assigned"] = True
                raw_candidates.append({**candidate, **nr})

    cleaned = []
    unranked = []
    synthetic_counter = len(synthetic_major_map) + 1

    for item in raw_candidates:
        school_code = normalize_school_code(item.get("schoolCode", ""))
        school_name = item.get("schoolName") or existing_schools.get(school_code, "")
        major_name = item.get("majorName", "")
        matched_codes = major_by_school_name.get((school_code, normalize_text(major_name)), [])
        if matched_codes:
            major_code = matched_codes[0]
        else:
            key = (school_code, normalize_text(major_name))
            if key not in synthetic_major_map:
                synthetic_major_map[key] = f"ZJ{school_code}_H{synthetic_counter:04d}"
                synthetic_counter += 1
            major_code = synthetic_major_map[key]
            major_names[major_code] = major_name

        min_rank = item.get("minRank", "")
        row = {
            "province": "浙江",
            "year": year,
            "batch": "普通类第一段",
            "subjectType": "普通类",
            "schoolId": school_code,
            "schoolCode": school_code,
            "schoolName": school_name,
            "majorId": major_code,
            "majorCode": major_code,
            "majorName": major_name,
            "majorGroupCode": "",
            "majorGroupName": "",
            "minScore": item.get("minScore", ""),
            "minRank": min_rank,
            "avgScore": item.get("avgScore", ""),
            "avgRank": "",
            "maxScore": "",
            "planCount": item.get("planCount", "") or "0",
            "tuition": "",
            "subjectRequirement": item.get("subjectRequirement", ""),
            "remarks": major_name,
            "sourceUrl": pdf_info["sourceUrl"],
            "sourceType": "officialAdmissionHistory",
            "isUnranked": "false",
            "excludeFromRecommendation": "false",
            "excludeReason": "",
        }
        if not school_code:
            exceptions.append({**row, "reason": "schoolCode_missing"})
        if not major_code:
            exceptions.append({**row, "reason": "majorCode_missing"})
        if not min_rank or int(min_rank or 0) <= 0:
            row["isUnranked"] = "true"
            row["excludeFromRecommendation"] = "true"
            row["excludeReason"] = "minRank_missing"
            unranked.append(row)
        else:
            cleaned.append(row)

    return {
        "year": year,
        "sourcePath": str(pdf_info["path"]),
        "sourceUrl": pdf_info["sourceUrl"],
        "totalPages": total_pages,
        "tableCount": table_count,
        "parsedRows": len(raw_candidates),
        "validRows": len(cleaned),
        "unrankedRows": len(unranked),
        "schoolCodeMissingRows": sum(1 for r in raw_candidates if not r.get("schoolCode")),
        "majorCodeMissingRows": 0,
        "exceptions": exceptions[:20],
        "cleaned": cleaned,
        "unranked": unranked,
    }


def main():
    existing_schools, major_by_school_name, major_names = load_existing_maps()
    synthetic_major_map = {}
    new_schools = {}
    all_new_major_rows = {}
    summaries = []

    for year in [2022, 2023, 2024]:
        result = parse_year(year, existing_schools, major_by_school_name, major_names, synthetic_major_map, new_schools)
        cleaned_path = ROOT / f"data/cleaned/zhejiang/admission_history/admission_history_zhejiang_{year}_cleaned.csv"
        import_path = ROOT / f"data/import_ready/admission_history_zhejiang_{year}.csv"
        unranked_path = ROOT / f"data/cleaned/zhejiang/admission_history/admission_history_unranked_zhejiang_{year}.csv"
        write_csv(cleaned_path, result["cleaned"] + result["unranked"], HISTORY_FIELDS)
        write_csv(import_path, result["cleaned"], HISTORY_FIELDS)
        write_csv(unranked_path, result["unranked"], HISTORY_FIELDS)

        log = {
            key: result[key]
            for key in [
                "year",
                "sourcePath",
                "sourceUrl",
                "totalPages",
                "tableCount",
                "parsedRows",
                "validRows",
                "unrankedRows",
                "schoolCodeMissingRows",
                "majorCodeMissingRows",
                "exceptions",
            ]
        }
        log_path = ROOT / f"data/logs/parse_zhejiang_{year}_admission_history.log"
        log_path.write_text(json.dumps(log, ensure_ascii=False, indent=2), encoding="utf-8")
        summaries.append({**log, "cleanedPath": str(cleaned_path), "importPath": str(import_path), "unrankedPath": str(unranked_path)})

    for (school_code, major_name), major_code in synthetic_major_map.items():
        all_new_major_rows[major_code] = {
            "majorCode": major_code,
            "name": major_name,
            "category": "",
            "discipline": "",
            "degree": "",
            "duration": "",
            "description": f"浙江2022-2024官方投档及专业录取PDF新增专业，学校代号{school_code}，非教育部专业代码",
        }

    school_rows = [
        {
            "schoolCode": code,
            "name": name,
            "province": "",
            "city": "",
            "type": "",
            "level": "",
            "ownership": "",
            "tags": "浙江2022-2024历史录取增量",
            "officialWebsite": "",
            "description": "来自浙江2022-2024普通类投档及专业录取情况PDF",
        }
        for code, name in sorted(new_schools.items())
        if code and code not in existing_schools
    ]
    write_csv(ROOT / "data/import_ready/schools_zhejiang_increment_2022_2024.csv", school_rows, SCHOOL_FIELDS)
    write_csv(ROOT / "data/import_ready/majors_zhejiang_increment_2022_2024.csv", list(all_new_major_rows.values()), MAJOR_FIELDS)

    summary = {
        "years": summaries,
        "newSchools": len(school_rows),
        "newMajors": len(all_new_major_rows),
        "schoolsIncrementPath": str(ROOT / "data/import_ready/schools_zhejiang_increment_2022_2024.csv"),
        "majorsIncrementPath": str(ROOT / "data/import_ready/majors_zhejiang_increment_2022_2024.csv"),
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
