---
title: Bits and Bytes
slug: how-computer-works
description: How a computer stores numbers, text, images, video and audio as 0s and 1s.
---

To solve problems with a computer, we need to tell it what to do in a language it understands. A computer takes some input, follows instructions and gives an output, and underneath, all of it is binary.

## Binary

Binary is the language of 0s and 1s. Each 0 or 1 is a **bit**, and a group of 8 bits is a **byte**. A bit is the basic unit, and bytes make larger information easier to talk about. A processor works on several bytes at a time, depending on its architecture (usually 64 bits today).

In school we learn decimal, or base-10, which uses the digits 0–9. In 123, the rightmost digit counts 10^0, the next 10^1, then 10^2:

`1 × 10^2 + 2 × 10^1 + 3 × 10^0 = 100 + 20 + 3 = 123`

Binary works the same way, but each digit has only 2 possible values, so the places are 2^0, 2^1, 2^2 and so on, from right to left.

| Decimal | Binary |
| --- | --- |
| 0 | 00 |
| 1 | 01 |
| 2 | 10 |
| 3 | 11 |

Take 2, which is `10`: the 2^1 place is used (1) and the 2^0 place is not (0). Two bits cover 0–3, three bits cover 0–7, and so on.

## Text

Computers use codes such as ASCII, where every character gets a unique number.

- `A` = 65 = `01000001`
- `B` = 66 = `01000010`
- `a` = 97 = `01100001`
- `b` = 98 = `01100010`

Capital letters start at 65 and small letters at 97. The numbers around them are other characters. So the word "BA" is the byte stream `01000010 01000001`. Fascinating, isn't it? We don't usually need this, but as computer engineers we should know it.

## Images, video and audio

An image is made of pixels. In a raw RGB image each pixel takes 3 bytes: one for red, one for green and one for blue. So a 3 MB uncompressed image has about 1 million pixels.

A video is a series of images, say 30 frames per second. Audio is similar: the sound wave is measured many times a second (44,100 for CD quality) and each measurement is stored as a number. In real files, all three are usually compressed.

That's it folks.
