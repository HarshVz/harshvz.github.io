---
title: CI/CD
slug: ci-cd-pipeline
description: A simple CI workflow with GitHub Actions, and the keywords you need for it.
---

CI/CD stands for Continuous Integration and Continuous Deployment (or Delivery). Every time you push code there are some commands you always run: is it building? Are there linting errors? Do the tests pass? You don't want faulty code going out, right? CI runs those checks for you. CD then ships the code to your deployment platform automatically.

## Keywords

- `on`: when to trigger the workflow, such as `push` or `pull_request`.
- `branches`: which branches trigger it.
- `jobs`: groups of steps. Jobs run in parallel unless one `needs` another.
- `runs-on`: the machine GitHub uses, such as `ubuntu-latest`.
- `steps`: run one after another, in the order written.
- `name`: a label for the step.
- `run`: a terminal command.
- `uses`: an action, which is reusable logic published on GitHub, so you don't rewrite it. For example, `actions/checkout` copies your repo at the commit being tested onto the machine.
- `with`: arguments passed to an action.

## A simple workflow

Set up a repo, for example with `npx create-next-app@latest`. Then create `.github/workflows/ci.yaml`:

```yaml
name: Continuous Integration

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npm run build
```

Push this file and GitHub runs the steps. The push has already happened by then, so to stop broken code reaching `main`, use pull requests and require this check to pass before merging.

## Summary

It's like writing your terminal commands down once and having them run automatically. CI checks that new code fits the existing codebase. CD uses the same YAML syntax, usually runs after CI, and can use what CI built.
