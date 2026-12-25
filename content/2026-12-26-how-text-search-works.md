---
title: "how text search works from first principles: tokens, inverted indexes, and BM25"
date: 2026-12-26
description: "from why PostgreSQL ILIKE breaks at O(N) to tokenization, inverted indexes, TF-IDF, BM25, and fuzzy search."
tags: [search, algorithms, indexing, bm25]
---

<img width="1280" height="720" alt="cover-image" src="https://github.com/user-attachments/assets/440b9c3a-bde1-4c88-b361-5be80a435838" />


# how does search work?

normally when we think, we have a bunch of documents and we have a query, and we want to know which document that query is part of.

thats the basic needle in a haystack problem.

and its quite easy to solve tbh, you just look for the query keyword in the document.

## how?

lets take an example:

lets say we have query `"who is linus?"` then you will look for the documents that contain the exact `"who is linus?"`. nah thats too specific and we mostly wont get any results.

then lets just tokenize them and look with each word, lets say `who` (remove this, almost all docs will have it), `is` (remove this, almost all docs will have it), `linus <-> documents`. and that will give me all the references where i have linus in between, i might use the PostgreSQL like operator = `document.title ILIKE '%linus%'` sort of like this?

now you will ask will this work? ahh yes, the ideas are good and we evolved till this point, starting from direct lookup to each word, but this is just the beginning.

lets see the problem with this right now is that we still need to check the query against all the documents. if we go the academic way worst case is `O(N)`.

## narrowing down the search space

now then what can we do to solve this issue?
the first question i would ask is how can i retrieve fast or narrow down the search space.

and i think we can use indexing here, how?

- as you know we are looking for `word -> which documents contain that word`, so we can just flip it and make a lookup from the documents: `word -> [list of docs]`. thats called an inverted index.
- whenever we have a query we take the query, break it into tokens, and look up the documents for each token.
- from all the retrieved documents, whichever document shows up in more token lists is more relevant.

but we dont have one word/token, we have multiple words. so how do we check which words and matches actually matter more?

if a word appears in almost every document across the whole dataset, its common and not that useful. if it appears in fewer documents, its way more important. and inside one document, seeing the word a few times means that doc is probably about it, but spamming it over and over shouldnt automatically win.

you dont write `"linus hates a certain company because he is linus and he is linus"` and expect it to beat `"linus torvalds faces major backlash for displaying hate towards some company"`. i would still go for the second example. of course i made this example up, its a bullshit example but it works.

## TF-IDF, BM25, and going deeper

so to solve this exact problem we have algorithms like TF-IDF and BM25, and this is how basic text search works at a level thats actually understandable.

of course you can go even deeper with bigrams, trigrams (checking two or three words appearing together) or even if some letters are missing in a word still comparing them in the index and finding results, thats called fuzzy search - not forgiving search but yeah makes sense right?

now one thing you need to understand is under the hood it all comes down to numbers, and nowadays we need search on multidimensional data. we have vector search for that, which i will discuss in some other article, but yeah i hope this made sense.
