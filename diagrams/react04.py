from style import *

render("react04_nested_match", f'''
url [label="address bar\\n/wallets/1/expenses", shape=note, fillcolor="{GREY}"];
r1 [label="<Route element={{<RequireAuth />}}>\\nno path: always matches\\ndraws <Outlet /> if logged in", fillcolor="{RED}"];
r2 [label="<Route element={{<AppLayout />}}>\\nno path: top bar + bell\\n<Outlet /> in <main>", fillcolor="{PURPLE}"];
r3 [label="<Route path=\\"/wallets/:walletId\\"\\n element={{<WalletLayout />}}>\\nmatches /wallets/1, walletId = \\"1\\"\\nname + tabs, then <Outlet />", fillcolor="{PURPLE}"];
r4 [label="<Route path=\\"expenses\\"\\n element={{<ExpensesPage />}}>\\nmatches the rest: expenses", fillcolor="{AMBER}"];
url -> r1 [label="React Router looks for\\nthe chain of routes that fits"];
r1 -> r2 [label="Outlet"];
r2 -> r3 [label="Outlet"];
r3 -> r4 [label="Outlet"];
''', direction="TB")

render("react04_protected_flow", f'''
a [label="1. You open\\n/wallets/1/balances", fillcolor="{BLUE}"];
b [label="2. RequireAuth: user is null\\n<Navigate to=\\"/login\\" replace\\nstate={{{{ from: \\"/wallets/1/balances\\" }}}} />", fillcolor="{RED}"];
c [label="3. LoginPage\\nreads state.from", fillcolor="{AMBER}"];
d [label="4. Log in works\\nnavigate(state.from, {{ replace: true }})", fillcolor="{PURPLE}"];
e [label="5. RequireAuth: user is set\\n<Outlet /> draws BalancesPage", fillcolor="{GREEN}"];
a -> b -> c -> d -> e;
''', direction="LR")
