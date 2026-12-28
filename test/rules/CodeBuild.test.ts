/*
Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
SPDX-License-Identifier: Apache-2.0
*/
import {
  BuildSpec,
  CfnProject,
  LinuxBuildImage,
  Project,
} from 'aws-cdk-lib/aws-codebuild';
import { Key } from 'aws-cdk-lib/aws-kms';
import { Fn, Stack } from 'aws-cdk-lib/core';
import { TestPack, TestType, validateStack, setActivePack } from './utils';
import {
  CodeBuildProjectEnvVarAwsCred,
  CodeBuildProjectKMSEncryptedArtifacts,
  CodeBuildProjectManagedImages,
  CodeBuildProjectSourceRepoUrl,
} from '../../src/rules/codebuild';

const testPack = new TestPack([
  CodeBuildProjectEnvVarAwsCred,
  CodeBuildProjectKMSEncryptedArtifacts,
  CodeBuildProjectManagedImages,
  CodeBuildProjectSourceRepoUrl,
]);
let stack: Stack;

beforeEach(() => {
  stack = new Stack();
  setActivePack(testPack);
});

describe('Amazon CodeBuild', () => {
  describe('CodeBuildProjectEnvVarAwsCred: CodeBuild projects do not store AWS credentials as plaintext environment variables', () => {
    const ruleId = 'CodeBuildProjectEnvVarAwsCred';
    test('Noncompliance 1', () => {
      new CfnProject(stack, 'rProject1', {
        artifacts: {
          type: 'no_artifacts',
        },
        environment: {
          computeType: 'BUILD_GENERAL1_SMALL',
          image: 'aws/CodeBuild/standard:4.0',
          type: 'LINUX_CONTAINER',
          environmentVariables: [
            {
              name: 'AWS_ACCESS_KEY_ID',
              type: 'PLAINTEXT',
              value: 'myawsaccesskeyid',
            },
          ],
        },
        serviceRole: 'someservicerole',
        source: {
          type: 'NO_SOURCE',
          auth: {
            type: 'OAUTH',
          },
        },
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 2', () => {
      new CfnProject(stack, 'rProject1', {
        artifacts: {
          type: 'no_artifacts',
        },
        environment: {
          computeType: 'BUILD_GENERAL1_SMALL',
          image: 'aws/CodeBuild/standard:4.0',
          type: 'LINUX_CONTAINER',
          environmentVariables: [
            {
              name: 'AWS_ACCESS_KEY_ID',
              value: 'myawsaccesskeyid',
            },
          ],
        },
        serviceRole: 'someservicerole',
        source: {
          type: 'NO_SOURCE',
          auth: {
            type: 'OAUTH',
          },
        },
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Noncompliance 3', () => {
      new CfnProject(stack, 'rProject1', {
        artifacts: {
          type: 'no_artifacts',
        },
        environment: {
          computeType: 'BUILD_GENERAL1_SMALL',
          image: 'aws/CodeBuild/standard:4.0',
          type: 'LINUX_CONTAINER',
          environmentVariables: [
            {
              name: 'AWS_SECRET_ACCESS_KEY',
              value: 'myawsaccesskeyid',
            },
          ],
        },
        serviceRole: 'someservicerole',
        source: {
          type: 'NO_SOURCE',
          auth: {
            type: 'OAUTH',
          },
        },
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });

    test('Compliance', () => {
      new CfnProject(stack, 'rProject1', {
        artifacts: {
          type: 'no_artifacts',
        },
        environment: {
          computeType: 'BUILD_GENERAL1_SMALL',
          image: 'aws/CodeBuild/standard:4.0',
          type: 'LINUX_CONTAINER',
        },
        serviceRole: 'someservicerole',
        source: {
          type: 'NO_SOURCE',
          auth: {
            type: 'OAUTH',
          },
        },
      });

      new CfnProject(stack, 'rProject2', {
        artifacts: {
          type: 'no_artifacts',
        },
        environment: {
          computeType: 'BUILD_GENERAL1_SMALL',
          image: 'aws/CodeBuild/standard:4.0',
          type: 'LINUX_CONTAINER',
          environmentVariables: [
            {
              name: 'AWS_ACCESS_KEY_ID',
              type: 'PARAMETER_STORE',
              value: 'myawsaccesskeyid',
            },
            {
              name: 'AWS_SECRET_ACCESS_KEY',
              type: 'PARAMETER_STORE',
              value: 'myawssecretaccesskey',
            },
          ],
        },
        serviceRole: 'someservicerole',
        source: {
          type: 'NO_SOURCE',
          auth: {
            type: 'OAUTH',
          },
        },
      });

      new CfnProject(stack, 'rProject3', {
        artifacts: {
          type: 'no_artifacts',
        },
        environment: {
          computeType: 'BUILD_GENERAL1_SMALL',
          image: 'aws/CodeBuild/standard:4.0',
          type: 'LINUX_CONTAINER',
          environmentVariables: [
            {
              name: 'AWS_ACCESS_KEY_ID',
              type: 'SECRETS_MANAGER',
              value: 'myawsaccesskeyid',
            },
            {
              name: 'AWS_SECRET_ACCESS_KEY',
              type: 'SECRETS_MANAGER',
              value: 'myawssecretaccesskey',
            },
          ],
        },
        serviceRole: 'someservicerole',
        source: {
          type: 'NO_SOURCE',
          auth: {
            type: 'OAUTH',
          },
        },
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });

  describe('CodeBuildProjectKMSEncryptedArtifacts: Codebuild projects use an AWS KMS key for encryption', () => {
    const ruleId = 'CodeBuildProjectKMSEncryptedArtifacts';
    test('Noncompliance 1', () => {
      new Project(stack, 'rBuildProject', {
        buildSpec: BuildSpec.fromObjectToYaml({
          version: 0.2,
          phases: {
            build: {
              commands: ['echo "foo"'],
            },
          },
        }),
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });

    test('Compliance', () => {
      new Project(stack, 'rBuildProject', {
        buildSpec: BuildSpec.fromObjectToYaml({
          version: 0.2,
          phases: {
            build: {
              commands: ['echo "foo"'],
            },
          },
        }),
        encryptionKey: new Key(stack, 'rBuildKey'),
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });

  describe('CodeBuildProjectManagedImages: Codebuild projects use images provided by the CodeBuild service or have a cdk-nag suppression rule explaining the need for a custom image', () => {
    const ruleId = 'CodeBuildProjectManagedImages';
    test('Noncompliance ', () => {
      new Project(stack, 'rBuildProject', {
        buildSpec: BuildSpec.fromObjectToYaml({
          version: 0.2,

          phases: {
            build: {
              commands: ['echo "foo"'],
            },
          },
        }),
        environment: {
          buildImage: LinuxBuildImage.fromDockerRegistry('foo/bar:baz'),
        },
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });
    test('Compliance', () => {
      new Project(stack, 'rBuildProject', {
        buildSpec: BuildSpec.fromObjectToYaml({
          version: 0.2,

          phases: {
            build: {
              commands: ['echo "foo"'],
            },
          },
        }),
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });

  describe('CodeBuildProjectSourceRepoUrl: Codebuild projects do not have sign-in credentials in their source repository URLs', () => {
    const ruleId = 'CodeBuildProjectSourceRepoUrl';
    test('Noncompliance 1', () => {
      new CfnProject(stack, 'rProject1', {
        artifacts: {
          type: 'no_artifacts',
        },
        environment: {
          computeType: 'BUILD_GENERAL1_SMALL',
          image: 'aws/CodeBuild/standard:4.0',
          type: 'LINUX_CONTAINER',
        },
        serviceRole: 'someservicerole',
        source: {
          type: 'BITBUCKET',
          location: 'https://user:password@bitbucket.org/owner/repo.git',
        },
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });

    test('Noncompliance 2', () => {
      new CfnProject(stack, 'rProject1', {
        artifacts: {
          type: 'no_artifacts',
        },
        environment: {
          computeType: 'BUILD_GENERAL1_SMALL',
          image: 'aws/CodeBuild/standard:4.0',
          type: 'LINUX_CONTAINER',
        },
        serviceRole: 'someservicerole',
        source: {
          type: 'GITHUB',
          location: 'https://ghp_token@github.com/owner/repo.git',
        },
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });

    test('Noncompliance 3', () => {
      new CfnProject(stack, 'rProject1', {
        artifacts: {
          type: 'no_artifacts',
        },
        environment: {
          computeType: 'BUILD_GENERAL1_SMALL',
          image: 'aws/CodeBuild/standard:4.0',
          type: 'LINUX_CONTAINER',
        },
        serviceRole: 'someservicerole',
        source: {
          type: 'CODEPIPELINE',
        },
        secondarySources: [
          {
            type: 'BITBUCKET',
            location: 'https://user:password@bitbucket.org/owner/repo.git',
            sourceIdentifier: 'secondary',
          },
        ],
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });

    test('Noncompliance 4', () => {
      new CfnProject(stack, 'rProject1', {
        artifacts: {
          type: 'no_artifacts',
        },
        environment: {
          computeType: 'BUILD_GENERAL1_SMALL',
          image: 'aws/CodeBuild/standard:4.0',
          type: 'LINUX_CONTAINER',
        },
        serviceRole: 'someservicerole',
        source: {
          type: 'BITBUCKET',
          location: 'https://user@bitbucket.org/owner/repo.git',
        },
      });
      validateStack(stack, ruleId, TestType.NON_COMPLIANCE);
    });

    test('Compliance', () => {
      new CfnProject(stack, 'rProject1', {
        artifacts: {
          type: 'no_artifacts',
        },
        environment: {
          computeType: 'BUILD_GENERAL1_SMALL',
          image: 'aws/CodeBuild/standard:4.0',
          type: 'LINUX_CONTAINER',
        },
        serviceRole: 'someservicerole',
        source: {
          type: 'BITBUCKET',
          location: 'https://bitbucket.org/owner/repo.git',
        },
        secondarySources: [
          {
            type: 'GITHUB',
            location: 'https://github.com/owner/repo.git',
            sourceIdentifier: 'secondary',
          },
        ],
      });
      new CfnProject(stack, 'rProject2', {
        artifacts: {
          type: 'CODEPIPELINE',
        },
        environment: {
          computeType: 'BUILD_GENERAL1_SMALL',
          image: 'aws/CodeBuild/standard:4.0',
          type: 'LINUX_CONTAINER',
        },
        serviceRole: 'someservicerole',
        source: {
          type: 'CODEPIPELINE',
        },
      });
      new CfnProject(stack, 'rProject3', {
        artifacts: {
          type: 'no_artifacts',
        },
        environment: {
          computeType: 'BUILD_GENERAL1_SMALL',
          image: 'aws/CodeBuild/standard:4.0',
          type: 'LINUX_CONTAINER',
        },
        serviceRole: 'someservicerole',
        source: {
          type: 'NO_SOURCE',
        },
      });
      new CfnProject(stack, 'rProject4', {
        artifacts: {
          type: 'no_artifacts',
        },
        environment: {
          computeType: 'BUILD_GENERAL1_SMALL',
          image: 'aws/CodeBuild/standard:4.0',
          type: 'LINUX_CONTAINER',
        },
        serviceRole: 'someservicerole',
        source: {
          type: 'GITHUB',
          location: 'https://github.com/owner/repo@v1?ref=a@b#c@d',
        },
      });
      new CfnProject(stack, 'rProject5', {
        artifacts: {
          type: 'no_artifacts',
        },
        environment: {
          computeType: 'BUILD_GENERAL1_SMALL',
          image: 'aws/CodeBuild/standard:4.0',
          type: 'LINUX_CONTAINER',
        },
        serviceRole: 'someservicerole',
        source: {
          type: 'CODECOMMIT',
          location: Fn.getAtt('rRepo', 'CloneUrlHttp').toString(),
        },
      });
      validateStack(stack, ruleId, TestType.COMPLIANCE);
    });
  });
});
