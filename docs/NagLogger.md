<!--
Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
SPDX-License-Identifier: Apache-2.0
-->

# NagLogger

This feature was removed in `cdk-nag` v3.

In v2, `NagLogger`s gave [NagPack](./NagPack.md) authors and users the ability to create their own custom reporting mechanisms. In v3, violations are reported through CDK's [policy validation framework](https://docs.aws.amazon.com/cdk/v2/guide/policy-validation-synthesis.html). The CDK CLI prints them on `cdk synth` and `cdk deploy`, and CDK writes a validation report to the cloud assembly. `INagLogger`, `AnnotationLogger`, `NagReportLogger` and the `additionalLoggers`, `reports` and `reportFormats` options no longer exist.

- [Migration guide: validation output](../MIGRATION.md#validation-output)
- [The v2 version of this page](https://github.com/cdklabs/cdk-nag/blob/v2-legacy/docs/NagLogger.md)
