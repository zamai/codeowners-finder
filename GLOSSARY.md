# Codeowners Finder

Asking the right people to review a GitLab merge request to cover its missing approvals, when GitLab only lets you pick reviewers one person at a time.

## Language

**Approval rule**:
A requirement that a merge request gets a set number of approvals from a named set of people before it can merge.
_Avoid_: Approval requirement, gate

**Code owner section**:
A named block of CODEOWNERS, such as `[SEC][1]`, that owns some paths. A merge request touching several of its paths gets one approval rule per path, but they all count as one section.
_Avoid_: Team, group, owner

**Eligible approver**:
A person whose approval counts toward an approval rule.
_Avoid_: Owner, approver (alone)

**Missing approval**:
A code owner section or approval rule that has fewer approvals than it requires, counted by how many more it needs ("SEC — 1 approval missing"). It disappears once enough of its eligible approvers approve.
_Avoid_: Unmet rule, pending approval, unsatisfied

**Requested reviewer**:
A person listed as a reviewer on the merge request who has not approved it yet.
_Avoid_: Assignee, pending approver
