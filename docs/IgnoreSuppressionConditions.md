<!--
Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
SPDX-License-Identifier: Apache-2.0
-->

# Conditionally Ignoring Suppressions

This feature was removed in `cdk-nag` v3.

In v2, a [NagPack](./NagPack.md) author or user could create a condition that prevented certain rules from being suppressed. In v3, rules are acknowledged with CDK's `Validations.of(construct).acknowledge()` API and an acknowledgment can not be overridden. `INagSuppressionIgnore`, `SuppressionIgnoreInput`, the `SuppressionIgnore` classes and the `ignoreSuppressionCondition` and `suppressionIgnoreCondition` options no longer exist.

- [Migration guide: removed APIs](../MIGRATION.md#removed-apis)
- [The v2 version of this page](https://github.com/cdklabs/cdk-nag/blob/v2-legacy/docs/IgnoreSuppressionConditions.md)
