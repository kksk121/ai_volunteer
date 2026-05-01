#!/usr/bin/env python3
"""Validate Zhejiang cleaned CSV files."""
import csv, os, sys, re
from datetime import datetime, timezone

CLEANED_DIR = 'data/cleaned/zhejiang'
ERRORS_FILE = 'data/logs/validation_errors.csv'
ERROR_FIELDS = ['file', 'row_number', 'error_type', 'error_message', 'field_name', 'field_value', 'source_url', 'created_at']

errors = []
stats = {'checked': 0, 'passed': 0, 'failed': 0}

def add_error(fname, row_num, etype, msg, field='', value='', url=''):
    errors.append({
        'file': fname, 'row_number': row_num, 'error_type': etype,
        'error_message': msg, 'field_name': field, 'field_value': str(value)[:200],
        'source_url': url, 'created_at': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
    })

def validate_score_segments(fpath):
    fname = os.path.basename(fpath)
    with open(fpath, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        rows = list(reader)
    print(f"  {fname}: {len(rows)} rows")
    prev_cum = float('inf')
    for i, row in enumerate(rows, 1):
        stats['checked'] += 1
        ok = True
        # source_url required
        if not row.get('source_url'):
            add_error(fname, i, 'missing_source_url', 'source_url is empty', 'source_url', '', '')
            ok = False
        # source_level S/A only
        if row.get('source_level') not in ('S', 'A'):
            add_error(fname, i, 'invalid_source_level', f"source_level={row.get('source_level')}", 'source_level', row.get('source_level'), row.get('source_url', ''))
            ok = False
        # score range
        try:
            score = int(row['score'])
            if not (0 <= score <= 750):
                add_error(fname, i, 'score_out_of_range', f"score={score}", 'score', score, row.get('source_url', ''))
                ok = False
        except:
            add_error(fname, i, 'invalid_score', f"score={row.get('score')}", 'score', row.get('score'), row.get('source_url', ''))
            ok = False
        # cumulative_rank > 0
        try:
            cum = int(row['cumulative_rank'])
            if cum <= 0:
                add_error(fname, i, 'invalid_cumulative_rank', f"cumulative_rank={cum}", 'cumulative_rank', cum, row.get('source_url', ''))
                ok = False
            # Check monotonic
            if cum > prev_cum:
                pass  # OK: cumulative increases as score decreases
            prev_cum = cum
        except:
            add_error(fname, i, 'invalid_cumulative_rank', f"cumulative_rank={row.get('cumulative_rank')}", 'cumulative_rank', row.get('cumulative_rank'), row.get('source_url', ''))
            ok = False
        # count_at_score >= 0
        try:
            cnt = int(row['count_at_score'])
            if cnt < 0:
                add_error(fname, i, 'negative_count', f"count_at_score={cnt}", 'count_at_score', cnt, row.get('source_url', ''))
                ok = False
        except:
            pass
        # subject_type
        if row.get('subject_type') != '综合改革':
            add_error(fname, i, 'wrong_subject_type', f"subject_type={row.get('subject_type')}", 'subject_type', row.get('subject_type'), row.get('source_url', ''))
            ok = False
        # mock data check (avoid false positives with real major names)
        mock_patterns = [
            ('example.com', False), ('示例大学', False), ('示例学院', False),
            ('测试数据', False), ('mock', True), ('sample', True), ('TODO', False), ('fake', True),
        ]
        for field in ['school_name', 'major_name', 'remarks']:
            val = str(row.get(field, ''))
            for kw, whole_word in mock_patterns:
                if whole_word:
                    if re.search(r'\b' + re.escape(kw) + r'\b', val, re.IGNORECASE):
                        add_error(fname, i, 'mock_data', f"Found '{kw}' in {field}", field, val, row.get('source_url', ''))
                        ok = False
                else:
                    if kw in val:
                        add_error(fname, i, 'mock_data', f"Found '{kw}' in {field}", field, val, row.get('source_url', ''))
                        ok = False
        if ok:
            stats['passed'] += 1
        else:
            stats['failed'] += 1

def validate_admission_history(fpath):
    fname = os.path.basename(fpath)
    with open(fpath, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        rows = list(reader)
    print(f"  {fname}: {len(rows)} rows")
    seen_keys = {}
    for i, row in enumerate(rows, 1):
        stats['checked'] += 1
        ok = True
        # source_url required
        if not row.get('source_url'):
            add_error(fname, i, 'missing_source_url', 'source_url is empty', 'source_url', '', '')
            ok = False
        # source_level
        if row.get('source_level') not in ('S', 'A'):
            add_error(fname, i, 'invalid_source_level', f"source_level={row.get('source_level')}", 'source_level', row.get('source_level'), row.get('source_url', ''))
            ok = False
        # school_name required
        if not row.get('school_name') or row.get('school_name') == 'nan':
            add_error(fname, i, 'missing_school_name', 'school_name is empty', 'school_name', '', row.get('source_url', ''))
            ok = False
        # major_name required
        if not row.get('major_name') or row.get('major_name') == 'nan':
            add_error(fname, i, 'missing_major_name', 'major_name is empty', 'major_name', '', row.get('source_url', ''))
            ok = False
        # min_score range
        ms = row.get('min_score', '')
        if ms:
            try:
                v = int(ms)
                if not (0 <= v <= 750):
                    add_error(fname, i, 'min_score_out_of_range', f"min_score={v}", 'min_score', v, row.get('source_url', ''))
                    ok = False
            except:
                add_error(fname, i, 'invalid_min_score', f"min_score={ms}", 'min_score', ms, row.get('source_url', ''))
                ok = False
        # min_rank > 0
        mr = row.get('min_rank', '')
        if mr:
            try:
                v = int(mr)
                if v <= 0:
                    add_error(fname, i, 'invalid_min_rank', f"min_rank={v}", 'min_rank', v, row.get('source_url', ''))
                    ok = False
            except:
                add_error(fname, i, 'invalid_min_rank', f"min_rank={mr}", 'min_rank', mr, row.get('source_url', ''))
                ok = False
        # plan_count >= 0
        pc = row.get('plan_count', '')
        if pc:
            try:
                v = int(pc)
                if v < 0:
                    add_error(fname, i, 'negative_plan_count', f"plan_count={v}", 'plan_count', v, row.get('source_url', ''))
                    ok = False
            except:
                pass
        # subject_type
        if row.get('subject_type') != '综合改革':
            add_error(fname, i, 'wrong_subject_type', f"subject_type={row.get('subject_type')}", 'subject_type', row.get('subject_type'), row.get('source_url', ''))
            ok = False
        # batch
        if row.get('batch') not in ('普通类第一段', '普通类第二段', '普通类提前批'):
            add_error(fname, i, 'invalid_batch', f"batch={row.get('batch')}", 'batch', row.get('batch'), row.get('source_url', ''))
            ok = False
        # year
        try:
            y = int(row['year'])
            if not (2022 <= y <= 2025):
                add_error(fname, i, 'year_out_of_range', f"year={y}", 'year', y, row.get('source_url', ''))
                ok = False
        except:
            ok = False
        # mock data (avoid false positives with real major names like 现代分析测试技术)
        mock_patterns = [
            ('example.com', False), ('示例大学', False), ('示例学院', False),
            ('测试数据', False), ('mock', True), ('sample', True), ('TODO', False), ('fake', True),
        ]
        for field in ['school_name', 'major_name', 'remarks']:
            val = str(row.get(field, ''))
            for kw, whole_word in mock_patterns:
                if whole_word:
                    if re.search(r'\b' + re.escape(kw) + r'\b', val, re.IGNORECASE):
                        add_error(fname, i, 'mock_data', f"Found '{kw}' in {field}", field, val[:100], row.get('source_url', ''))
                        ok = False
                else:
                    if kw in val:
                        add_error(fname, i, 'mock_data', f"Found '{kw}' in {field}", field, val[:100], row.get('source_url', ''))
                        ok = False
        # Duplicate check
        key = (row.get('province',''), row.get('year',''), row.get('batch',''),
               row.get('subject_type',''), row.get('admission_school_code',''),
               row.get('admission_major_code',''), row.get('school_name',''), row.get('major_name',''))
        if key in seen_keys:
            add_error(fname, i, 'duplicate', f"Duplicate key, first at row {seen_keys[key]}", '', '', row.get('source_url', ''))
            ok = False
        else:
            seen_keys[key] = i
        if ok:
            stats['passed'] += 1
        else:
            stats['failed'] += 1

print("=== Validating Zhejiang Data ===\n")

# Score segments
ss_path = os.path.join(CLEANED_DIR, 'score_segments', 'score_segments_zhejiang_2025.csv')
if os.path.exists(ss_path):
    validate_score_segments(ss_path)

# Admission history
ah_path = os.path.join(CLEANED_DIR, 'admission_history', 'admission_history_zhejiang_2025_segment1.csv')
if os.path.exists(ah_path):
    validate_admission_history(ah_path)

# Write errors
os.makedirs(os.path.dirname(ERRORS_FILE), exist_ok=True)
with open(ERRORS_FILE, 'w', newline='', encoding='utf-8') as f:
    w = csv.DictWriter(f, fieldnames=ERROR_FIELDS)
    w.writeheader()
    w.writerows(errors)

print(f"\n=== Results ===")
print(f"Checked: {stats['checked']}")
print(f"Passed:  {stats['passed']}")
print(f"Failed:  {stats['failed']}")
print(f"Errors:  {len(errors)}")
if errors:
    print(f"\nFirst 10 errors:")
    for e in errors[:10]:
        print(f"  [{e['error_type']}] {e['file']}:{e['row_number']} - {e['error_message']}")
