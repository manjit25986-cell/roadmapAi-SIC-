"""Builds the Excel and PDF reports from real test output. Run from the repo root after both test suites."""
import json, re, datetime
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table

def results(name):
    r = json.load(open(f"reports/raw/{name}.json"))
    return {a["title"][:6]: (a["title"], a["status"], (a["failureMessages"] or [""])[0].split("\n")[0]) for f in r["testResults"] for a in f["assertionResults"]}

final = {**results("backend"), **results("frontend")}
base = json.load(open("reports/results/baseline.json"))
cov = {s: json.load(open(f"reports/coverage/{s}/coverage-summary.json"))["total"] for s in ("backend", "frontend")}

# id, severity, status, title, root cause, fix, tests
BUGS = [
 ("BUG-001","Medium","Retested","Goal length not limited by the API","Only the browser enforced 200 characters","Server returns 400 above 200","TC-038"),
 ("BUG-002","Medium","Retested","Empty AI outline saved as a roadmap","No check for zero topics","Generation fails and nothing is saved","TC-039"),
 ("BUG-003","Low","Retested","Slug starts with '-' for non-Latin titles","All characters stripped","Falls back to 'roadmap'","TC-040"),
 ("BUG-004","Medium","Retested","Circular prerequisite links accepted","Only self links were blocked","Graph walk before insert","TC-023"),
 ("BUG-005","Medium","Retested","Parallel first requests from a new user can get 409","Concurrent upserts hit the unique index","Re-read the user on P2002","TC-043"),
 ("BUG-006","Medium","Open","Re-created Firebase account with same email cannot sign in","users.email is unique and tied to the old uid","Needs a decision on account linking","TC-006"),
 ("BUG-007","Medium","Retested","No security headers or request rate limit","helmet and express-rate-limit installed but unused","Both applied to the server","TC-029"),
 ("BUG-008","Low","Retested","Extra learner text sent to AI without a length cap","currentKnowledge was not truncated","Capped at 1000 characters","TC-060"),
 ("BUG-009","Low","Retested","Create page crashes on a damaged saved draft","Unguarded JSON.parse","Falls back to an empty draft","TC-055"),
 ("BUG-010","High","Open","npm audit: 4 high findings in backend packages","prisma, @prisma/config, effect, mysql2","Upgrade and retest; not changed here","npm audit"),
 ("BUG-011","Low","Open","Feasibility warning from the API is never shown","Create page ignores the 'feasibility' field","UI change, not made","Code review"),
 ("BUG-012","Low","Open","Unused generated Prisma client committed","backend/src/generated is not imported","Remove after owner approval","Code review"),
]

cases = []
for line in open("scripts/cases.txt").read().strip().splitlines():
    n, area, pre, steps, data, expected = line.split("|")
    cid = f"TC-{n}"
    title = f"{area}: {expected}"
    if cid in final:
        full, status, err = final[cid]
        title = re.sub(r"^TC-\d+ (\[KNOWN BUG-\d+\] )?", "", full)
        if "KNOWN BUG" in full:   # it.fails: 'passed' means the defect is still there
            result, actual = "Fail", "409 Conflict: defect still present"
        elif status == "passed":
            result, actual = "Pass", "Matched expected (automated assertion passed)"
        else:
            result, actual = "Fail", err
        before = base.get(cid, {})
        first = "Fail" if "KNOWN BUG" in full or before.get("status") == "failed" else "Pass"
        kind = "Automated"
    else:
        result, actual, first, kind = "Not Executed", "Needs live services or a real device", "Not Executed", "Manual"
    cases.append([cid, area, title, pre, steps, data, expected, actual, first, result, kind])

count = lambda col, v: sum(c[col] == v for c in cases)
total, passed, failed, skipped = len(cases), count(9, "Pass"), count(9, "Fail"), count(9, "Not Executed")

def sheet(wb, name, header, rows, widths):
    ws = wb.create_sheet(name)
    ws.append(header)
    for r in rows:
        ws.append(r)
    for i, w in enumerate(widths):
        ws.column_dimensions[chr(65 + i)].width = w
    for row in ws.iter_rows():
        for c in row:
            c.alignment = Alignment(wrap_text=True, vertical="top")
    for c in ws[1]:
        c.font, c.fill = Font(bold=True, color="FFFFFF"), PatternFill("solid", fgColor="4655A8")
    ws.freeze_panes, ws.auto_filter.ref = "B2", ws.dimensions
    return ws

wb = Workbook(); wb.remove(wb.active)
sheet(wb, "Summary", ["Metric", "Value"], [["Total test cases", total], ["Passed", passed], ["Failed", failed], ["Skipped / not executed", skipped]], [30, 15])
sheet(wb, "Test Cases", ["ID","Module","Scenario","Preconditions","Steps","Test data","Expected","Actual","Before fixes","Status","Type"], cases, [10,16,44,26,30,22,30,36,13,13,11])
wb.save("reports/Test_Case_Report.xlsx")

wb = Workbook(); wb.remove(wb.active)
sheet(wb, "Bugs", ["Bug ID","Severity","Status","Title","Root cause","Fix / next step","Evidence"], BUGS, [10,10,10,52,46,38,14])
wb.save("reports/Bug_Report.xlsx")

st = getSampleStyleSheet()
def table(rows, widths):
    t = Table([[Paragraph(str(c), st["BodyText"]) for c in r] for r in rows], colWidths=widths, repeatRows=1)
    t.setStyle([("GRID", (0,0), (-1,-1), .4, colors.grey), ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#e4e7f5")), ("VALIGN", (0,0), (-1,-1), "TOP")])
    return t

automated = [c for c in cases if c[10] == "Automated"]
story = [Paragraph("Pathly: Test Execution Report", st["Title"]),
 Paragraph(f"Generated {datetime.date.today()}. Local run: Node 22, PostgreSQL 16, Firebase and Groq mocked. No production data used.", st["BodyText"]), Spacer(1,10),
 Paragraph("Results", st["Heading2"]),
 table([["Total","Executed","Passed","Failed","Not executed"], [total, len(automated), passed, failed, skipped]], [90]*5),
 Paragraph(f"Before fixes: {sum(c[8]=='Pass' for c in automated)} passed, {sum(c[8]=='Fail' for c in automated)} failed of {len(automated)} automated tests.", st["BodyText"]),
 Paragraph("Code coverage", st["Heading2"]),
 table([["Suite","Statements","Branches","Functions","Lines"]] + [[s] + [f"{cov[s][k]['pct']}%" for k in ("statements","branches","functions","lines")] for s in cov], [90]*5),
 Paragraph("Bugs", st["Heading2"]),
 table([["ID","Severity","Status","Title"]] + [[b[0], b[1], b[2], b[3]] for b in BUGS], [55,55,55,285]),
 Paragraph("Not executed", st["Heading2"]),
 table([["ID","Check"]] + [[c[0], f"{c[1]}: {c[6]}"] for c in cases if c[9] == "Not Executed"], [60,390]),
 Paragraph("Conclusion", st["Heading2"]),
 Paragraph("The tested backend behaviour works with mocked external services. Frontend coverage is low: graph, landing and roadmap pages are untested. BUG-006 and BUG-010 should be resolved and the manual checks run before calling this release-ready.", st["BodyText"])]
SimpleDocTemplate("reports/Test_Execution_Report.pdf").build(story)
print(total, passed, failed, skipped, cov)
