# Daily task: build and schedule today's posts for @baqiiyaat (Instagram + TikTok)

Runs once a day (early morning, Cairo time) until 2026-12-31. The series started
2026-11-05; Nov 5–6 were built by hand.

Each day Instagram and TikTok get the same posts at the same times; only the prayer duas differ
(Instagram Story, TikTok photo post).

| time | post | Instagram | TikTok |
|---|---|---|---|
| 10:00 and 18:00 | Reel with Sheikh al-Minshawi's recitation | Reel | same video |
| sunrise+10, sunset-20, 20:00 | design (morning dhikr, ayah, dua from the Quran) with a recitation, reciters taking turns | Reel | same video |
| 12:30 (Friday 13:30) | hadith of the day, read by a narrator voice (ElevenLabs) over soft rain, no music | Reel | same video |
| after each of the 5 prayers | dua / dhikr image | Story | photo post |

## Steps

1. **Repo.** Work in `/home/user/Gasp` on branch `claude/instagram-post-scheduling-lh0001`.
   If the repo is not there, attach `zeusmess/Gasp` with push access and clone that branch.
   Then `git pull origin claude/instagram-post-scheduling-lh0001`.
2. **Date.** `D=$(TZ=Africa/Cairo date +%F)`.
   If `instagram-content/out/$D/posts.json` exists with `"version": 2` and those posts are
   already scheduled in Metricool (check `getScheduledPosts` for brand 7891780 on that date),
   stop: the day is done.
3. **Voice-over.** `node build_day.js $D --voiceover-text` prints the narrator's script for today's hadith.
   Generate it with ElevenLabs `creative_generate_speech`: model `eleven_multilingual_v2`, voice `F2jHHIMyJTh1pdwoLzNQ`
   (Rawi, calm Fusha narrator), `generations_count` 1. You may add tashkeel to the hadith words for pronunciation, but never change them.
   Poll `creative_get_flow_run_status`, then `curl` the `content_url` to `cache/voiceover/$D.mp3`.
   If it fails (credits, network), skip it: the hadith post falls back to a Quran recitation.
4. **Build.** `cd instagram-content && npm install --silent && node build_day.js $D` (about 10–15 minutes).
   Exit code 4 means the series has not started yet, exit code 3 means it is over (after 2026-12-31): report that and stop.
   Note in the report any line saying `audio unavailable` (the Reel was rendered silent,
   usually because `everyayah.com` is not in the environment's allowed network domains).
   Backgrounds are moving nature/mosque clips from Mixkit (`bg.js`, downloaded from `assets.mixkit.co` into `cache/`).
   If a clip cannot be downloaded (`background unavailable`), that post falls back to the colour background: mention it in the report.
   TikTok recitations rotate Egyptian reciters only; a missing ayah falls back to the next reciter.
5. **Push.** `git add instagram-content/out/$D && git commit -m "Daily posts for $D"` and
   `git push origin claude/instagram-post-scheduling-lh0001`. Take the commit SHA.
6. **Schedule.** `node payloads.js $D <sha>` prints one entry per post that is still in the future.
   For each entry call Metricool `createScheduledPost` with its `blogId`, `date` and `info`
   (pass `info` as a JSON string). Do not change the caption text.
   While Metricool is blocked by its account limit (every publish fails), skip this and rely on step 6b.
6b. **TikTok on Buffer.** `node tiktok_entries.js $D <sha>` prints the day's TikTok posts still in the future.
   For each, Buffer `create_post` on the TikTok channel `6aff60adece6dfde5f252ec4`, `schedulingType: automatic`,
   `mode: customScheduled`, `dueAt` as printed, `text` unchanged, and one asset: `{video:{url}}` or
   `{image:{url, metadata:{altText}}}`. Buffer's free plan holds at most 10 scheduled posts: first check
   `list_posts` (status scheduled) for organization `6aff6074baea5abaa374e052`, schedule only as many as fit,
   earliest first, and for the rest call `send_later` at 08:00 Cairo time with a message asking to schedule
   the remaining TikTok posts of $D on Buffer (by id). Skip a post already scheduled on Buffer at that time.
6c. **Instagram on Buffer.** `node instagram_entries.js $D <sha>` prints the day's Instagram posts still in the future
   (5 dua Stories and 6 Reels). For each, Buffer `create_post` on the Instagram channel `6b205295b77058c040c32105`
   (@baqiiyaat, business), `schedulingType: automatic`, `mode: customScheduled`, `dueAt` as printed, and:
   - story: `metadata:{instagram:{type:'story', shouldShareToFeed:false}}`, no text,
     asset `{image:{url, metadata:{altText:'دعاء بعد الصلاة'}}}`;
   - reel: `metadata:{instagram:{type:'reel', shouldShareToFeed:true}}`, `text` unchanged, asset `{video:{url}}`.
   The 10-post limit applies per channel: handle the overflow the same way as 6b, in the same 08:00 `send_later`.
   Create posts one at a time; after a worker restart check `list_posts` before continuing, so nothing is duplicated.
7. **Report.** One short message in Egyptian Arabic: the times of the posts and stories, the ayah of each Reel,
   whether the recitation audio was included, how many TikTok and Instagram posts went to Buffer, and any post that failed
   (check Buffer `list_posts` with status error/sent for the previous day).

Never invent or retype Quran text: it comes only from `quran-json` via `build_day.js`.
