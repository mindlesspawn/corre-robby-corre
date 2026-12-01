# corre, robby, corre

A learning runner for small children. The character keeps running along a storybook path while three answer doors wait for the child to choose. The default Pick doors mode has no answer deadline; Run & choose brings the gates toward the runner.

The first time it is opened, the game asks which language to use: two big buttons, each with a flag, so a child can pick too. Each device remembers the choice, and the settings screen (the ⚙️ button on the start screen) has an Español / English switch to change it. Until one is picked the game is in English. The title is the same in both, and is written all in lower case on purpose.

## The games

Pick a game on the start screen.

- **Números (numbers):** start by matching small groups of the same objects, then introduce new arrangements, different objects, dots and supported numerals. Older children compare more and fewer, count pictures and fingers, read numbers, find what comes next, and add.
- **Colores (colors):** see a color and find the door of that color, then find it from hearing its name alone. Ten colors in all.
- **Princesa (princess):** see a crown, a castle, or a unicorn and find its picture, then find it from hearing its name alone. Thirteen things in all. Made for a three year old.
- **Animales (animals):** the same game with a dog, a cat, a cow and twelve more animals.
- **Frutas (fruit):** the same game with an apple, a banana, a strawberry and ten more.
- **Figuras (shapes):** the same with a circle, a square, and a triangle, then a star, a heart, a rectangle, an oval, a diamond, and a hexagon.
- **Patrones (patterns):** a repeating row, such as red, blue, red, blue: find what comes next. From age 4.

## Age, quiet difficulty changes, and rewards

Choose a character, activity, approximate age group (3–4, 4–5 or 5–6), and play style, then press Play. New players start with 4–5 selected; returning players keep their group. Children do not select numbered levels or face a pass/fail gate. My world on the home screen opens the selected character's saved place; Play again continues the same activity.

Pick doors is the default and waits for a deliberate answer. Run & choose is the optional endless mode for children ready to steer while thinking: approaching gates continue without a five-door finish, until three mistakes in that session. Three hearts show the remaining chances. Correct answers do not reset mistakes. After the third correction, the run ends with the full party and bubbles, even with no correct answers. Each mode has its own untimed, skippable tutorial; tutorials and the advanced Challenge do not change adaptive learning history.

Answer taps must start and end on the same visible door or sign after its entrance settles. The ground, sky and scenery never choose a lane. Rapid repeated tapping, multiple fingers, and touches held across questions are ignored; a fresh tap works after a short pause. Swipes steer only in Run & choose. The character itself is a separate target: tapping it during a waiting question makes it briefly turn toward the path and then back to the child, with a small bounce and a quiet cartoon bop, with no score or learning effect. These taps cannot interrupt answer feedback, restart an active gesture, or stop the running leg motion.

Correct-answer praise and the doors passing share one interval, instead of adding a second pause after the doors disappear. Ordinary celebrations last at least 1.9 seconds from the answer; special tricks have 2.4 seconds. Longer recorded praise can extend that time, with a small settling beat after speech. The large star and rainbow praise stay for 1.7 seconds, or 2.2 seconds for a trick. Praise cycles through the full vocabulary before repeating. After a mistake, the highlighted answer doors remain fully visible for at least 2.4 seconds and until the spoken correction finishes, capped at 6 seconds if audio gets stuck. The doors then leave, followed by a 0.65-second settling beat. The character and scenery keep running throughout. These timings apply to Pick doors and Run & choose; advanced Challenge keeps its quick feedback.

`src/learning.js` orders the existing question templates into a path for each subject. The age group chooses a starting point and minimum practice. Pick doors uses 24 correct answers for 3–4, 12 for 4–5, and 9 for 5–6. Run & choose moves much more slowly: 72, 48 and 36 respectively, with at most one next-step trial in six questions after three quarters of the practice is complete. Advancement also requires two correct next-step trials and at least five successes in the last six attempts, so actual practice can take longer. One miss brings easier review; repeated misses step back. Age is not a permanent ceiling. These thresholds are playtesting choices, not a developmental assessment.

Learning is saved after each regular answer, separately by age group, activity and play style. Run & choose now has its own history, beginning with the group's warm-up; the previous shared history remains in Pick doors. Existing points and stickers are preserved. The previous ages 3, 4 and 5 map to 3–4, 4–5 and 5–6. Old 6+ saves join 5–6: each activity keeps the larger sticker collection and the history with more answered questions, without combining mastery credits. This migration runs once; erasing the group also clears its retained old history and both play styles. Two children in the same age group still share progress on this device; this is not a named-profile system.

Pick doors rounds are five questions. Run & choose starts gently and increases speed by only 0.1% of the starting speed per correct answer: 2% after twenty successes, capped at 15%. Each miss removes five successes' worth of speed increase. The chosen pace, younger-age allowance and minimum thinking time still apply; each new session starts at the gentle pace again. Pause → Finish & dance ends a running session after at least one answer. Completing a Pick doors round or finishing a running session earns the next sticker in that activity's ten-sticker collection. Stickers do not control difficulty. Scenery cycles with practice, even after the collection is complete.

The 10-second celebration brings all four characters onto a colorful stage, with the selected character larger and performing a signature entrance. The dinosaur still opens with its full silent mouth roar. A button (or tapping the stage) makes everyone jump and spin. From 3.2 to 9 seconds, up to six large bubbles drift upward, float away and replenish: children can tap rapidly to pop them. Pops make a sound, sparkle and trigger a character reaction, purely for fun. A count appears during the party and on the results screen, including when the party is skipped, and resets with each new party. There is no saved balance or currency, and old bubble totals are no longer restored. The party ends with a shared finale. Skip party is available immediately in its own bottom bar, outside the clipped bubble area. Skipping goes to results; Play again there starts a fresh run with all three chances. Every completed round or finished running session gets the same party, including sessions with no correct answers. Bubble popping never changes answer scores, learning, building gifts, purchases or character unlocks.

Each character has a square courtyard and a castle built from the same chunky cuboids as the construction blocks. Home castles use local geometry rather than Tripo models, with four battlement towers, a taller stepped keep, warm windows, a wooden gate and a flag. Original colors remain ivory/lavender for the princess and blue for the other characters. Optional Colors offers pink, blue, green, purple and orange for any character, plus Original to reset; the choice persists separately for each character and age group and applies to expanding walls too. Finishing a regular round or Run & choose session earns one of eighteen decoration projects, regardless of correctness. Saved gifts and positions are preserved. The first six projects stay in the courtyard; twelve later projects occupy the lawns, including bridges, slides, swings, lookout towers, toy rockets, trains, wells, treasure chests and flower gardens. Every three completed sessions earns a new-land reward at sessions 3, 6 and 9, up to four in a two-by-two world, independently for each character and age group. The results screen celebrates the earned land, and opening its reward focuses the new section. Unseen expansion rewards survive reload; legacy unlocked land is retained without replaying old reveals. A small illustrated preview shows rewards still to discover. New sections are green lawns, with building guides appearing only in block mode, and share open joins with neighboring land; there are no section tabs or scene swaps. Existing homes start with their earned gifts counted as completed sessions. Building space does not depend on scores, bubbles, tips or learning mastery.

Blocks opens large picture controls for blue, pink and green blocks plus an eraser. Tap highlighted floor tiles to place a snapped block; tap a block to stack up to three high. Each section supports up to 100 blocks. Building blocks and floor cells are 80% wider and taller in world space; stored cell coordinates are preserved. The main castle’s keep, character, entrance and gift plots stay clear; later decorations live and move on their own grassy sections. Blocks cannot overlap placed decorations. If a lawn is completely occupied, its gift remains unopened and the child can clear blocks before placing it. The eraser removes the top block, and Undo reverses up to 30 construction or decoration changes during the current visit without rolling back earned gifts or unlocked space. Buildings save locally; there is no currency or purchase requirement.

Decorations still offer two large picture choices and appear in their default spaces. Tap a creation to pick it up, then tap one of the large landing circles; no precise dragging or separate Move step is needed. A cute pointing-hand cursor replaces crosshairs for picking and building. Generous touch targets, a lifted object, a bright selection ring, visible landing circles and a hand demonstration explain the action. The block cursor outline appears only for keyboard building. Change is available after selecting an item; Leave here cancels moving. Controls have reserved space so the courtyard does not jump when they open. Swipe or drag the scene to explore; scrolling pans and pinch-style trackpad zoom changes the view. The starting camera is pulled back to show the castle and courtyard; building mode moves closer for generous tap targets. The camera has plus/minus controls and See all frames every unlocked section together. Tap a section in the overview to move in closer before editing. My castle recenters on the character; More space finds the newest unlocked lawn; Blocks starts building there. Exploring never places or moves a creation. Keyboard movement remains available; plus/minus zoom and Home resets the camera. In block mode, arrow keys move a cursor, Enter or Space builds, and Backspace removes the top block. Swipe across section boundaries without loading another scene. Arrow keys explore when no gift is selected, and Alt+arrows pan while building. Sections unlock without a level-selection screen. All worlds, blocks and decorations are included in the existing grown-up progress-erasure controls.

The table below describes the source question banks, not rigid age limits or selectable levels:
| Age | Numbers | Colors | Princess things, animals, fruit | Shapes | Patterns |
| --- | --- | --- | --- | --- | --- |
| 3 | Match groups of 1–3, then 4: same objects, changed arrangements, different objects, dots, then numbers with dots | Match by sight up to 7 colors; find up to 5 by name | Match by sight up to 9; find up to 5 by name | Circle, square, and triangle, then star, heart, and rectangle | None |
| 4 | Picture matching up to 5, then more/fewer and written numbers, first with dots | Find up to 7 by name, then colors that look alike | Find up to 9 by name | Up to 9 shapes by sight, 8 by name | Two-part rows (red, blue), then rows with a double (red, red, blue) |
| 5 | Counting up to 10; what number comes next; amounts up to 10; sums up to 10 with pictures | All 10 by name, then colors that look alike | All of them by name | All 9 by name, then shapes that look alike | Up to three-part rows and doubled pairs |
| 6+ | Sums written only as numbers: up to 10, up to 20, then with two-digit numbers | All 10 by name, then every set of colors that look alike | All of them by name | All 9 by name, then shapes that look alike | Four-part rows |

The question templates are in `src/questions.js`; the adaptive sequence and starting points are in `src/learning.js`.

The youngest number levels were revised on 28 November after play feedback: changing the question pictures, answer format and rule together was too large a first step. The example stays visible, and object choices get the same extra counting time as dot choices. Progress and earned stickers are preserved.

| Age 3 level | What changes |
| --- | --- |
| 1 | Match 1–3 strawberries to strawberries, in rows |
| 2 | Repeat the same task with apples |
| 3 | Strawberry answers use a different, tidy arrangement |
| 4 | Apples, strawberries, balls and flowers vary; each question still matches the same object |
| 5 | Match strawberries to the same number of apples |
| 6 | Different-object pairs and tidy arrangements vary |
| 7 | Match strawberries to dots, still 1–3 |
| 8 | Add a written number alongside the dots |
| 9 | Return to object matching up to 4; add bananas, pears, crowns and gems |
| 10 | Mix the practiced formats with quantities up to 4 |

Age 4 repeats picture matching before introducing quantities up to 5, different-object matching, dots, separate more/fewer levels, numbers with dots, numeral-to-dots matching, and finally mixed review. The final review includes more library objects: keys, wands, castles, buses, cups, backpacks, spoons, trees, mangoes and avocados. New objects use spoken counting help without requiring children to know their names. Ages 5 and 6+ retain their existing question plans. The precise sequence and five-door round length are design choices to assess through play feedback, not a validated curriculum.

The previous age-four-only, three-answer stretch has been replaced by persistent adaptation for all ages. The shared learning path introduces one harder trial at a time and keeps progress separate from stickers and scenic rounds.

The ages are typical expectations, not rules. Pick an approximate age; the background learning path then responds to answers. The sources for this batching are under "What the learning steps are based on" below.

## Advanced Challenge

Challenge (Reto in Spanish) is on the settings screen (the ⚙️ button), under "Para adultos o niños avanzados", next to the high score table it fills. This is the older fast, score-based mode, separate from the gentle endless Run & choose on the home screen. Its internal code and saved score keys still use `endless`.

- Questions come at random from the levels open to the child, for the chosen age and game.
- Every right answer makes the belt faster, down to under a second per row of doors.
- It goes on for as long as the answers are right. The first miss ends the run.
- It has sounds but no talking. The question is shown in the banner and written underneath.
- A Challenge does not earn a sticker or building gift, or change adaptive learning.

## How a run works

- Pick doors is five doors at every age. The third correct answer triggers a special trick; the fifth gate leads into the full 10-second party. Every question waits for a deliberate choice. Run & choose continues until three mistakes or until stopped, with a trick every third correct answer.
- A right door opens, with confetti and a short celebration. Every third right answer earns a special trick. The dinosaur mixes roars, stomps, wiggles, hops, backflips, double spins, and dances; the princess twirls, waves, curtsies, and dances. The ninja adds cartwheels, triple spins, kicks, bows and martial-arts flourishes, with relaxed shoulders and bent elbows. Moves shuffle through the full set before repeating.
- The ninja plants his feet while standing and waving. His wave stays outside the hood, with a small forearm arc; his running stride, body bounce and dance sway are restrained so the hips stay steady. Kicks, flips and spins retain their full actions.
- The selected portrait stays animated. Hovering or keyboard-focusing another character animates that portrait; leaving returns to the selected one. Characters mostly wave gently (the limbless apple bobs), with one brief trick after 7 seconds and 8 seconds of waving between later tricks. Reduced-motion preferences keep still portraits.
- Ordinary runs end with all four characters celebrating on a stage for up to 10 seconds before the results card. The dinosaur opens with its big silent roar, then joins the others on a shared dance rhythm. Steps continue smoothly while arm movements ease between phrases; running and idle bounces do not play underneath the dance. Taller rear platforms, wider spacing and a camera fitted to the whole jumping cast keep faces visible with every character selected, including Apple behind Ninja. The dinosaur's resting head sits slightly lower, including in the picker. Challenge keeps its short 2.4-second finish. Home has an original Higgsfield house illustration and a visible localized label.
- Three environments cycle by level: a mushroom grove, a castle garden and a bamboo garden. Each uses bundled Tripo landmarks with matching plants and sky. The kingdom has one block-built castle, cubic trees, low garden walls and small watchtowers. A blue-and-teal adventure tower appears alongside the running path. Home keeps use their own simple, recolorable block geometry. Landmarks move with the path and recycle behind the fog for visible travel depth. The grove has warm brick paving, the castle has pale stone paving, with yellow brick reserved for the Princess character in Princess mode, and the bamboo garden has pale stone paving. Two narrow, lightly shaded mortar seams keep the lanes readable without heavy rail-like dividers. Brick gutters and subtle top/bottom edge shading soften the paving. The princess game starts in the castle setting. The learning rules and door positions stay consistent across settings.
- The dinosaur has a rebuilt Tripo T. rex mouth with a tongue, rows of teeth, and an authored jaw bone. Its silent 2.8-second roar winds up, opens wide, holds, and closes into a relaxed toothy smile. The picker and victory dance allow the whole roar to finish. During running, an occasional 2.2-second mouth roar keeps the leg stride moving and waits for teaching speech and other reactions to finish. The previous roar recording is no longer bundled or played.
- All four characters use bundled Tripo artwork. The apple is a smooth fruit with a face, stem and leaf, without arms or legs. Its cheek patches have softer materials. The princess has a smoother, gently tapered face and visible rosy blush. Shape artwork remains available if a model fails to load.
- The shapes on the doors have little faces, which never change a shape's outline. Numbers and dots are plain.
- When praise is spoken, the word also bounces onto the screen in rainbow letters with a burst of stars. Regular success effects last 1.7 seconds; special tricks get 2.2 seconds.
- A wrong door gives a soft bump, shows which door was right, and says the answer. For small amounts the voice counts them out first. The next right door brings the runner forward again.
- The question is shown as a picture, written underneath in words, and said out loud. Tapping the question says it again.
- The belt has three starting speeds, picked on the settings screen (the ⚙️ button on the start screen): slow, normal, and fast. Run & choose uses the very gradual increase described above.
- In Pick doors the doors wait at a readable distance while the path and runner keep moving. Tap a visible door to choose; tapping the current lane's door also counts. The runner then reaches that door before the answer is scored. Waiting never counts as an answer, and extra taps cannot change a committed choice or carry it into the next question.
- In Pick doors, speed affects motion rather than answer time. Correct answers get a celebration beat and never wait on an unrelated speech queue; the third-answer trick gets extra time. Wrong answers keep their marked doors visible for the correction. Run & choose has approaching gates with extra time for younger ages, counting and spoken questions. Challenge keeps its separate faster curve.
- Tapping an unanswered question repeats its voice. Pick doors stays untimed; Run & choose holds the gates for the voice and renews the thinking window. On a keyboard, arrows choose an adjacent lane, 1/2/3 pick the left/middle/right door, and Space or Enter chooses the current lane. Held keys do not submit later questions.
- Every correct answer gets a large gold star, a burst of smaller stars, rainbow praise, a short rising chime, confetti and a character reaction. The next question waits for the celebration interval; longer recorded praise has room to finish. The effects never intercept taps. Advanced Challenge retains its 0.85-second normal effect and 1.25-second trick effect.
- Every character is unlocked from the start. (A character can be turned into a prize again by giving it an unlock cost in `src/characters.js`.) The high score table is for endless runs.

## What the learning steps are based on

The steps were checked on 26 November 2026 against published early-childhood teaching guidance. This is what was applied, with the source for each point.

| What the game does | Why | Source |
| --- | --- | --- |
| Starts with amounts of 1 to 3 and repeated object matching | Guidance supports small collections and repeating foundational practice. Using identical objects first is our choice to reduce competing demands. | 1, 3; implementation choice |
| Introduces more/fewer after picture and dot matching in Age 4 | Recognizing/counting quantities supports comparing; the exact level placement is a design choice. | 1, 2 |
| Introduces numerals alongside dots before asking for unsupported numerals | Pictures connect a written numeral to its quantity. These skills vary between children, so age is a starting guide. | 1, 2, 4 |
| Changes representations in stages, with mixed review later | Objects, fingers and dots offer different ways to represent quantity. Sources support making these connections; they do not prescribe random format changes on each beginner question. | 1, 2, 3; implementation choice |
| Keeps sums for ages 3 to 5 at 10 or less, shown with pictures | Adding up to 5 is expected by about age 5; some four year olds can find sums up to 10 with objects or fingers; sums written only as numbers, and sums to 20, come later | 2, 5, 6 |
| Starts shapes with a circle, a square, and a triangle | Recognising and naming a typical circle, square, and sometimes a triangle is expected at 3 to 4; matching identical shapes comes earlier | 2, 3 |
| Shows and says the right answer after a mistake, and adjusts difficulty in small steps | Feedback that explains, plus levelling, is what separated maths apps that helped from those that did not | 7, 8 |
| Teaches pink, orange, and purple alongside the other colors | Most basic color words are learned in any order at about age 3 | 9 |

How the steps are batched by age (checked again on 27 November 2026):

| Age | What the source expects | Source |
| --- | --- | --- |
| 3 (36 to 48 months) | Begins to recognise the number in a small group without counting; begins to compare small groups, such as 2 blocks and 4; recognises and names a typical circle, square, and sometimes a triangle | 2 |
| 3 | Shows they know at least one color by 30 months; most basic color words arrive at about 3 | 4, 9 |
| 4 (48 to 60 months) | By 60 months: recognises up to 5 objects at a glance; tells which of two groups has more for up to at least 5 objects; links a written numeral from 0 to 5 to an amount; recognises a greater number of shapes | 2 |
| 4 | Names a few colors | 4 |
| 5 | Counts to 10 and names some numbers between 1 and 5; by 60 months answers "how many?" for about 10 objects and adds up to 5; in kindergarten adds within 10 with objects or drawings | 2, 4, 11 |
| 6+ | First grade: adds within 20, fluently within 10, and adds a two-digit and a one-digit number | 6 |

What research from Vanderbilt University added (checked on 27 November 2026):

| What the game does | Why | Source |
| --- | --- | --- |
| Has a patterns game, from age 4 | In a study that followed 517 children from low-income homes from age 4 to 11, knowing repeating patterns in pre-school was one of three things that predicted maths in fifth grade. Children just starting pre-school scored very low on patterns, so the game starts them at 4. | 12 |
| Keeps comparing amounts going up to age 5, with amounts up to 10 | The other two predictors were comparing amounts and counting objects. The authors say comparing amounts gets too little attention in pre-school. | 12 |
| Asks "what number comes next" at ages 5 and 6 | A Vanderbilt teacher-training deck names moving up and down the number sequence as something to practise. | 13 |
| Keeps sounds and movement tied to the answer, with no extras to tap | In a study of children aged 2 to 4 using a touchscreen app, and in a later review, sounds, animations and tappable extras that had nothing to do with the task got in the way of learning. | 14, 15 |

How shapes are drawn, and how the game celebrates (checked on 27 November 2026):

| What the game does | Why | Source |
| --- | --- | --- |
| Draws shapes in other sizes and tilts in the later levels, and triangles, rectangles and ovals in other proportions at 5 and 6 | Shape toys and apps mostly show one "usual" version of each shape, and the researchers warn that children who only see those may not accept the others. Children are expected to name shapes whatever their size or which way up they are by about 5. | 2, 17, 18 |
| Never turns a square onto its corner | It would look like the diamond, which is a separate door in the game. | a design choice |
| Draws every shape on a door in the same ink color | So the shape is the only thing that tells the doors apart. | a design choice |
| Brings in the rectangle later than the star, circle, square and triangle | In a study of two year olds the star was the easiest shape to pick out and the rectangle the hardest. | 17 |
| Gives brief success feedback and a larger interactive celebration after a completed round | Learning research supports keeping attention on the task and pairing encouragement with useful feedback. It does not validate this particular celebration, sticker collection, or timing; those need child playtesting. | 19, 20 |
| Asks, then waits; keeps a steady pace; repeats | Children's programmes that pause for an answer, go slowly and repeat are the ones researchers single out as holding attention and teaching. In one study of 100 videos, the pace of most was too fast for most children to take in. | 21, 22 |

The animal and fruit games were added after a three year old tried the game and loved the princess, color and shape games, which are all the same kind: find the one that was shown or named. They follow the princess game's levels exactly.

The faces and the stickers are there to make the game friendlier, not because research says they teach. The sources above do not test faces, and they rate stickers below reaching a new level as a reward. So both are kept small: the faces do not move, and there is one sticker for a whole level, never one for each answer.

Not built, though this research points to it: telling a child why a shape is that shape ("it has three sides") when the answer is shown. In one study, children taught that way sorted shapes they had never seen about 30% better (source 23).

Two things from that research are advice for grown-ups, not features. Children under about 3 learn little from a screen on their own, and children of 3 to 5 learn more when a grown-up plays alongside, talks about what is on the screen, and connects it to real things ("you have three grapes too") (sources 15, 16).

Limits worth knowing:

- The pattern study shows a link, not a cause, it covered children from low-income homes only, and its authors call their pattern test only moderately reliable.
- The sources describe what is typical by an age. They do not say which exact questions belong to which birthday, so where each batch starts and ends is a judgment made from them. The princess game follows the colors game's batching, since both are about learning names.

- The order of steps is expert judgment. The main guide (source 1) says its panel found no direct evidence for any one particular order.
- Nearly all of this research was done with English-speaking children.
- The princess game (finding a picture from its name) fits the general goal of fast-growing vocabulary at this age (source 2), but the sources do not prescribe that particular activity. It is a design choice.
- Not built yet, though the sources recommend them: counting out a requested number ("dame 3"), tapping things to count them, "what comes before", and dots in varied arrangements (tried, and it looked messy on the doors).
- The guidance for this age says to avoid fast-paced programs and let children go at their own pace (sources 8, 10). Pick doors waits as long as the child needs while the character keeps running. Run & choose and Endless are optional timed modes; the pace controls are in `src/config.js`.
- The sources give no direct evidence on how long a round should be or on penalties.

Sources:

1. Institute of Education Sciences, *Teaching Math to Young Children* practice guide (2013): <https://ies.ed.gov/ncee/wwc/PracticeGuide/18>
2. Head Start *Early Learning Outcomes Framework* (2015), mathematics goals: <https://www.govinfo.gov/content/pkg/GOVPUB-HE23_1100-PURL-gpo65456/pdf/GOVPUB-HE23_1100-PURL-gpo65456.pdf>
3. Clements and Sarama, *Learning Trajectories*: <https://www.learningtrajectories.org/>
4. CDC developmental milestones at 30 months, 4 years, and 5 years: <https://www.cdc.gov/act-early/milestones/30-months.html>, <https://www.cdc.gov/act-early/milestones/4-years.html>, <https://www.cdc.gov/act-early/milestones/5-years.html>
5. IES Regional Educational Laboratory, problem-solving progression: <https://ies.ed.gov/ncee/rel/math-young-children/pdf/TMYC_Mod4_Solving_Basic_Problems_Developmental_Progression.pdf>
6. Common Core State Standards, Grade 1 operations: <https://www.thecorestandards.org/Math/Content/1/OA/>
7. Outhwaite and others (2023), review of maths apps for young children: <https://discovery.ucl.ac.uk/10170561/1/Outhwaite%20et%20al.%202023.pdf>
8. Hirsh-Pasek and others (2015), *Putting Education in "Educational" Apps*: <https://www.psychologicalscience.org/publications/educational-apps.html>
9. Pitchford and Mullen (2006), on children learning color words: <https://www.mvr.mcgill.ca/Kathy/PDF-05-09/Pitchford-Mullen-2006.pdf>
10. American Academy of Pediatrics, *Media and Young Minds* (2016): <https://www.eurekalert.org/news-releases/695617>
11. Common Core State Standards, Kindergarten operations and counting: <https://www.thecorestandards.org/Math/Content/K/OA/>, <https://www.thecorestandards.org/Math/Content/K/CC/>
12. Rittle-Johnson, Fyfe, Hofer and Farran (2016), *Early Math Trajectories*, Vanderbilt University: <https://cdn.vanderbilt.edu/t2-my/my-prd/wp-content/uploads/sites/1185/2020/04/Early-Math-Trajectories_Final.pdf>
13. Peabody Research Institute, Vanderbilt University, *It's More Than Counting to 10!* (2016): <https://cdn.vanderbilt.edu/vu-my/wp-content/uploads/sites/1479/2016/09/14123103/pre-k-math-091516.pdf>
14. Russo-Johnson, Troseth, Duncan and Mesghina (2017), on touchscreens and word learning: <https://pmc.ncbi.nlm.nih.gov/articles/PMC5388766>
15. A review of research on how young children learn from screens: <https://pmc.ncbi.nlm.nih.gov/articles/PMC10783145>
16. Troseth, *Understanding Children's Learning in Digital Contexts* (slides), Vanderbilt University: <https://www.nichd.nih.gov/sites/default/files/2018-03/TrosethChildrensDigitalLearning.pdf>
17. A study of which shape names two year olds know, and what shape toys and books show: <https://pmc.ncbi.nlm.nih.gov/articles/PMC4808058>
18. A study of shape toys with usual and unusual shapes, and how parents talk about them: <https://pmc.ncbi.nlm.nih.gov/articles/PMC6289199/>
19. *How educational are educational apps for young children?* (2021), an analysis of 124 apps: <https://pmc.ncbi.nlm.nih.gov/articles/PMC8916741>
20. University of California, Irvine, on a study of 171 pre-school maths and reading apps (2018): <https://news.uci.edu/2018/09/19/most-preschool-math-literacy-apps-not-designed-to-help-children-learn-uci-study-finds>
21. Association for Psychological Science, *Watch and Learn* (2005), on research behind children's television: <https://www.psychologicalscience.org/observer/watch-and-learn>
22. The Hechinger Report on a study of 100 educational videos (2018): <https://hechingerreport.org/educational-videos-leaving-low-income-behind/>
23. University of Washington I-LABS, *Supporting Shape Knowledge*: <https://modules.ilabs.uw.edu/module/how-play-helps-math-learning/supporting-shape-knowledge>

## The voice

The game speaks with recorded clips in both languages, so it says the same thing in the same voice on every phone, tablet, and computer. The voice is AI-generated, not a person, and the privacy page and the store listing say so.

- The voice is the game's own. It was designed on ElevenLabs from a written description ("a cheerful young woman in her mid twenties with a light, friendly, energetic American voice, like a big sister or a favorite babysitter"), so the game does not share a stock voice with other apps. It was picked by ear from 24 designed voices. The same voice speaks both languages. Its id is `GAME_VOICE` in `scripts/record-voice.mjs`; the voice itself is saved on the game owner's ElevenLabs account under the name "corre robby".
- Before that the game used OpenAI's voices: `coral` directed as a preschool teacher, then `sage` directed as a fun aunt for English. Both sounded too much like a machine. The recorder can still use an OpenAI voice for a language (set `service: 'openai'` in its entry under `VOICES`), but OpenAI has said its speech models shut down on January 6, 2027.
- The clips are made with the ElevenLabs model `eleven_v4`, on a paid plan: ElevenLabs' free plan does not allow commercial use.
- The clips are in `public/voice/es/` and `public/voice/en/`, one for each line the game can say: 449 in each language, including two movement-practice instructions, about 18 minutes of speech in each.
- After recording, the original 447 clips in each language were transcribed back (with OpenAI's speech recognition) and compared with their lines: 447 of 447 matched word for word in both languages. Those clips were also decoded and measured: none is clipped, and none has more than 0.3 seconds of quiet before the voice or 0.6 after. The four new tutorial recordings use the same custom ElevenLabs voice; their provenance is in `public/voice/tutorial.json`.
- The new voice talks faster than the old ones: the English clips add up to 1,079 seconds where the last set was 1,373, and the Spanish to 1,052 where it was 1,301. Pick doors waits indefinitely for an answer regardless of clip length. Run & choose accounts for the spoken question before its thinking window.
- `scripts/trim-voice.mjs` cuts dead air from clips. It was written for OpenAI's clips, which often ended in a second or two of near silence, and it only understands their layout. The ElevenLabs clips do not need it.
- Sums bigger than 10 have no clip. For those the game uses the voice built into the device. If the device has no voice for that language, the game stays quiet for those sums, and the written question under the banner is there for a grown-up to read aloud.
- The sound button turns off the sound effects and the voice.
- On an iPhone or iPad, the switch on the side that silences the phone also silences the game.

To record again after changing the spoken words in `src/text.js` (for English, add `--language en`):

```powershell
node scripts/record-voice.mjs --key-file "C:\path\to\.env" --check --fix
```

The file must contain a line `ELEVENLABS_API_KEY=...` for recording and a line `OPENAI_API_KEY=...` for `--check`, which listens back. The ElevenLabs key needs permission for text to speech. Only lines without a clip are recorded, so a small change costs very little: ElevenLabs charges one credit for each character spoken. To change a language's voice, edit its entry under `VOICES` and add `--redo`, which records every line again. Each key is sent only to its own service and is never printed or saved by the script. Do not put a key in this folder: this repository is public.Do not put the key in this folder: this repository is public.

## The little pictures

The small pictures are named with emoji in the source but rendered from bundled artwork, so they look consistent on every device. Eighteen approved Higgsfield library pictures are now in `public/art/objects/`, including fruit, everyday objects, princess objects, flowers and trees. `src/object-art.js` selects the same picture for both the question and its doors, including the existing fruit and princess games. Other pictures use Google's [Noto Emoji](https://github.com/googlefonts/noto-emoji) from `public/art/emoji/`.

The object exports total about 920 KiB: 256px transparent PNGs centered and sized from the library's approved visible bounds. Original images and generation records stay in the local `art-library/`; the bundled `provenance.json` records source hashes and generation IDs without account URLs. `scripts/export-object-art.mjs` reproduces exports using a supplied Playwright module path. These generated variants used licensed Noto art as a style reference; upstream notices are retained.

- `src/emoji.js` turns an emoji into its picture, on the page and on the door signs. Only if a picture is missing or cannot be loaded does the device's own emoji show in its place.
- After writing a new emoji anywhere in the game, run `node scripts/fetch-emoji.mjs`. It downloads the pictures that are not yet in the folder, from the release of Noto Emoji named at the top of the script, and lists the ones no longer used.

Credits: the pictures are from Noto Emoji by Google, release `v2026-09-24-unicode18_0`, used unchanged. Noto Emoji's images are under the Apache License 2.0, and its flag images are in the public domain. The licence files are in `public/art/emoji/`, next to the pictures, so they go wherever the game goes; `public/art/emoji/README.md` says which file covers what.

## The music

A quiet instrumental, **Sunny Steps**, loops in the background. It was generated with ElevenLabs Music v2 from a brief aimed at adults listening while their children play: warm electric piano and nylon guitar, rounded bass, light percussion, and a memorable marimba hook with changing accompaniment. The prepared loop lasts about 2 minutes 38 seconds, replacing the previous 40-second synthesized tune.

- It is much quieter than the voice, and dips further while the voice is talking.
- In an endless run it gradually speeds up with the belt, by at most 18%, while preserving pitch.
- Music starts quietly at 40%. Devices using the old 65% default move to 40% once; other saved choices stay as they were.
- The 🔊 button beside Play and in the game toolbar opens four labeled sliders: overall volume, music, voice, and sound effects. Opening it during a run pauses the game. The same sliders are on Settings and Pause, and each device remembers every level.
- Settings uses a two-column volume grid, inline speed/language controls, Done beside the title, and paired secondary buttons. The full menu, including native Support, fits a 320 × 568 upright viewport with a 20px top inset in English and Spanish. Controls retain at least 44px of touch height; enlarged text or unusually short windows can still scroll so nothing is clipped.
- The Sound on / Sound off button in these controls mutes everything and restores the saved levels. Each individual slider can silence its own channel at zero; the overall slider affects all three.
- Switching apps pauses the recording and keeps its place. If the file cannot play, the original synthesized tune is used as a fallback.
- The recording is bundled with the game; playback does not contact ElevenLabs. The [music notes](public/music/README.md) contain the research, generation details, and preparation instructions.

## Play it online

The game is at <https://mindlesspawn.github.io/corre-robby-corre/>. It works on any phone, tablet, or computer with internet.

To make it feel like an app on an iPhone or iPad: open the link in Safari, tap Share, then "Add to Home Screen".

A phone is played upright. Held sideways, the game pauses and shows a phone turning back up. A tablet can be held either way. (A web page cannot stop a phone from turning, so the game waits instead. The iOS app will be able to lock it properly.)

Scores, progress, and unlocked characters are saved on each device, so they do not carry over from one device to another.

### Erasing progress

A grown-up can erase saved progress from the settings screen: the small "Borrar progreso" line at the bottom.

- It first asks a times-table question, and the answer has to be typed, so a child tapping at random cannot get through. A wrong answer goes back to the settings screen.
- The page then offers four things to erase: the learning progress and stickers of the selected age, the progress of every age, the endless high scores, or everything.
- Tapping one asks "are you sure" and says what will go and what will stay. Only the red "Sí, borrar" button there erases anything.
- Erasing progress resets adaptive history and the sticker collection. Erasing the high scores also resets the best endless run. Erasing everything also resets the points (and any characters they unlocked) and brings back the first-level practice. The settings always stay: language, sound, speed, and the age and game that are picked.
- Nothing erased can be brought back. Putting the game in the background closes the page.
- The erasing itself is in `src/storage.js`, and `tests/erase-progress.test.mjs` checks that each choice erases what it says and nothing else.

To update the online game after a change, save the change to GitHub (commit and push to `main`). The new version is live about a minute later.

## Support

The game is free and has no ads. A grown-up who wants to can leave a tip.

- The way in is a small "Apoyar el juego" line at the bottom of the settings screen. It never appears while a child is playing or on the end screen.
- It asks for a typed answer to a times-table question, reducing accidental access from repeated tapping. A wrong answer goes back to the settings screen.
- The page then says the game is free and stays free, and shows a button for each place a tip can be left. Each one opens in a new tab.
- The button only exists when at least one place is listed under `support` in `src/config.js`. With nothing listed there is no button.

The iOS app uses the existing native StoreKit tip flow. External support links are excluded from native builds.

Web tips use the live Stripe Payment Link in `src/config.js`: `https://buy.stripe.com/4gM4gBbtJdS46eo0oJaVa00`. Adults choose the amount (suggested US$2.99); it is a one-time payment with no content unlocks. Stripe hosts checkout, so the game needs no payment SDK or API keys. The public project page does not promote tips; checkout is reached from the grown-up settings inside the web game. The bilingual privacy page explains Stripe's handling of payment information.

## Sharing the project

The public project page is `https://mindlesspawn.github.io/corre-robby-corre/about.html`. It introduces the game, links to Play, and includes social-preview metadata for LinkedIn. The root URL opens the game directly. Both use the four-character `public/social-cover.png` image. The project page contains no analytics or payment SDK.

Original contributions are covered by [the rights notice](RIGHTS.md), with third-party licenses preserved. The original `art-library/` stays local and is excluded from Git; publish only the exports needed by the game. Exported web assets remain downloadable even without a source-code button.

Results show the optional party bubble count only when at least one bubble was popped; skipping the party no longer displays a zero count.

## The iOS app

The game is also set up to be an iPhone and iPad app, made from the same files as the website. `npm run ios` puts the newest game into the app. The steps for the Mac, and what is and is not done yet, are in [IOS.md](IOS.md). The draft App Store listing is in [store/app-store-listing.md](store/app-store-listing.md), and the privacy page is at <https://mindlesspawn.github.io/corre-robby-corre/privacy.html>.

The Android project uses the same game. `npm run android` synchronizes it for Android Studio and verifies the offline assets. Google Play setup, signing, testing and outstanding release work are in [ANDROID.md](ANDROID.md), with a bilingual [Play listing draft](store/google-play-listing.md). Android tips are not enabled yet.

## Play it from this computer

Start the game from this folder:

```powershell
npm run dev
```

It prints two addresses:

- **Local** (`http://localhost:5173`) opens the game on this computer.
- **Network** (the one marked Wi-Fi) opens it on a phone or tablet that is on the same wifi. Type it into Safari.

The first time, Windows may ask whether Node.js may use the network. Choose Allow, or the phone will not be able to reach it.

The game only works this way while `npm run dev` is running on this computer.

## Change things

| To change | Edit |
| --- | --- |
| The games and their steps (add a game, a step, or a new kind of question) | `src/questions.js` |
| Every word the player reads or hears, in Spanish and English | `src/text.js` |
| The faces on shapes | `src/faces.js` |
| Characters, their looks, faces, and unlock costs | `src/characters.js` |
| The three belt speeds, doors per run, colors, the title, the support links | `src/config.js` |
| Character artwork, bundled Tripo models, skeletal poses, and celebrations | `src/looks.js`, `src/model-looks.js`, `src/character-motion.js`, `public/models/` |
| Animated picker portraits and themed environments | `src/character-preview.js`, `src/scenery.js` |
| The voice, and which clip says which line | `src/speech.js`, `src/voice/es.json`, `src/voice/en.json` |
| Recording the voice clips | `scripts/record-voice.mjs` |
| Where scores and progress are saved (the browser on the website, the phone inside the app) | `src/storage.js` |
| The hand pictures (made with Image Studio) | `public/art/hands/` |
| The little pictures shown in place of emoji (from Noto Emoji) | `public/art/emoji/`, `src/emoji.js`, `scripts/fetch-emoji.mjs` |
| The background recording, playback, and musical brief | `src/music.js`, `public/music/` |
| The look of the menus and buttons | `src/style.css` |
| The letters (Fredoka, a free rounded font bundled with the game) | the first line of `src/main.js` |

The child home now uses four stable, equally sized character cards, one picture button for the activity picker, Play, and an illustrated My World entry. Age and mode move into Settings behind a typed grown-up question. Cancelling, an incorrect answer, or leaving the app returns to Home. Language, audio and advanced controls expand separately from age/mode setup. The island's Change button previews both actual alternatives; a brief hand gesture demonstrates moving an existing piece on first visit and when Move is selected. Touching the island dismisses the gesture, and reduced-motion preferences suppress it. Tap a decoration and tap its destination to move it; dragging now explores the courtyard. Saved decoration positions and building rewards are unchanged.

During counting and pictured-addition questions, Help highlights each individual object as its number is spoken, leaving numbered badges behind. Missed answers offer the same count-along before the doors leave. English and Spanish number recordings are bundled offline; muted or failed audio uses paced visual counting. The total names the objects in the question banner, even when matching doors use different fruit. Hand pictures and other activities retain their existing spoken explanation. Pausing, leaving, answering, or changing questions cancels the lesson. Run & choose pauses its gates during help and renews thinking time afterwards. Counting cues live in `src/voice/count-along.json`, with recording provenance in `public/voice/count-along-provenance.json`.
