/*
Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
SPDX-License-Identifier: Apache-2.0
*/
import { parse } from 'path';
import { CfnResource, Stack } from 'aws-cdk-lib';
import { CfnSecurityGroupIngress, CfnSecurityGroup } from 'aws-cdk-lib/aws-ec2';
import { NagRuleCompliance, NagRules } from '../../nag-rules';

const BLOCKED_PORTS = [20, 21, 3389, 3309, 3306, 4333];

/**
 * EC2 instances have all common TCP ports restricted for ingress IPv4 traffic
 * https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/default-custom-security-groups.html
 * @param node the CfnResource to check
 */
export default Object.defineProperty(
  (node: CfnResource): NagRuleCompliance => {
    if (node instanceof CfnSecurityGroup) {
      const ingressRules = Stack.of(node).resolve(node.securityGroupIngress);
      if (ingressRules != undefined) {
        //For each ingress rule, ensure that it does not allow unrestricted SSH traffic.
        for (const rule of ingressRules) {
          const resolvedRule = Stack.of(node).resolve(rule);
          for (const portNum of BLOCKED_PORTS) {
            if (!testPort(node, resolvedRule, portNum)) {
              return NagRuleCompliance.NON_COMPLIANT;
            }
          }
        }
      }
      return NagRuleCompliance.COMPLIANT;
    } else if (node instanceof CfnSecurityGroupIngress) {
      for (const portNum of BLOCKED_PORTS) {
        if (!testPort(node, node, portNum)) {
          return NagRuleCompliance.NON_COMPLIANT;
        }
      }
      return NagRuleCompliance.COMPLIANT;
    } else {
      return NagRuleCompliance.NOT_APPLICABLE;
    }
  },
  'name',
  { value: parse(__filename).name }
);

/**
 * Helper function to identify if the given port number is unrestricted
 * @param node the CfnResource to check
 * @param rule the CfnSecurityGroupIngress rule to check
 * @param portNum the number of the port to check
 */
function testPort(
  node: CfnResource,
  rule: CfnSecurityGroupIngress,
  portNum: Number
): boolean {
  //Does this rule apply to TCP traffic?
  const ipProtocol = NagRules.resolveIfPrimitive(node, rule.ipProtocol);
  const cidrIp = NagRules.resolveIfPrimitive(node, rule.cidrIp);
  const cidrIpv6 = NagRules.resolveIfPrimitive(node, rule.cidrIpv6);
  const fromPort = NagRules.resolveIfPrimitive(node, rule.fromPort);
  const toPort = NagRules.resolveIfPrimitive(node, rule.toPort);
  //Does this rule allow all IPv4 or IPv6 addresses (unrestricted access)?
  const unrestricted =
    (cidrIp != undefined && cidrIp.includes('/0')) ||
    (cidrIpv6 != undefined && cidrIpv6.includes('/0'));
  if (ipProtocol === 'tcp' || ipProtocol === '6') {
    if (unrestricted) {
      //Is a port range specified?
      if (fromPort != undefined && toPort != undefined) {
        if (
          (fromPort <= portNum && toPort >= portNum) ||
          fromPort == -1 ||
          toPort == -1
        ) {
          return false;
        }
      } else {
        if (fromPort == portNum) {
          return false;
        }
      }
    }
  }
  //Are all ports allowed?
  if (ipProtocol === '-1' && unrestricted) {
    return false;
  }
  return true;
}
