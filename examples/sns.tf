terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 6.0" }
  }
}

provider "aws" {
  region = "us-east-1"
}

resource "aws_sns_topic" "Topic1" {
  kms_master_key_id = "alias/aws/sns"
  tags = {
    "env" = "dev"
    "owner" = "workshop"
    "cost-center" = "development"
    "project" = "architecturefoundry"
  }
}

resource "aws_sns_topic" "Topic2" {
  name = "orders.fifo"
  fifo_topic = true
  content_based_deduplication = true
  kms_master_key_id = "alias/aws/sns"
  tags = {
    "env" = "dev"
    "owner" = "workshop"
    "cost-center" = "development"
    "project" = "architecturefoundry"
  }
}

output "Topic1Arn" {
  value = aws_sns_topic.Topic1.arn
  description = "ARN of Topic1"
}

output "Topic2Arn" {
  value = aws_sns_topic.Topic2.arn
  description = "ARN of Topic2"
}
