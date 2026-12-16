# Third-party notices

BibleLM's own code is MIT ([LICENSE](LICENSE)). The texts, data, pictures,
model and typefaces it ships come from others, under the licences below. This
file is bundled into the app (Settings, Credits, Licences) so every installer
carries it. The JavaScript libraries' notices are generated at build time
into `dist/licenses/code.txt` (`scripts/notices.mjs`, run by `pnpm build`).

## Public domain

| What | Source |
|---|---|
| KJV (with the 1611 Apocrypha), WEB, ASV, Douay-Rheims, Brenton Septuagint, Vulgate | eBible.org |
| 1 Enoch and Jubilees (R. H. Charles, 1917), Testament of Solomon (Conybeare, 1898), M. R. James's *Apocryphal New Testament* (1924) | Project Gutenberg, Sefaria, Wikisource |
| The Library and the Sub Rosa library (every work published before 1931; sources and years in `works.json` and `library.json`) | Project Gutenberg, CCEL, Wikisource, Project Wittenberg |
| Book of Common Prayer (1979) Daily Office Lectionary | The Episcopal Church |
| Moby-Dick | Project Gutenberg |
| Doré, woodcuts, paintings, curios (each file listed with its licence) | Wikimedia Commons; the Met, Rijksmuseum, Yale Center for British Art and National Gallery of Art (CC0): [art](docs/art-credits.md), [woodcuts](docs/woodcut-credits.md), [paintings](docs/painting-credits.md), [curios](docs/curios-credits.md) |
| Land, lakes and rivers | Natural Earth |

## Creative Commons Attribution

| What | Licensor | Licence |
|---|---|---|
| Cross references and topics | OpenBible.info | CC BY ([openbible.info](https://www.openbible.info/labs/cross-references/)) |
| Bible Geocoding Data (places) | OpenBible.info | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| TIPNR (people), TAHOT and TAGNT (interlinear) | STEPBible, Tyndale House, Cambridge | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

The data is reformatted for the app (JSON and binary indexes); the content is
unchanged except where the build notes in docs/DATA.md say otherwise.

## Creative Commons Attribution-ShareAlike

| What | Licensor | Licence |
|---|---|---|
| Strong's Hebrew and Greek dictionaries, `data/strongs-lexicon.json` | Copyright 2009, Open Scriptures ([github.com/openscriptures/strongs](https://github.com/openscriptures/strongs)); Strong's 1890 text public domain | CC BY-SA, as the source states it ([licences](https://creativecommons.org/licenses/by-sa/4.0/)) |

`strongs-lexicon.json` is Open Scriptures' JSON merged into one file and is
offered under the same licence. It is a separate file; the ShareAlike terms
apply to it, not to the rest of BibleLM.

## MIT

- **bge-small-en-v1.5** embedding model, BAAI (Beijing Academy of Artificial
  Intelligence), via [Xenova/bge-small-en-v1.5](https://huggingface.co/Xenova/bge-small-en-v1.5).
- **Daily Office lectionary JSON**, Reuben Lillie
  ([github.com/reubenlillie/daily-office](https://github.com/reubenlillie/daily-office)).

The MIT licence text follows; for each item, the copyright holder is the one named above.

```
MIT License

Copyright (c) <the holder named above>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## SIL Open Font License 1.1

| Typeface | Copyright |
|---|---|
| UnifrakturMaguntia | Copyright (c) 2010 j. 'mach' wust, with Reserved Font Name UnifrakturMaguntia. Copyright (c) 2009 Peter Wiegel |
| Grenze Gotisch | Copyright 2020 The Grenze Gotisch Project Authors (https://github.com/Omnibus-Type/Grenze-Gotisch) |
| IM Fell English | Copyright (c) 2010, Igino Marini (www.iginomarini.com) |
| EB Garamond | Copyright 2017 The EB Garamond Project Authors (https://github.com/octaviopardo/EBGaramond12) |
| Crimson Pro | Copyright 2018 The Crimson Pro Project Authors (https://github.com/Fonthausen/CrimsonPro) |
| Source Serif 4 | Copyright 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source' |
| Inter | Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) |
| Geist Mono | Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font.git) |

```
-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```
