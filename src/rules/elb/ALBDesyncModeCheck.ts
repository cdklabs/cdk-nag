/*
Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
SPDX-License-Identifier: Apache-2.0
*/
import { parse } from 'path';
import { CfnResource, Stack } from 'aws-cdk-lib';
import { CfnLoadBalancer } from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import { NagRuleCompliance, NagRules } from '../../nag-rules';

/**
 * Application Load Balancers use a defensive or strictest desync mitigation mode
 * @param node the CfnResource to check
 */
export default Object.defineProperty(
  (node: CfnResource): NagRuleCompliance => {
    if (node instanceof CfnLoadBalancer) {
      const type = NagRules.resolveIfPrimitive(node, node.type);
      if (type == undefined || type == 'application') {
        const attributes = Stack.of(node).resolve(node.loadBalancerAttributes);
        if (attributes != undefined) {
          for (const attribute of attributes) {
            const resolvedAttribute = Stack.of(node).resolve(attribute);
            if (
              resolvedAttribute.key === 'routing.http.desync_mitigation_mode'
            ) {
              return ['defensive', 'strictest'].includes(
                resolvedAttribute.value
              )
                ? NagRuleCompliance.COMPLIANT
                : NagRuleCompliance.NON_COMPLIANT;
            }
          }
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
