---
title: MongoDB MMAPv1
slug: mongodb-mmapv1
description: My mental model of MongoDB's first storage engine and what WiredTiger changed.
---

This is my mental model of how MongoDB worked with its first storage engine, MMAPv1, and what changed later.

## CRUD in MMAPv1

**Create.** Your JSON is converted into binary JSON (BSON) and written as a record into MongoDB's data files, which are memory-mapped (hence "mmap"). Every document gets an `_id`.

**Read.** The `_id` is indexed, and the index points to where the record lives: the file and the offset inside it. An ObjectId starts with a timestamp, so ids are roughly in creation order.

**Delete.** The record is removed and its space is left empty. MongoDB doesn't shift other records around. A later insert can reuse the gap.

**Update.** If the new document fits in the record's space (MMAPv1 kept some padding), it is updated in place. Otherwise it moves, and the indexes pointing to it must be updated.

## What changed with WiredTiger

WiredTiger arrived in 3.0 and became the default in 3.2. MMAPv1 was removed in 4.2.

- **Concurrency:** MMAPv1 locked at best a whole collection. WiredTiger handles concurrency per document.
- **Durability:** MMAPv1 already had a journal (a write-ahead log). WiredTiger combines a journal with checkpoints.
- **Compression:** WiredTiger compresses data, so the same space holds more documents.

## Later features

Joins through `$lookup` came in 3.2. Multi-document transactions came in 4.0, and across shards in 4.2. Writes to a single document were atomic even before that.
