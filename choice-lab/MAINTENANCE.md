# Choice Lab maintenance: compare the same options when changing weights

**Problem.** Sensitivity analysis promised to keep the candidate pool fixed. A criterion at zero weight can legitimately be blank, however, and the next step in the sweep made that blank value mandatory. The option disappeared from the sweep and min–max scaling changed for the remaining options.

**Reproduce.** Start with Cost (lower is better, weight 50) and Speed (higher is better, weight 0). Give A, B and C costs of 10, 11 and 20, and speeds of blank, 50 and 100, with no limits. A leads on cost. Before the fix, testing Speed reported B as the winner starting at weight 5, but had removed A rather than compared it with B.

**Fix.** Determine the baseline eligible options once. If any of them lack a value for the selected criterion, show which options need data and suppress the sweep. The current ranking remains visible. Filling A's speed as 0 makes the sweep valid again: A leads at weight 0, C at weight 100. Blank values on unrelated zero-weight criteria do not block the sweep.

**Verification.** The new regression failed against the previous engine with a spurious A→B→C sequence and passed after the change. Run `npm test` from this directory; no dependencies are required.
