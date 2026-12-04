"""Replace slide-2 figure placeholder with a native XY scatter of fuel energy densities.
Values: ../data/fuels.js (LHV). Fossil/green variants share properties -> one point per fuel."""
import sys
from pptx import Presentation
from pptx.chart.data import XyChartData
from pptx.enum.chart import XL_CHART_TYPE, XL_LEGEND_POSITION, XL_MARKER_STYLE, XL_LABEL_POSITION
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor

deck = sys.argv[1] if len(sys.argv) > 1 else "herding-claudes.pptx"
RED, DGREY, GREY, LGREY, TXT = (RGBColor.from_string(c) for c in ("A31F34", "5C5D5E", "666768", "C2C0BF", "222222"))
FONT = "+mn-lt"  # theme body font

# (label or None, MJ/kg (x), MJ/L (y), label position)
L, R, A, B = XL_LABEL_POSITION.LEFT, XL_LABEL_POSITION.RIGHT, XL_LABEL_POSITION.ABOVE, XL_LABEL_POSITION.BELOW
groups = [
  ("Jet-A / SAF (today)", RED, 9, [("Jet-A / SAF", 43.0, 34.4, R)]),
  ("Cryogenic", DGREY, 7, [("Hydrogen", 120.0, 8.5, A), ("Methane", 50.0, 21.15, B),
                           (None, 47.5, 25.84, A), (None, 47.16, 26.881, A)]),
  ("Ambient / pressurised liquids", GREY, 7, [("Methanol", 19.93, 15.785, B), ("Ethanol / DME", 26.8, 21.2, L),
      (None, 28.9, 21.241, L), ("Butanol", 32.9, 26.649, L), ("Dibutyl ether", 41.025, 31.59, L),
      (None, 45.75, 27.45, A), (None, 45.2, 26.578, A)]),
]

prs = Presentation(deck)
s = prs.slides[1]
ph = [sh for sh in s.shapes if sh.name.startswith("Figure placeholder")]
assert len(ph) == 2, [sh.name for sh in s.shapes]
box = next(sh for sh in ph if sh.name == "Figure placeholder")
x, y, w, h = box.left, box.top, box.width, box.height
for sh in ph: sh._element.getparent().remove(sh._element)

cd = XyChartData()
for name, _, _, pts in groups:
    ser = cd.add_series(name)
    for _, vx, vy, _ in pts: ser.add_data_point(vx, vy)
gf = s.shapes.add_chart(XL_CHART_TYPE.XY_SCATTER, x, y, w, h, cd)
gf.name = "Fuel energy-density scatter"
gf._element.nvGraphicFramePr.cNvPr.set("descr",
    "Scatter of fuel energy per kilogram versus per litre. Hydrogen: 120 MJ/kg but 8.5 MJ/L; "
    "Jet-A: 43 MJ/kg, 34.4 MJ/L; every alternative fuel has less energy per litre than Jet-A.")
ch = gf.chart
ch.font.name, ch.font.size, ch.font.color.rgb = FONT, Pt(11), GREY
ch.has_title = True
tp = ch.chart_title.text_frame.paragraphs[0]; tp.text = "Every alternative fuel needs a bigger tank than Jet-A"
tp.runs[0].font.size, tp.runs[0].font.bold, tp.runs[0].font.color.rgb, tp.runs[0].font.name = Pt(14), True, TXT, FONT
ch.has_legend = True; ch.legend.position = XL_LEGEND_POSITION.BOTTOM; ch.legend.include_in_layout = False
ch.legend.font.size = Pt(11)

for plot in ch.plots:
    for ser, (name, col, size, pts) in zip(plot.series, groups):
        ser.format.line.fill.background()  # markers only
        ser.marker.style, ser.marker.size = XL_MARKER_STYLE.CIRCLE, size
        ser.marker.format.fill.solid(); ser.marker.format.fill.fore_color.rgb = col
        ser.marker.format.line.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        for i, (lab, _, _, pos) in enumerate(pts):
            if not lab: continue
            dl = ser.points[i].data_label
            dl.has_text_frame = True; dl.text_frame.text = lab; dl.position = pos
            f = dl.text_frame.paragraphs[0].runs[0].font
            f.size, f.color.rgb, f.name, f.bold = Pt(11), (RED if col == RED else TXT), FONT, col == RED

def axis(ax, title, lo, hi, step):
    ax.minimum_scale, ax.maximum_scale, ax.major_unit = lo, hi, step
    ax.has_title = True; ax.axis_title.text_frame.text = title
    f = ax.axis_title.text_frame.paragraphs[0].runs[0].font
    f.size, f.bold, f.color.rgb, f.name = Pt(11), False, GREY, FONT
    ax.tick_labels.font.size = Pt(11)
    ax.format.line.color.rgb = LGREY
axis(ch.category_axis, "Energy per kg (MJ/kg)  → lighter fuel", 0, 130, 25)
axis(ch.value_axis, "Energy per litre (MJ/L)  → smaller tank", 0, 40, 10)
ch.value_axis.has_major_gridlines = True  # horizontal gridlines
ch.value_axis.major_gridlines.format.line.color.rgb = RGBColor.from_string("EDEDED")
ch.category_axis.has_major_gridlines = False

# cluster label for the C2-C4 hydrocarbons (labels would overlap at this scale)
tb = s.shapes.add_textbox(x + Inches(2.55), y + Inches(1.0), Inches(1.9), Inches(0.45))
tb.name = "C2-C4 cluster label"
tf = tb.text_frame; tf.word_wrap = True
for m in ("left", "right", "top", "bottom"): setattr(tf, f"margin_{m}", 0)
tf.text = "Ethane, ethylene,\nbutane, butylene"
for p in tf.paragraphs:
    p.runs[0].font.size, p.runs[0].font.color.rgb, p.runs[0].font.name = Pt(11), TXT, FONT
prs.save(deck)
print("ok", deck)
