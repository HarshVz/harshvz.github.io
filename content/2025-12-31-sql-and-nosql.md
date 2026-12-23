---
title: SQL vs NoSQL
slug: sql-and-nosql
description: The practical difference between SQL and NoSQL databases, and when to pick each.
---

SQL databases keep data in tables with a defined schema. NoSQL is a loose name for databases that use other models.

## The difference

In SQL, you design tables first and connect them with relations. Joins, constraints and transactions are core features, as in PostgreSQL, MySQL and Oracle.

NoSQL comes in several kinds:

- **Document** (MongoDB, Firestore): JSON-like documents.
- **Key-value** (Redis): a value looked up by its key, often used as a cache.
- **Wide-column** (Cassandra): built for heavy writes across many machines.
- **Graph** (Neo4j): data made of connections.

## Why NoSQL?

Apps mostly send and receive JSON, and mapping it to rows can feel like extra work. Some systems also need to spread data across many servers. Document databases make the first easier, and many NoSQL systems are designed for the second.

A flexible schema means you can add a field without a table migration. Your code still has to handle old records that don't have it.

## When to use which

Pick **SQL** when data is related, you need joins and reports, or correctness matters a lot, as with payments. It's a good default.

Pick **NoSQL** when your access pattern fits one of the kinds above: self-contained documents, fast key lookups, very heavy writes or graph traversal.

The line is not strict. PostgreSQL stores JSON too, MongoDB supports transactions, and both kinds can scale. Choose by how you'll read and write the data.
