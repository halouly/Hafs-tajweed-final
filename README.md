# القارئ برواية حفص التفاعلي — Hafs Tajweed Reader

A web-based Quran reader for the recitation of **Hafs 'an 'Asim** (رواية حفص عن عاصم), by way of ash-Shatibiyyah, with color-coded Tajweed, a choice of reciters and word meanings. Static files only: no build step, works on GitHub Pages.

## Put it online

1. On GitHub, create a new repository (for example `Hafs-tajweed`).
2. Unzip the package. Upload everything inside it, keeping the folders `data`, `fonts` and `icons`. On a computer you can drag them all into **Add file → Upload files** (GitHub accepts up to 100 files at a time that way, so upload `data` in two parts).
3. **Settings → Pages → Deploy from a branch → main**.

When you change a file later, also change `VERSION` at the top of `sw.js`.

## Quran text

- **Source:** King Fahd Glorious Quran Printing Complex, Uthmanic Hafs package **3.0** (`hafs-3.0.zip`, SHA-256 `db6329e457b912e012160ec1eaa5cf15bd2116f47ea0f466a6c8951ea5f95c29`).
- **The text must not be edited.** `data/` was made from the Complex's document by a script; only line breaks were replaced by spaces.
- **Checks done:** 6,236 ayahs; the ayah count of each of the 114 surahs (Kufan count); numbering without gaps; every character equal to the source; and a comparison of every ayah with the Hafs text of Quran Academy, which is based on Tanzil. The basmala above each surah also comes from the source.
- **Font:** `fonts/KFGQPC-Hafs-V30.ttf` is the Complex's own file, renamed but not modified. The licence inside the font allows it to be used, copied and distributed free of charge, and forbids selling or modifying it (so do not convert, subset or edit it). The font's copyright notice also mentions written approval from the Complex.

Format of each file in `data/`: `{ "id", "name_ar", "name_en", "basmala", "verses": [one string per ayah] }`. Surahs 1 and 9 have no `basmala` entry (in Al-Fatihah it is ayah 1).

## Tajweed colors

Reference: *Ghayat al-Murid fi 'Ilm at-Tajwid* by Atiyyah Qabil Nasr ([Shamela 7311](https://shamela.ws/book/7311)). The pages that were checked are cited in the comments of `engine.js`; ikhfa, qalqalah and meem sakinah have no page yet and follow the marks of the mushaf.

| Rule | Color |
|---|---|
| Ghunnah, ikhfa, iqlab, idgham with ghunnah, meem sakinah before ب or م | Green |
| Idgham without ghunnah, lam shamsiyyah, letters written but not pronounced | Gray |
| Qalqalah | Blue |
| Heavy letters (خ ص ض غ ط ق ظ), and the lam of "Allah" after fatha or damma | Navy, bold |
| Heavy ra / light ra | Navy, bold / teal |
| Madd lazim (6) | Red, bold |
| Madd muttasil (4 or 5) | Lighter red, bold |
| Madd munfasil and long silah (4 or 5, 4 preferred), 'arid and leen (2, 4 or 6) | Orange, bold |
| Madd tabi'i and short silah (2) | Violet |
| Special places | Amber, bold |

**Special places:** saktah at 18:1, 36:52, 75:27, 83:14, and optional at 69:28; imalah at 11:41; tashil at 41:44; ishmam or rawm at 12:11; read with seen at 2:245 and 7:69; sad or seen at 52:37; fatha or damma on the dad at 30:54.

How it works and its limits:

- The engine reads the marks of the Madinah mushaf (sukun, staggered tanween, small meem, maddah sign and so on) and only adds color. It never changes a character.
- The end of each ayah is treated as a stop ('arid, leen, qalqalah and ra). Within an ayah, words are treated as joined, whatever the stopping sign.
- When two rules meet on one letter, the stronger one is shown: special places, then madd, ghunnah, silent, qalqalah, ra, heavy letters, madd tabi'i.
- A small alif is part of the letter it stands on, so that letter takes the madd color.
- With tanween before ل or ر nothing is grayed, because the letter itself is pronounced.
- "Bold" is an outline of the letter: the mushaf font has a single weight.
- The counts were compared with an independent dataset ([cpfair/quran-tajweed](https://github.com/cpfair/quran-tajweed)). **The coloring has not been reviewed by a scholar.**

## Screens

- **Home:** continue reading (with a play button), search, language, and a short ayah of the day that can be saved, shared or opened in its surah
- **Surahs:** last read, quick links, and lists by surah, page (604), juz (30) and hizb (60, with quarters)
- **Bookmarks** and **More:** every panel and setting, Dev Mode included
- Choosing a hizb, quarter, juz or page shows **only its ayat**, one surah at a time. Playback stops at its end, and "continue reading" returns to the same part and ayah. In continuous mode this needs ayah timings; without them the app says so
- The phone's back button closes an open panel, then goes back one screen. A small player stays visible while listening outside the reader

**Pages, juz and hizb** follow the Madinah Mushaf in the Hafs reading (`PAGES` and `QUARTERS` in `index.html`):

- **Pages:** from the King Fahd Complex data files (Hafs 1.8, 2.0 and Hafs Smart 8, which agree), read from copies on GitHub: [quran-data-kfgqpc](https://github.com/thetruetruth/quran-data-kfgqpc) and [quran-meta](https://github.com/quran-center/quran-meta). Quranpedia gives the same 604 pages. Tanzil follows an older print and differs on 24 pages
- **Juz, hizb and quarters:** the 199 ۞ signs in the Complex's text, and the 41 quarters that begin a surah. Tanzil and Quranpedia agree on all 30 juz, all 60 hizbs and 239 of the 240 quarters. The exception is in Al-Hijr: the Complex's text has the sign at ayah 49, the others give 50. The app follows the text
- Checked in the app: the pages, quarters, hizbs and juz each cover all 6,236 ayat once, in order

## Saved audio

More → **Saved audio** → **Choose a folder**. The app plays from the folder first and uses the internet when a file is missing.

- Files are ordinary mp3s: `Hafs/{reciter}/surah/001.mp3`, `Hafs/{reciter}/ayah/001001.mp3`, and timings in `Hafs/{reciter}/timings/001.json`. The `Hafs` folder keeps them apart from other readings by the same reciter, so one folder can serve both apps
- Nothing in the chosen folder is ever deleted, and a file that has content is never replaced
- Browsers that cannot choose a folder keep the files inside the app, if they support it. "Clear cache" deletes those only
- The browser may ask for permission again after a restart. Files in a cloud folder must be on the device to play offline

## Reciters (all Hafs)

- **Ayah by ayah and continuous:** Al-Husary, Al-Minshawi, Abdul Basit, Alafasy, As-Sudais, Ash-Shuraim, Al-Ghamdi, Ash-Shatri, Al-Ajmi, Muhammad Ayyub, Yasser Ad-Dosari, Al-Qatami, Al-Juhani, Ali Jaber, Fares Abbad, Basfar, Hani Ar-Rifai
- **Ayah by ayah only:** Al-Husary (teaching), Ayman Sowaid, Maher Al-Muaiqly
- **Continuous only:** Bandar Baleela, Khalid Al-Jaleel

Ayah-by-ayah files come from EveryAyah. Continuous mode plays MP3Quran's original recordings, untouched. When continuous mode opens, the app reads MP3Quran's own list of recitations with timings and hides any reciter who is not listed there as Hafs with all 114 surahs. To change the list, edit `RECITERS` in `index.html`.

## Word card

Tap a word. The English interface shows the English meaning only. The Arabic interface shows the word's own definition from the published books listed below, its type and its root, with the English word under it. Definitions are shown as published; words the books do not explain show only their type and root.

## Developer Mode

Conditions, letter overrides and colors. Changes are kept in this browser and win over `tajweed-config.json`; "Reset everything" returns to the file. To make changes permanent for everyone, use **Export JSON** and upload the file as `tajweed-config.json`. There is no GitHub tab and the app never asks for a token.

## Beside the Warsh app

The apps can also run on one address (such as `halouly.github.io`), where they would share browser storage, so:

- every setting here starts with `hafs_`, and the saved-audio database and folder ID with `hafs-`;
- offline files are kept in a database of this app only (IndexedDB `hafs-offline`), not in the shared cache, because the Warsh service worker deletes every cache it does not know;
- this app never opens or deletes a cache, so the Warsh files are safe too.

The text, colors and font work offline after the first visit. Recitations work offline once saved.

## Sources and credits

| Content | Source |
|---|---|
| Quran text and font | [King Fahd Glorious Quran Printing Complex](https://qurancomplex.gov.sa) |
| Page positions | [King Fahd Complex](https://qurancomplex.gov.sa) data files, [Quranpedia.net](https://quranpedia.net) |
| Juz, hizb and quarter check | [Tanzil](https://tanzil.net), [Quranpedia.net](https://quranpedia.net) |
| Ayah-by-ayah audio | [EveryAyah](https://everyayah.com) |
| Full-surah audio and timings | [MP3Quran API](https://mp3quran.net/ar/api) |
| English translation (Saheeh International) and transliteration | [Al Quran Cloud](https://alquran.cloud/api) |
| English word meanings | [Quran.com API](https://api-docs.quran.com) |
| *As-Siraj fi Bayan Gharib al-Quran* (Muhammad al-Khudayri) | [QuranEnc.com](https://quranenc.com/ar/browse/arabic_seraj) |
| *Kalimat al-Quran* (Hasanayn Makhluf), *at-Tibyan* (Ibn al-Haim) | [Quranpedia.net](https://quranpedia.net) |
| Word types and roots: Quranic Arabic Corpus (GNU GPL) | [corpus.quran.com](https://corpus.quran.com) |

## Contact

Dr. Hala EL Ouarrak (د. هالة الوراق): [h.elouarrak@hlearn.ca](mailto:h.elouarrak@hlearn.ca)
