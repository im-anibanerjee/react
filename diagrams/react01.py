from style import *

render("react01_how_react_draws", f'''
code [label="1. Your component\\nfunction Greeting() {{\\n  return <h1>Hello, Ravi</h1>;\\n}}", fillcolor="{BLUE}"];
compile [label="2. The compiler (tsc / Vite)\\nturns JSX into a function call\\n_jsx(\\"h1\\", {{ children: \\"Hello, Ravi\\" }})", fillcolor="{PURPLE}"];
element [label="3. A React element\\na plain object describing the screen\\n{{ type: \\"h1\\", props: {{ children: \\"Hello, Ravi\\" }} }}", fillcolor="{AMBER}"];
dom [label="4. react-dom\\ncreates the real page element\\n<h1>Hello, Ravi</h1>\\ninside <div id=\\"root\\">", fillcolor="{GREEN}"];
code -> compile [label="before running"];
compile -> element [label="when it runs"];
element -> dom [label="render"];
''')

render("react01_component_tree", f'''
App [label="App\\n(the routes)", fillcolor="{BLUE}"];
AppLayout [label="AppLayout\\n(top bar + bell)", fillcolor="{PURPLE}"];
WalletLayout [label="WalletLayout\\n(wallet name, tabs)", fillcolor="{PURPLE}"];
Dashboard [label="DashboardPage", fillcolor="{AMBER}"];
Balance [label="BalanceText\\npaise={{-30000}}", fillcolor="{GREEN}"];
Bar [label="BudgetBar\\npercent={{90}}", fillcolor="{GREEN}"];
Money1 [label="Money\\npaise={{30000}}", fillcolor="{GREEN}"];
Money2 [label="Money\\npaise={{90000}}", fillcolor="{GREEN}"];
App -> AppLayout -> WalletLayout -> Dashboard;
Dashboard -> Balance [label="props"];
Dashboard -> Bar [label="props"];
Dashboard -> Money2 [label="props"];
Balance -> Money1 [label="props"];
''', direction="TB")
