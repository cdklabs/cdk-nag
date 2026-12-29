/*
Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
SPDX-License-Identifier: Apache-2.0
*/
import {
  AutoScalingGroup,
  CfnAutoScalingGroup,
  CfnLaunchConfiguration,
  Monitoring,
  BlockDeviceVolume as ASBlockDeviceVolume,
} from 'aws-cdk-lib/aws-autoscaling';
import { BackupPlan, BackupResource } from 'aws-cdk-lib/aws-backup';
import {
  BlockDeviceVolume,
  CfnInstance,
  CfnLaunchTemplate,
  CfnSecurityGroup,
  CfnSecurityGroupIngress,
  CfnVolume,
  Instance,
  InstanceClass,
  InstanceSize,
  InstanceType,
  LaunchTemplate,
  LaunchTemplateHttpTokens,
  MachineImage,
  Peer,
  Port,
  SecurityGroup,
  Volume,
  Vpc,
} from 'aws-cdk-lib/aws-ec2';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { Size, Stack } from 'aws-cdk-lib/core';
import { TestPack, TestType, validateStack, setActivePack } from './utils';
import {
  EC2EBSInBackupPlan,
  EC2EBSOptimizedInstance,
  EC2EBSVolumeEncrypted,
  EC2IMDSv2Enabled,
  EC2InstanceDetailedMonitoringEnabled,
  EC2InstanceNoPublicIp,
  EC2InstanceProfileAttached,
  EC2InstanceTerminationProtection,
  EC2InstancesInVPC,
  EC2RestrictedCommonPorts,
  EC2RestrictedInbound,
  EC2RestrictedSSH,
  EC2SecurityGroupDescription,
} from '../../src/rules/ec2';

const testPack = new TestPack([
  EC2EBSInBackupPlan,
  EC2EBSOptimizedInstance,
  EC2EBSVolumeEncrypted,
  EC2IMDSv2Enabled,
  EC2InstanceDetailedMonitoringEnabled,
  EC2InstanceNoPublicIp,
  EC2InstanceProfileAttached,
  EC2InstanceTerminationProtection,
  EC2InstancesInVPC,
  EC2RestrictedCommonPorts,
  EC2RestrictedInbound,
  EC2RestrictedSSH,
  EC2SecurityGroupDescription,
]);
let stack: Stack;

beforeEach(() => {
  stack = new Stack();
  setActivePack(testPack);
});

describe('Amazon Elastic Compute Cloud (Amazon EC2)', () => {
  describe('EC2EBSInBackupPlan: EBS volumes are part of AWS Backup plan(s)', () => {
    const ruleId = 'EC2EBSInBackupPlan';
    test('Noncompliance 1', () => {
      new Volume(stack, 'rVolume', {
        availabilityZone: 'us-east-1a',
        size: Size.gibibytes(42),
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 2', () => {
      new Volume(stack, 'rVolume', {
        availabilityZone: 'us-east-1a',
        size: Size.gibibytes(42),
      });
      BackupPlan.dailyWeeklyMonthly5YearRetention(stack, 'rPlan').addSelection(
        'Selection',
        {
          resources: [
            BackupResource.fromArn(
              'arn:aws:ec2:us-east-1:123456789012:volume/' +
                new Volume(stack, 'rVolume2', {
                  availabilityZone: 'us-east-1a',
                  size: Size.gibibytes(42),
                }).volumeId
            ),
          ],
        }
      );
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Compliance', () => {
      BackupPlan.dailyWeeklyMonthly5YearRetention(stack, 'rPlan').addSelection(
        'Selection',
        {
          resources: [
            BackupResource.fromArn(
              'arn:aws:ec2:us-east-1:123456789012:volume/' +
                new Volume(stack, 'rVolume', {
                  availabilityZone: 'us-east-1a',
                  size: Size.gibibytes(42),
                }).volumeId
            ),
          ],
        }
      );
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });

  describe('EC2EBSOptimizedInstance: EC2 instance types that support EBS optimization and are not EBS optimized by default have EBS optimization enabled', () => {
    const ruleId = 'EC2EBSOptimizedInstance';
    test('Noncompliance 1', () => {
      new Instance(stack, 'rInstance', {
        vpc: new Vpc(stack, 'rVpc'),
        instanceType: InstanceType.of(InstanceClass.C3, InstanceSize.XLARGE),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Compliance', () => {
      new Instance(stack, 'rInstance', {
        vpc: new Vpc(stack, 'rVpc'),
        instanceType: InstanceType.of(InstanceClass.C3, InstanceSize.XLARGE),
        machineImage: MachineImage.latestAmazonLinux2(),
      }).instance.ebsOptimized = true;
      new Instance(stack, 'rInstance2', {
        vpc: new Vpc(stack, 'rVpc2'),
        instanceType: InstanceType.of(InstanceClass.A1, InstanceSize.MEDIUM),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      new CfnInstance(stack, 'rInstance3');
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });

  describe('EC2InstanceDetailedMonitoringEnabled: EC2 instances have detailed monitoring enabled', () => {
    const ruleId = 'EC2InstanceDetailedMonitoringEnabled';
    test('Noncompliance 1', () => {
      new Instance(stack, 'rInstance', {
        vpc: new Vpc(stack, 'rVpc'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 1', () => {
      new AutoScalingGroup(stack, 'rAsg', {
        vpc: new Vpc(stack, 'rVpc'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
        instanceMonitoring: Monitoring.BASIC,
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Compliance', () => {
      new Instance(stack, 'rInstance', {
        vpc: new Vpc(stack, 'rVpc'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      }).instance.monitoring = true;
      new AutoScalingGroup(stack, 'rAsg', {
        vpc: new Vpc(stack, 'rVpc2'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
        instanceMonitoring: Monitoring.DETAILED,
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });

  describe('EC2InstanceNoPublicIp: EC2 instances do not have public IPs', () => {
    const ruleId = 'EC2InstanceNoPublicIp';
    test('Noncompliance 1', () => {
      new CfnInstance(stack, 'rInstance', {
        imageId: 'nonCompliantInstance',
        networkInterfaces: [
          {
            associatePublicIpAddress: true,
            deviceIndex: '0',
          },
        ],
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Compliance', () => {
      new CfnInstance(stack, 'rInstance1', {
        imageId: 'compliantInstance',
        networkInterfaces: [
          {
            associatePublicIpAddress: false,
            deviceIndex: '0',
          },
        ],
      });
      new CfnInstance(stack, 'rInstance2', {
        imageId: 'compliantInstance',
        networkInterfaces: [],
      });
      new Instance(stack, 'rInstance3', {
        vpc: new Vpc(stack, 'rVpc'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });

  describe('EC2InstanceProfileAttached: EC2 instances have an instance profile attached', () => {
    const ruleId = 'EC2InstanceProfileAttached';
    test('Noncompliance 1', () => {
      new CfnInstance(stack, 'rInstance');
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });

    test('Compliance', () => {
      new Instance(stack, 'rInstance', {
        vpc: new Vpc(stack, 'rVpc'),
        instanceType: InstanceType.of(InstanceClass.C3, InstanceSize.XLARGE),
        machineImage: MachineImage.latestAmazonLinux2(),
      }).addToRolePolicy(
        new PolicyStatement({
          actions: ['s3:ListAllMyBuckets'],
          resources: ['arn:aws:s3:::*'],
        })
      );
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });

  describe('EC2InstanceTerminationProtection: EC2 Instances outside of an ASG have Termination Protection enabled', () => {
    const ruleId = 'EC2InstanceTerminationProtection';
    test('Noncompliance 1', () => {
      new Instance(stack, 'rInstance', {
        vpc: new Vpc(stack, 'rVpc'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });

    test('Compliance', () => {
      const instance = new Instance(stack, 'rInstance', {
        vpc: new Vpc(stack, 'rVpc'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      instance.instance.disableApiTermination = true;
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });

  describe('EC2InstancesInVPC: EC2 instances are created within VPCs', () => {
    const ruleId = 'EC2InstancesInVPC';
    test('Noncompliance 1', () => {
      new CfnInstance(stack, 'rInstance1', {
        imageId: 'nonCompliantInstance',
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Compliance', () => {
      new CfnInstance(stack, 'rInstance2', {
        imageId: 'compliantInstance',
        subnetId: 'describeSubnet',
      });
      new Instance(stack, 'rInstance', {
        vpc: new Vpc(stack, 'rVpc'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });

  describe('EC2RestrictedCommonPorts: EC2 instances have all common TCP ports restricted for ingress IPv4 traffic', () => {
    const ruleId = 'EC2RestrictedCommonPorts';
    test('Noncompliance 1', () => {
      new CfnSecurityGroup(stack, 'rSecurityGroup', {
        groupDescription: 'security group tcp port 20 open',
        securityGroupIngress: [
          {
            fromPort: 20,
            ipProtocol: 'tcp',
            cidrIp: '0.0.0.0/0',
          },
        ],
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 2', () => {
      new CfnSecurityGroup(stack, 'rSecurityGroup', {
        groupDescription: 'security group with SSH unrestricted',
        securityGroupIngress: [
          {
            fromPort: 21,
            ipProtocol: 'tcp',
            cidrIp: '0.0.0.0/0',
          },
        ],
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 3', () => {
      new SecurityGroup(stack, 'rSg', {
        vpc: new Vpc(stack, 'rVpc'),
      }).addIngressRule(Peer.anyIpv4(), Port.allTraffic());
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 4', () => {
      new CfnSecurityGroup(stack, 'rSecurityGroup', {
        groupDescription: 'security group with port 21 open',
        securityGroupIngress: [
          {
            fromPort: 1,
            toPort: 10000,
            ipProtocol: 'tcp',
            cidrIp: '0.0.0.0/0',
          },
        ],
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 5: toPort -1', () => {
      new CfnSecurityGroup(stack, 'SecurityGroup', {
        groupDescription: 'security group with toPort -1',
        securityGroupIngress: [
          {
            fromPort: 1,
            toPort: -1,
            ipProtocol: 'tcp',
            cidrIp: '0.0.0.0/0',
          },
        ],
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Compliance', () => {
      new CfnSecurityGroup(stack, 'rSecurityGroup1', {
        groupDescription: 'security group with no rules',
        securityGroupIngress: [],
      });
      new CfnSecurityGroup(stack, 'rSecurityGroup2', {
        groupDescription:
          'security group with SSH ingress allowed for a specific IP address',
        securityGroupIngress: [
          {
            fromPort: 21,
            ipProtocol: 'tcp',
            cidrIp: '72.21.210.165',
          },
        ],
      });
      new CfnSecurityGroup(stack, 'rSecurityGroup3', {
        groupDescription:
          'security group with an open-world ingress rule for HTTP traffic',
        securityGroupIngress: [
          {
            fromPort: 80,
            ipProtocol: 'tcp',
            cidrIp: '0.0.0.0/0',
          },
        ],
      });
      new CfnSecurityGroup(stack, 'rSecurityGroup4', {
        groupDescription: 'security group allowing unrestricted udp traffic',
        securityGroupIngress: [
          {
            fromPort: 21,
            ipProtocol: 'udp',
            cidrIp: '0.0.0.0/0',
          },
        ],
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });

  describe('EC2RestrictedInbound: EC2 security groups do not allow for 0.0.0.0/0 or ::/0 inbound access', () => {
    const ruleId = 'EC2RestrictedInbound';
    test('Noncompliance 1', () => {
      new SecurityGroup(stack, 'rSg', {
        vpc: new Vpc(stack, 'rVpc'),
      }).addIngressRule(Peer.anyIpv4(), Port.allTraffic());
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 2', () => {
      new CfnSecurityGroupIngress(stack, 'rIngress', {
        ipProtocol: 'tcp',
        cidrIp: '0.0.0.0/0',
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 3', () => {
      new CfnSecurityGroupIngress(stack, 'rIngress', {
        ipProtocol: 'tcp',
        cidrIpv6: 'ff:ff:ff:ff:ff:ff:ff:ff/0',
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 4', () => {
      new SecurityGroup(stack, 'rSg', {
        vpc: new Vpc(stack, 'rVpc'),
      }).addIngressRule(Peer.anyIpv6(), Port.allTraffic());
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Compliance', () => {
      new SecurityGroup(stack, 'rSg', {
        vpc: new Vpc(stack, 'rVpc'),
      }).addIngressRule(Peer.ipv4('1.2.3.4/32'), Port.allTraffic());
      new CfnSecurityGroupIngress(stack, 'rIngress', {
        ipProtocol: 'tcp',
        cidrIp: '1.2.3.4/32',
      });
      new CfnSecurityGroupIngress(stack, 'rIngress2', {
        ipProtocol: 'tcp',
        cidrIpv6: '1234:5678:9abc:def1:2345:6789:abcd:ef12/128',
      });
      new SecurityGroup(stack, 'rSg2', {
        vpc: new Vpc(stack, 'rVpc2'),
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });

  describe('EC2RestrictedSSH: Security Groups do not allow for unrestricted SSH traffic', () => {
    const ruleId = 'EC2RestrictedSSH';
    test('Noncompliance 1', () => {
      new CfnSecurityGroup(stack, 'rSecurityGroup', {
        groupDescription: 'security group with SSH unrestricted',
        securityGroupIngress: [
          {
            fromPort: 22,
            ipProtocol: 'tcp',
            cidrIp: '0.0.0.0/0',
          },
        ],
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 2', () => {
      new CfnSecurityGroup(stack, 'rSecurityGroup', {
        groupDescription: 'security group with SSH unrestricted',
        securityGroupIngress: [
          {
            fromPort: 22,
            ipProtocol: 'tcp',
            cidrIpv6: '::/0',
          },
        ],
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 3', () => {
      new SecurityGroup(stack, 'rSg', {
        vpc: new Vpc(stack, 'rVpc'),
      }).addIngressRule(Peer.anyIpv4(), Port.allTraffic());
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 4', () => {
      new CfnSecurityGroup(stack, 'rSecurityGroup', {
        groupDescription: 'security group with SSH unrestricted',
        securityGroupIngress: [
          {
            fromPort: 1,
            toPort: 10000,
            ipProtocol: 'tcp',
            cidrIpv6: '::/0',
          },
        ],
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 5', () => {
      new CfnSecurityGroupIngress(stack, 'rSgIngress', {
        fromPort: 1,
        toPort: 10000,
        ipProtocol: 'tcp',
        cidrIp: '1.0.0.0/0',
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 6: SecurityGroup ipProtocol -1', () => {
      new CfnSecurityGroup(stack, 'rSecurityGroup', {
        groupDescription: 'security group with SSH unrestricted',
        securityGroupIngress: [
          {
            fromPort: 23,
            toPort: 10000,
            ipProtocol: '-1',
            cidrIp: '0.0.0.0/0',
          },
        ],
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 7: SecurityGroupIngress ipProtocol -1', () => {
      new CfnSecurityGroupIngress(stack, 'SgIngress', {
        fromPort: 23,
        toPort: 10000,
        ipProtocol: '-1',
        cidrIp: '1.0.0.0/0',
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 8: fromPort 22, ipProtocol -1', () => {
      new CfnSecurityGroupIngress(stack, 'SgIngress', {
        fromPort: 22,
        ipProtocol: '-1',
        cidrIp: '1.0.0.0/0',
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Compliance', () => {
      new CfnSecurityGroup(stack, 'rSecurityGroup1', {
        groupDescription: 'security group with no rules',
        securityGroupIngress: [],
      });
      new CfnSecurityGroup(stack, 'rSecurityGroup2', {
        groupDescription:
          'security group with SSH ingress allowed for a specific IP address',
        securityGroupIngress: [
          {
            fromPort: 22,
            ipProtocol: 'tcp',
            cidrIp: '72.21.210.165',
          },
        ],
      });
      new CfnSecurityGroup(stack, 'rSecurityGroup3', {
        groupDescription:
          'security group with an open-world ingress rule for HTTP traffic',
        securityGroupIngress: [
          {
            fromPort: 80,
            ipProtocol: 'tcp',
            cidrIp: '0.0.0.0/0',
          },
        ],
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });

  describe('EC2SecurityGroupDescription: Security Groups have descriptions', () => {
    const ruleId = 'EC2SecurityGroupDescription';
    test('Noncompliance 1', () => {
      new SecurityGroup(stack, 'rSg', {
        vpc: new Vpc(stack, 'rVpc'),
        description: ' ',
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Compliance', () => {
      new SecurityGroup(stack, 'rSg', {
        vpc: new Vpc(stack, 'rVpc'),
        description: 'lorem ipsum dolor sit amet',
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });
  describe('EC2IMDSv2Enabled: EC2 Instances require IMDSv2', () => {
    const ruleId = 'EC2IMDSv2Enabled';
    describe('EC2', () => {
      test('Noncompliance 1', () => {
        const launchTemplate = new CfnLaunchTemplate(stack, 'LaunchTemplate', {
          launchTemplateData: {
            instanceType: 't3.small',
            metadataOptions: {
              httpTokens: 'optional',
            },
          },
        });

        new CfnInstance(stack, 'Instance', {
          imageId: 'ami-00112233444',
          instanceType: 't3.micro',
          subnetId: 'subnet-0123455667',
          launchTemplate: {
            version: launchTemplate.attrLatestVersionNumber,
            launchTemplateId: launchTemplate.ref,
          },
        });
        validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
      });
      test('Noncompliance 2', () => {
        const launchTemplate = new CfnLaunchTemplate(stack, 'LaunchTemplate', {
          launchTemplateData: {
            instanceType: 't3.small',
          },
        });
        new CfnInstance(stack, 'Instance', {
          imageId: 'ami-00112233444',
          instanceType: 't3.micro',
          subnetId: 'subnet-0123455667',
          launchTemplate: {
            version: launchTemplate.attrLatestVersionNumber,
            launchTemplateId: launchTemplate.ref,
          },
        });
        validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
      });
      test('Noncompliance 3', () => {
        const vpc = new Vpc(stack, 'Vpc', {});
        new Instance(stack, 'Instance', {
          vpc: vpc,
          instanceType: InstanceType.of(InstanceClass.R5, InstanceSize.LARGE),
          machineImage: MachineImage.latestAmazonLinux2(),
          requireImdsv2: false,
        });
        validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
      });
      test('Noncompliance 4: Instance launchTemplate not inspectable', () => {
        new CfnInstance(stack, 'Instance', {
          imageId: 'ami-00112233444',
          instanceType: 't3.micro',
          subnetId: 'subnet-0123455667',
          launchTemplate: {
            version: '1',
            launchTemplateId: 'launchTemplateId-outside-scope',
          },
        });
        validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
      });

      test('Compliance', () => {
        new CfnInstance(stack, 'Instance', {
          imageId: 'ami-00112233444',
          instanceType: 't3.micro',
          subnetId: 'subnet-0123455667',
          metadataOptions: {
            httpTokens: 'required',
          },
        });
        const launchTemplate = new CfnLaunchTemplate(stack, 'LaunchTemplate', {
          launchTemplateData: {
            instanceType: 't3.small',
            metadataOptions: {
              httpTokens: 'required',
            },
          },
        });
        new CfnInstance(stack, 'Instance2', {
          imageId: 'ami-00112233444',
          instanceType: 't3.micro',
          subnetId: 'subnet-0123455667',
          launchTemplate: {
            version: launchTemplate.attrLatestVersionNumber,
            launchTemplateId: launchTemplate.ref,
          },
        });
        validateStack(stack, ruleId, TestType.COMPLIANCE);
      });
    });
    describe('Autoscaling Groups', () => {
      test('Noncompliance 1', () => {
        const launchTemplate = new CfnLaunchTemplate(stack, 'LaunchTemplate', {
          launchTemplateData: {
            instanceType: 't3.small',
          },
        });
        new CfnAutoScalingGroup(stack, 'ASG', {
          maxSize: '2',
          minSize: '1',
          launchTemplate: {
            version: launchTemplate.attrLatestVersionNumber,
            launchTemplateId: launchTemplate.ref,
          },
        });
        validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
      });
      test('Noncompliance 2', () => {
        const launchTemplate = new CfnLaunchTemplate(stack, 'LaunchTemplate', {
          launchTemplateData: {
            instanceType: 't3.small',
            metadataOptions: {
              httpTokens: 'optional',
            },
          },
        });

        new CfnAutoScalingGroup(stack, 'ASG', {
          maxSize: '2',
          minSize: '1',
          launchTemplate: {
            version: launchTemplate.attrLatestVersionNumber,
            launchTemplateName: launchTemplate.launchTemplateName,
          },
        });
        validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
      });

      test('Noncompliance 3', () => {
        const launchConfig = new CfnLaunchConfiguration(stack, 'LaunchConfig', {
          imageId: 'ami-123456',
          instanceType: 't3.small',
          launchConfigurationName: 'foobar',
        });

        new CfnAutoScalingGroup(stack, 'ASG', {
          maxSize: '2',
          minSize: '1',
          launchConfigurationName: launchConfig.launchConfigurationName,
        });
        validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
      });

      test('Noncompliance 4', () => {
        const launchConfig = new CfnLaunchConfiguration(
          stack,
          'LaunchTemplate',
          {
            imageId: 'ami-123456',
            instanceType: 't3.small',
            metadataOptions: {
              httpTokens: 'optional',
            },
            launchConfigurationName: 'foobar',
          }
        );

        new CfnAutoScalingGroup(stack, 'ASG', {
          maxSize: '2',
          minSize: '1',
          launchConfigurationName: launchConfig.launchConfigurationName,
        });
        validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
      });

      test('Noncompliance 5', () => {
        const launchConfig = new CfnLaunchConfiguration(
          stack,
          'LaunchTemplate',
          {
            imageId: 'ami-123456',
            instanceType: 't3.small',
            launchConfigurationName: 'foobar',
          }
        );

        new CfnAutoScalingGroup(stack, 'ASG', {
          maxSize: '2',
          minSize: '1',
          launchConfigurationName: launchConfig.launchConfigurationName,
        });
        validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
      });
      test('Noncompliance 6', () => {
        const launchConfig = new CfnLaunchConfiguration(
          stack,
          'LaunchTemplate',
          {
            imageId: 'ami-123456',
            instanceType: 't3.small',
          }
        );

        new CfnAutoScalingGroup(stack, 'ASG', {
          maxSize: '2',
          minSize: '1',
          launchConfigurationName: launchConfig.ref,
        });
        validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
      });
      test('Noncompliance 7 - Using the L2 LaunchTemplate and AutoScaling Group constructs with requireImdsv2 set to false', () => {
        const launchTemplate = new LaunchTemplate(stack, 'LaunchTemplate', {
          launchTemplateName: 'LaunchTemplate',
          requireImdsv2: false,
          instanceType: InstanceType.of(
            InstanceClass.BURSTABLE2,
            InstanceSize.MICRO
          ),
          machineImage: MachineImage.latestAmazonLinux2(),
        });

        new AutoScalingGroup(stack, 'ASG', {
          vpc: new Vpc(stack, 'Vpc'),
          launchTemplate: launchTemplate,
        });
        validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
      });
      test('Noncompliance 8 - Using the L2 LaunchTemplate and AutoScaling Group constructs with requireImdsv2 not set and httpTokens set to optional', () => {
        const launchTemplate = new LaunchTemplate(stack, 'LaunchTemplate', {
          launchTemplateName: 'LaunchTemplate',
          instanceType: InstanceType.of(
            InstanceClass.BURSTABLE2,
            InstanceSize.MICRO
          ),
          machineImage: MachineImage.latestAmazonLinux2(),
          httpTokens: LaunchTemplateHttpTokens.OPTIONAL,
        });

        new AutoScalingGroup(stack, 'ASG', {
          vpc: new Vpc(stack, 'Vpc'),
          launchTemplate: launchTemplate,
        });
        validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
      });
      test('Noncompliance 9 - Launch template referenced by ID, with a compliant template defined first', () => {
        new CfnLaunchTemplate(stack, 'Good', {
          launchTemplateData: { metadataOptions: { httpTokens: 'required' } },
        });
        const bad = new CfnLaunchTemplate(stack, 'Bad', {
          launchTemplateData: { metadataOptions: { httpTokens: 'optional' } },
        });
        new CfnAutoScalingGroup(stack, 'ASG', {
          maxSize: '1',
          minSize: '1',
          launchTemplate: {
            version: bad.attrLatestVersionNumber,
            launchTemplateId: bad.ref,
          },
        });
        validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
      });
      test('Compliance 1', () => {
        const launchTemplate = new CfnLaunchTemplate(stack, 'LaunchTemplate', {
          launchTemplateData: {
            instanceType: 't3.small',
            metadataOptions: {
              httpTokens: 'required',
            },
          },
        });
        new CfnAutoScalingGroup(stack, 'ASG1', {
          maxSize: '2',
          minSize: '1',
          launchTemplate: {
            version: launchTemplate.attrLatestVersionNumber,
            launchTemplateId: launchTemplate.ref,
          },
        });
        validateStack(stack, ruleId, TestType.COMPLIANCE);
      });
      test('Compliance 2 - Using LaunchConfig Name', () => {
        const launchConfig = new CfnLaunchConfiguration(stack, 'LaunchConfig', {
          imageId: 'ami-123456',
          instanceType: 't3.small',
          metadataOptions: {
            httpTokens: 'required',
          },
          launchConfigurationName: 'foobar',
        });

        new CfnAutoScalingGroup(stack, 'ASG', {
          maxSize: '2',
          minSize: '1',
          launchConfigurationName: launchConfig.launchConfigurationName,
        });
        validateStack(stack, ruleId, TestType.COMPLIANCE);
      });
      test('Compliance 3 - Using LaunchConfig Ref when the LaunchConfig does not have a provided name', () => {
        const launchConfig = new CfnLaunchConfiguration(stack, 'LaunchConfig', {
          imageId: 'ami-123456',
          instanceType: 't3.small',
          metadataOptions: {
            httpTokens: 'required',
          },
        });
        new CfnAutoScalingGroup(stack, 'ASG', {
          maxSize: '2',
          minSize: '1',
          launchConfigurationName: launchConfig.ref,
        });
        validateStack(stack, ruleId, TestType.COMPLIANCE);
      });
      test('Compliance 4 - Using LaunchConfig Ref when the LaunchConfig has a provided name', () => {
        const launchConfig = new CfnLaunchConfiguration(stack, 'LaunchConfig', {
          imageId: 'ami-123456',
          instanceType: 't3.small',
          metadataOptions: {
            httpTokens: 'required',
          },
          launchConfigurationName: 'foobarbaz',
        });
        new CfnAutoScalingGroup(stack, 'ASG', {
          maxSize: '2',
          minSize: '1',
          launchConfigurationName: launchConfig.ref,
        });
        validateStack(stack, ruleId, TestType.COMPLIANCE);
      });
      test('Compliance 5 - Using the L2 LaunchTemplate and AutoScaling Group constructs with requireImdsv2 set to true', () => {
        const launchTemplate = new LaunchTemplate(stack, 'LaunchTemplate', {
          launchTemplateName: 'LaunchTemplate',
          requireImdsv2: true,
          instanceType: InstanceType.of(
            InstanceClass.BURSTABLE2,
            InstanceSize.MICRO
          ),
          machineImage: MachineImage.latestAmazonLinux2(),
          httpTokens: LaunchTemplateHttpTokens.REQUIRED,
        });

        new AutoScalingGroup(stack, 'ASG', {
          vpc: new Vpc(stack, 'Vpc'),
          launchTemplate: launchTemplate,
        });
        validateStack(stack, ruleId, TestType.COMPLIANCE);
      });
      test('Compliance 6 - Launch template referenced by ID, with a noncompliant template defined first', () => {
        new CfnLaunchTemplate(stack, 'Bad', {
          launchTemplateData: { metadataOptions: { httpTokens: 'optional' } },
        });
        const good = new CfnLaunchTemplate(stack, 'Good', {
          launchTemplateData: { metadataOptions: { httpTokens: 'required' } },
        });
        new CfnAutoScalingGroup(stack, 'ASG', {
          maxSize: '1',
          minSize: '1',
          launchTemplate: {
            version: good.attrLatestVersionNumber,
            launchTemplateId: good.ref,
          },
        });
        validateStack(stack, ruleId, TestType.COMPLIANCE);
      });
    });
  });
});

describe('Amazon Elastic Block Store (EBS)', () => {
  describe('EC2EBSVolumeEncrypted: EBS volumes have encryption enabled', () => {
    const ruleId = 'EC2EBSVolumeEncrypted';
    test('Noncompliance 1 - Volume', () => {
      new Volume(stack, 'Volume', {
        availabilityZone: stack.availabilityZones[0],
        size: Size.gibibytes(42),
        encrypted: false,
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 2 - CfnVolume', () => {
      new CfnVolume(stack, 'Volume', {
        availabilityZone: stack.availabilityZones[0],
        encrypted: false,
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 3 - LaunchTemplate used by instance', () => {
      const launchTemplate = new LaunchTemplate(stack, 'LaunchTemplate', {
        blockDevices: [
          {
            deviceName: 'device',
            volume: BlockDeviceVolume.ebs(1, { encrypted: false }),
          },
        ],
      });
      const instance = new Instance(stack, 'Instance', {
        vpc: new Vpc(stack, 'Vpc'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      instance.instance.launchTemplate = {
        version: launchTemplate.versionNumber,
        launchTemplateId: launchTemplate.launchTemplateId,
      };
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 4 - LaunchTemplate used by instance (blockDevices is not configured)', () => {
      const launchTemplate = new LaunchTemplate(stack, 'LaunchTemplate', {});
      const instance = new Instance(stack, 'Instance', {
        vpc: new Vpc(stack, 'Vpc'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      instance.instance.launchTemplate = {
        version: launchTemplate.versionNumber,
        launchTemplateId: launchTemplate.launchTemplateId,
      };
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 5 - LaunchTemplate used by instance (blockDevices is an empty array)', () => {
      const launchTemplate = new LaunchTemplate(stack, 'LaunchTemplate', {
        blockDevices: [],
      });
      const instance = new Instance(stack, 'Instance', {
        vpc: new Vpc(stack, 'Vpc'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
        blockDevices: [],
      });
      instance.instance.launchTemplate = {
        version: launchTemplate.versionNumber,
        launchTemplateId: launchTemplate.launchTemplateId,
      };
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 6 - CfnLaunchTemplate used by instance', () => {
      const launchTemplate = new CfnLaunchTemplate(stack, 'LaunchTemplate', {
        launchTemplateData: {
          blockDeviceMappings: [{ ebs: { encrypted: false } }],
        },
      });
      const instance = new Instance(stack, 'Instance', {
        vpc: new Vpc(stack, 'Vpc'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      instance.instance.launchTemplate = {
        version: launchTemplate.getAtt('LatestVersionNumber').toString(),
        launchTemplateName: launchTemplate.launchTemplateName,
      };
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 7 - CfnLaunchTemplate used by instance (blockDeviceMappings is not configured)', () => {
      const launchTemplate = new CfnLaunchTemplate(stack, 'LaunchTemplate', {
        launchTemplateData: {},
      });
      const instance = new Instance(stack, 'Instance', {
        vpc: new Vpc(stack, 'Vpc'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      instance.instance.launchTemplate = {
        version: launchTemplate.getAtt('LatestVersionNumber').toString(),
        launchTemplateName: launchTemplate.launchTemplateName,
      };
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 8 - LaunchTemplate used by AutoScalingGroup', () => {
      const launchTemplate = new LaunchTemplate(stack, 'LaunchTemplate', {
        blockDevices: [
          {
            deviceName: 'device',
            volume: BlockDeviceVolume.ebs(1, { encrypted: false }),
          },
        ],
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      new AutoScalingGroup(stack, 'Asg', {
        vpc: new Vpc(stack, 'Vpc'),
        launchTemplate: launchTemplate,
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 9 - CfnLaunchTemplate used by CfnAutoScalingGroup', () => {
      const launchTemplate = new CfnLaunchTemplate(stack, 'LaunchTemplate', {
        launchTemplateName: 'LaunchTemplate',
        launchTemplateData: {},
      });
      new CfnAutoScalingGroup(stack, 'Asg', {
        launchTemplate: {
          version: launchTemplate.getAtt('LatestVersionNumber').toString(),
          launchTemplateName: launchTemplate.launchTemplateName,
        },
        minSize: '1',
        maxSize: '1',
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 10 - Instance', () => {
      new Instance(stack, 'Instance', {
        vpc: new Vpc(stack, 'Vpc', {}),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
        blockDevices: [
          {
            deviceName: 'device',
            volume: BlockDeviceVolume.ebs(1, { encrypted: false }),
          },
        ],
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 11 - Instance (blockDevices is not configured)', () => {
      new Instance(stack, 'Instance', {
        vpc: new Vpc(stack, 'Vpc', {}),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 12 - Instance (overwriting LaunchTemplate configuration)', () => {
      const launchTemplate = new CfnLaunchTemplate(stack, 'LaunchTemplate', {
        launchTemplateData: {
          blockDeviceMappings: [{ ebs: { encrypted: true } }],
        },
      });
      const instance = new Instance(stack, 'Instance', {
        vpc: new Vpc(stack, 'Vpc', {}),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
        blockDevices: [
          {
            deviceName: 'device',
            volume: BlockDeviceVolume.ebs(1, { encrypted: false }),
          },
        ],
      });
      instance.instance.launchTemplate = {
        version: launchTemplate.getAtt('LatestVersionNumber').toString(),
        launchTemplateName: launchTemplate.launchTemplateName,
      };
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 13 - Instance (using LaunchTemplate which configures unencrypted volume)', () => {
      const launchTemplate = new LaunchTemplate(stack, 'LaunchTemplate', {
        blockDevices: [
          {
            deviceName: 'device',
            volume: BlockDeviceVolume.ebs(1, { encrypted: false }),
          },
        ],
      });
      const instance = new Instance(stack, 'Instance', {
        vpc: new Vpc(stack, 'Vpc', {}),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
        blockDevices: [
          {
            deviceName: 'device',
            volume: BlockDeviceVolume.ebs(1, { encrypted: true }),
          },
        ],
      });
      instance.instance.launchTemplate = {
        version: launchTemplate.versionNumber,
        launchTemplateId: launchTemplate.launchTemplateId,
      };
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 14 - CfnInstance', () => {
      new CfnInstance(stack, 'Instance', {
        blockDeviceMappings: [
          { deviceName: 'device', ebs: { encrypted: false } },
        ],
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 15 - CfnInstance (blockDeviceMappings is not configured)', () => {
      new CfnInstance(stack, 'Instance', {});
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 16 - AutoScalingGroup', () => {
      new AutoScalingGroup(stack, 'Asg', {
        vpc: new Vpc(stack, 'Vpc'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
        blockDevices: [
          {
            deviceName: 'device',
            volume: ASBlockDeviceVolume.ebs(1, { encrypted: false }),
          },
        ],
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 17 - AutoScalingGroup (blockDevices is not configured)', () => {
      new AutoScalingGroup(stack, 'Asg', {
        vpc: new Vpc(stack, 'Vpc'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 18 - CfnLaunchConfiguration', () => {
      new CfnLaunchConfiguration(stack, 'LaunchConfig', {
        imageId: 'ami-123456',
        instanceType: 't3.small',
        blockDeviceMappings: [
          { deviceName: 'device', ebs: { encrypted: false } },
        ],
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 19 - CfnLaunchConfiguration (blockDeviceMappings is not configured)', () => {
      new CfnLaunchConfiguration(stack, 'LaunchConfig', {
        imageId: 'ami-123456',
        instanceType: 't3.small',
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 20 - CfnLaunchTemplate referenced by ID, with an encrypted template defined first', () => {
      new CfnLaunchTemplate(stack, 'Good', {
        launchTemplateData: {
          blockDeviceMappings: [
            { deviceName: 'device', ebs: { encrypted: true } },
          ],
        },
      });
      const bad = new CfnLaunchTemplate(stack, 'Bad', {
        launchTemplateData: {
          blockDeviceMappings: [
            { deviceName: 'device', ebs: { encrypted: false } },
          ],
        },
      });
      new CfnAutoScalingGroup(stack, 'Asg', {
        launchTemplate: {
          version: bad.attrLatestVersionNumber,
          launchTemplateId: bad.ref,
        },
        minSize: '1',
        maxSize: '1',
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Compliance 1 - Volume', () => {
      new Volume(stack, 'Volume1', {
        availabilityZone: stack.availabilityZones[0],
        size: Size.gibibytes(42),
        encrypted: true,
      });
      new CfnVolume(stack, 'Volume2', {
        availabilityZone: stack.availabilityZones[0],
        encrypted: true,
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
    test('Compliance 2 - LaunchTemplate configuring an encrypted volume', () => {
      const vpc = new Vpc(stack, 'Vpc');
      const launchTemplate1 = new LaunchTemplate(stack, 'LaunchTemplate1', {
        blockDevices: [
          {
            deviceName: 'device',
            volume: BlockDeviceVolume.ebs(1, { encrypted: true }),
          },
        ],
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      const instance1 = new Instance(stack, 'Instance1', {
        vpc: vpc,
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      instance1.instance.launchTemplate = {
        version: launchTemplate1.versionNumber,
        launchTemplateId: launchTemplate1.launchTemplateId,
      };
      new AutoScalingGroup(stack, 'Asg1', {
        vpc: vpc,
        launchTemplate: launchTemplate1,
      });
      const launchTemplate2 = new CfnLaunchTemplate(stack, 'LaunchTemplate2', {
        launchTemplateName: 'LaunchTemplate2',
        launchTemplateData: {
          blockDeviceMappings: [{ ebs: { encrypted: true } }],
        },
      });
      const instance2 = new Instance(stack, 'Instance2', {
        vpc: vpc,
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
      });
      instance2.instance.launchTemplate = {
        version: launchTemplate2.getAtt('LatestVersionNumber').toString(),
        launchTemplateName: launchTemplate2.launchTemplateName,
      };
      new CfnAutoScalingGroup(stack, 'Asg2', {
        launchTemplate: {
          version: launchTemplate2.getAtt('LatestVersionNumber').toString(),
          launchTemplateName: launchTemplate2.launchTemplateName,
        },
        minSize: '1',
        maxSize: '1',
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
    test('Compliance 3 - LaunchTemplate not in use', () => {
      new LaunchTemplate(stack, 'LaunchTemplate1', {});
      new CfnLaunchTemplate(stack, 'LaunchTemplate2', {
        launchTemplateData: {},
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
    test('Compliance 4 - Instance', () => {
      const vpc = new Vpc(stack, 'Vpc');
      new Instance(stack, 'Instance1', {
        vpc: vpc,
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
        blockDevices: [
          {
            deviceName: 'device',
            volume: BlockDeviceVolume.ebs(1, { encrypted: true }),
          },
        ],
      });
      new Instance(stack, 'Instance2', {
        vpc: vpc,
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
        blockDevices: [
          {
            deviceName: 'device',
            volume: BlockDeviceVolume.ebs(1, { encrypted: true }),
          },
        ],
        requireImdsv2: true,
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
    test('Compliance 5 - CfnInstance', () => {
      new CfnInstance(stack, 'Instance', {
        blockDeviceMappings: [
          { deviceName: 'device', ebs: { encrypted: true } },
        ],
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
    test('Compliance 6 - LaunchConfiguration', () => {
      new AutoScalingGroup(stack, 'Asg', {
        vpc: new Vpc(stack, 'Vpc'),
        instanceType: new InstanceType(InstanceClass.T3),
        machineImage: MachineImage.latestAmazonLinux2(),
        blockDevices: [
          {
            deviceName: 'device',
            volume: ASBlockDeviceVolume.ebs(1, { encrypted: true }),
          },
        ],
      });
      new CfnLaunchConfiguration(stack, 'LaunchConfig', {
        imageId: 'ami-123456',
        instanceType: 't3.small',
        blockDeviceMappings: [
          { deviceName: 'device', ebs: { encrypted: true } },
        ],
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
    test('Compliance 7 - CfnInstance without a launch template, in a stack with an unrelated launch template', () => {
      new CfnLaunchTemplate(stack, 'Unrelated', {
        launchTemplateData: {
          blockDeviceMappings: [
            { deviceName: 'device', ebs: { encrypted: true } },
          ],
        },
      });
      new CfnInstance(stack, 'Instance', {
        blockDeviceMappings: [
          { deviceName: 'device', ebs: { encrypted: true } },
        ],
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
    test('Compliance 8 - CfnLaunchTemplate referenced by ID, with an unencrypted template defined first', () => {
      new CfnLaunchTemplate(stack, 'Bad', {
        launchTemplateData: {
          blockDeviceMappings: [
            { deviceName: 'device', ebs: { encrypted: false } },
          ],
        },
      });
      const good = new CfnLaunchTemplate(stack, 'Good', {
        launchTemplateData: {
          blockDeviceMappings: [
            { deviceName: 'device', ebs: { encrypted: true } },
          ],
        },
      });
      new CfnAutoScalingGroup(stack, 'Asg', {
        launchTemplate: {
          version: good.attrLatestVersionNumber,
          launchTemplateId: good.ref,
        },
        minSize: '1',
        maxSize: '1',
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });
});
