<!--
Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
SPDX-License-Identifier: Apache-2.0
-->

# NagPack

A `NagPack` is a named collection of [rules](./RuleCreation.md) that can be used to validate your stacks and applications. All of the [pre-built packs](../README.md#available-rules-and-packs) are `NagPacks`.

## Creating a NagPack

`cdk-nag` exposes libraries that allow you to create your own `NagPack`.

### Setup

Below is the minimal set-up for creating your own `NagPack`. At its core a `NagPack` is a [CDK policy validation plugin](https://docs.aws.amazon.com/cdk/v2/guide/policy-validation-synthesis.html). The base class walks the construct tree and calls `checkResource` for every `CfnResource`.

```typescript
import { CfnResource } from 'aws-cdk-lib';
import { IConstruct } from 'constructs';
import { NagPack, NagPackProps } from 'cdk-nag';

export class ExampleChecks extends NagPack {
  public readonly name = 'Example';

  constructor(scope?: IConstruct, props?: NagPackProps) {
    super(scope, props);
    this.packName = 'Example';
  }

  protected checkResource(node: CfnResource): void {
    // Add your rules here.
  }
}
```

- `name` identifies the pack in the validation report.
- `packName` is the prefix of every rule ID in the pack, for example `Example-MyRule`.

### Adding Rules

You may add both premade and custom rules to your `NagPack`. The documentation on [rules](./RuleCreation.md) walks through the process of creating a rule.

```typescript
import { CfnResource } from 'aws-cdk-lib';
import { IConstruct } from 'constructs';
import {
  NagMessageLevel,
  NagPack,
  NagPackProps,
  NagRuleCompliance,
  NagRuleResult,
  NagRules,
  rules,
} from 'cdk-nag';
import { CfnReplicationInstance } from 'aws-cdk-lib/aws-dms';

export class ExampleChecks extends NagPack {
  public readonly name = 'Example';

  constructor(scope?: IConstruct, props?: NagPackProps) {
    super(scope, props);
    this.packName = 'Example';
  }

  protected checkResource(node: CfnResource): void {
    // premade rule
    this.applyRule({
      info: 'My brief info.',
      explanation: 'My detailed explanation.',
      level: NagMessageLevel.ERROR,
      rule: rules.s3.S3BucketSSLRequestsOnly,
      node: node,
    });
    // custom rule
    this.applyRule({
      ruleSuffixOverride: 'NoPublicDMS',
      info: 'This rule triggers on public DMS replication instances.',
      explanation:
        'A publicly accessible replication instance has a public IP address.',
      level: NagMessageLevel.WARN,
      rule: function (node2: CfnResource): NagRuleResult {
        if (node2 instanceof CfnReplicationInstance) {
          const publicAccess = NagRules.resolveIfPrimitive(
            node2,
            node2.publiclyAccessible
          );
          if (publicAccess !== false) {
            return NagRuleCompliance.NON_COMPLIANT;
          }
          return NagRuleCompliance.COMPLIANT;
        } else {
          return NagRuleCompliance.NOT_APPLICABLE;
        }
      },
      node: node,
    });
  }
}
```

### Acknowledging Rules

Users acknowledge (suppress) a rule from your pack with CDK's `Validations.of(construct).acknowledge()` API and the rule ID, for example `Example-NoPublicDMS`. See [Acknowledging a Rule](../README.md#acknowledging-a-rule) for examples.

A pack can not prevent a rule from being acknowledged. The `ignoreSuppressionCondition` option and the `SuppressionIgnore` classes from v2 were removed in v3. See the [migration guide](../MIGRATION.md#removed-apis) for details.

### Reporting

Violations are reported through CDK's policy validation framework. The CDK CLI prints them on `cdk synth` and `cdk deploy`, and CDK writes a validation report to the cloud assembly. The `NagLogger` API from v2 was removed in v3. See the [migration guide](../MIGRATION.md#validation-output) for details.

## Using a NagPack

You can apply as many `NagPacks` as you like to a CDK Stack or Application via `Validations`

```typescript
import { App, Validations } from 'aws-cdk-lib';
import { CdkTestStack } from '../lib/cdk-test-stack';
import { AwsSolutionsChecks } from 'cdk-nag';
import { ExampleChecks } from './ExampleClass';

const app = new App();
new CdkTestStack(app, 'CdkNagDemo');
// Simple rule informational messages
Validations.of(app).addPlugins(new AwsSolutionsChecks(app));
Validations.of(app).addPlugins(new ExampleChecks(app));
```
