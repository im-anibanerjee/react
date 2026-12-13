from style import *

render("react05_drilling_vs_context", f'''
subgraph cluster_a {{ label="Prop drilling: every level carries it"; style="rounded,dashed"; color="#9ca3af";
  a1 [label="WalletLayout\\nhas wallet", fillcolor="{BLUE}"];
  a2 [label="Tabs\\ndoesn't use it", fillcolor="{GREY}"];
  a3 [label="Dashboard\\ndoesn't use it", fillcolor="{GREY}"];
  a4 [label="AddButton\\nuses wallet", fillcolor="{GREEN}"];
  a1 -> a2 [label="wallet={{wallet}}"]; a2 -> a3 [label="wallet={{wallet}}"]; a3 -> a4 [label="wallet={{wallet}}"]; }}
subgraph cluster_b {{ label="Context: put it in once, read it where needed"; style="rounded,dashed"; color="#9ca3af";
  b1 [label="WalletLayout\\n<WalletContext.Provider value={{...}}>", fillcolor="{BLUE}"];
  b2 [label="Tabs\\nknows nothing", fillcolor="{GREY}"];
  b3 [label="Dashboard\\nknows nothing", fillcolor="{GREY}"];
  b4 [label="AddButton\\nuseWallet()", fillcolor="{GREEN}"];
  b1 -> b2 -> b3 -> b4 [color="#9ca3af"];
  b1 -> b4 [label="read directly", style=dashed, color="#c56a00", fontcolor="#c56a00", constraint=false]; }}
''', direction="TB")

render("react05_contexts_map", f'''
main [label="main.tsx", shape=note, fillcolor="{GREY}"];
auth [label="AuthProvider\\n(auth/AuthContext.tsx)\\nuser, checking, expired,\\nlogin(), logout()", fillcolor="{BLUE}"];
bell [label="BellProvider\\n(inside AppLayout)\\nunread, version, refresh()", fillcolor="{PURPLE}"];
wallet [label="WalletContext.Provider\\n(inside WalletLayout)\\nwallet, members, categories,\\nversion, canMoney, owner, me", fillcolor="{AMBER}"];
r1 [label="useAuth(): RequireAuth, LoginPage,\\nTopBar, ProfilePage, WalletLayout", fillcolor="{GREEN}"];
r2 [label="useBell(): TopBar,\\nWalletsPage, NotificationsPage", fillcolor="{GREEN}"];
r3 [label="useWallet(): every wallet tab\\nDashboard, Expenses, Balances, Budgets,\\nRecurring, Import, Members, Activity", fillcolor="{GREEN}"];
main -> auth [label="wraps the whole app"];
auth -> bell [label="logged-in screens"];
bell -> wallet [label="one wallet's screens"];
auth -> r1 [style=dashed]; bell -> r2 [style=dashed]; wallet -> r3 [style=dashed];
''', direction="TB")
