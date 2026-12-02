# References and asset provenance

Reviewed 2026-12-02:

- [AWS::SNS::Topic CloudFormation reference](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-sns-topic.html): resource properties, FIFO naming, deduplication, KMS and tags.
- [Terraform AWS sns_topic reference](https://registry.terraform.io/providers/hashicorp/aws/latest/docs/resources/sns_topic), with [official provider source documentation](https://github.com/hashicorp/terraform-provider-aws/blob/main/website/docs/r/sns_topic.html.markdown): corresponding resource arguments and ARN attribute.
- [AWS CDK CfnTopic reference](https://docs.aws.amazon.com/cdk/api/v2/docs/aws-cdk-lib.aws_sns.CfnTopic.html): CloudFormation SNS property mapping. Export uses the generic CfnResource projection to preserve imported logical IDs and resource metadata.
- [Official Terraform 1.14.1 release](https://releases.hashicorp.com/terraform/1.14.1/): local validation binary, checked against official SHA256SUMS before use.

## SNS icon

`public/sns.svg` is an AWS architecture icon, not original application artwork. Extracted from the user-supplied official AWS light-background PowerPoint toolkit `AWS-Architecture-Icons-Deck_For-Light-BG_07312026.pptx`, within the Microsoft-PPTx-toolkits_07312026 folder under the user's architectural-diagram directory. The slide 38 object description identifies it as the Amazon Simple Notification Service (Amazon SNS) service icon; the package asset is `ppt/media/image148.svg`.

Only this icon was extracted. No customer architecture or unrelated diagram was copied. AWS retains ownership of its icon and trademarks; follow the [AWS Architecture Icons usage guidance](https://aws.amazon.com/architecture/icons/) for redistribution and documentation use.
