# M1 reference photographs

For the M1 gate, each surface of the finished bay needs a matched real reference photo. This is a photograph of a real place whose material, scale and light can be set beside our frame. This page lists two or three photographs per surface, what to compare, and the license of each.

No images are committed. The best photo for each surface has been downloaded at 1600 px wide to `.scratch/refs/` in the main checkout, outside git, for the lead's side-by-side reviews. `SOURCES.txt` in that folder repeats the attributions.

All photos are on Wikimedia Commons. On 21 December 2026, the license, author and date were read from each file page through the Commons API (`extmetadata`), and each photo was viewed before it was listed. CC BY and CC BY-SA ask for the title, author, license and a link wherever a photo is shown outside the studio. CC BY-SA also asks that adaptations keep the same license.

The as-built numbers come from `studio/dimensions.json` and `studio/alexandria/materials/library.py`. The clear height is the exception: on 21 December the lead raised it to 36 m, but `dimensions.json` still says 30 m. Viewing distances are estimates from the photographs.

| # | Surface | Best photo (local file) | Match | Main difference |
| --- | --- | --- | --- | --- |
| 1 | Marble columns | Didyma, the two standing columns (`01-columns-didyma.jpg`) | Strong | Weathered marble under open sky; ours are honed, indoors |
| 2 | Ashlar walls | Didyma, adyton wall (`02-walls-didyma-adyton.jpg`) | Strong for joints and courses, medium for tone | Marble, lighter and greyer than our limestone |
| 3 | Floor | Hagia Sophia, nave floor (`03-floor-hagia-sophia.jpg`) | Strong | Lit chandeliers add warm electric light |
| 4 | Cedar ceiling | Alhambra, Hall of the Ambassadors (`04-ceiling-alhambra-cedar.jpg`) | Medium | Star-pattern cedar at about half our height, not our coffers |
| 5 | Bronze screens | Aachen, Carolingian railing (`05-bronze-aachen-railing.jpg`) | Medium | A railing about 1 m high, not a screen filling a 3 × 5.2 m opening |
| 6 | Rolls in pigeonholes | Sakya Monastery library (`06-rolls-sakya-library.jpg`) | Weak | Tibetan books stacked flat between boards, not rolls in cells |
| 7 | Timber galleries | Trinity College Dublin, Long Room (`07-gallery-long-room.jpg`) | Medium | Gallery carried on bookcases, not stone consoles; warm electric light |
| 8 | Sunbeams | Saint-Eustache, Paris (`08-sunbeams-saint-eustache.jpg`) | Strong | Gothic vault, about 33.5 m; phone photo looking up |

## 1. Fluted Ionic marble columns

As built: 2.0 m lower diameter and 19.7 m tall, Didyma's column height. Each has 24 flutes and 13 drums of about 1.35 m between base and capital. The material is `marble_white`: linear albedo about 0.55, roughness 0.41, faint grey veins and grime in the flutes.

What to match:

- The albedo of the shaded side against the sunlit side, and the flute shadows under raking light.
- How visible the drum joints are at 10 to 20 m: thin dark lines with no mortar, and a slight change of tone from drum to drum.
- Dirt and dark streaks in the flutes and low on the shaft.

Photos:

1. **Best:** [Temple of Apollo, Didyma - Columns 02](https://commons.wikimedia.org/wiki/File:Temple_of_Apollo,_Didyma_-_Columns_02.jpg). Bernard Gagnon, 31 May 2014, CC BY-SA 3.0, 2919 × 4576. Shows the pair of Didyma's standing columns that still carries its entablature. Flutes, drum joints and Ionic capitals are crisp, with sunlit and shaded faces under a clear sky. The marble is weathered and streaked. Seen from about 10 to 15 m, looking up.
2. [Didyma Apollo Temple Two columns with entablature in 2007 4397](https://commons.wikimedia.org/wiki/File:Didyma_Apollo_Temple_Two_columns_with_entablature_in_2007_4397.jpg). Dosseman, 12 March 2007, CC BY-SA 4.0, 2848 × 4288. Shows the same columns at full height, from base to entablature, under an overcast sky. Use it for proportion and for drum joints in soft light. Taken from outside the site fence, about 50 m away.
3. [Columns around Jefferson Memorial in Washington DC](https://commons.wikimedia.org/wiki/File:Columns_around_Jefferson_Memorial_in_Washington_DC.jpg). Christopher Hollis, public domain, 1536 × 2048. Shows a fluted Ionic colonnade of white marble in good condition, in shade, against a bright sky and a sunlit floor. This is the smooth, unweathered finish ours should have, at a smaller size. It is below 1600 px wide. Seen from 2 to 15 m.

## 2. Limestone ashlar walls

As built: isodomic courses 0.62 m high in blocks 1.55 m long. The 6 mm joints read through worn arrises, not mortar. The material is `limestone_ashlar`: warm, linear albedo about 0.33, roughness 0.8, with a block-to-block tone variation of about 7 %.

What to match:

- How visible the joints are at 10 to 30 m: hairlines with slightly darker arrises, never mortar.
- The rhythm of the courses and the block-to-block tone over a tall wall.
- The wall's tone against the marble columns. Our limestone should read darker and warmer than the marble.

Photos:

1. **Best:** [Walls of the Adyton with drawings of plans of the temple, Apollo Temple, Didyma](https://commons.wikimedia.org/wiki/File:Walls_of_the_Adyton_with_drawings_of_plans_of_the_temple,_Apollo_Temple,_Didyma.jpg). Carole Raddato, 19 April 2011, CC BY-SA 2.0, 4288 × 3216. Shows the inner face of Didyma's adyton wall: isodomic marble courses with very fine joints and dark water streaks, under an overcast sky. Carved blocks fallen from the top of the wall lie in front. Seen at a raking angle from 1 to 40 m along the wall.
2. [Temple of Apollo, Didyma - Adyton](https://commons.wikimedia.org/wiki/File:Temple_of_Apollo,_Didyma_-_Adyton.jpg). Bernard Gagnon, 31 May 2014, CC BY-SA 3.0, 4958 × 3277. Shows the whole adyton court in sun, with visitors for scale: the same fine-jointed walls seen from 30 to 60 m.
3. [Ancient Messene wall (3)](https://commons.wikimedia.org/wiki/File:Ancient_Messene_wall_(3).jpg). Peulle, 23 September 2017, CC BY-SA 4.0, 4928 × 3264. The file page describes it as a Roman wall at Messene. Grey stone, limestone by appearance, in near-regular courses, in sun. The faces are rougher than ours, so use it for tone only. Seen from 5 to 15 m.

## 3. Honed stone floor with dark bands

As built: 1.8 m slabs with 4 mm joints in `paving_marble`, a honed warm grey with linear albedo about 0.24 and roughness 0.54, with foot polish down the middle. The dark bands are `basalt_black`, with linear albedo about 0.08 and roughness 0.46.

What to match:

- The sheen at grazing angles: window reflections smeared into soft streaks, never a mirror.
- The contrast between the dark bands and the slabs, both in shade and in a sun patch.
- Wear at 2 to 10 m: polish, veining and slab-to-slab tone.

Photos:

1. **Best:** [Massive chandeliers and main nave - Hagia Sophia](https://commons.wikimedia.org/wiki/File:Massive_chandeliers_and_main_nave_-_Hagia_Sophia_(8394754760).jpg). Jorge Láscar, 29 August 2012, CC BY 2.0, 4288 × 2848. Shows the large worn marble slabs of the nave floor, crossed by a dark band. Other details are a sun patch on the right, smeared window reflections and visitors for scale. The lit chandeliers add warm light. Seen from 1 to 60 m.
2. [Pantheon Floor 2](https://commons.wikimedia.org/wiki/File:Pantheon_Floor_2_(14646912788).jpg). daryl_mitchell, 6 June 2014, CC BY-SA 2.0, 4000 × 3000. Shows the Pantheon floor in daylight from the oculus, with a crowd for scale. Large white veined marble slabs are framed by dark red stone bands, with yellow marble and roundels. The floor is more polished and more colourful than ours. Seen from 1 to 20 m.
3. [Pantheon, internal view towards the entrance, 2013-03-07-2](https://commons.wikimedia.org/wiki/File:Pantheon,_internal_view_towards_the_entrance,_2013-03-07-2.jpg). Szilas, 7 March 2013, CC0, 3168 × 4752. Shows the same floor receding towards the bright doorway: the streak of sheen at a grazing angle. Seen from 5 to 40 m.

## 4. Coffered cedar ceiling

As built: the clear height is now 36 m. The beams are 1.3 m deep on a 2.7 m coffer module, in `cedar`, an aged dark red-brown with linear albedo about 0.09 and roughness 0.66.

What to match:

- How dark the ceiling reads next to the bright clerestory openings just below it.
- Whether the coffer relief can still be read at 30 to 40 m, in bounce light only.
- The hue of dark oiled wood in warm bounce light: red-brown, not black.

Photos:

1. **Best:** [Alhambra interior](https://commons.wikimedia.org/wiki/File:Alhambra_interior_(4260946500).jpg). Weldon Kennedy, 27 December 2009, CC BY 2.0, 3456 × 2304. Shows the cedar ceiling of the Hall of the Ambassadors (Comares Tower) above a row of latticed windows. The dark wood is lit only by bounce light, and the windows are blown out. Sources give the ceiling height as 18 to 23 m. The photo is soft and warm-tinted. The ceiling is 15 to 20 m above the camera.
2. [London - The Parliament - 2843](https://commons.wikimedia.org/wiki/File:London_-_The_Parliament_-_2843.jpg). Jorge Royan, October 2010, CC BY-SA 3.0, 4368 × 2912. Shows Westminster Hall's dark oak hammerbeam roof from the late 14th century, lit by side and end windows. It spans 20.7 m, with the hammerbeams about 12 m and the collars about 19 m above the floor. Shows timber at height in daylight, but not coffered. Seen from 10 to 70 m.
3. [2019-06 Roma (150)](https://commons.wikimedia.org/wiki/File:2019-06_Roma_(150).jpg). Marek Mróz, 20 June 2019, CC BY 4.0, 1931 × 2896. Shows the coffers of the Pantheon's dome, whose top is 43 m above the floor, with the sun's patch from the oculus falling on them. Coffer depth and shadow at and above our height, but in concrete, not wood. Seen from 20 to 43 m.

## 5. Bronze lattice screens

As built: lattices fill the clerestory openings, 3.0 m wide by 5.2 m high from a 24.2 m sill, and the great window at the far end. The `bronze` recipe is a dark brown oxide, with bright metal only on rubbed arrises and verdigris in places.

What to match:

- A near-black lattice silhouetted against a bright opening.
- Faint warm highlights on edges and bosses, with no bright gold.
- The width of the bars and how well the pattern reads at a distance.

Photos:

1. **Best:** [Aachen Cathedral railing N](https://commons.wikimedia.org/wiki/File:Aachen_Cathedral_railing_N.jpg). Arnoldius, 21 August 2016, CC BY-SA 4.0, 4420 × 2947. Shows a Carolingian bronze railing (about 800 CE) in the arcade of the octagon's upper gallery, north side, seen from the floor. The dark oxidized lattice stands in a stone opening, partly backlit by a window. Seen from about 15 m.
2. [AC Dom Bronzegitter 1](https://commons.wikimedia.org/wiki/File:AC_Dom_Bronzegitter_1.jpg). Geolina163, 30 June 2014, CC BY-SA 3.0, 4000 × 3000. A close view of one of the same railings, showing the patina, the cast bars and the worn edges. Seen from 1 to 3 m.
3. [Pantheon, entrance, 2013-03-07](https://commons.wikimedia.org/wiki/File:Pantheon,_entrance,_2013-03-07.jpg). Szilas, 7 March 2013, CC0, 2809 × 4752. Shows the Pantheon's bronze doors and the lattice grille in the opening above them, seen from the shaded portico. The lattice is at the scale of our openings. Seen from 10 to 20 m.

## 6. Papyrus rolls in pigeonhole cupboards

As built: rolls 0.27 m long and 0.055 m across, in cupboards with 0.46 m cells, in tiers 2.9 m high and 0.75 m deep, with tags. The `papyrus` recipe has strips about 2 cm wide and a roll-to-roll tone variation of about 15 %. About a quarter of the rolls are much older.

What to match:

- The colour and fibre of papyrus, new against aged.
- The darkness inside the cells, and how dense a stored wall looks at 5 to 20 m.
- Tags reading as small bright accents at the ends.

Photos:

1. **Best:** [Library, Sakya Monastery, Tibet (6)](https://commons.wikimedia.org/wiki/File:Library,_Sakya_Monastery,_Tibet_(6).jpg). Richard Mortel, 26 June 2018, CC BY 2.0, 3938 × 2896. Shows Tibetan books stacked flat between boards in the timber shelving of the monastery library, with cloth flaps and small paper tags. [Wikipedia](https://en.wikipedia.org/wiki/Sakya_Monastery) gives the stacks as about 60 m long and 10 m high. This is the closest real wall of stored texts with tags, but it holds books, not rolls. Seen from 1 to 5 m.
2. [4435 - Museo dal papiro (Siracusa) - Rotolo di papiro](https://commons.wikimedia.org/wiki/File:4435_-_Museo_dal_papiro_(Siracusa)_-_Rotolo_di_papiro_-_Foto_Giovanni_Dall%27Orto,_19_mar_2014.jpg). Giovanni Dall'Orto, 19 March 2014, "Attribution": any use, provided the author is credited. 2816 × 1880. The file page describes a modern replica roll that shows how an ancient papyrus roll looked when new. It is sealed and shows the colour and fibre of fresh papyrus. Seen from about 0.5 m.

## 7. Timber galleries on stone consoles

As built: two timber gallery levels, at 7.2 m and 14.2 m, each 2.2 m deep, with balustrades, on stone consoles.

What to match:

- The rhythm of the balusters and the silhouette of the rail at 7 to 15 m.
- The sheen of the wooden rails against matt stone.
- The shadow the gallery casts on the wall below.

Photos:

1. **Best:** [Trinity College Library-look in long room](https://commons.wikimedia.org/wiki/File:Trinity_College_Library-look_in_long_room.jpg). Nic McPhee, 6 December 2007, CC BY-SA 2.0, 2880 × 2220. Shows the Long Room of the Old Library at Trinity College Dublin. A dark oak gallery with turned balusters and carved brackets runs under a timber barrel vault. The light is a mix of daylight and warm electric light. Seen from 2 to 15 m.
2. [Long Room Interior, Trinity College Dublin, Ireland - Diliff](https://commons.wikimedia.org/wiki/File:Long_Room_Interior,_Trinity_College_Dublin,_Ireland_-_Diliff.jpg). Diliff, 21 July 2015, CC BY-SA 4.0, 9000 × 6796. Shows the whole 64 m room, with galleries on both sides: bays and balustrades receding into the distance. Seen from 2 to 64 m.
3. [Interieur van de Portugese Synagoge te Amsterdam met houten tongewelf, koperen kaarsenkronen en houten hechal (arke)](https://commons.wikimedia.org/wiki/File:Interieur_van_de_Portugese_Synagoge_te_Amsterdam_met_houten_tongewelf,_koperen_kaarsenkronen_en_houten_hechal_(arke)_-_Amsterdam_-_20408334_-_RCE.jpg). Sergé Technau for the Rijksdienst voor het Cultureel Erfgoed, June 2005, CC BY-SA 4.0, 3060 × 3060. Shows the timber women's galleries with balustrades, between giant stone Ionic columns, under a timber barrel vault. Large clear windows light it with daylight only. Seen from 10 to 35 m.

## 8. Sunbeams through high openings

As built: the sun stands at 62° elevation at 09:58 solar time on the solstice. It enters the left clerestory openings, 24.2 to 29.4 m up, crosses the 16 m nave through haze and lands on the floor right of centre. The clear height is 36 m. As the lead asked, the photos below favour interiors 30 to 45 m high.

What to match:

- How visible the haze makes a beam against the shaded vault and walls.
- How soft the beam edges are, and the faint dust structure along a beam.
- How bright the sun patch is where a beam lands, against the shaded floor (dynamic range).

Photos:

1. **Best:** [Paris - église Saint-Eustache 2025 002](https://commons.wikimedia.org/wiki/File:Paris_-_%C3%A9glise_Saint-Eustache_2025_002.jpg). GoginkLobabi, 21 June 2025, CC BY-SA 4.0, 3024 × 4032. Shows shafts from the upper windows crossing the nave in haze. The vault is about 33.5 m high, and the photo was taken on the summer solstice, the date of our sun. It is a phone photo looking up and may carry the phone's HDR processing. The beams are 15 to 35 m from the camera.
2. [Internal Pantheon Light](https://commons.wikimedia.org/wiki/File:Internal_Pantheon_Light.JPG). Richjheath, 20 June 2008, public domain, 4272 × 2848. Shows the beam from the Pantheon's oculus, 43 m up, slanting across the dome, with the rotunda and visitors below. Use it for one beam's edge and density. Seen from 10 to 43 m.
3. [Crepuscular Rays at Noon in Saint Peters Basilica, Vatican City](https://commons.wikimedia.org/wiki/File:Crepuscular_Rays_at_Noon_in_Saint_Peters_Basilica,_Vatican_City_(5939069865).jpg). Alex Proimos, 11 July 2011, CC BY 2.0, 4368 × 2912. Shows beams from the windows of the dome's drum falling through the crossing of St Peter's. These windows are far higher than 45 m, so use this photo for beam density only, not for length. Seen from 30 to 100 m.

## Whole bay

This photo shows no single surface, but it is a real basilican hall close to our section. It suits a side-by-side of the whole frame.

- [Rom, Sankt Paul vor den Mauern (San Paolo fuori le mura), Innenansicht 1](https://commons.wikimedia.org/wiki/File:Rom,_Sankt_Paul_vor_den_Mauern_(San_Paolo_fuori_le_mura),_Innenansicht_1.jpg). Dnalor 01, 19 March 2005, CC BY-SA 3.0 AT, 2247 × 1917. Shows the nave of Saint Paul Outside the Walls in Rome, with colonnades and a clerestory under a coffered ceiling, and a polished floor reflecting the windows. [Wikipedia](https://en.wikipedia.org/wiki/Basilica_of_Saint_Paul_Outside_the_Walls) gives the basilica as 131.66 m long and 29.70 m high, and dates the nave's 80 columns and its ceiling to the 19th century. The ceiling is white and gold, not dark wood. Seen from 10 to 130 m.

## Gaps

- **Rolls in pigeonholes:** No freely licensed photograph was found of rolls stored in cell cupboards. Sakya stands in for the stored wall and the Syracuse replica for the papyrus. A photograph of a real roll archive or a reconstructed Roman book cupboard would be a better match.
- **Galleries:** No freely licensed photograph was found of a timber gallery carried on stone consoles in a comparable interior.
- **Ceiling:** No freely licensed photograph was found of a dark wooden coffered ceiling 30 to 40 m up. The Alhambra cedar is at about half our height, and the Pantheon coffers are concrete.
- **Bronze:** The Aachen railings are about 1 m high. No freely licensed photograph was found of a bronze lattice filling an opening as large as ours.
