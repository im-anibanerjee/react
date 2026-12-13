from style import *

render("react02_state_cycle", f'''
draw [label="1. React calls Counter()\\nuseState gives count = 0\\nreturns <button>Clicked 0 times</button>", fillcolor="{BLUE}"];
page [label="2. The page shows\\n\\"Clicked 0 times\\"", fillcolor="{GREEN}"];
click [label="3. You click\\nonClick runs\\nsetCount(0 + 1)", fillcolor="{AMBER}"];
store [label="4. React stores count = 1\\nand schedules a redraw", fillcolor="{PURPLE}"];
draw -> page [label="react-dom updates the DOM"];
page -> click [label="an event"];
click -> store;
store -> draw [label="calls Counter() again\\nnow useState gives 1"];
''')

render("react02_data_down_events_up", f'''
parent [label="ExpenseForm (parent)\\nowns the state: rows\\nconst [rows, setRows] = useState(...)", fillcolor="{BLUE}"];
child [label="PeoplePicker (child)\\nowns nothing\\ndraws rows, reports clicks", fillcolor="{GREEN}"];
p [label="<p>Split between: Ravi, Priya</p>\\nworked out from rows during render", fillcolor="{AMBER}"];
parent -> child [label="props down: rows={{rows}} onRows={{setRows}}"];
child -> parent [label="up: onRows(newRows) on a click", style=dashed, color="#c56a00", fontcolor="#c56a00"];
parent -> p [label="draws"];
''', direction="TB")
