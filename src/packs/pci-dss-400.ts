/*
Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
SPDX-License-Identifier: Apache-2.0
*/

import { CfnResource } from 'aws-cdk-lib';
import { IConstruct } from 'constructs';
import { NagPackProps } from '../nag-pack';
import { NagMessageLevel } from '../nag-rules';
import { PCIDSS321Checks } from './pci-dss-321';
import { APIGWXrayEnabled } from '../rules/apigw';
import { AppSyncGraphQLRequestLogging } from '../rules/appsync';
import {
  CloudFrontDistributionAccessLogging,
  CloudFrontDistributionHttpsViewerNoOutdatedSSL,
  CloudFrontDistributionNoOutdatedSSL,
  CloudFrontDistributionS3OriginAccessControl,
  CloudFrontDistributionS3OriginAccessIdentity,
  CloudFrontDistributionWAFIntegration,
} from '../rules/cloudfront';
import { CloudWatchAlarmAction } from '../rules/cloudwatch';
import { CodeBuildProjectKMSEncryptedArtifacts } from '../rules/codebuild';
import {
  DAXEncrypted,
  DynamoDBInBackupPlan,
  DynamoDBPITREnabled,
} from '../rules/dynamodb';
import {
  EC2EBSInBackupPlan,
  EC2IMDSv2Enabled,
  EC2InstanceDetailedMonitoringEnabled,
} from '../rules/ec2';
import { ECSTaskDefinitionContainerLogging } from '../rules/ecs';
import { EFSInBackupPlan } from '../rules/efs';
import {
  EKSClusterControlPlaneLogs,
  EKSClusterNoEndpointPublicAccess,
} from '../rules/eks';
import { ElastiCacheRedisClusterAutomaticBackup } from '../rules/elasticache';
import { KinesisDataStreamSSE } from '../rules/kinesis';
import { MSKBrokerToBrokerTLS } from '../rules/msk';
import {
  NeptuneClusterBackupRetentionPeriod,
  NeptuneClusterEncryptionAtRest,
  NeptuneClusterIAMAuth,
} from '../rules/neptune';
import { RDSInBackupPlan, RDSInstanceBackupEnabled } from '../rules/rds';
import { RedshiftBackupEnabled } from '../rules/redshift';
import { S3BucketDefaultLockEnabled } from '../rules/s3';
import { StepFunctionStateMachineAllLogsToCloudWatch } from '../rules/stepfunctions';

/**
 * Check for PCI DSS 4.0 compliance.
 * Includes PCI DSS 3.2.1 checks that are not covered by the PCI DSS 4.0 AWS Config pack.
 * Based on the AWS operational best practices:
 * https://docs.aws.amazon.com/config/latest/developerguide/operational-best-practices-for-pci-dss-v4-including-global-resource-types.html
 */
export class PCIDSS400Checks extends PCIDSS321Checks {
  public override readonly name: string = 'PCI.DSS.400';

  constructor(scope?: IConstruct, props?: NagPackProps) {
    super(scope, props);
    this.packName = 'PCI.DSS.400';
  }

  protected override checkResource(node: CfnResource): void {
    super.checkResource(node);
    this.checkV4APIGateway(node);
    this.checkV4AppSync(node);
    this.checkV4Backups(node);
    this.checkV4CloudFront(node);
    this.checkV4CloudWatch(node);
    this.checkV4CodeBuild(node);
    this.checkV4DAX(node);
    this.checkV4EC2(node);
    this.checkV4ECS(node);
    this.checkV4EKS(node);
    this.checkV4Kinesis(node);
    this.checkV4MSK(node);
    this.checkV4Neptune(node);
    this.checkV4S3(node);
    this.checkV4StepFunctions(node);
  }

  private checkV4APIGateway(node: CfnResource): void {
    this.applyRule({
      info: 'X-Ray tracing is not enabled for the API Gateway stage.',
      explanation:
        'Enable X-Ray tracing to help identify and analyze requests that affect application performance and availability.',
      level: NagMessageLevel.ERROR,
      rule: APIGWXrayEnabled,
      node,
    });
  }

  private checkV4AppSync(node: CfnResource): void {
    this.applyRule({
      info: 'The AppSync GraphQL API does not have field-level logging enabled.',
      explanation:
        'Enable AppSync logging to provide visibility into API requests and support security monitoring and incident investigation.',
      level: NagMessageLevel.ERROR,
      rule: AppSyncGraphQLRequestLogging,
      node,
    });
  }

  private checkV4Backups(node: CfnResource): void {
    this.applyRule({
      info: 'The DynamoDB table is not included in an AWS Backup plan.',
      explanation:
        'Protect DynamoDB data from accidental deletion or corruption by including tables in an AWS Backup plan.',
      level: NagMessageLevel.ERROR,
      rule: DynamoDBInBackupPlan,
      node,
    });
    this.applyRule({
      info: 'The DynamoDB table does not have point-in-time recovery enabled.',
      explanation:
        'Enable point-in-time recovery to restore a DynamoDB table to a selected point in time.',
      level: NagMessageLevel.ERROR,
      rule: DynamoDBPITREnabled,
      node,
    });
    this.applyRule({
      info: 'The EBS volume is not included in an AWS Backup plan.',
      explanation:
        'Protect EBS volume data from accidental deletion or corruption by including volumes in an AWS Backup plan.',
      level: NagMessageLevel.ERROR,
      rule: EC2EBSInBackupPlan,
      node,
    });
    this.applyRule({
      info: 'The EFS file system is not included in an AWS Backup plan.',
      explanation:
        'Protect EFS file system data from accidental deletion or corruption by including file systems in an AWS Backup plan.',
      level: NagMessageLevel.ERROR,
      rule: EFSInBackupPlan,
      node,
    });
    this.applyRule({
      info: 'The RDS database instance is not included in an AWS Backup plan.',
      explanation:
        'Protect RDS database data from accidental deletion or corruption by including database instances in an AWS Backup plan.',
      level: NagMessageLevel.ERROR,
      rule: RDSInBackupPlan,
      node,
    });
    this.applyRule({
      info: 'The RDS database instance does not have automated backups enabled.',
      explanation:
        'Enable automated backups to support recovery of RDS database instances.',
      level: NagMessageLevel.ERROR,
      rule: RDSInstanceBackupEnabled,
      node,
    });
    this.applyRule({
      info: 'The Redshift cluster does not have automated snapshots enabled.',
      explanation:
        'Enable automated snapshots to support recovery of Amazon Redshift clusters.',
      level: NagMessageLevel.ERROR,
      rule: RedshiftBackupEnabled,
      node,
    });
    this.applyRule({
      info: 'The ElastiCache Redis cluster does not have automatic backups enabled.',
      explanation:
        'Enable automatic backups to support recovery of ElastiCache Redis data.',
      level: NagMessageLevel.ERROR,
      rule: ElastiCacheRedisClusterAutomaticBackup,
      node,
    });
  }

  private checkV4CloudFront(node: CfnResource): void {
    this.applyRule({
      info: 'The CloudFront distribution does not have access logging enabled.',
      explanation:
        'CloudFront access logs provide detailed information about requests made to a distribution and help support security monitoring.',
      level: NagMessageLevel.ERROR,
      rule: CloudFrontDistributionAccessLogging,
      node,
    });
    this.applyRule({
      info: 'The CloudFront distribution is not associated with AWS WAF.',
      explanation:
        'Associate a web ACL with CloudFront to inspect and filter requests before they reach the application.',
      level: NagMessageLevel.ERROR,
      rule: CloudFrontDistributionWAFIntegration,
      node,
    });
    this.applyRule({
      info: 'The CloudFront distribution uses a deprecated SSL protocol for communication with its origin.',
      explanation:
        'Use current TLS protocols for HTTPS communication between CloudFront and custom origins.',
      level: NagMessageLevel.ERROR,
      rule: CloudFrontDistributionNoOutdatedSSL,
      node,
    });
    this.applyRule({
      info: 'The CloudFront viewer certificate is missing a custom certificate or uses an outdated security policy.',
      explanation:
        'Use a customer-managed certificate and a current TLS security policy for viewer HTTPS connections.',
      level: NagMessageLevel.ERROR,
      rule: CloudFrontDistributionHttpsViewerNoOutdatedSSL,
      node,
    });
    this.applyRule({
      info: 'The CloudFront distribution does not use an origin access identity for its S3 origin.',
      explanation:
        'Restrict direct access to an S3 origin by configuring CloudFront origin access.',
      level: NagMessageLevel.ERROR,
      rule: CloudFrontDistributionS3OriginAccessIdentity,
      node,
    });
    this.applyRule({
      info: 'The CloudFront distribution does not use origin access control for its S3 origin.',
      explanation:
        'Use CloudFront origin access control to securely deliver content from an S3 origin.',
      level: NagMessageLevel.ERROR,
      rule: CloudFrontDistributionS3OriginAccessControl,
      node,
    });
  }

  private checkV4CloudWatch(node: CfnResource): void {
    this.applyRule({
      info: 'The CloudWatch alarm does not have an action configured.',
      explanation:
        'Configure alarm actions so that monitoring alerts can trigger an appropriate response.',
      level: NagMessageLevel.ERROR,
      rule: CloudWatchAlarmAction,
      node,
    });
  }

  private checkV4DAX(node: CfnResource): void {
    this.applyRule({
      info: 'The DynamoDB Accelerator cluster does not have encryption at rest enabled.',
      explanation:
        'Enable server-side encryption to help protect data stored in DynamoDB Accelerator clusters.',
      level: NagMessageLevel.ERROR,
      rule: DAXEncrypted,
      node,
    });
  }

  private checkV4CodeBuild(node: CfnResource): void {
    this.applyRule({
      info: 'The CodeBuild project artifacts are not encrypted.',
      explanation:
        'Encrypt build artifacts to help protect sensitive data produced by CodeBuild projects.',
      level: NagMessageLevel.ERROR,
      rule: CodeBuildProjectKMSEncryptedArtifacts,
      node,
    });
  }

  private checkV4EC2(node: CfnResource): void {
    this.applyRule({
      info: 'The EC2 instance does not require the use of IMDSv2.',
      explanation:
        'Require IMDSv2 to help protect instance metadata from unauthorized access.',
      level: NagMessageLevel.ERROR,
      rule: EC2IMDSv2Enabled,
      node,
    });
    this.applyRule({
      info: 'Detailed monitoring is not enabled for the EC2 instance.',
      explanation:
        'Enable detailed monitoring to provide more frequent instance metrics for operational monitoring.',
      level: NagMessageLevel.ERROR,
      rule: EC2InstanceDetailedMonitoringEnabled,
      node,
    });
  }

  private checkV4ECS(node: CfnResource): void {
    this.applyRule({
      info: 'The ECS task definition does not configure container logging.',
      explanation:
        'Configure logging for containers to support operational monitoring and investigation.',
      level: NagMessageLevel.ERROR,
      rule: ECSTaskDefinitionContainerLogging,
      node,
    });
  }

  private checkV4EKS(node: CfnResource): void {
    this.applyRule({
      info: 'The EKS cluster endpoint is publicly accessible.',
      explanation:
        'Restrict public access to the EKS cluster endpoint to reduce exposure of the Kubernetes control plane.',
      level: NagMessageLevel.ERROR,
      rule: EKSClusterNoEndpointPublicAccess,
      node,
    });
    this.applyRule({
      info: 'The EKS cluster does not have control plane logging enabled.',
      explanation:
        'Enable control plane logging to record Kubernetes API and control plane activity for monitoring and investigation.',
      level: NagMessageLevel.ERROR,
      rule: EKSClusterControlPlaneLogs,
      node,
    });
  }

  private checkV4Kinesis(node: CfnResource): void {
    this.applyRule({
      info: 'The Kinesis data stream does not encrypt data at rest.',
      explanation:
        'Enable server-side encryption to help protect data stored in Kinesis data streams.',
      level: NagMessageLevel.ERROR,
      rule: KinesisDataStreamSSE,
      node,
    });
  }

  private checkV4MSK(node: CfnResource): void {
    this.applyRule({
      info: 'The MSK cluster does not require TLS encryption for broker-to-broker communication.',
      explanation:
        'Require TLS for in-cluster communication to help protect data in transit between brokers.',
      level: NagMessageLevel.ERROR,
      rule: MSKBrokerToBrokerTLS,
      node,
    });
  }

  private checkV4Neptune(node: CfnResource): void {
    this.applyRule({
      info: 'The Neptune cluster does not meet the minimum backup retention period.',
      explanation:
        'Configure Neptune backups with a retention period that supports recovery and retention requirements.',
      level: NagMessageLevel.ERROR,
      rule: NeptuneClusterBackupRetentionPeriod,
      node,
    });
    this.applyRule({
      info: 'The Neptune cluster does not have encryption at rest enabled.',
      explanation:
        'Enable encryption at rest to help protect data stored in Neptune clusters.',
      level: NagMessageLevel.ERROR,
      rule: NeptuneClusterEncryptionAtRest,
      node,
    });
    this.applyRule({
      info: 'IAM database authentication is not enabled for the Neptune cluster.',
      explanation:
        'Use IAM database authentication to manage database access through AWS Identity and Access Management.',
      level: NagMessageLevel.ERROR,
      rule: NeptuneClusterIAMAuth,
      node,
    });
  }

  private checkV4S3(node: CfnResource): void {
    this.applyRule({
      info: 'S3 bucket default object lock is not enabled.',
      explanation:
        'Enable S3 Object Lock by default to help protect objects from deletion or modification.',
      level: NagMessageLevel.ERROR,
      rule: S3BucketDefaultLockEnabled,
      node,
    });
  }

  private checkV4StepFunctions(node: CfnResource): void {
    this.applyRule({
      info: 'The Step Functions state machine does not send execution logs to CloudWatch Logs.',
      explanation:
        'Enable state machine logging to support operational monitoring and troubleshooting.',
      level: NagMessageLevel.ERROR,
      rule: StepFunctionStateMachineAllLogsToCloudWatch,
      node,
    });
  }
}
