# Development roadmap

## Implemented

SNS palette, editable standard/FIFO topics, diagram positioning, undo/redo, local persistence, architecture JSON import/export, SVG diagram export, strict literal CloudFormation and Terraform imports, YAML/JSON/HCL exports, and complete CDK TypeScript ZIP export. Standard/FIFO fixtures are included. Documentation and local validator/browser checks are recorded in docs/VALIDATION.md.

## Potential next steps to select

- More services with explicit property mappings and cross-resource reference handling.
- Subscriptions and directional relationships, with validation before connecting services.
- Broader CloudFormation intrinsics and Terraform expression handling through structured parsers.
- Diagram interchange formats and import previews for unsupported content.
- Automated downloaded-CDK synthesis and Terraform checks in a local CI workflow.

Image interpretation and arbitrary executable IaC import are not implemented. Each expansion needs its own supported-property contract and roundtrip tests. No deployment workflow is included.
