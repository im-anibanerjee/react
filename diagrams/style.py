# shared look for every react doc diagram: soft colours like the fastapi series
BLUE, PURPLE, AMBER, GREEN, GREY, RED = "#dbeafe", "#ede9fe", "#fef3c7", "#dcfce7", "#f3f4f6", "#fee2e2"
HEAD = 'graph [fontname="Helvetica", fontsize=13, pad=0.3, nodesep=0.45, ranksep=0.55, dpi=150, bgcolor=white];\n' \
       'node [shape=box, style="rounded,filled", fontname="Helvetica", fontsize=12, color="#9ca3af", margin="0.18,0.10"];\n' \
       'edge [fontname="Helvetica", fontsize=11, color="#4b5563"];\n'

def render(name, body, direction="LR"):
    import subprocess
    src = f"digraph G {{\nrankdir={direction};\n{HEAD}{body}\n}}\n"
    open(f"{name}.dot", "w").write(src)
    subprocess.run(["dot", "-Tpng", f"{name}.dot", "-o", f"{name}.png"], check=True)
    print("drew", name)
