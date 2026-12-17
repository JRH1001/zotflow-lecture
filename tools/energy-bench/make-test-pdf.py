# pip install reportlab ; python make-test-pdf.py   -> test.pdf (40 pages of lecture-like text)
import random, textwrap
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
random.seed(7)
words = ("lecture thermodynamics entropy enthalpy gradient vector matrix theorem proof lemma corollary definition example "
         "algorithm complexity network protocol latency throughput signal frequency amplitude spectrum").split()
c = canvas.Canvas("test.pdf", pagesize=A4)
W, H = A4
for p in range(1, 41):
    c.setFont("Helvetica-Bold", 18); c.drawString(56, H - 70, f"Chapter {p}: {random.choice(words).title()} and {random.choice(words)}")
    c.setFont("Times-Roman", 11)
    y = H - 110
    for _ in range(5):
        text = " ".join(random.choice(words) for _ in range(120))
        for line in textwrap.wrap(text, 95):
            c.drawString(56, y, line); y -= 14
        y -= 10
    c.rect(56, 80, 200, 100); c.line(56, 80, 256, 180); c.drawString(60, 66, f"Figure {p}")
    c.setFont("Helvetica", 9); c.drawString(W / 2 - 10, 30, str(p))
    c.showPage()
c.save()
