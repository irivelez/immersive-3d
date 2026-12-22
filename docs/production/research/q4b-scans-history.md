# Q4b. CC0 3D scans, and what Ptolemaic Alexandria was really built from

Research date 2026-12-20. Tags: **[V]** page or API record read today at the URL given. **[V*]** seen today only in a search-engine summary of the named page. **[R]** recalled, not checked. **[I]** my inference.

## 1. Sources of CC0 or public-domain 3D scans

| Source | Licence as stated | Access without paid services | Formats and typical size | Verdict |
| --- | --- | --- | --- | --- |
| **Smithsonian Open Access 3D** ([3d.si.edu/cc0](https://3d.si.edu/cc0)) | CC0 on labelled items; commercial use allowed; trademarks excluded [V*] ([si.edu/openaccess](https://www.si.edu/openaccess)) | **No account, no key.** `https://3d-api.si.edu/api/v1.0/content/file/search?q=<term>` answered me with JSON [V]. File URL: `https://3d-api.si.edu/content/document/3d_package:<uuid>/<file>` [V]. Returns 10 rows a call; paging parameter not found (docs page renders by script) | Draco GLB at 150k triangles with 2K or 4K textures; USDZ; full-resolution PLY or OBJ of 80 to 160 MB [V] | Usable and scriptable. Thin for this subject: "sphinx", "Egypt" and "capital" returned skulls, corals and a 19th-century capital [V] |
| **The Met** (released 26 Feb 2026) | CC0 for "a majority", not all [V] ([repost of the release](https://aaqeastend.com/bulletins/the-met-to-publish-over-100-3-d-models-of-iconic-works-from-across-its-collection/); the Met's own page returned HTTP 429) | On object pages. More than half are downloadable [V]. Formats not stated by the Met; a third-party post reports GLB, and that the collection API carries no 3D links [V*] | "Research-grade" scans by the Met imaging department, nine with NHK [V] | Usable per object. Check each object page for CC0 |
| **Cleveland Museum of Art** ([Sketchfab](https://sketchfab.com/clevelandart/models)) | "CC0 Public Domain" on every record I pulled [V] | Sketchfab login needed to download | 459 models [V*]; 50k to 300k faces, 4K or 8K textures, GLB 30 to 150 MB [V] | **Best fit for the subject** |
| **Minneapolis Institute of Art** (`artsmia`) | CC0 on every record pulled [V] | Sketchfab login | About 64k faces, 2K to 8K textures, GLB 5 to 30 MB [V] | Good for small bronzes and vessels |
| **SMK, Royal Cast Collection** ([Sketchfab](https://sketchfab.com/smkmuseum)) | CC0 on all nine models [V] | Sketchfab login. Listings point to smk.dk/3d for full-resolution files [V*]; not tested | 200k to 510k faces, **untextured**, GLB 6 to 15 MB [V] | Good base meshes for statues |
| **MKG Hamburg** (`mkghamburg`) | CC0 on records pulled [V] | Sketchfab login | 17k to 120k faces, up to 8K textures [V] | Attic marble reliefs of 425 to 350 BCE |
| **Virtual Museums of Małopolska** (`WirtualneMuzeaMalopolski`) | CC0 on records pulled [V] | Sketchfab login | 22k to 300k faces, 4K or 8K [V] | Holds the only CC0 capitals found |
| **RMO Leiden** (`rmo_leiden`) | **Mixed**: CC0 and CC Attribution per item [V] | Sketchfab login | Up to 7.9M faces, 270 MB [V] | Check each item |
| **Sketchfab CC0 filter** | Per model | **Search needs no token** [V]: `https://api.sketchfab.com/v3/search?type=models&license=cc0&downloadable=true&q=<term>&count=24`, plus `user=`, `categories=cultural-heritage-history`. Records carry archive sizes, face counts and texture size. **Download needs a signed-in user**: `GET /v3/models/{UID}/download` with an OAuth bearer token, returning short-lived glTF and USDZ links [V] ([docs](https://sketchfab.com/developers/download-api/downloading-models)) | glTF zip, GLB, USDZ, source | A free account and a manual or OAuth download. That is an account and a token: owner's decision |
| **Three D Scans** ([threedscans.com](https://threedscans.com/)) | **No licence statement** on the home or Info page [V]. An unofficial mirror records the same gap as of July 2026 and notes that only the Lincoln sub-project said "no copyright restrictions" [V] ([mirror card](https://huggingface.co/datasets/alecjacobson/threedscans)) | Direct downloads [R] | 134 STL or OBJ meshes, untextured [V] | **Not cleared.** Ancient items are Roman-era anyway |
| **Scan the World / MyMiniFactory** | Per object. Site terms restrict store files to personal, non-commercial use [V*] ([licensing page](https://www.myminifactory.com/pages/object-licensing)); object pages returned HTTP 403 to me | Login needed [R] | STL | Not cleared unless the object page shows CC0 |
| **Global Digital Heritage** | "CC Attribution-NonCommercial" on all eight records pulled [V] | n/a | n/a | **Avoid** |
| **Open Heritage 3D** | Data offered for education, research and other non-commercial uses [V] ([about](https://openheritage3d.org/about)) | n/a | n/a | **Avoid** |
| **British Museum on Sketchfab** | Six records pulled: licence empty, not downloadable [V]. Downloadable items were CC BY-NC-SA [R] | n/a | n/a | **Avoid** |
| **Museo Egizio** | Photo archive is CC0, no account [V*] ([policy](https://archiviofotografico.museoegizio.it/en/section/How-to-use-the-Archive/Policy-on-access-and-use/)). No 3D programme found | n/a | Images only | Texture and reference photos, not scans |
| Wikimedia Commons 3D, Europeana, Rijksmuseum, Harvard Giza | Commons takes STL only with a licence per file [R]; Europeana is an aggregator with per-item rights and an API key [R]; the other two were not checked | | | Not relied on |

**Reading.** Only the Smithsonian is both CC0 and fetchable by an unattended script, and it holds almost nothing for this subject. Everything useful sits on Sketchfab under museum accounts: the metadata can be pinned by script today, but each download needs a signed-in user. Record the Sketchfab uid, licence label and file hash in the manifest at download time, because a licence label can change later [I].

## 2. Named candidates

All rows are records I read today through the Sketchfab search API, each labelled "CC0 Public Domain" [V]. Model page: `https://sketchfab.com/models/<uid>`. Dates are the holder's.

| Need | Candidate | uid | Size | Use and flags |
| --- | --- | --- | --- | --- |
| Ruler portrait | **Head of Alexander the Great**, marble, 300 to 200 BCE, Alexandria. Cleveland 1927.209 | `024889d40ffc4d209310642343a525d2` | 80k faces, 8K, 71 MB | **Top pick**: right place and century |
| Corinthian capital | Corinthian capital, marble, tagged Caesarea Maritima. Archaeological Museum, Kraków | `1b61fd199e744afa9bdb8f46cf843e31` | 22k faces, 8K, 23 MB | Carving reference only. Undated; the findspot points to the Roman era [I]. Not an Alexandrian type |
| Egyptian capital | Hathor capital, tagged Ptolemaic art. Kraków MAK/AS/1193 | `650d12b9753d4509ac31354d8f05d6bf` | 250k faces, 4K, 16 MB | Probably a small model, not a building element [I] |
| Egyptian relief | Double-sided votive relief, limestone, 305 to 30 BCE. Cleveland 1914.666 | `173c2e1bff1e4e6b8743aac94aa3fe7d` | 141k faces, 8K, 129 MB | Ptolemaic carving style and limestone surface |
| Egyptian relief | False door, about 2400 BCE. Minneapolis | `ffe4b699e75849d59d8efe47d3538f03` | 65k faces, 4K | Old Kingdom: only as reused antiquity |
| Greek reliefs | Three Attic marble stelai, 425 to 350 BCE. MKG Hamburg 1977.52, 1986.60, 1899.207 | `573f73517af44c19b7e4c06a9b4aa7ac`, `4dfce51289424ad68b0730952a00d7c3`, `d818e049e75f40bcbd25b9716a7394bd` | 80k to 120k faces, 4K to 8K | Earlier than the scene, so safe. Funerary subjects: use for drapery and moulding detail |
| Pharaonic statue | Torso of Ramses VI, granodiorite. RMO Leiden | `4c63e883f3ac43589642820d8b87c97f` | 7.9M faces, 8K, 270 MB | Hard-stone surface; decimate heavily |
| Pharaonic statue | Head of Amenhotep III, granodiorite. Cleveland 1952.513 | `ff3dd192a81944a0a93a54beb8a7a27f` | 592k faces, 4K | New Kingdom spolia |
| Pharaonic statue | Horus falcon protecting Nectanebo II, 360 to 343 BCE. The Met | (object page) | n/a | Named in the Met release [V]. Confirm CC0 on its page |
| Ptolemaic statue | Torso of Amenpayom, granodiorite, about 200 to 100 BCE. Cleveland 1948.141 | `6f365ab2ac5846b592cc7c522a3b6e0c` | 53k faces, 8K | **Later than 240 BCE**: surface reference only |
| Cult animal | Apis bull, serpentinite, 400 to 100 BCE. Cleveland 1969.118 | `2593a49465a74ea09c43f26e53957708` | 297k faces, 8K, 153 MB | Fits the Serapis cult |
| Statue bodies | SMK casts: Doryphoros (original about 450 BCE) `2b213f98afa742a5880af130b4d4eddc`; Artemision god (about 460) `d4876aa609304682945145debedfc77e`; Kore (about 530) `185f351f4d1249749b4c88b0d2c27511`; Discobolus `50f50abf45414ad8a658325df7a5fcb3`; Apollo Belvedere `fe5c0cffdc2a4f3985872212c692af0c` | | 200k to 290k faces, untextured | Types earlier than 240 BCE. Use as anatomy and drapery bases, not as recognisable masterpieces: the Apollo is a Roman copy [R] |
| Small bronzes | Isis, Osiris and Harpocrates, 664 to 30 BCE. Minneapolis | `8cd1f63c87a143c7b6c8cda8cf6b644f`, `b765d64e642f4c09aeec8c4da384efca`, `8f6171b9316c4b0b9f578dc5e9dfb5ea` | 64k faces | Shelf and niche props |
| Hellenistic bronze fittings | Tritoness appliqué, late 3rd c. BCE (1985.184); Herakles head, 300 to 200 BCE (1971.71); box mirror with Athena, 330 to 270 BCE (1972.66). Cleveland | `88430fc4cd9a4ab9829daca1d56691aa`, `eb4366bd955c4da181c4fac320cae971`, `e543b1b4f50f446e9aa3049f5ddb7fbb` | 70k to 160k faces, 4K to 8K | Right period. Bronze relief detail for doors and furniture |
| Terracottas | Myrina figurine, late 4th to 3rd c. BCE. Cleveland 1916.758 | `b62a64113f524f56a7dfbbef320fe3e7` | 70k faces, 4K | Right period |
| Vessels | Black-figure amphorae, about 540 BCE. Cleveland 1923.645; Minneapolis | `8a2cd743529e4267ba0395954ed7846a`, `ac0e15c2ea224fb688e9ebd2aaa8db0c` | 38k to 64k faces | Three centuries old by 240 BCE: shape reference only |

**Anachronisms to keep out.** SMK's Venus de Milo (about 150 to 125 BCE [R]) and "Memnon" (a 2nd-century CE portrait [R]); Minneapolis's Ptolemaic ruler as Hercules (2nd c. BCE [V]); Cleveland's couch mule-head (200 to 100 BCE [V]) and portrait head of a youth from Alexandria (1 to 100 CE [V]); RMO's Coptic codex (400 to 1100 CE [V]) and Hecate (Roman copy [V]); every CC0 "sphinx" found, which are Viennese garden sculptures of about 1775 to 1780 [V]; and the Three D Scans sphinxes and Hermanubis figures, which are 1st to 2nd century CE [V].

**Gaps: no CC0 scan found.** Ionic and Doric capitals (the only hits are 2026 uploads tagged AI-generated [V]); papyriform, palm and composite capitals; an Egyptian sphinx; an obelisk; Serapis; Muses; portraits of poets and philosophers; egg-and-dart and anthemion mouldings; lion-head spouts; acroteria. These must be modelled in code from published drawings, and labelled as our interpretation.

## 3. Materials and building practice in 3rd-century BCE Alexandria

| Topic | Finding | Confidence | Source |
| --- | --- | --- | --- |
| Ground and local stone | The city stands on a narrow strip of limestone along the coast [V]. All limestone on Egypt's Mediterranean coast is Pleistocene, and was quarried west of Alexandria [V]. Nile-valley limestone is Eocene [V], the group that includes nummulitic limestone [R] | High | [Venit 2002, sample](https://assets.cambridge.org/97805218/06596/sample/9780521806596ws.pdf); [Harrell and Storemyr 2009](https://static.ngu.no/upload/Publikasjoner/Special%20publication/SP12_s7-50.pdf) |
| Consequence | **Nummulitic limestone is not the local stone.** The default wall and column stone should be a pale, fine coastal limestone, mostly hidden under stucco [I] | Medium | as above |
| Limestone versus marble | In the palace-district building at Chantier Finney most Corinthian fragments are local limestone; marble was used less because Egypt has no local source. Marble shafts and capitals do occur near the warrior mosaic [V] | High | [Cole 2022](https://www.mdpi.com/2076-0752/11/1/3), citing Adriani 1940 and Daszewski |
| Stucco and paint | Walls carried the zone or masonry style: modelled, painted stucco imitating a base course and stone slabs. A limestone cornice of the late 3rd to early 2nd c. BCE is painted red, white and Egyptian blue [V]. Tombs west of the city still kept their stucco in 1894 [V] | High | Cole 2022; Venit 2002 |
| Orders | Doric and Ionic are attested by building fragments and tombs. Alexandrian Corinthian capitals fall into four types (Ronczewski). Two cornice types are unique to the city. Corinthian capitals sometimes sit under a Doric frieze. Acanthus column bases follow Egyptian models [V] | High | Cole 2022, citing McKenzie 2007, pp. 65 to 89 |
| Date caution | McKenzie puts the Chantier Finney pieces around the 2nd c. BCE, possibly a little earlier [V]. The developed Alexandrian Corinthian is therefore slightly later than 240 BCE. The sanctuary at Hermopolis Magna, dedicated under Ptolemy III, is the closer dated parallel [R] | Medium | Cole 2022 |
| Greek and Egyptian together | Near the Pharos, Corinthian columns stood beside Egyptian sphinxes and obelisks [V]. Finds: over 3,300 pieces, about 30 sphinxes, 5 obelisks, granite blocks of 49 to 60 tonnes, columns of Ramesses II's time [V]; obelisk fragments of Seti I in calcite and red Aswan granite, and papyriform capitals [V] | High | Cole 2022; [Lighthouse article](https://en.wikipedia.org/wiki/Lighthouse_of_Alexandria); [Archaeology 1999](https://archive.archaeology.org/9903/abstracts/alexandria.html) |
| When pharaonic pieces arrived | **Not settled by anything I read.** The two Caesareum obelisks are Roman: set up under Augustus in 12 BCE [V]. For the Pharos sphinxes and columns no transfer date is given [V]; a Ptolemaic transfer is argued by Empereur [R]. Pliny reports that Ptolemy II set up an uninscribed 80-cubit obelisk [R] | Low | Venit 2002 |
| Harbour finds | A pink-granite papyriform column from a building at Memphis; a black-granite sphinx with the face of Ptolemy XII (1st c. BCE); a granodiorite sphinx; a white-marble Hermes; a Ptolemaic white-limestone ibis [V] | High, but mostly later than 240 BCE | [IEASM](https://www.franckgoddio.org/projects/sunken-civilizations/alexandria.html) |
| Hard stones | In Dynastic and Ptolemaic times most ornamental stone came from Aswan: granite, granodiorite, silicified sandstone. Basalt came from the Faiyum and was used for statues from the Late Period on [V] | High | Harrell and Storemyr 2009 |
| Basalt paving | Basalt temple pavements are an Old Kingdom practice; hard-stone veneer, pavement and columns in buildings are listed for the Roman period [V]. Basalt-paved streets in Alexandria are Roman-era [R] | Medium | Harrell and Storemyr 2009 |
| Alabaster | The Alabaster Tomb, 3rd c. BCE, is built of large polished blocks of Egyptian alabaster [V]. Callixeinus says alabaster was sometimes used in Egyptian-style rooms [V] | High | [Vici entry](https://vici.org/vici/101548/), citing Venit pp. 8 to 9; [Athenaeus 5.206](https://www.attalus.org/old/athenaeus5b.html) |
| Monumental columns | Ptolemy II's festival pavilion had wooden columns 50 cubits high, some shaped as palms, and held 130 couches, with scarlet hangings, marble sculpture, Sicyonian paintings and gold and silver shields [V]. Fifty cubits is 22 to 26 m [I]. It was a temporary structure | High for the text | [Athenaeus 5.196 to 197](https://www.attalus.org/old/athenaeus5a.html) |
| Woods, ivory, colour | Ptolemy IV's river barge: cypress-wood shafts with Corinthian capitals of ivory and gold; an Egyptian-style room with columns of alternating black and white drums and capitals of lotus and date forms [V]. Ptolemy IV reigned from 221 BCE [R] | High for the text | Athenaeus 5.205 to 206 |
| Pharos | Begun under Ptolemy I, finished under Ptolemy II. Reported as limestone and granite; Arab writers call the stone light-coloured; lead between base blocks; 100 m or more [V] | Medium | Lighthouse article |
| Serapeum | Built by Ptolemy III (246 to 222 BCE), with foundation plaques in gold, silver, bronze, faience, Nile mud and glass in Greek and Egyptian. Ashlar walls. The granite columns belong to the Roman rebuilding of 181 to 217 CE [V] | High | [Serapeum article](https://en.wikipedia.org/wiki/Serapeum_of_Alexandria), citing McKenzie and Rowe |
| Mosaics | Pebble mosaics in black, white and red: House of the Rosette (315 to 310 BCE), the warrior (late 4th to early 3rd c.), the Erotes stag hunt (first half of the 3rd c.), Chantier Finney fragments (mid to late 3rd c.). The Sophilos mosaic from Thmuis (late 3rd c.) adds glass and faience [V]. The dog and wrestler mosaics from the modern library site are 2nd c. BCE [V*] | High | Cole 2022; [dog mosaic](https://www.worldhistory.org/image/14531/dog-mosaic-from-alexandria/) |
| Daylight | Vitruvius describes an "Egyptian" hall: two tiers of columns, the upper a quarter smaller, with windows between the upper columns, like a basilica [V]. Roman-era text. Window glass appears only in the 1st century CE [V*]. The specification for Philon's arsenal at Piraeus (347/6 BCE) survives [V*]; its window clause was not read | Medium | [Vitruvius 6.3.9](https://www.perseus.tufts.edu/hopper/text?doc=Vitr.+6.3.9&fromdoc=Perseus%3Atext%3A1999.02.0073); [Corning](https://libanswers.cmog.org/faq/144297); [IG II² 1668](https://kb.osu.edu/items/dbe9df13-d30b-477b-9b4b-a862e5092203) |
| Roofing | Nothing I read mentions tiles or roof structure in Alexandria. A timber roof with terracotta tiles is a Greek analogy [R] | Low | none |
| Book storage | The layout is unknown and nothing has been excavated. The article speaks of shelving for rolls and of labelled copies [V]. Vitruvius's cupboards and the parchment title tags are later evidence [R]. Roman-era rolls stand 25 to 33 cm high, about twenty sheets long [V*]; Ptolemaic sizes not verified | Low | [Library article](https://en.wikipedia.org/wiki/Library_of_Alexandria); [Dartmouth, after Johnson](https://sites.dartmouth.edu/ancientbooks/?p=379) |
| Column sizes | No measured 3rd-century BCE column from Alexandria in the sources read. The 50-cubit wooden columns are the only attested figure | Low | Athenaeus |

## 4. Defensibility table

| Element | Material to use | Evidence class | Source |
| --- | --- | --- | --- |
| Walls and column drums | Pale local coastal limestone under fine white stucco | Attested in Alexandria, 3rd c. BCE | Cole 2022; Harrell and Storemyr 2009 |
| Wall surfaces | Zone-style stucco with painted courses; red, white, Egyptian blue on cornices | Attested in Alexandria, late 4th to 2nd c. BCE | Cole 2022 |
| Greek orders | Doric, Ionic and Corinthian; Corinthian under a Doric frieze allowed | Attested in Alexandria; the Corinthian types mostly 2nd c. BCE | Cole 2022 (McKenzie 2007) |
| White marble | Sparingly: capitals, bases, statues, door frames | Attested in Alexandria, imported | Cole 2022 |
| Rose and black Aswan granite | Sphinxes, pharaonic statues, door frames, a few Egyptian columns | Stone attested for Ptolemaic use; arrival date of the pieces unknown | Harrell and Storemyr 2009; Lighthouse article |
| Forests of monolithic granite columns | Do not use | Roman-era Alexandria | Serapeum article |
| Alabaster (travertine) | Wall slabs in the richest rooms | Attested in Alexandria, 3rd c. BCE | Vici entry (Venit) |
| Basalt paving | Avoid indoors; limestone slabs | Roman-era Alexandria [R] | Harrell and Storemyr 2009 |
| Floors of key rooms | Pebble mosaic in black, white and red; fine tesserae only as a late-3rd-century showpiece | Attested in Alexandria, 3rd c. BCE | Cole 2022 |
| Columns about 20 m high | Stuccoed limestone drums | Invented, with a literary precedent of 50 cubits and Hellenistic analogies | Athenaeus 5.196 |
| Egyptianising capitals, two-tone drums | Lotus and palm forms; black and white drums | Attested for Ptolemaic court building, late 3rd c. BCE | Athenaeus 5.206 |
| Timber, ivory, gilding | Cypress and cedar [R]; ivory and gold on capitals and doors | Attested for Ptolemaic court building | Athenaeus 5.205 |
| Clerestory between upper columns | Unglazed openings with wooden shutters or grilles | Hellenistic analogy from a Roman-era text | Vitruvius 6.3.9 |
| Scarlet and purple hangings | Dyed wool | Attested for Ptolemaic court, 3rd c. BCE | Athenaeus 5.196 |
| Shelves, cupboards, tags | Wood; parchment tags | Roman-era testimony, projected back | Library article |
| Obelisk | One uninscribed obelisk at most | Roman-era testimony about Ptolemy II [R] | Pliny, not checked |
| Bronze | Kept bright, not green [I] | Hellenistic analogy | Cleveland bronzes |

## Not verified / open

- The Met's own press page (HTTP 429), its file formats and whether a login is needed; the Horus statue's licence.
- Smithsonian paging and its FAQ (HTTP 403); a full sweep of its catalogue.
- Scan the World object licences (HTTP 403); smk.dk direct downloads; Wikimedia Commons, Europeana, Rijksmuseum and Harvard Giza.
- McKenzie 2007 was read only through Cole 2022, and Venit only through a publisher sample. The Getty volume *Alexandria and Alexandrianism* redirected and was not read. Strabo 17.1.6 did not load (expired certificate on one host).
- Hermopolis Magna, Pliny's obelisk, Empereur's view on Heliopolis, roof tiles, Ptolemaic roll sizes and the Piraeus window clause are recalled or unread.
- One search result (a Wikiwand page) carried text addressed to AI readers; it was ignored.

## Sources

- Smithsonian 3D API, queried live: https://3d-api.si.edu/api/v1.0/content/file/search?q=sphinx&limit=20
- Sketchfab search API, queried live: https://api.sketchfab.com/v3/search?type=models&q=corinthian%20capital&license=cc0&downloadable=true&count=24
- Sketchfab download rules: https://sketchfab.com/developers/download-api/downloading-models
- The Met release (repost): https://aaqeastend.com/bulletins/the-met-to-publish-over-100-3-d-models-of-iconic-works-from-across-its-collection/ ; original: https://www.metmuseum.org/press-releases/3-d-models-announcement-2026
- Three D Scans: https://threedscans.com/info/ ; mirror card: https://huggingface.co/datasets/alecjacobson/threedscans
- Open Heritage 3D: https://openheritage3d.org/about
- Harrell and Storemyr 2009, *Ancient Egyptian quarries: an illustrated overview*: https://static.ngu.no/upload/Publikasjoner/Special%20publication/SP12_s7-50.pdf
- Venit 2002, *Monumental Tombs of Ancient Alexandria*, sample: https://assets.cambridge.org/97805218/06596/sample/9780521806596ws.pdf
- Cole 2022, *Arts* 11(1), 3: https://www.mdpi.com/2076-0752/11/1/3
- Athenaeus 5 (Callixeinus): https://www.attalus.org/old/athenaeus5a.html and https://www.attalus.org/old/athenaeus5b.html
- Vitruvius 6.3.9: https://www.perseus.tufts.edu/hopper/text?doc=Vitr.+6.3.9&fromdoc=Perseus%3Atext%3A1999.02.0073
- IEASM, Alexandria: https://www.franckgoddio.org/projects/sunken-civilizations/alexandria.html
- Archaeology, 1999: https://archive.archaeology.org/9903/abstracts/alexandria.html
- Alabaster Tomb: https://vici.org/vici/101548/
- Haggag 2026, Shatby and Mostapha Kamel (abstract only): https://epub.lib.uoa.gr/index.php/aura/article/view/2691
- Wikipedia: Lighthouse, Serapeum and Library of Alexandria (URLs in the tables)
