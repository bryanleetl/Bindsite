# Lesson files

Each `.txt` file is one section of the course. `node build.mjs` turns them into `data.json`, which the app reads, and refuses to build if a quiz question gives its answer away.

```
@ lesson-id | Title | minutes          start of a lesson
why: what you'll be able to do
# Card title                            a card (use #! for a key idea, #? for a fun fact)
Text with {glossary term} or {glossary term|other wording}, **bold**, - bullets, | tables |, [[F_FIGURE]]
> Go deeper title                       optional extra depth, hidden until tapped
> more text
?1 Question                             pick one    (+ right | feedback, - wrong | feedback)
?n Question                             pick all that apply
?= Question                             match       (left = right)
?> Question                             put in order (lines in the right order)
! Explanation shown after answering
win: the one thing to remember
src: Title | https://...                a source opened when the lesson was checked
```
