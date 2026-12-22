/*
Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
SPDX-License-Identifier: Apache-2.0
*/
import { parse } from 'path';
import { CfnResource, Stack } from 'aws-cdk-lib';
import {
  CfnDistribution,
  CfnStreamingDistribution,
} from 'aws-cdk-lib/aws-cloudfront';
import { CfnDelivery, CfnDeliverySource } from 'aws-cdk-lib/aws-logs';
import { NagRuleCompliance, NagRules } from '../../nag-rules';

/**
 * CloudFront distributions have access logging enabled
 * @param node the CfnResource to check
 */
export default Object.defineProperty(
  (node: CfnResource): NagRuleCompliance => {
    if (node instanceof CfnDistribution) {
      const distributionConfig = Stack.of(node).resolve(
        node.distributionConfig
      );
      if (
        distributionConfig.logging == undefined &&
        !hasStandardLoggingV2(node)
      ) {
        return NagRuleCompliance.NON_COMPLIANT;
      }
      return NagRuleCompliance.COMPLIANT;
    } else if (node instanceof CfnStreamingDistribution) {
      const distributionConfig = Stack.of(node).resolve(
        node.streamingDistributionConfig
      );
      if (distributionConfig.logging == undefined) {
        return NagRuleCompliance.NON_COMPLIANT;
      }
      const logging = Stack.of(node).resolve(distributionConfig.logging);
      const enabled = NagRules.resolveIfPrimitive(node, logging.enabled);
      if (!enabled) {
        return NagRuleCompliance.NON_COMPLIANT;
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
 * Helper function to check whether standard logging (v2) delivers the access logs of the distribution.
 * This requires a CloudWatch Logs delivery source for the distribution with the ACCESS_LOGS log type,
 * and a delivery that connects that source to a destination.
 * Only unconditional resources in the same stack are checked, because logical IDs are only unique within a stack
 * and a resource with a condition may not be created.
 * @param node the CfnDistribution to check
 * returns whether a delivery sends the access logs of the distribution to a destination
 */
function hasStandardLoggingV2(node: CfnDistribution): boolean {
  const stack = Stack.of(node);
  const distributionLogicalId = NagRules.resolveResourceFromIntrinsic(
    node,
    node.ref
  );
  const distributionIdPattern = new RegExp(
    `(?<![\\w])${distributionLogicalId}(?![\\w])`
  );
  // A delivery references its source by the source name or with a Ref to the source
  const sourceReferences = new Set<string>();
  for (const child of stack.node.findAll()) {
    if (child instanceof CfnDeliverySource && isUnconditionalIn(child, stack)) {
      const logType = stack.resolve(child.logType);
      const resourceArn = JSON.stringify(stack.resolve(child.resourceArn));
      if (
        logType === 'ACCESS_LOGS' &&
        resourceArn.includes(':distribution/') &&
        distributionIdPattern.test(resourceArn)
      ) {
        sourceReferences.add(JSON.stringify(stack.resolve(child.name)));
        sourceReferences.add(JSON.stringify(stack.resolve(child.ref)));
      }
    }
  }
  if (sourceReferences.size === 0) {
    return false;
  }
  for (const child of stack.node.findAll()) {
    if (child instanceof CfnDelivery && isUnconditionalIn(child, stack)) {
      const sourceName = JSON.stringify(
        stack.resolve(child.deliverySourceName)
      );
      const destinationArn = stack.resolve(child.deliveryDestinationArn);
      if (
        sourceReferences.has(sourceName) &&
        destinationArn != undefined &&
        destinationArn !== ''
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Helper function to check whether a resource is in the given stack and has no condition
 * @param node the CfnResource to check
 * @param stack the stack of the distribution
 * returns whether the resource is always created in the stack
 */
function isUnconditionalIn(node: CfnResource, stack: Stack): boolean {
  return Stack.of(node) === stack && node.cfnOptions.condition == undefined;
}
