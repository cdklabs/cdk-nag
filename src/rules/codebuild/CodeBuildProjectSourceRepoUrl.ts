/*
Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
SPDX-License-Identifier: Apache-2.0
*/
import { parse } from 'path';
import { CfnResource, Stack } from 'aws-cdk-lib';
import { CfnProject } from 'aws-cdk-lib/aws-codebuild';
import { NagRuleCompliance } from '../../nag-rules';

/**
 * Codebuild projects do not have sign-in credentials in their source repository URLs
 * @param node the CfnResource to check
 */
export default Object.defineProperty(
  (node: CfnResource): NagRuleCompliance => {
    if (node instanceof CfnProject) {
      const stack = Stack.of(node);
      const secondarySources = stack.resolve(node.secondarySources);
      const sources = [
        stack.resolve(node.source),
        ...(Array.isArray(secondarySources) ? secondarySources : []),
      ];
      for (const source of sources) {
        const location = stack.resolve(source?.location);
        if (typeof location === 'string' && hasCredentials(location)) {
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
 * Helper function to check whether a URL has a user name, password or token
 * before the host, e.g. https://user:password@bitbucket.org/owner/repo.git
 * @param location the source location to check
 * @returns whether the location contains sign-in credentials
 */
function hasCredentials(location: string): boolean {
  return /^[a-z][a-z\d+.-]*:\/\/[^/?#]*@/i.test(location);
}
