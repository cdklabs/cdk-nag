/*
Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
SPDX-License-Identifier: Apache-2.0
*/
import { parse } from 'path';
import { CfnResource, Stack } from 'aws-cdk-lib';
import { CfnDeployment, CfnStage } from 'aws-cdk-lib/aws-apigateway';
import { CfnStage as CfnStageV2 } from 'aws-cdk-lib/aws-apigatewayv2';
import { NagRuleCompliance, NagRules } from '../../nag-rules';

function isDataTraceEnabled(node: CfnResource, value: unknown): boolean {
  if (value === undefined) {
    return false;
  }
  return NagRules.resolveIfPrimitive(node, value) === true;
}

function methodSettingsHasDataTrace(
  node: CfnResource,
  methodSettings: unknown
): boolean {
  const resolvedSettings = Stack.of(node).resolve(methodSettings);
  if (!Array.isArray(resolvedSettings)) {
    return false;
  }
  for (const setting of resolvedSettings) {
    const resolvedSetting = Stack.of(node).resolve(setting);
    if (isDataTraceEnabled(node, resolvedSetting?.dataTraceEnabled)) {
      return true;
    }
  }
  return false;
}

/**
 * API Gateway stages do not have data trace logging enabled
 * @param node the CfnResource to check
 */
export default Object.defineProperty(
  (node: CfnResource): NagRuleCompliance => {
    if (node instanceof CfnStage) {
      if (methodSettingsHasDataTrace(node, node.methodSettings)) {
        return NagRuleCompliance.NON_COMPLIANT;
      }
      return NagRuleCompliance.COMPLIANT;
    } else if (node instanceof CfnDeployment) {
      const stageDescription = Stack.of(node).resolve(node.stageDescription);
      if (
        isDataTraceEnabled(node, stageDescription?.dataTraceEnabled) ||
        methodSettingsHasDataTrace(node, stageDescription?.methodSettings)
      ) {
        return NagRuleCompliance.NON_COMPLIANT;
      }
      return NagRuleCompliance.COMPLIANT;
    } else if (node instanceof CfnStageV2) {
      const defaultRouteSettings = Stack.of(node).resolve(
        node.defaultRouteSettings
      );
      if (isDataTraceEnabled(node, defaultRouteSettings?.dataTraceEnabled)) {
        return NagRuleCompliance.NON_COMPLIANT;
      }
      const routeSettings = Stack.of(node).resolve(node.routeSettings);
      if (
        routeSettings &&
        typeof routeSettings === 'object' &&
        !Array.isArray(routeSettings)
      ) {
        for (const setting of Object.values(routeSettings)) {
          const resolvedSetting = Stack.of(node).resolve(setting);
          if (isDataTraceEnabled(node, resolvedSetting?.dataTraceEnabled)) {
            return NagRuleCompliance.NON_COMPLIANT;
          }
        }
      }
      return NagRuleCompliance.COMPLIANT;
    }
    return NagRuleCompliance.NOT_APPLICABLE;
  },
  'name',
  { value: parse(__filename).name }
);
