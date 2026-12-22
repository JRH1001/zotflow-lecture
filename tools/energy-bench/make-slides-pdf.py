# pip install reportlab ; python make-slides-pdf.py -> slides.pdf (a slide deck look: title, bullets, wrapped bullet, two columns)
from reportlab.lib.pagesizes import landscape, A4
from reportlab.pdfgen import canvas

W, H = landscape(A4)
c = canvas.Canvas("slides.pdf", pagesize=(W, H))

def bullet(x, y, text, size=18):
    c.setFont("Helvetica", size); c.drawString(x, y, "\u2022"); c.drawString(x + 22, y, text)

# 1: title + bullets, one of them wraps onto a second line
c.setFont("Helvetica-Bold", 30); c.drawString(60, H - 80, "Thermodynamics: first law")
bullet(70, H - 150, "Energy is conserved in every closed system")
bullet(70, H - 190, "Heat and work are two ways to transfer energy")
c.setFont("Helvetica", 18); c.drawString(92, H - 214, "between a system and its surroundings")
bullet(70, H - 260, "Internal energy is a state function")
bullet(70, H - 300, "Enthalpy adds the pressure-volume term")
c.showPage()

# 2: two columns
c.setFont("Helvetica-Bold", 28); c.drawString(60, H - 80, "Comparison")
c.setFont("Helvetica-Bold", 20); c.drawString(60, H - 140, "Isothermal"); c.drawString(W / 2 + 20, H - 140, "Adiabatic")
for i, (a, b) in enumerate([("Temperature stays constant", "No heat is exchanged"), ("Heat flows in or out", "Temperature changes"), ("Work equals heat", "Work changes internal energy")]):
    bullet(70, H - 190 - i * 40, a); bullet(W / 2 + 30, H - 190 - i * 40, b)
c.showPage()

# 3: paragraphs
c.setFont("Helvetica-Bold", 26); c.drawString(60, H - 80, "Summary")
c.setFont("Times-Roman", 16)
y = H - 140
for para in (["The first law links heat, work and internal energy.", "It follows from conservation of energy and holds", "for every process."],
             ["The second law adds a direction to time: entropy of an", "isolated system never decreases."]):
    for line in para:
        c.drawString(60, y, line); y -= 22
    y -= 30
c.showPage()
c.save()
