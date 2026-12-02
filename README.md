# ArchitectureFoundry

A local AWS architecture workspace. Arrange SNS topics, edit their properties, import supported infrastructure definitions, and export CloudFormation, Terraform or a complete CDK TypeScript app.

## Run

Requires Node.js 22 or later.

```sh
npm ci
npm start
```

Open http://localhost:4321. `PORT=4322 npm start` chooses another local port. The server binds to 127.0.0.1. The app stores the current architecture in browser local storage; use **Save architecture** for a portable JSON file. Imports and downloads stay in the browser. No deployment action or AWS credentials are included.

## Use

1. Click Amazon SNS or drag it onto Architecture readings.
2. Select a topic, edit its logical ID, optional physical name, standard/FIFO mode, content-based deduplication, encryption key and tags. Apply changes.
3. Drag topics to arrange the diagram. Undo and redo cover canvas changes.
4. Select CloudFormation YAML/JSON, Terraform HCL or CDK TypeScript to preview and download. CDK downloads a ZIP containing the app and configuration files.
5. Import a supported template or an exported architecture JSON. Export diagram produces a standalone SVG with the official SNS icon embedded.

New topics use `alias/aws/sns` encryption and editable env, owner, cost-center and project tags. Imported unencrypted topics remain unencrypted and show that status. Physical FIFO names must end in `.fifo`. Explicit names need to be unique in the deployment account and region.

## Scope

This version supports SNS topics, six configuration properties, and ARN outputs. It does not provision subscriptions, topic policies or consumers. Unsupported resources and expressions are rejected with an error, preserving the current canvas. See [supported formats](docs/SUPPORTED-FORMATS.md).

CDK source is executable code, so import its synthesized CloudFormation template rather than its TypeScript source. Photos and arbitrary architectural images are not interpreted. Use the editable diagram or supported IaC as input.

Exports are locally validated starter infrastructure definitions. Deployment still requires suitable account permissions and review of naming, encryption, subscriptions and costs. No AWS account was contacted during development or validation.

## Checks

```sh
npm test
npm run build
node tests/browser.mjs
```

The browser check uses installed Chrome at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`; edit the executable path for another OS. Start the app first. See [validation](docs/VALIDATION.md) for the additional CloudFormation, Terraform and CDK checks completed.

## Source layout

- `app/model.mjs`: validated architecture model, import parsers, exporters.
- `app/app.mjs`: browser interactions, undo/redo, local storage, downloads.
- `public/`: UI, styles and SNS icon.
- `examples/`: standard and FIFO sample architecture and IaC.
- `reference/`: preserved DiagramFoundry source and documentation; not part of the running application.

[Source references and icon provenance](docs/SOURCES.md) · [Origin](docs/ORIGIN.md) · [Development roadmap](ROADMAP.md)
