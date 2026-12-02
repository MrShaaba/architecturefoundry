# Supported formats

| Model property | CloudFormation | Terraform |
| --- | --- | --- |
| Physical name | TopicName | name |
| Display name | DisplayName | display_name |
| FIFO | FifoTopic | fifo_topic |
| Content deduplication | ContentBasedDeduplication | content_based_deduplication |
| Encryption key | KmsMasterKeyId | kms_master_key_id |
| Tags | Tags: Key/Value list | tags map |

## CloudFormation

YAML or JSON with literal `AWS::SNS::Topic` resources. Accepted root fields: AWSTemplateFormatVersion, Description, Metadata, Resources, Outputs. Resource Metadata, DeletionPolicy and UpdateReplacePolicy are retained in CloudFormation and CDK exports. Only SNS-compatible removal policies are accepted. Outputs must be topic `Ref` values, optionally with descriptions. Ref produces the topic ARN.

Parameters, conditions, mappings, transforms, DependsOn, other resource types, unsupported topic properties, intrinsic functions inside properties, YAML short-form intrinsic tags, duplicate keys and aliases are rejected. A topic can omit Properties. Topic attributes with implicit defaults are normalized during export. Generated templates add ARN outputs when no explicit output map exists, context metadata, and the AWS tooling metadata marker. Missing encryption is preserved.

## Terraform

Literal HCL `aws_sns_topic` resource blocks using the table above, one default `provider "aws"` with literal region, and optional terraform required_version/required_providers settings for hashicorp/aws. Version constraint strings are preserved when imported. Output blocks may reference only a supported topic's `.arn`; output names are alphanumeric. Terraform resource labels are preserved independently from CloudFormation logical IDs.

Variables, functions, interpolations, modules, provider aliases, other providers, data sources, lifecycle blocks, unknown arguments, duplicate attributes/outputs/provider blocks, and expressions other than ARN output references are rejected. Literal escaped HCL interpolation markers are retained as literal text. Export adds a standard Terraform/AWS provider requirement if absent. CloudFormation removal policies block Terraform export because they cannot be translated faithfully by this subset. CloudFormation metadata and template descriptions are not Terraform resource properties.

## CDK

The ZIP contains app.ts, package.json, cdk.json, tsconfig.json and README.md. After unpacking: `npm install`, then `npm run synth`. The application uses CfnResource to retain exact CloudFormation resource types, property names and logical IDs. It uses BootstraplessSynthesizer, no assets and no account lookups. It does not deploy.

Import synthesized CloudFormation using the same restrictions above. Arbitrary TypeScript or Python CDK applications are not parsed or executed.

## Saved architecture

ArchitectureFoundry JSON retains diagram positions, region, title, Terraform names and all supported resource configuration. Maximum: 40 topics and imports below 1 MB. Empty diagrams can be saved, but infrastructure download requires at least one topic. Browser local storage is convenience persistence; save JSON for a portable backup.
