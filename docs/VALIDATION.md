# Validation — 2026-12-02

All checks used synthetic standard and FIFO SNS topics. No deployment or AWS account API call was performed.

| Check | Result |
| --- | --- |
| `npm test` | 12 tests passed |
| `npm run build` | Passed |
| `node tests/browser.mjs` | Passed using installed Chrome and localhost:4321 |
| cfn-lint on exported CloudFormation sample | Passed, exit 0 |
| TypeScript `tsc --noEmit` on exported CDK app | Passed, exit 0 |
| CDK CLI synth on exported app | Passed, exit 0 |
| cfn-lint on CDK synthesized template | Passed, exit 0 |
| CDK/CloudFormation comparison | Resource types, logical IDs, properties, supplied metadata and outputs match; excludes added `aws:cdk:path` metadata |
| Terraform 1.14.1 init/validate | Provider initialized locally; validate returned Success! The configuration is valid. |

Unit checks cover YAML/JSON and HCL roundtrips, malformed/unsupported input, intrinsics and aliases, duplicate keys/resources/declarations, resource naming, FIFO validation, escaping, removal-policy preservation and refusal of lossy Terraform conversion, retained Terraform version constraints, and complete CDK app files.

Browser checks cover adding a topic, editing FIFO properties, dragging, undo/redo, preserving existing state after a failed import, Terraform import, CDK ZIP contents, state after reload, adding all 40 topics and rejecting a 41st, empty-canvas download suppression, a 390px mobile viewport with no horizontal document overflow, and no browser page errors. Desktop and mobile appearance were visually inspected. Screenshots and raw local logs are under ignored `.artifacts/`.

The generated CDK ZIP contains a complete app, package manifest and configuration; the exported source was compiled and synthesized with locally installed matching dependencies. A separate fresh-network installation of that ZIP was not performed. The CLI emitted a notice that optional CDK feature flags were not configured; synthesis and template lint still succeeded.

These checks establish local syntax, model behavior and exporter equivalence for the supported SNS subset. They do not establish successful deployment, live account permissions, KMS key availability, account quotas, billing behavior, or correctness for unsupported services and expressions.

## Repeat extra checks

Generate a standard/FIFO sample using `examples/architecture.json` and model exports. Save CDK files to a temporary directory and use its documented npm synth command. Run cfn-lint on the CloudFormation output and synthesized template. Run Terraform init with `-backend=false` and validate against exported main.tf. Neither init nor validate deploys resources.
