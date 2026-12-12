// Paintings: Caravaggio and the painters of his light (Rembrandt, Honthorst,
// Georges de La Tour), and John Martin's apocalyptic canvases, each tied to
// the passage it depicts. Unlike the Doré
// plates these are oil paintings in colour (and two Rembrandt etchings), so
// they are kept as they are: resized, never levelled, sharpened or regraded.
// The app lays its dots over them live and only in part (src/art/painting.ts),
// so the painting itself is what you see where it matters.
//
//   node scripts/art/paintings.mjs            # download + process
//   node scripts/art/paintings.mjs --process  # reprocess cached downloads only
//
// Sources are Wikimedia Commons files of public-domain works (PD-Art: a
// faithful photograph of a 2D public-domain work is itself public domain in
// the US). Where a museum releases its own scan as CC0 (the Met, the
// Rijksmuseum) that scan is the one used, and the licence says so. Downloads
// are cached in art-src/paintings/; credits go to docs/painting-credits.md.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { fetchRetry, ROOT } from "../data/lib.mjs";

const SRC = join(ROOT, "art-src", "paintings");
const OUT = join(ROOT, "public", "art", "paintings");
const UA = { "User-Agent": "BibleLM art build (+https://github.com/rwetz/biblelm; rwetz00 at gmail)" };

const CARAVAGGIO = "Caravaggio";
const REMBRANDT = "Rembrandt";
const MARTIN = "John Martin";

/** Rev. Peter Sharpe's scans of Bible illustrations, shared as public domain. */
const SHARPE = "https://publicdomainbibleart.com/";

/**
 * The catalogue. `ref` is the verse the painting shows; `place` where it
 * hangs (Italy's state museums restrict commercial reproduction under their
 * Cultural Heritage Code, so `place` is kept for anyone who sells a build).
 */
export const PAINTINGS = [
  // Caravaggio (1571-1610)
  { id: "calling-of-matthew", title: "The Calling of Saint Matthew", artist: CARAVAGGIO, year: "1599-1600", ref: "Matt.9.9", place: "San Luigi dei Francesi, Rome", file: "The Calling of Saint Matthew-Caravaggo (1599-1600).jpg" },
  { id: "supper-at-emmaus", title: "Supper at Emmaus", artist: CARAVAGGIO, year: "1601", ref: "Luke.24.30-31", place: "National Gallery, London", file: "Supper at Emmaus-Caravaggio (1601).jpg" },
  { id: "taking-of-christ", title: "The Taking of Christ", artist: CARAVAGGIO, year: "c. 1602", ref: "Matt.26.49-50", place: "National Gallery of Ireland, Dublin", file: "The Taking of Christ-Caravaggio (c.1602).jpg" },
  { id: "incredulity-of-thomas", title: "The Incredulity of Saint Thomas", artist: CARAVAGGIO, year: "1601-02", ref: "John.20.27", place: "Sanssouci, Potsdam", file: "The Incredulity of Saint Thomas-Caravaggio (1601-2).jpg" },
  { id: "conversion-of-paul", title: "The Conversion on the Way to Damascus", artist: CARAVAGGIO, year: "1600-01", ref: "Acts.9.3-4", place: "Santa Maria del Popolo, Rome", file: "Conversion on the Way to Damascus-Caravaggio (c.1600-1).jpg" },
  { id: "sacrifice-of-isaac", title: "The Sacrifice of Isaac", artist: CARAVAGGIO, year: "1603", ref: "Gen.22.10-12", place: "Uffizi, Florence", file: "Sacrifice of Isaac-Caravaggio (Uffizi).jpg" },
  { id: "david-and-goliath", title: "David with the Head of Goliath", artist: CARAVAGGIO, year: "1610", ref: "1Sam.17.51", place: "Galleria Borghese, Rome", file: "David with the Head of Goliath-Caravaggio (1610).jpg" },
  { id: "raising-of-lazarus", title: "The Raising of Lazarus", artist: CARAVAGGIO, year: "1609", ref: "John.11.43-44", place: "Museo Regionale, Messina", file: "The Raising of Lazarus-Caravaggio (c. 1609).jpg" },
  { id: "entombment", title: "The Entombment of Christ", artist: CARAVAGGIO, year: "1602-03", ref: "John.19.40", place: "Vatican Museums", file: "The Entombment of Christ-Caravaggio (c.1602-3).jpg" },
  { id: "denial-of-peter", title: "The Denial of Saint Peter", artist: CARAVAGGIO, year: "1610", ref: "Matt.26.69-70", place: "The Metropolitan Museum of Art, New York", file: "The Denial of Saint Peter MET DP-12413-001.jpg", licence: "CC0 (The Met Open Access)" },
  { id: "seven-works-of-mercy", title: "The Seven Works of Mercy", artist: CARAVAGGIO, year: "1607", ref: "Matt.25.35-36", place: "Pio Monte della Misericordia, Naples", file: "The Seven Works of Mercy-Caravaggio (1607).jpg" },
  { id: "judith-and-holofernes", title: "Judith Beheading Holofernes", artist: CARAVAGGIO, year: "1598-99", ref: "Jdt.13.8", place: "Palazzo Barberini, Rome", file: "Judith Beheading Holofernes-Caravaggio (c.1598-9).jpg" },
  { id: "jerome-writing", title: "Saint Jerome Writing", artist: CARAVAGGIO, year: "1605-06", ref: null, about: "Jerome translating the Scriptures into Latin: the Vulgate", place: "Galleria Borghese, Rome", file: "Saint Jerome Writing-Caravaggio (1605-6).jpg" },
  // Rembrandt (1606-1669), the north's master of the same light
  { id: "jeremiah-lamenting", title: "Jeremiah Lamenting the Destruction of Jerusalem", artist: REMBRANDT, year: "1630", ref: "Lam.1.1", place: "Rijksmuseum, Amsterdam", file: "Jeremia treurend over de verwoesting van Jeruzalem Rijksmuseum SK-A-3276.jpeg", licence: "CC0 (Rijksmuseum)" },
  { id: "rembrandt-denial-of-peter", title: "The Denial of Peter", artist: REMBRANDT, year: "1660", ref: "Luke.22.61", place: "Rijksmuseum, Amsterdam", file: "De verloochening van Petrus Rijksmuseum SK-A-3137.jpeg", licence: "CC0 (Rijksmuseum)" },
  { id: "belshazzars-feast", title: "Belshazzar's Feast", artist: REMBRANDT, year: "c. 1636-38", ref: "Dan.5.5", place: "National Gallery, London", file: "Rembrandt-Belsazar.jpg" },
  { id: "prodigal-son", title: "The Return of the Prodigal Son", artist: REMBRANDT, year: "c. 1668", ref: "Luke.15.20", place: "Hermitage, Saint Petersburg", file: "Rembrandt Harmensz. van Rijn - The Return of the Prodigal Son.jpg" },
  { id: "storm-on-galilee", title: "The Storm on the Sea of Galilee", artist: REMBRANDT, year: "1633", ref: "Mark.4.37-38", place: "Stolen in 1990 from the Isabella Stewart Gardner Museum, Boston", file: "Rembrandt Christ in the Storm on the Lake of Galilee.jpg" },
  { id: "moses-tablets", title: "Moses with the Ten Commandments", artist: REMBRANDT, year: "1659", ref: "Exod.32.19", place: "Gemäldegalerie, Berlin", file: "Rembrandt - Moses with the Ten Commandments - Google Art Project.jpg" },
  { id: "jacob-wrestling", title: "Jacob Wrestling with the Angel", artist: REMBRANDT, year: "c. 1659", ref: "Gen.32.24", place: "Gemäldegalerie, Berlin", file: "Rembrandt - Jacob Wrestling with the Angel - Google Art Project.jpg" },
  { id: "simeon-in-the-temple", title: "Simeon's Song of Praise", artist: REMBRANDT, year: "1631", ref: "Luke.2.28-29", place: "Mauritshuis, The Hague", file: "Het loflied van Simeon, Rembrandt van Rijn, 1631, Mauritshuis, The Hague.jpg" },
  { id: "three-crosses", title: "The Three Crosses", artist: REMBRANDT, year: "1653", ref: "Luke.23.33", place: "The Metropolitan Museum of Art, New York", file: "Christ Crucified between the Two Thieves- The Three Crosses MET MM9567.jpg", licence: "CC0 (The Met Open Access)", medium: "etching" },
  { id: "hundred-guilder-print", title: "Christ Healing the Sick (The Hundred Guilder Print)", artist: REMBRANDT, year: "c. 1648", ref: "Matt.19.13-14", place: "The Metropolitan Museum of Art, New York", file: "The Hundred Guilder Print MET DP230429.jpg", licence: "CC0 (The Met Open Access)", medium: "etching" },
  // Caravaggio's followers
  { id: "christ-before-the-high-priest", title: "Christ before the High Priest", artist: "Gerrit van Honthorst", year: "c. 1617", ref: "Matt.26.63", place: "National Gallery, London", file: "Gerard van Honthorst - Christ before the High Priest - WGA11650.jpg" },
  { id: "dream-of-joseph", title: "The Dream of Saint Joseph", artist: "Georges de La Tour", year: "c. 1640", ref: "Matt.1.20", place: "Musée d'Arts, Nantes", file: "Le Songe de saint Joseph de Georges de La Tour - Musée d'Art de Nantes.jpg" },
  // John Martin (1789-1854): the catastrophes, small figures under vast skies
  { id: "martin-deluge", title: "The Deluge", artist: MARTIN, year: "1834", ref: "Gen.7.11-12", place: "Yale Center for British Art, New Haven", file: "John Martin - The Deluge - Google Art Project.jpg" },
  { id: "martin-eve-of-the-deluge", title: "The Eve of the Deluge", artist: MARTIN, year: "1840", ref: "Gen.6.13", place: "Royal Collection, London", file: "John Martin - The Eve of the Deluge - WGA14146.jpg" },
  { id: "martin-assuaging-of-the-waters", title: "The Assuaging of the Waters", artist: MARTIN, year: "1840", ref: "Gen.8.3", place: "Fine Arts Museums of San Francisco", file: "The Assuaging of the Waters by John Martin, 1840.jpg" },
  { id: "martin-sodom-and-gomorrah", title: "The Destruction of Sodom and Gomorrah", artist: MARTIN, year: "1852", ref: "Gen.19.24-25", place: "Laing Art Gallery, Newcastle upon Tyne", file: "John Martin - Sodom and Gomorrah.jpg" },
  { id: "martin-seventh-plague", title: "The Seventh Plague of Egypt", artist: MARTIN, year: "1823", ref: "Exod.9.23", place: "Museum of Fine Arts, Boston", file: "Martin, John - The Seventh Plague - 1823.jpg" },
  { id: "martin-joshua", title: "Joshua Commanding the Sun to Stand Still upon Gibeon", artist: MARTIN, year: "1816", ref: "Josh.10.12-13", place: "National Gallery of Art, Washington", file: "Joshua Commanding the Sun to Stand Still upon Gibeon (1816) John Martin - NGA 2004.64.1.jpg", licence: "CC0 (National Gallery of Art)" },
  { id: "martin-belshazzars-feast", title: "Belshazzar's Feast", artist: MARTIN, year: "1820", ref: "Dan.5.25", place: "Yale Center for British Art, New Haven", file: "John Martin - Belshazzar's Feast - Google Art Project.jpg" },
  { id: "martin-destruction-of-tyre", title: "The Destruction of Tyre", artist: MARTIN, year: "1840", ref: "Ezek.26.3-4", place: "Toledo Museum of Art", file: "John Martin - Destruction of Tyre - Google Art Project.jpg" },
  { id: "martin-great-day-of-his-wrath", title: "The Great Day of His Wrath", artist: MARTIN, year: "1851-53", ref: "Rev.6.16-17", place: "Tate Britain, London", file: "John Martin - The Great Day of His Wrath - Google Art Project.jpg" },
  { id: "martin-last-judgement", title: "The Last Judgement", artist: MARTIN, year: "1853", ref: "Rev.20.12", place: "Tate Britain, London", file: "John Martin - The Last Judgement - Google Art Project.jpg" },
  { id: "martin-plains-of-heaven", title: "The Plains of Heaven", artist: MARTIN, year: "1851-53", ref: "Rev.21.1", place: "Tate Britain, London", file: "John Martin - The Plains of Heaven - Google Art Project.jpg" },
  // Book illustrations by William Hole (1846-1917), Harold Copping (1863-1932),
  // Robert Leinweber (1845-1921), W. H. Margetson (1861-1940) and R. Payton
  // Reid (1859-1945), scanned from print and shared by Rev. Peter Sharpe
  // (publicdomainbibleart.com). Not on Commons, so fetched from his folders by
  // `url`. Each is named by his artist folders or by its signature. One per
  // chapter that had no picture, Hole first, then Copping and Leinweber.
  { id: "hole-ruth-boaz", title: "Ruth in the Field of Boaz", artist: "William Hole", year: "before 1917", ref: "Ruth.2.5", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1PFc7rSy5Fk_zuS4mtGvhHMvuZh61IKrH&export=download", source: SHARPE },
  { id: "hole-samuel-eli", title: "Samuel and Eli", artist: "William Hole", year: "before 1917", ref: "1Sam.3.8", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1Kq4PTx3G9SRAXi-oL1ac4mVLJcWDcLMJ&export=download", source: SHARPE },
  { id: "hole-fleeing-to-a-city-of-refuge", title: "Fleeing to a City of Refuge", artist: "William Hole", year: "before 1917", ref: "Josh.20.3", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1hxYyjztj1XCMJAlyy4NSnCxj_2ZB3lxL&export=download", source: SHARPE },
  { id: "hole-absalom-steals-the-hearts-of-israel", title: "Absalom Steals the Hearts of Israel", artist: "William Hole", year: "before 1917", ref: "2Sam.15.6", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1uxQt5Nr9eG2u8w4vIwtYC5Y8zbna0d7N&export=download", source: SHARPE },
  { id: "hole-samuel-anoints-david", title: "Samuel Anoints David", artist: "William Hole", year: "before 1917", ref: "1Sam.16.13", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1XAGvTJ5U2RxnJoIdU48b5g8ezYmrY1rw&export=download", source: SHARPE },
  { id: "hole-david-s-offering-at-the-threshing-floor", title: "David's Offering at the Threshing Floor", artist: "William Hole", year: "before 1917", ref: "2Sam.24.25", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1mFJsdMH4NNCqUmp7c2-h25GFIY1KBswW&export=download", source: SHARPE },
  { id: "hole-david-dances-before-the-ark", title: "David Dances Before the Ark", artist: "William Hole", year: "before 1917", ref: "2Sam.6.14", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1Gtqn4Xzmm4oOO8Ra_vQHxXJFilOIydkH&export=download", source: SHARPE },
  { id: "hole-david-s-repentance", title: "David's Repentance", artist: "William Hole", year: "before 1917", ref: "Ps.51.1", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1KTsDBjSNx5esrbcgu3nDp9GZnXkoFM8n&export=download", source: SHARPE },
  { id: "hole-david-spares-saul", title: "David Spares Saul", artist: "William Hole", year: "before 1917", ref: "1Sam.26.12", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1tgf2ClrQAEK0kGjlO8v9-7ikL-unZLqJ&export=download", source: SHARPE },
  { id: "hole-david-takes-the-stronghold-of-zion", title: "David Takes the Stronghold of Zion", artist: "William Hole", year: "before 1917", ref: "2Sam.5.7", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1sN1IrxcpQoPJscSQ0v9uhdql_GMFmO44&export=download", source: SHARPE },
  { id: "hole-elijah-meets-ahab-in-naboth-s-vineyard", title: "Elijah Meets Ahab in Naboth's Vineyard", artist: "William Hole", year: "before 1917", ref: "1Kgs.21.20", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1zfVujreoT8Cs0iqZBumAkLucgj8GlJUa&export=download", source: SHARPE },
  { id: "margetson-elisha-and-the-arrow-of-deliverance", title: "Elisha and the Arrow of Deliverance", artist: "W. H. Margetson", year: "before 1940", ref: "2Kgs.13.17", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1rvKIkoKeIrsQbLvZokiyZK1m4EWVq2-Q&export=download", source: SHARPE },
  { id: "hole-the-little-maid-of-naaman-s-wife", title: "The Little Maid of Naaman's Wife", artist: "William Hole", year: "before 1917", ref: "2Kgs.5.3", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1cWhMJtFbbeApX0rjkeBIO4fSS3kwrOjY&export=download", source: SHARPE },
  { id: "hole-elisha-and-the-shunammite-s-son", title: "Elisha and the Shunammite's Son", artist: "William Hole", year: "before 1917", ref: "2Kgs.4.36", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1eB48rqnha7ErxNsGEDQfslpRdeAVJftq&export=download", source: SHARPE },
  { id: "copping-esther-before-the-king", title: "Esther Before the King", artist: "Harold Copping", year: "before 1932", ref: "Esth.5.2", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1tFtQbOSCxf-2dxoaCnjwXBWZokYHpHWX&export=download", source: SHARPE },
  { id: "copping-jeroboam-s-wife-comes-to-ahijah", title: "Jeroboam's Wife Comes to Ahijah", artist: "Harold Copping", year: "before 1932", ref: "1Kgs.14.6", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1_1vFYGISN7LsZk9G2vXLFO2inen85IhY&export=download", source: SHARPE },
  { id: "hole-joseph-sees-benjamin", title: "Joseph Sees Benjamin", artist: "William Hole", year: "before 1917", ref: "Gen.43.29", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=16_kawsVWFIfqLxphhygWwVLu5lv_Smuk&export=download", source: SHARPE },
  { id: "leinweber-joseph-flees-from-potiphar-s-wife", title: "Joseph Flees from Potiphar's Wife", artist: "Robert Leinweber", year: "before 1921", ref: "Gen.39.12", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1EtjLckRAnXSfWoyRzxRiYgDtpnn-4QrE&export=download", source: SHARPE },
  { id: "hole-the-gibeonites-deceive-joshua", title: "The Gibeonites Deceive Joshua", artist: "William Hole", year: "before 1917", ref: "Josh.9.6", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1ZA4jre3MVDu7g6APp1BdNj_qveVv6H4p&export=download", source: SHARPE },
  { id: "copping-the-book-of-the-law-found", title: "The Book of the Law Found", artist: "Harold Copping", year: "before 1932", ref: "2Kgs.22.8", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1KjBZ-JSGcRV14Xt1XfAqVUik7CoXyMZy&export=download", source: SHARPE },
  { id: "hole-moses-at-the-burning-bush", title: "Moses at the Burning Bush", artist: "William Hole", year: "before 1917", ref: "Exod.3.2", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1kyVYKEYFHNmI5t2QV9P6lZqF5avWEqzf&export=download", source: SHARPE },
  { id: "copping-moses-views-the-promised-land", title: "Moses Views the Promised Land", artist: "Harold Copping", year: "before 1932", ref: "Deut.34.1", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=10So_QQRmBBAdKlYoJzmDpB0eXP7YfLDk&export=download", source: SHARPE },
  { id: "hole-making-the-tabernacle", title: "Making the Tabernacle", artist: "William Hole", year: "before 1917", ref: "Exod.36.8", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1dQ4Ebb4obXOViE00ggvCklykDsIF5fPe&export=download", source: SHARPE },
  { id: "hole-moses-and-aaron-before-pharaoh", title: "Moses and Aaron Before Pharaoh", artist: "William Hole", year: "before 1917", ref: "Exod.5.1", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1IO1NSI-ZMZjU6JZl3HZ-oKpCE3p5x9HH&export=download", source: SHARPE },
  { id: "hole-israel-in-bondage-in-egypt", title: "Israel in Bondage in Egypt", artist: "William Hole", year: "before 1917", ref: "Exod.1.14", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1iWsMZSjFlhcm66Jk6NoDIDQn5kIVn0S2&export=download", source: SHARPE },
  { id: "copping-moses-strikes-the-rock", title: "Moses Strikes the Rock", artist: "Harold Copping", year: "before 1932", ref: "Num.20.11", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1jVX3UU5-B2Scz2rXJAZTGq2-tUsY1DU9&export=download", source: SHARPE },
  { id: "leinweber-hannah-brings-samuel-to-eli", title: "Hannah Brings Samuel to Eli", artist: "Robert Leinweber", year: "before 1921", ref: "1Sam.1.25", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1ZMdZD8HqY386ML12rBHCxoSbMDyMZAJW&export=download", source: SHARPE },
  { id: "leinweber-samuel-anoints-saul", title: "Samuel Anoints Saul", artist: "Robert Leinweber", year: "before 1921", ref: "1Sam.10.1", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1k1NTcNjOE-4ugF7TfVDTr_0x0ayfBej1&export=download", source: SHARPE },
  { id: "hole-solomon-s-ships-at-ezion-geber", title: "Solomon's Ships at Ezion-geber", artist: "William Hole", year: "before 1917", ref: "1Kgs.9.26", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1cAF9qGrvsWChtVsnWCxinwD8Vy73s22h&export=download", source: SHARPE },
  { id: "leinweber-the-queen-of-sheba-visits-solomon", title: "The Queen of Sheba Visits Solomon", artist: "Robert Leinweber", year: "before 1921", ref: "1Kgs.10.1", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=11Jtv7pOb6Wq7RysQaQ6mTxQ0dQ5wOhW9&export=download", source: SHARPE },
  { id: "hole-the-dedication-of-the-temple", title: "The Dedication of the Temple", artist: "William Hole", year: "before 1917", ref: "1Kgs.8.22", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1ZMNHsa01fdri5S4aTfuRRKlRiBLHAbDG&export=download", source: SHARPE },
  { id: "leinweber-tobias-and-the-angel", title: "Tobias and the Angel", artist: "Robert Leinweber", year: "before 1921", ref: "Tob.5.4", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1GiDq26uVks7D7-rKmJcyhJ2n62L-usPN&export=download", source: SHARPE },
  { id: "copping-by-the-rivers-of-babylon", title: "By the Rivers of Babylon", artist: "Harold Copping", year: "before 1932", ref: "Ps.137.1", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1yCbB0Y8SOiwD4HeGyZ7BmU2Fa12JVkqI&export=download", source: SHARPE },
  { id: "hole-the-ascension", title: "The Ascension", artist: "William Hole", year: "before 1917", ref: "Acts.1.9", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=14dnxLob8B9sTU7Wy9lVSkBth3uAxhyOI&export=download", source: SHARPE },
  { id: "hole-the-baptism-of-jesus", title: "The Baptism of Jesus", artist: "William Hole", year: "before 1917", ref: "Matt.3.16", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1tTqEte1pAKBjiZkbXqzv34zOMxHbzKsf&export=download", source: SHARPE },
  { id: "hole-the-centurion-of-capernaum", title: "The Centurion of Capernaum", artist: "William Hole", year: "before 1917", ref: "Matt.8.8", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1FDQJEB2oZg7Tcq_XMtoMOXRQnj56aoLX&export=download", source: SHARPE },
  { id: "copping-a-little-child-in-the-midst", title: "A Little Child in the Midst", artist: "Harold Copping", year: "before 1932", ref: "Matt.18.2", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1uUDK2V7i0BCygCVDuf5cdEbrzi8Lakl9&export=download", source: SHARPE },
  { id: "hole-the-healing-of-the-epileptic-boy", title: "The Healing of the Epileptic Boy", artist: "William Hole", year: "before 1917", ref: "Mark.9.20", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=11CAxsnBuaYCBtwgGhXkCpthJ72D6Eda_&export=download", source: SHARPE },
  { id: "hole-the-first-disciples-follow-jesus", title: "The First Disciples Follow Jesus", artist: "William Hole", year: "before 1917", ref: "John.1.37", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1X-svk2pHaKHDzT0w62zsZm2DczLVIGb0&export=download", source: SHARPE },
  { id: "hole-the-healed-demoniac", title: "The Healed Demoniac", artist: "William Hole", year: "before 1917", ref: "Mark.5.15", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1CCGm9d5NnPRfcHVofKyCCmYrQUNF1NXm&export=download", source: SHARPE },
  { id: "leinweber-jesus-looks-over-jerusalem", title: "Jesus Looks Over Jerusalem", artist: "Robert Leinweber", year: "before 1921", ref: "Mark.11.11", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=17Kop2ULTQPpapBNcw6yb9346m0xoJyMt&export=download", source: SHARPE },
  { id: "copping-jesus-in-the-wilderness", title: "Jesus in the Wilderness", artist: "Harold Copping", year: "before 1932", ref: "Matt.4.1", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1vAlDIOl31Yf3aEU2c4Aok32c4XWtDLsA&export=download", source: SHARPE },
  { id: "hole-zacchaeus", title: "Zacchaeus", artist: "William Hole", year: "before 1917", ref: "Luke.19.5", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1MM5XjPYL7vjZwC4IfBP-XRFePUY3nqBO&export=download", source: SHARPE },
  { id: "reid-lord-teach-us-to-pray", title: "Lord, Teach Us to Pray", artist: "R. Payton Reid", year: "before 1945", ref: "Luke.11.1", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1Lfn-jySxSgouk35DXJLwn8IJ7dDxwa65&export=download", source: SHARPE },
  { id: "leinweber-mary-anoints-jesus-at-bethany", title: "Mary Anoints Jesus at Bethany", artist: "Robert Leinweber", year: "before 1921", ref: "John.12.3", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1FmFnjJzjhI_84PF2Lci3r5iUAymhgnoA&export=download", source: SHARPE },
  { id: "hole-nicodemus-comes-by-night", title: "Nicodemus Comes by Night", artist: "William Hole", year: "before 1917", ref: "John.3.2", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=19C0cQ2bhBSu6NKizeNYY6fRlxnA_9OQe&export=download", source: SHARPE },
  { id: "copping-the-barren-fig-tree", title: "The Barren Fig Tree", artist: "Harold Copping", year: "before 1932", ref: "Luke.13.6", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1MiteHv2VwSbLI4QnCAMGQwrb7zpHzwKF&export=download", source: SHARPE },
  { id: "hole-the-pool-of-bethesda", title: "The Pool of Bethesda", artist: "William Hole", year: "before 1917", ref: "John.5.8", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1X5CEejQ5lTaO8yaufGxROa0AWmGkUBlQ&export=download", source: SHARPE },
  { id: "hole-the-widow-of-nain", title: "The Widow of Nain", artist: "William Hole", year: "before 1917", ref: "Luke.7.14", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1E-vVqLfrVBbj031gRcsaVFnOEXf48jMV&export=download", source: SHARPE },
  { id: "hole-the-grateful-leper", title: "The Grateful Leper", artist: "William Hole", year: "before 1917", ref: "Luke.17.15", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1YXPQDy4Bfz4OgKYMbF_Rb6afCOhDQGq6&export=download", source: SHARPE },
  { id: "hole-jesus-washes-the-disciples-feet", title: "Jesus Washes the Disciples' Feet", artist: "William Hole", year: "before 1917", ref: "John.13.5", place: "Book illustration", medium: "watercolour", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1QkND4uXKdroBAEsdblFeFuPxcH__b-dj&export=download", source: SHARPE },
  { id: "copping-paul-before-agrippa", title: "Paul Before Agrippa", artist: "Harold Copping", year: "before 1932", ref: "Acts.26.28", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1DlxB3ScPwmravgj9Y7TkD49aMyXEUvFz&export=download", source: SHARPE },
  { id: "copping-paul-in-prayer", title: "Paul in Prayer", artist: "Harold Copping", year: "before 1932", ref: "Eph.3.14", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1z5TJ8gBcyRTMgQRyXILVv1KpEH5RCdqZ&export=download", source: SHARPE },
  { id: "copping-lydia-of-thyatira", title: "Lydia of Thyatira", artist: "Harold Copping", year: "before 1932", ref: "Acts.16.14", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=15YJio71-iOmxH-plUiNzn9W3zk9UlduZ&export=download", source: SHARPE },
  { id: "copping-paul-and-barnabas-at-lystra", title: "Paul and Barnabas at Lystra", artist: "Harold Copping", year: "before 1932", ref: "Acts.14.11", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1aAyBj3UcK3kAuBufZrpSbiIFkPHUV0dz&export=download", source: SHARPE },
  { id: "copping-paul-on-malta", title: "Paul on Malta", artist: "Harold Copping", year: "before 1932", ref: "Acts.28.3", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1mBqfZH1SA8fh9tcRzlLE1DhwxfUVEMHH&export=download", source: SHARPE },
  { id: "copping-paul-with-priscilla-and-aquila", title: "Paul with Priscilla and Aquila", artist: "Harold Copping", year: "before 1932", ref: "Acts.18.3", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=1KLIG-86g1eZ3gRUc65NDOJPb0TY32YaR&export=download", source: SHARPE },
  { id: "copping-timothy-taught-by-lois-and-eunice", title: "Timothy Taught by Lois and Eunice", artist: "Harold Copping", year: "before 1932", ref: "2Tim.1.5", place: "Book illustration", medium: "illustration", licence: "Public domain", url: "https://drive.usercontent.google.com/download?id=11R_oFNUBwgBGl53wRBR3sf2tVNwRNTU8&export=download", source: SHARPE },
];

const WIDTH = 2000; // long side of the shown painting: a 2x hero up to 1000 css px tall
const THUMB = 520;

/** "Matt.26.69-70" -> { book, chapter, verse, verseEnd } */
function parseRef(s) {
  if (!s) return null;
  const m = /^([1-4]?[A-Za-z]+)\.(\d+)\.(\d+)(?:-(\d+))?$/.exec(s);
  if (!m) throw new Error(`bad ref ${s}`);
  return { book: m[1], chapter: +m[2], verse: +m[3], ...(m[4] ? { verseEnd: +m[4] } : {}) };
}

async function info(file) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(`File:${file}`)}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=2400&format=json&formatversion=2`;
  const page = (await (await fetchRetry(url, { headers: UA })).json()).query.pages[0];
  if (page.missing || !page.imageinfo) throw new Error(`missing on Commons: ${file}`);
  const ii = page.imageinfo[0];
  const meta = ii.extmetadata ?? {};
  return {
    url: ii.thumburl ?? ii.url,
    page: ii.descriptionurl,
    licence: meta.LicenseShortName?.value ?? "Public domain",
  };
}

async function download(p) {
  const img = join(SRC, `${p.id}.img`);
  const metaFile = join(SRC, `${p.id}.json`);
  if (existsSync(img) && existsSync(metaFile)) return JSON.parse(readFileSync(metaFile, "utf8"));
  // A work not on Commons names its own file (`url`) and the page it came from.
  const i = p.url ? { url: p.url, page: p.source, licence: p.licence } : await info(p.file);
  console.log(`  fetch ${p.id}`);
  const res = await fetchRetry(i.url, { headers: UA });
  if (!res.ok) throw new Error(`${p.id}: HTTP ${res.status}`);
  writeFileSync(img, Buffer.from(await res.arrayBuffer()));
  writeFileSync(metaFile, JSON.stringify(i));
  return i;
}

/**
 * What the picture is made of, measured on a small copy: whether it is in
 * colour (an etching is not, however yellow its paper), how dark it is, and
 * where its light falls (the centroid of its brightest tenth), which becomes
 * the focus of every crop and the place the reveal begins.
 */
async function measure(buf, medium) {
  const { data, info } = await sharp(buf).resize({ width: 160, height: 160, fit: "inside" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = info.width * info.height;
  const lum = new Float32Array(n);
  let chroma = 0;
  for (let i = 0; i < n; i++) {
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    chroma += Math.max(r, g, b) - Math.min(r, g, b);
  }
  // Old paper is warm, not coloured: a print's chroma is one even tint, a
  // painting's runs from its neutral ground up to its reds and blues.
  const spread = Array.from({ length: n }, (_, i) => Math.max(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]) - Math.min(data[i * 3], data[i * 3 + 1], data[i * 3 + 2])).sort((a, b) => a - b);
  const colour = spread[Math.floor(n * 0.98)] - spread[n >> 1] > 25;
  const sorted = Float32Array.from(lum).sort();
  const cut = sorted[Math.floor(n * 0.9)];
  let sx = 0, sy = 0, c = 0;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (lum[y * info.width + x] >= cut) {
        sx += x;
        sy += y;
        c++;
      }
  const mean = lum.reduce((a, b) => a + b, 0) / n;
  const dark = lum.reduce((k, v) => k + (v < 40 ? 1 : 0), 0) / n;
  return {
    colour: colour && medium !== "etching",
    chroma: Math.round(chroma / n),
    key: Math.round(mean),
    dark: Math.round(dark * 100) / 100,
    lightX: Math.round((sx / c / info.width) * 100),
    lightY: Math.round((sy / c / info.height) * 100),
  };
}

async function main() {
  const processOnly = process.argv.includes("--process");
  mkdirSync(SRC, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  const out = [];
  const credits = [];
  for (const p of PAINTINGS) {
    let src;
    try {
      src = processOnly ? JSON.parse(readFileSync(join(SRC, `${p.id}.json`), "utf8")) : await download(p);
    } catch (e) {
      console.log(`  skip ${p.id}: ${e.message}`);
      continue;
    }
    const buf = readFileSync(join(SRC, `${p.id}.img`));
    const m = await measure(buf, p.medium);
    // Keep the painting as painted: sRGB, resized, nothing else. An etching
    // keeps its paper too; only its colour channels go, so the theme can tint it.
    const base = () => sharp(buf).rotate().toColourspace("srgb");
    const shown = await (m.colour ? base() : base().grayscale())
      .resize({ width: WIDTH, height: WIDTH, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: "4:4:4" })
      .toBuffer({ resolveWithObject: true });
    const file = `${p.id}.jpg`;
    writeFileSync(join(OUT, file), shown.data);
    const thumb = await (m.colour ? base() : base().grayscale())
      .resize({ width: THUMB, height: THUMB, fit: "inside" })
      .jpeg({ quality: 78, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });
    const thumbFile = `${p.id}-thumb.jpg`;
    writeFileSync(join(OUT, thumbFile), thumb.data);
    const licence = p.licence ?? `${src.licence} (PD-Art)`;
    out.push({
      id: p.id,
      title: p.title,
      artist: p.artist,
      year: p.year,
      ref: parseRef(p.ref),
      ...(p.about ? { about: p.about } : {}),
      medium: p.medium ?? "oil on canvas",
      place: p.place,
      colour: m.colour,
      key: m.key,
      dark: m.dark,
      focusX: m.lightX,
      focusY: m.lightY,
      source: src.page,
      licence,
      full: { file, width: shown.info.width, height: shown.info.height },
      thumb: { file: thumbFile, width: thumb.info.width, height: thumb.info.height },
    });
    credits.push(`| ${p.title} | ${p.artist}, ${p.year} | ${p.ref ?? "-"} | ${p.place} | ${licence} | [${p.url ? new URL(src.page).hostname : "Commons"}](${src.page}) |`);
    console.log(`  ${p.id} ${m.colour ? "colour" : "mono"} key ${m.key} light ${m.lightX},${m.lightY} ${shown.info.width}x${shown.info.height}`);
  }
  writeFileSync(join(OUT, "paintings.json"), JSON.stringify(out));
  writeFileSync(
    join(ROOT, "docs", "painting-credits.md"),
    `# Painting credits\n\nOil paintings and etchings by Caravaggio, Rembrandt and their followers, John Martin's canvases and William Hole's\nbook illustrations, all long in the public domain.\n` +
      `Images from Wikimedia Commons (PD-Art: a faithful photograph of a 2D public-domain work is public domain in the US),\n` +
      `or the museum's own CC0 release where it made one. Several hang in Italian state museums, whose Cultural Heritage Code\n` +
      `restricts commercial reproduction there; check before selling a build.\n` +
      `Generated by \`scripts/art/paintings.mjs\`; do not edit by hand.\n\n` +
      `| Painting | Artist | Passage | Where it hangs | Licence | Source |\n|---|---|---|---|---|---|\n${credits.join("\n")}\n`,
  );
  console.log(`  ${out.length} paintings`);
}

await main();
