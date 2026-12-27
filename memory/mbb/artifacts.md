# Artifact Types

Status: Active (2026-12-27)

Which container a piece of knowledge goes into. One question decides it: what does the reader want to know?

| The reader asks                          | Artifact | Where                     | Create it when                                         |
| ---------------------------------------- | -------- | ------------------------- | ------------------------------------------------------ |
| What must the game do?                   | Spec     | `spec/`                   | a rule or a contract has to survive the next change    |
| Why is it done this way?                 | ADR      | `adr/NNNN-*.md`           | somebody could undo a choice without knowing its price |
| What will be done, and how is it proved? | Plan     | `plans/`                  | work takes more than one sitting                       |
| Does the whole flow still work?          | Scenario | `spec/testing/scenarios/` | a flow is part of the promise to the player            |
| How do I get to that point quickly?      | Seed     | `spec/testing/seeds/`     | two scenarios start from the same state                |
| How is it done today?                    | Code     | `src/`, `tools/`          | always; do not retell it here                          |

## What each one holds

- **Spec:** rules in the present tense, numbers that matter, and a link to the file that implements them. No reasons.
- **ADR:** the decision, why, and the trade-offs. A decision that changes gets a new ADR; the old one is marked `Deprecated` and links to it.
- **Plan:** value, scope, acceptance and risks. Once it lands, what is true moves to the spec.
- **Scenario:** setup, action, assertions, all repeatable.
- **Seed:** a name, what it needs, and the state it leaves.

Related documents:

- [Writing Format](format.md): The markdown shape and naming rules. Read this once you know which artifact you are writing.
- [Examples](examples.md): Templates to copy. Read this for a concrete starting point.
