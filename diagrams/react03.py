from style import *

render("react03_effect_lifecycle", f'''
subgraph cluster_mount {{ label="Page opens (mount)"; style="rounded,dashed"; color="#9ca3af";
  m1 [label="render\\nreact calls the component", fillcolor="{BLUE}"];
  m2 [label="react-dom\\nupdates the page", fillcolor="{GREEN}"];
  m3 [label="effect runs\\n(open the socket,\\nstart the fetch)", fillcolor="{AMBER}"];
  m1 -> m2 -> m3; }}
subgraph cluster_update {{ label="walletId changes 1 -> 2"; style="rounded,dashed"; color="#9ca3af";
  u1 [label="render\\nwith walletId = 2", fillcolor="{BLUE}"];
  u2 [label="react-dom\\nupdates the page", fillcolor="{GREEN}"];
  u3 [label="cleanup of the OLD effect\\n(close wallet 1's socket)", fillcolor="{RED}"];
  u4 [label="effect runs again\\n(open wallet 2's socket)", fillcolor="{AMBER}"];
  u1 -> u2 -> u3 -> u4; }}
subgraph cluster_unmount {{ label="Page closes (unmount)"; style="rounded,dashed"; color="#9ca3af";
  x1 [label="last cleanup\\n(close wallet 2's socket)", fillcolor="{RED}"]; }}
m3 -> u1 [style=invis];
u4 -> x1 [style=invis];
''', direction="LR")

render("react03_race", f'''
node [shape=box];
t0 [label="4 ms\\nopen wallet 1\\nfetch /wallets/1 (slow, 300 ms)", fillcolor="{BLUE}"];
t1 [label="56 ms\\nswitch to wallet 2\\ncleanup marks wallet 1 stale\\nfetch /wallets/2 (fast, 50 ms)", fillcolor="{PURPLE}"];
t2 [label="123 ms\\nwallet 2's answer arrives\\nboth show \\"Goa trip\\"", fillcolor="{GREEN}"];
t3 [label="357 ms\\nwallet 1's LATE answer arrives", fillcolor="{AMBER}"];
bad [label="careless: shows \\"Flat 302\\"\\nwrong wallet on screen", fillcolor="{RED}"];
good [label="careful: stale = true\\nignored, still \\"Goa trip\\"", fillcolor="{GREEN}"];
t0 -> t1 -> t2 -> t3;
t3 -> bad [label="no cleanup"];
t3 -> good [label="with cleanup"];
''', direction="LR")
