# -*- coding: utf-8 -*-
"""
生成年会抽奖系统所需的两份示例 Excel 模板，并输出前端内置演示数据。
示例数据来源：用户模型 doubao-seed-evolving 产出的年会方案
  tools/model/output/01-plan.json（主题、奖项、名单、贺词）
  tools/model/output/02-review.json（可选：润色后的主题/文案与「中奖率」措辞）
运行：python tools/generate_templates.py
依赖：openpyxl
"""
import json
from pathlib import Path

from openpyxl import Workbook
from openpyxl.drawing.image import Image as XLImage
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent.parent
TPL_DIR = ROOT / "templates"
IMG_DIR = ROOT / "assets" / "prizes"
ASSETS_DIR = ROOT / "assets"
TPL_DIR.mkdir(parents=True, exist_ok=True)

PLAN_PATH = ROOT / "tools" / "model" / "output" / "01-plan.json"
REVIEW_PATH = ROOT / "tools" / "model" / "output" / "02-review.json"

PLAN = json.loads(PLAN_PATH.read_text(encoding="utf-8"))
REVIEW = json.loads(REVIEW_PATH.read_text(encoding="utf-8")) if REVIEW_PATH.exists() else {}
THEME = {**PLAN.get("theme", {}), **(REVIEW.get("theme") or {})}
CONGRATS = {**PLAN.get("congrats", {}), **(REVIEW.get("congrats") or {})}
WORDING = REVIEW.get("wording") or {}
RATE_COL = WORDING.get("excelColumn") or "中奖率(%)"

# 奖项等级 -> 从网上找到并下载到 assets/prizes 的官方产品图
PRIZE_IMAGES = {
    "特等奖": "special-macbook-m4.jpg",
    "一等奖": "first-iphone17pro.jpg",
    "二等奖": "second-dyson-hd16.jpg",
    "三等奖": "third-airpods4.jpg",
    "幸运奖": "lucky-jbl-go4.jpg",
    "阳光奖": "sunny-xiaomi-powerbank.jpg",
}

PRIZES = [
    {
        "level": p["level"], "name": p["name"], "qty": int(p["qty"]),
        "perRound": int(p["perRound"]), "weight": p["rate"],
        "img": PRIZE_IMAGES[p["level"]], "desc": p["desc"],
    }
    for p in PLAN["prizes"]
]

EMPLOYEES = [
    {"empNo": f"EMP{i:03d}", "name": e["name"], "dept": e["dept"], "note": ""}
    for i, e in enumerate(PLAN["employees"], start=1)
]

# ---------- 通用样式 ----------
HEADER_FILL = PatternFill("solid", fgColor="241B4D")
HEADER_FONT = Font(name="微软雅黑", size=11, bold=True, color="E8C372")
BODY_FONT = Font(name="微软雅黑", size=10, color="333333")
TITLE_FONT = Font(name="微软雅黑", size=14, bold=True, color="241B4D")
TIP_FONT = Font(name="微软雅黑", size=10, color="666666")
CENTER = Alignment(horizontal="center", vertical="center", wrap_text=True)
LEFT = Alignment(horizontal="left", vertical="center", wrap_text=True)
THIN = Side(style="thin", color="D8D2C4")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)


def style_header(ws, ncols, row=1, height=30):
    ws.row_dimensions[row].height = height
    for c in range(1, ncols + 1):
        cell = ws.cell(row=row, column=c)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = CENTER
        cell.border = BORDER


def style_body(ws, nrows, ncols, start_row=2, align=CENTER, row_height=None):
    for r in range(start_row, start_row + nrows):
        if row_height:
            ws.row_dimensions[r].height = row_height
        for c in range(1, ncols + 1):
            cell = ws.cell(row=r, column=c)
            if cell.font is None or cell.font.name != "微软雅黑":
                cell.font = BODY_FONT
            cell.alignment = align
            cell.border = BORDER


def add_guide_sheet(wb, title, lines):
    ws = wb.create_sheet("填写说明")
    ws.column_dimensions["A"].width = 100
    ws["A1"] = title
    ws["A1"].font = TITLE_FONT
    ws.row_dimensions[1].height = 32
    for i, line in enumerate(lines, start=3):
        ws.cell(row=i, column=1, value=line).font = TIP_FONT
        ws.cell(row=i, column=1).alignment = LEFT
        ws.row_dimensions[i].height = 22


# ---------- 员工名单 ----------
def build_employee_xlsx(employees):
    wb = Workbook()
    ws = wb.active
    ws.title = "员工名单"
    headers = ["工号", "姓名", "部门", "参与状态", "备注"]
    widths = [14, 14, 18, 12, 24]
    for i, (h, w) in enumerate(zip(headers, widths), start=1):
        ws.cell(row=1, column=i, value=h)
        ws.column_dimensions[get_column_letter(i)].width = w
    style_header(ws, len(headers))
    for p in employees:
        ws.append([p["empNo"], p["name"], p["dept"], "参与", p["note"]])
    style_body(ws, len(employees), len(headers))
    ws.freeze_panes = "A2"
    add_guide_sheet(wb, "员工名单填写说明", [
        "1. 第一行为表头，请勿删除；系统可识别「工号/编号/员工编号」「姓名/名字」「部门/中心/团队」等常见表头别名。",
        "2. 姓名为必填项；工号建议唯一，重复工号再次导入时按更新处理。",
        "3. 「参与状态」填“参与”或“不参与”，留空默认参与；领导、主持人、工作人员、请假或外派人员可填“不参与”，也可直接填“否/离职/请假/工作人员”等。",
        "4. 部门、备注可留空；不要合并单元格、不要在名单中间插入空行。",
        "5. 支持 .xlsx / .xls / .csv 格式；CSV 请使用 UTF-8 编码。",
        f"6. 本文件中的 {len(employees)} 条数据均为演示用虚构名单，可整行删除后替换为真实名单。",
    ])
    out = TPL_DIR / "员工名单模板.xlsx"
    wb.save(out)
    return out


# ---------- 奖品清单 ----------
def build_prize_xlsx():
    wb = Workbook()
    ws = wb.active
    ws.title = "奖品清单"
    headers = ["奖项等级", "奖品名称", "奖品数量", "每轮抽取人数", RATE_COL, "奖品图片", "图片链接(可选)", "奖品说明"]
    widths = [12, 30, 10, 14, 14, 20, 26, 34]
    for i, (h, w) in enumerate(zip(headers, widths), start=1):
        ws.cell(row=1, column=i, value=h)
        ws.column_dimensions[get_column_letter(i)].width = w
    style_header(ws, len(headers), height=32)

    for r, p in enumerate(PRIZES, start=2):
        ws.row_dimensions[r].height = 86
        ws.cell(row=r, column=1, value=p["level"])
        ws.cell(row=r, column=2, value=p["name"])
        ws.cell(row=r, column=3, value=p["qty"])
        ws.cell(row=r, column=4, value=p["perRound"])
        ws.cell(row=r, column=5, value=p["weight"])
        ws.cell(row=r, column=7, value="")
        ws.cell(row=r, column=8, value=p["desc"])
        img_path = IMG_DIR / p["img"]
        if img_path.exists():
            xim = XLImage(str(img_path))
            scale = min(120 / xim.width, 76 / xim.height, 1.0)
            xim.width = int(xim.width * scale)
            xim.height = int(xim.height * scale)
            ws.add_image(xim, f"F{r}")

    style_body(ws, len(PRIZES), len(headers), row_height=86)
    for r in range(2, 2 + len(PRIZES)):
        ws.cell(row=r, column=6).alignment = CENTER
    ws.freeze_panes = "A2"

    add_guide_sheet(wb, "奖品清单填写说明", [
        "1. 第一行为表头，请勿删除；奖项等级、奖品名称、数量为必填。",
        "2. 奖品图片：用 Excel「插入 → 图片 → 此设备」把图片放到对应行的 F 列附近即可，系统导入时会按所在行自动匹配；支持 PNG/JPG/GIF/WebP。",
        "3. 也可以在 G 列「图片链接」填写图片网址（需现场电脑能访问该网址）；本地嵌入图片优先于链接。",
        "4. 每轮抽取人数是现场默认值，抽奖时仍可在大屏上临时修改。",
        f"5. 「{RATE_COL}」只在「随机福袋」模式下使用：系统按各奖项中奖率的比例随机开出下一个奖品（不是每个人中奖的概率）；按奖项逐轮抽取时，所有在场员工机会均等。",
        "6. 奖品数量抽完后该奖项自动标记完成；允许重复中奖开关在控制台设置，默认同一人只能中一次。",
        "7. 特等奖可在控制台「中奖安排」中指定中奖人，大屏不会显示任何相关标记。",
        "8. 本文件中的奖品均为示例，可替换名称、数量与图片；图片建议使用白底正方形，显示效果最佳。",
    ])
    out = TPL_DIR / "奖品清单模板.xlsx"
    wb.save(out)
    return out


def emit_default_js(employees):
    data = {
        "title": THEME.get("title", "年会抽奖"),
        "subtitle": THEME.get("english", ""),
        "idleText": THEME.get("idle", ""),
        "closingText": THEME.get("closing", ""),
        "congrats": CONGRATS,
        "employees": employees,
        "prizes": [
            {
                "level": p["level"], "name": p["name"], "qty": p["qty"],
                "perRound": p["perRound"], "weight": p["weight"],
                "image": f"assets/prizes/{p['img']}", "desc": p["desc"],
            }
            for p in PRIZES
        ],
    }
    js = "// 由 tools/generate_templates.py 自动生成，首屏内置演示数据\n"
    js += "window.DEFAULT_LOTTERY_DATA = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n"
    out = ASSETS_DIR / "default-data.js"
    out.write_text(js, encoding="utf-8")
    return out


if __name__ == "__main__":
    f1 = build_employee_xlsx(EMPLOYEES)
    f2 = build_prize_xlsx()
    f3 = emit_default_js(EMPLOYEES)
    print(f"employees: {len(EMPLOYEES)} -> {f1}")
    print(f"prizes: {len(PRIZES)} -> {f2}")
    print(f"default js -> {f3}")
